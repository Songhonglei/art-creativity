"""Studio model contract, reader annotations and offline interactive inserts."""

import json
import os
import tempfile
import threading
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright
from publish import download, wait_build

from magic_book_gen import settings
from magic_book_gen.serve import LocalHandler

delayed = threading.Event()
sent = []


class Provider(BaseHTTPRequestHandler):
    mode = "complete"

    def do_POST(self):
        assert self.path == "/v1/chat/completions"
        req = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        sent.append(req["messages"][1]["content"])
        if self.mode == "delay":
            delayed.wait(4)
        if self.mode == "error":
            return self.send_error(500)
        self.send_response(200)
        self.end_headers()
        self.wfile.write(
            json.dumps(
                {"choices": [{"message": {"content": "这是一段供核对的导语。"}}]}
            ).encode()
        )


@contextmanager
def endpoint(handler):
    service = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=service.serve_forever, daemon=True).start()
    try:
        yield "http://127.0.0.1:" + str(service.server_port)
    finally:
        service.shutdown()
        service.server_close()


def suggestions(page, url):
    page.goto(url + "/studio")
    page.click("#sample")
    wait_build(page)
    page.click("#assistant summary")
    before = page.input_value("#source")
    page.click("#ask")
    page.wait_for_selector("#apply")
    assert page.input_value("#source") == before
    assert "潮水" in sent[0] and "塔顶" not in sent[0]
    page.click("#apply")
    wait_build(page)
    assert "供核对" in page.input_value("#source")
    page.click("#undo")
    wait_build(page)
    assert page.input_value("#source") == before
    Provider.mode = "error"
    page.click("#ask")
    page.wait_for_function(
        "document.querySelector('#aiStatus').textContent.includes('未返回完整建议')"
    )
    assert page.input_value("#source") == before
    Provider.mode = "delay"
    page.click("#ask")
    page.click("#stop")
    page.wait_for_function(
        "document.querySelector('#aiStatus').textContent.includes('已停止')"
    )
    delayed.set()
    assert page.input_value("#source") == before
    print("chapter scope, preview, apply, undo, model failure and stop OK")


def notes(page, url, folder):
    page.goto(url + "/studio")
    page.fill("#title", "夜航的星盘")
    page.fill(
        "#source", "# 试阅\n\n雾山山顶有一盏灯。这里有第二个句子。\n\n> 夜风微凉。\n\n"
    )
    page.click("#inserts summary")
    page.click("#authorNote")
    page.click("#star")
    page.get_by_text("封面与阅读", exact=True).click()
    page.select_option("#theme", "dawn")
    page.check("#intro")
    page.click("#build")
    wait_build(page)
    page.click("#export")
    download(page, "#html", folder / "notes.html")
    page.goto((folder / "notes.html").as_uri())
    page.wait_for_selector("body[data-ready]")
    assert (
        page.is_visible("#cover")
        and page.evaluate("document.body.dataset.theme") == "dawn"
    )
    page.click("#skip")
    page.locator(".insert button").last.click()
    assert page.is_visible(".astrolabe")
    page.click("#dismiss")
    page.evaluate("""()=>{
      const p=document.querySelector('#spread .content p').firstChild;
      const r=document.createRange();
      r.setStart(p,0);r.setEnd(p,4);
      getSelection().removeAllRanges();getSelection().addRange(r);
    }""")
    page.click("#annotate")
    page.fill(".noteBody", "想重读这段")
    page.click(".saveNote")
    assert page.locator("mark").inner_text() == "雾山山顶"
    page.set_viewport_size({"width": 390, "height": 844})
    page.wait_for_function("columns===1 && pageWidth<390")
    page.reload()
    page.wait_for_selector("mark")
    page.click("#notes")
    assert "作者批注" in page.inner_text("#tools") and "想重读" in page.inner_text(
        "#tools"
    )
    download(page, ".noteBar button:last-of-type", folder / "notes.json")
    page.get_by_text("删除", exact=True).click()
    assert page.locator("mark").count() == 0
    page.set_input_files(".noteBar input", folder / "notes.json")
    page.wait_for_selector("mark")
    print("theme, cover, star, author note, selection, resize, persist, restore OK")


if __name__ == "__main__":
    with (
        tempfile.TemporaryDirectory() as profile,
        endpoint(Provider) as model,
        endpoint(LocalHandler) as url,
        sync_playwright() as p,
    ):
        settings.PATH = Path(profile)/"settings.json"
        os.environ.update(
            MAGIC_BOOK_API_BASE=model + "/v1",
            MAGIC_BOOK_MODEL="local-fixture",
            MAGIC_BOOK_API_KEY="",
        )
        for engine in [p.chromium, p.webkit]:
            b = engine.launch()
            pg = b.new_page()
            pg.set_default_timeout(5500)
            errors = []
            pg.on("pageerror", lambda err, errors=errors: errors.append(str(err)))
            if engine == p.chromium:
                suggestions(pg, url)
            with tempfile.TemporaryDirectory() as folder:
                notes(pg, url, Path(folder))
            assert not errors, errors
            pg.close()
            b.close()
