"""Use isolated same-origin browser routes to simulate an unavailable cloud service."""

import os
from mimetypes import guess_type
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlsplit

from index import main
from playwright.sync_api import sync_playwright

url = "https://book.invalid/magic-book-gen/"
requests = []
resources = []
fail = False


def intercept(r):
    if not r.request.url.startswith(url):
        r.abort()
        return
    path = urlsplit(r.request.url).path.removeprefix("/magic-book-gen/")
    resources.append(path)
    if path.startswith("api/"):
        requests.append(path)
        if fail:
            r.fulfill(status=503, json={"error": "unavailable"})
            return
        event = {
            "httpMethod": r.request.method,
            "path": path,
            "body": r.request.post_data,
            "headers": r.request.headers,
        }
        with patch.dict(
            os.environ, {"MAGIC_BOOK_ORIGIN": "https://book.invalid"}, clear=True
        ):
            response = main(event, None)
        r.fulfill(
            status=response["statusCode"],
            headers=response["headers"],
            body=response["body"],
        )
        return
    file = Path("dist/web") / (path or "index.html")
    if not file.is_file():
        r.abort()
        return
    r.fulfill(path=file, content_type=guess_type(file)[0] or "application/octet-stream")


with sync_playwright() as pw:
    b = pw.chromium.launch()
    p = b.new_page(viewport={"width": 390, "height": 844})
    p.set_default_timeout(20000)
    p.route("**/*", intercept)
    p.goto(url)
    p.click("#sample")
    p.wait_for_selector("#layoutChoice[open]")
    assert not requests
    p.click("#layoutChoice button[value=cancel]")
    assert not requests and "灯塔" in p.input_value("#source")
    p.click("#build")
    p.click("#layoutChoice button[value=cloud]")
    p.wait_for_function('!document.querySelector("#export").disabled')
    assert requests == ["api/build"] and "云端" in p.inner_text("#message")
    assert not any(path.startswith("runtime/") for path in resources)
    requests.clear()
    fail = True
    p.click("#build")
    p.wait_for_function('!document.querySelector("#export").disabled')
    assert requests == ["api/build"] and "切换至浏览器" in p.inner_text("#message")
    requests.clear()
    p.evaluate(
        """async()=>{const data=project();data.images.extra={src:'x'.repeat(1600000)};const r=await request('build',data);if(!r.html)throw Error('missing output')}"""
    )
    assert not requests
    p.select_option("#layoutMethod", "browser")
    p.click("#build")
    p.wait_for_function('!document.querySelector("#export").disabled')
    assert not requests
    print(
        "PASS mobile cancel, SCF success, cloud error to browser, oversize bypass, private mode"
    )
    b.close()
