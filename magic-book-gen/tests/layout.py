"""Validate every source block against real laid-out pages in the local browser."""

from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SIZES = [(390, 844), (768, 1024), (888, 745), (1024, 768), (1280, 720), (1440, 900)]
CHECK = """size=>{
  prefs.scroll=false;
  prefs.size=size;
  const failures=[];
  const name=document.querySelector('#bookName');
  const title=name.getBoundingClientRect();
  if(Math.abs(title.x+title.width/2-innerWidth/2)>1 || name.scrollWidth>name.clientWidth+1)
    failures.push(['title',title.x,title.width,innerWidth,name.scrollWidth]);
  let total=0;
  for (let c=0;c<chapters.length;c++){
    layout(c,null);
    const source=chapters[c].blocks.filter(b=>b.type!=='break');
    const parts=pages.flat();
    if(source.map(b=>b.text).join('')!==parts.map(p=>p.block.text.slice(p.start,p.end)).join(''))failures.push('text');
    if([...new Set(parts.map(p=>p.block.id))].join('/')!==source.map(b=>b.id).join('/'))failures.push('order');
    total+=pages.length;
    for(let i=0;i<pages.length;i+=columns){
      go(i);
      for(const area of document.querySelectorAll('#spread .content')){
        if(area.scrollHeight>area.clientHeight+1||area.scrollWidth>area.clientWidth+1){
          failures.push([c,i,area.clientWidth,area.scrollWidth,area.clientHeight,area.scrollHeight,area.innerText.slice(0,20)]);
        }
      }
    }
  }
  return {total,failures};
}"""


def run(browser, name):
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto((ROOT / "dist" / f"{name}.html").as_uri())
    page.wait_for_selector("body[data-ready]", timeout=6000)
    total = 0
    for w, h in SIZES:
        page.set_viewport_size({"width": w, "height": h})
        for size in [17, 22]:
            result = page.evaluate(CHECK, size)
            assert not result["failures"], (name, w, size, result)
            total += result["total"]
    assert not errors, errors
    if name == "story":
        page.evaluate("()=>{prefs.size=17; layout(0,null); go(2)}")
        point = page.evaluate("anchor")
        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_function("columns===1 && pageWidth<390")
        assert page.evaluate("anchor") == point
        page.reload()
        page.wait_for_selector("body[data-ready]")
        assert page.evaluate("anchor") == point
        page.click("#toc")
        page.locator(".row").last.click()
        assert page.evaluate("chapter") == 2
        page.click("#back")
        assert page.evaluate("anchor") == point
        page.click("#settings")
        page.get_by_text("连续阅读", exact=True).click()
        page.click("#dismiss")
        assert page.evaluate("prefs.scroll && columns===1")
        page.evaluate("""()=>{
          prefs.scroll=false;
          document.fonts.clear();
          chapters[0].blocks[0].text='很长的标题与英文 Paper Notes '.repeat(14);
          chapters[0].blocks[1].text='图注'.repeat(180);
          chapters[0].blocks[2].text='小路上的图书馆🌙'.repeat(280);
        }""")
        assert not page.evaluate(CHECK, 22)["failures"]
    page.close()
    return total


if __name__ == "__main__":
    with sync_playwright() as p:
        for engine in (p.chromium, p.webkit):
            browser = engine.launch()
            print(
                engine.name,
                {name: run(browser, name) for name in ("story", "atlas", "guide")},
            )
            browser.close()
