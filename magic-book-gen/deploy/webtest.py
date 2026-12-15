import sys
import time
import zipfile
from pathlib import Path

from playwright.sync_api import sync_playwright

mode = sys.argv[3]
seen = []
url = sys.argv[1].rstrip("/")
out = Path(sys.argv[2]).resolve()
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width": 1440, "height": 940})
    page.set_default_timeout(30000)
    errors = []
    page.on("console", lambda m: print(m.type, m.text[:400]))
    page.on("request", lambda r: seen.append((r.method, r.url)))

    def watch_response(r):
        if r.status >= 400:
            errors.append((r.status, r.url[:120]))

    page.on("response", watch_response)
    page.on("pageerror", lambda e: errors.append(str(e)[:150]))

    page.goto(url + "/", wait_until="domcontentloaded", timeout=80000)
    print(page.title(), page.locator("body").inner_text()[:135])
    page.frame_locator("#reader").locator(
        "body[data-theme=forest][data-ready]"
    ).wait_for()
    page.get_by_text("封面与阅读", exact=True).click()
    page.select_option("#theme", "dawn")
    page.click("#build")
    page.frame_locator("#reader").locator(
        "body[data-theme=dawn][data-ready]"
    ).wait_for()
    print("theme OK")
    if mode == "browser":
        page.select_option("#layoutMethod", "browser")
    start = time.monotonic()
    page.click("#sample")
    if mode == "cloud":
        page.wait_for_selector("#layoutChoice[open]")
        assert not any(m == "POST" for m, u in seen)
        page.click("#layoutChoice button[value=cloud]")
    try:
        page.wait_for_function(
            '!document.querySelector("#export").disabled || document.querySelector("#message").textContent.includes("未完成")',
            timeout=125000,
        )
    except Exception:
        print(page.inner_text("#message"), errors)
        raise
    print(page.inner_text("#message"), round(time.monotonic() - start, 2), "s")
    assert {"browser": "浏览器", "cloud": "云端", "local": "本机服务"}[
        mode
    ] in page.inner_text("#message")
    page.frame_locator("#reader").locator(
        "body[data-theme=dawn][data-ready]"
    ).wait_for()
    assert page.is_enabled("#export")
    page.click("#export")
    for ext in ["html", "zip"]:
        with page.expect_download(timeout=60000) as d:
            page.click("#" + ext)
        d.value.save_as(out / ("book." + ext))
    with zipfile.ZipFile(out / "book.zip") as z:
        assert {"project-license.json", "index.html", "assets/book.woff2"} <= set(
            z.namelist()
        ) and z.testzip() is None
        z.extractall(out / "zip")
    posts = [u.split("/")[-1] for m, u in seen if m == "POST"]
    assert posts == ([] if mode == "browser" else ["build", "zip"]), posts
    if mode != "browser":
        assert not any("/runtime/" in u or "/engine.js" in u for m, u in seen)
    print("Verified requests", posts)
    page.click("#cancel")
    page.goto(url + "/settings.html")
    page.wait_for_selector("#preferences:visible")
    page.select_option("#aiRoute", "server")
    assert not page.is_visible("#api_base")
    page.select_option("#theme", "dawn")
    page.click("#commit")
    page.wait_for_function(
        "document.querySelector('#message').textContent.includes('已保存')"
    )
    page.reload()
    page.wait_for_selector("#preferences:visible")
    assert page.input_value("#theme") == "dawn"
    other = browser.new_page(viewport={"width": 390, "height": 844})
    other.goto(url + "/settings.html")
    other.wait_for_selector("#preferences:visible")
    assert other.input_value("#theme") == "forest"
    other.goto(url + "/")
    other.wait_for_selector("#source")
    assert other.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
    print("settings isolation and mobile OK", errors)
    assert not errors
    browser.close()
    for engine, path in [
        (pw.chromium, out / "book.html"),
        (pw.webkit, out / "zip" / "index.html"),
    ]:
        browser = engine.launch()
        p = browser.new_page(viewport={"width": 390, "height": 844})
        p.route("http://**/*", lambda r: r.abort())
        p.route("https://**/*", lambda r: r.abort())
        p.goto(path.as_uri())
        p.wait_for_selector("body[data-ready]")
        if p.is_visible("#skip"):
            p.click("#skip")
        p.wait_for_timeout(500)
        before = p.inner_text("#position") + p.inner_text("#count")
        p.keyboard.press("ArrowRight")
        p.wait_for_timeout(1800)
        after = p.inner_text("#position") + p.inner_text("#count")
        print(engine.name, before, "->", after)
        assert before != after
        browser.close()
