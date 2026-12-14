import base64
import json
import os
import tempfile
import threading
import zipfile
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
URL = os.getenv("BOOK_STUDIO_URL", "http://127.0.0.1:8731") + "/studio"
SAMPLE = """# 海上的信

一盏 **石灯** 与 [灯塔](https://example.org/)。月光照着海岸。

![山顶的光](hill.webp)

|编号|时间|
|---|---|
|1|12:00|

```js
const message = "</script><script>window.pwned = 1</script>";
```

# 归船

- 回程
- 靠岸
"""


def wait_build(page):
    page.wait_for_function("!busy && !!result", timeout=15000)


def download(page, selector, dest):
    with page.expect_download(timeout=12000) as dl:
        page.click(selector)
    dl.value.save_as(dest)


def check_theme(frame, theme):
    """A theme flag alone cannot prove that the cover and actual paper changed."""
    frame.locator(f'body[data-ready][data-theme="{theme}"]').wait_for(timeout=6000)
    prefix = "dawn-" if theme == "dawn" else ""
    for texture, selector, pseudo in [
        ("binding", "#cover", None),
        ("desk", "body", None),
        ("leaf", ".sheet", "::before"),
    ]:
        current = frame.locator(selector).first.evaluate(
            "(el,pseudo)=>getComputedStyle(el,pseudo).backgroundImage", pseudo
        )
        content = (
            ROOT / "src/magic_book_gen/assets" / f"{prefix}{texture}.webp"
        ).read_bytes()
        if base64.b64encode(content).decode() not in current:
            raise AssertionError(f"{theme} did not use {texture} texture")


def verify(page, url):
    page.goto(url)
    page.wait_for_selector("body[data-ready]", timeout=6000)
    assert not page.evaluate("window.pwned")
    assert page.title() == "灯塔 <&> 夜航"
    if url.startswith("file:"):
        check_theme(page, "dawn")
    else:
        assert page.locator("body").get_attribute("data-theme") == "dawn"
    assert page.is_visible("#cover")
    assert page.evaluate("document.fonts.check('32px BookDisplay')")
    page.click("#skip")
    assert page.evaluate("chapters[0].title") == "归船"
    page.evaluate("layout(1,null)")
    page.wait_for_function("document.querySelector('.figure img')?.naturalWidth>0")
    assert page.evaluate("document.fonts.check('17px BookText')")
    assert page.locator("strong").last.inner_text() == "石灯"
    assert page.evaluate(
        "chapters[1].blocks.some(x=>x.type==='table') && chapters[1].blocks.some(x=>x.type==='pre')"
    )
    assert not page.locator(".make").count()


def exercise(browser, folder):
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto(URL)
    page.get_by_text("封面与阅读", exact=True).click()
    preview = page.frame_locator("#reader")
    check_theme(preview, "forest")
    page.select_option("#theme", "dawn")
    page.click("#build")
    check_theme(preview, "dawn")
    assert page.is_disabled("#export") and not page.input_value("#source")
    page.click("#sample")
    wait_build(page)
    check_theme(preview, "dawn")
    assert page.input_value("#theme") == "dawn"
    page.select_option("#theme", "forest")
    wait_build(page)
    check_theme(preview, "forest")
    # The final selection must win even while a previous layout is in progress.
    page.evaluate("""()=>{
      const field=document.querySelector('#theme');
      for(const value of ['dawn','forest','dawn']){
        field.value=value;
        field.dispatchEvent(new Event('change'));
      }
    }""")
    wait_build(page)
    check_theme(preview, "dawn")
    page.set_input_files(
        "#document",
        {"name": "book.md", "mimeType": "text/markdown", "buffer": SAMPLE.encode()},
    )
    page.wait_for_selector("#checks button")
    assert page.is_disabled("#export") and "缺少图片" in page.inner_text("#checks")
    page.set_input_files("#photos", ROOT / "src/magic_book_gen/assets/hill.webp")
    page.wait_for_selector(".asset")
    page.fill("#title", "灯塔 <&> 夜航")
    page.click("#build")
    wait_build(page)
    assert page.is_enabled("#export"), page.inner_text("#checks")
    check_theme(preview, "dawn")
    page.click("#structure summary")
    page.get_by_text("下移", exact=True).first.click()
    wait_build(page)
    assert page.input_value("#source").startswith("# 归船")
    page.click("#narrow")
    assert page.locator("#reader").get_attribute("width") == "390"
    download(page, "#save", folder / "draft.json")
    assert json.loads((folder / "draft.json").read_text(encoding="utf-8"))["images"][
        "hill.webp"
    ]["src"]
    page.reload()
    page.set_input_files("#project", folder / "draft.json")
    wait_build(page)
    check_theme(preview, "dawn")
    assert page.input_value("#theme") == "dawn"
    page.click("#export")
    download(page, "#html", folder / "book.html")
    download(page, "#zip", folder / "book.zip")
    with zipfile.ZipFile(folder / "book.zip") as z:
        assert "index.html" in z.namelist() and "assets/book.woff2" in z.namelist()
        assert {
            "assets/binding.webp",
            "assets/leaf.webp",
            "assets/title.woff2",
        }.issubset(z.namelist())
        for asset in ("binding", "leaf", "desk"):
            assert (
                z.read(f"assets/{asset}.webp")
                == (
                    ROOT / "src/magic_book_gen/assets" / f"dawn-{asset}.webp"
                ).read_bytes()
            )
        z.extractall(folder / "subdir")
    page.click("#cancel")
    page.set_input_files(
        "#document",
        {"name": "plain.txt", "mimeType": "text/plain", "buffer": b"# plain *text*"},
    )
    page.wait_for_function(
        "!busy && result && document.querySelector('#format').value==='txt'"
    )
    preview = page.locator("#reader").content_frame
    assert preview.locator("#cover").is_visible()
    preview.locator("#skip").click()
    assert preview.locator(".content p").inner_text() == "# plain *text*"
    seen = []
    page.on(
        "request",
        lambda req: (
            seen.append(req.url) if req.url.startswith(("http:", "https:")) else None
        ),
    )
    # WebKit's offline emulation also blocks file: navigation. Reject all web requests explicitly.
    page.route("http://**/*", lambda route: route.abort())
    page.route("https://**/*", lambda route: route.abort())
    verify(page, (folder / "book.html").as_uri())
    assert not seen, seen
    page.unroute("http://**/*")
    page.unroute("https://**/*")
    server = ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(folder))
    )
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        verify(page, f"http://127.0.0.1:{server.server_port}/subdir/")
    finally:
        server.shutdown()
        server.server_close()
    assert not errors, errors
    print(
        "OK ZIP",
        (folder / "book.zip").stat().st_size,
        "HTML",
        (folder / "book.html").stat().st_size,
    )
    page.close()


if __name__ == "__main__":
    with sync_playwright() as p:
        for engine in (p.chromium, p.webkit):
            with tempfile.TemporaryDirectory() as d:
                b = engine.launch()
                exercise(b, Path(d))
                b.close()
