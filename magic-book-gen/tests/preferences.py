"""Settings use a separate home and an in-process provider for this test."""

import json
import os
import tempfile
from http.server import BaseHTTPRequestHandler
from pathlib import Path
from unittest.mock import patch

from interactive import endpoint
from playwright.sync_api import sync_playwright
from publish import download, wait_build

from magic_book_gen import settings
from magic_book_gen.serve import LocalHandler

calls = []


class Gateway(BaseHTTPRequestHandler):
    def do_POST(self):
        payload = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        calls.append(payload)
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b'{"choices":[{"message":{"content":"OK"}}]}')


def exercise(browser, base, folder):
    context = browser.new_context()
    studio = context.new_page()
    errors = []
    studio.on("pageerror", lambda exc: errors.append(str(exc)))
    studio.goto(base + "/studio")
    studio.click("#sample")
    wait_build(studio)
    before = studio.input_value("#source")
    with context.expect_page() as opened:
        studio.click("#preferencesLink")
    page = opened.value
    page.set_default_timeout(6500)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.wait_for_selector("#preferences")
    assert page.input_value("#model") == "fixture-chat"
    original = page.request.get(base + "/api/settings").json()
    page.fill("#temperature", "0.45")
    page.fill("#top_p", "0.8")
    page.fill("#max_tokens", "610")
    page.fill("#timeout", "32")
    page.click("#test")
    page.wait_for_function(
        "document.querySelector('#testStatus').textContent.includes('测试通过')"
    )
    assert calls[-1]["messages"][1]["content"] == "请回复 OK"
    assert (
        calls[-1]["temperature"] == 0.45
        and calls[-1]["top_p"] == 0.8
        and calls[-1]["max_tokens"] == 610
    )
    assert "generation" not in json.loads(settings.PATH.read_text(encoding="utf-8"))
    page.locator("#promptFields summary").first.click()
    page.fill("#prompt-撰写导语", "请按早报语气写导语。")
    page.select_option("#theme", "dawn")
    page.uncheck("#intro")
    page.select_option("#size", "19")
    page.fill("#lineHeight", "1.8")
    page.fill("#turnMs", "1450")
    page.fill("#previewSide", "840")
    page.fill("#zoomSide", "720")
    page.click("#commit")
    assert page.locator("#zoomSide").evaluate("e=>!e.validity.valid")
    page.fill("#zoomSide", "1800")
    page.click("#commit")
    page.wait_for_function(
        "document.querySelector('#message').textContent.startsWith('已保存')"
    )
    studio.wait_for_function("imageSettings.previewSide===840")
    assert (
        studio.input_value("#source") == before
        and studio.input_value("#theme") == "forest"
    )
    assert page.request.post(base + "/api/settings", data=original).status == 400
    page.reload()
    page.wait_for_selector("#preferences")
    assert (
        page.input_value("#temperature") == "0.45"
        and page.input_value("#turnMs") == "1450"
    )
    studio.click("#assistant summary")
    studio.click("#ask")
    studio.wait_for_selector("#suggestion")
    assert "早报语气" in calls[-1]["messages"][0]["content"]
    assert calls[-1]["max_tokens"] == 610
    studio.get_by_text("封面与阅读", exact=True).click()
    studio.click("#applyDefaults")
    wait_build(studio)
    assert studio.input_value("#theme") == "dawn"
    frame = studio.frame_locator("#reader")
    assert not frame.locator("#cover").is_visible()
    assert (
        frame.locator("#spread .content").first.evaluate(
            "el=>getComputedStyle(el).fontSize"
        )
        == "19px"
    )
    download(studio, "#save", folder / "project.json")
    data = json.loads((folder / "project.json").read_text(encoding="utf-8"))
    assert data["reading"]["turnMs"] == 1450 and data["reading"]["lineHeight"] == 1.8
    studio.click("#export")
    download(studio, "#html", folder / "book.html")
    for path in [folder / "book.html", folder / "project.json"]:
        raw = path.read_text(encoding="utf-8")
        assert not any(
            k in raw for k in ["fixture-chat", "早报语气", "api_base", "max_tokens"]
        )
    studio.goto((folder / "book.html").as_uri())
    studio.wait_for_selector("body[data-ready]")
    assert studio.evaluate("reading.turnMs===1450 && prefs.size===19 && cover.hidden")
    studio.goto(base + "/studio")
    studio.wait_for_function("document.querySelector('#theme').value==='dawn'")
    assert not studio.is_checked("#intro")
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    with (
        tempfile.TemporaryDirectory() as temp,
        patch.dict(os.environ, {}, clear=False),
        endpoint(Gateway) as api,
        endpoint(LocalHandler) as base,
        sync_playwright() as p,
    ):
        for key in ("MAGIC_BOOK_API_BASE", "MAGIC_BOOK_API_KEY", "MAGIC_BOOK_MODEL"):
            os.environ.pop(key, None)
        folder = Path(temp)
        settings.PATH = folder / "model.json"
        for engine in (p.chromium, p.webkit):
            settings.PATH.write_text(
                json.dumps({"api_base": api + "/v1", "model": "fixture-chat"}),
                encoding="utf-8",
            )
            b = engine.launch()
            exercise(b, base, folder)
            print(
                engine.name,
                "save, overrides, test, prompt, editor and export OK",
                flush=True,
            )
            b.close()
