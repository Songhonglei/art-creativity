"""Exercise real import/layout/reader using a deterministic 30-image manuscript."""

import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright
from turn import bench

from magic_book_gen.manuscript import compile_book
from magic_book_gen.publisher import render, sample


def stress():
    base = sample()
    images = base["images"]
    paragraphs = [
        b["text"] for ch in base["chapters"] for b in ch["blocks"] if b["type"] == "p"
    ]
    sections = []
    for i in range(10):
        paragraphs_in_chapter = [f"# 第 {i + 1} 章 手稿"]
        for j in range(3):
            paragraphs_in_chapter.extend(paragraphs)
            paragraphs_in_chapter.append(
                "![图 {}]({})".format(3 * i + j + 1, ["moth.webp", "hill.webp"][j % 2])
            )
        if i == 0:
            paragraphs_in_chapter.append(
                "|序号|观察点|日期|结果|说明|标注|\n|---|---|---|---|---|---|\n"
                + "|1|山顶|十一月|晴|夜航|核对|\n" * 100
            )
            paragraphs_in_chapter.append(
                "```\n" + 'const note = "星光";\n' * 500 + "```"
            )
        sections.append("\n\n".join(paragraphs_in_chapter))
    text = "\n\n".join(sections)
    book, issues, _ = compile_book(
        {"title": "长稿验收", "source": text, "images": images}
    )
    print("source", len(text), "image placements", text.count("!["), "issues", issues)
    return render(book)


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder, sync_playwright() as p:
        path = Path(folder) / "long.html"
        path.write_text(stress(), encoding="utf-8")
        b = p.chromium.launch()
        url = path.as_uri()
        bench(b, url)
        pg = b.new_page()
        pg.goto(url)
        pg.wait_for_selector("body[data-ready]")
        for w, h in [(390, 844), (1280, 720)]:
            pg.set_viewport_size({"width": w, "height": h})
            report = pg.evaluate("checkLayout()")
            print(w, report[:3])
            assert not report
        pg.evaluate("""()=>{
          const style=document.createElement('style');
          style.textContent=':root{--serif:MissingBookFont,serif}';
          document.head.append(style);
          chapters[0].blocks[2].text='夜间观测记录。'.repeat(500);
        }""")
        assert not pg.evaluate("checkLayout()")
        pg.evaluate(
            "chapters[0].blocks[2].text='中文测试🌙Latin 1234567,。'.repeat(1550)"
        )
        assert not pg.evaluate("checkLayout()")
        # Adjacent chapters must reuse their own layout, even during fast reversal.
        pg.evaluate("layout(0, null)")
        assert pg.evaluate("""()=>{
          const first=pages;
          const expected=pagesFor(1);
          go(pages.length-1);
          turn(1);
          finishTurn();
          if(chapter!==1 || pages!==expected)return false;
          turn(-1);
          finishTurn();
          if(chapter!==0 || pages!==first)return false;
          const text=pages.flat().map(p=>p.block.text.slice(p.start,p.end)).join('');
          const raw=chapters[0].blocks.map(b=>b.text).join('');
          return text===raw && pages.flat().every(p=>!/[\\uD800-\\uDBFF]$/.test(p.block.text.slice(p.start,p.end)));
        }""")
        pg.evaluate("go(0)")
        session = pg.context.new_cdp_session(pg)
        heaps = []
        for batch in range(4):
            pg.evaluate("""async()=>{
              for(let i=0;i<50;i++){
                turn(i%2?-1:1);
                await new Promise(requestAnimationFrame);
              }
              finishTurn();
            }""")
            session.send("HeapProfiler.collectGarbage")
            heaps.append(
                round(session.send("Runtime.getHeapUsage")["usedSize"] / 1048576, 2)
            )
            assert pg.locator(".turning").count() == 0
        print("200 turns heap after GC (MiB)", heaps)
        assert heaps[-1] < heaps[0] + 4, heaps
        b.close()
