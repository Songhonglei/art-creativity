"""End-to-end UI + local Python adapter + disposable model stub. No external AI calls."""

import json
import os
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

from playwright.sync_api import sync_playwright
from server import app
from werkzeug.serving import make_server

received = []


class Stub(BaseHTTPRequestHandler):
    def do_POST(self):
        received.append(
            (
                self.path,
                json.loads(self.rfile.read(int(self.headers["Content-Length"]))),
                self.headers.get("Authorization"),
            )
        )
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(
            json.dumps({"choices": [{"message": {"content": "模拟建议稿"}}]}).encode()
        )


mock = HTTPServer(("127.0.0.1", 0), Stub)
os.environ.update(
    MAGIC_BOOK_API_BASE=f"http://127.0.0.1:{mock.server_port}/v1",
    MAGIC_BOOK_API_KEY="placeholder-test-only",
    MAGIC_BOOK_MODEL="stub",
)
srv = make_server("127.0.0.1", 0, app, threaded=True)
for service in (mock, srv):
    threading.Thread(target=service.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_port}/"
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    p = browser.new_page(viewport={"width": 1440, "height": 1080})
    p.set_default_timeout(13000)
    p.goto(url + "settings.html")
    p.select_option("#aiRoute", "server")
    p.check("#enabled")
    p.click("#test")
    p.wait_for_function(
        "document.querySelector('#testStatus').textContent.includes('通过')"
    )
    p.click("#commit")
    p.wait_for_function(
        "document.querySelector('#message').textContent.includes('已保存')"
    )
    assert "placeholder-test-only" not in p.evaluate("JSON.stringify(localStorage)")
    p.goto(url)
    p.click("#sample")
    p.wait_for_function("!document.querySelector('#export').disabled")
    p.get_by_text("AI 加工", exact=True).click()
    p.click("#ask")
    p.wait_for_function("document.querySelector('#proposal').value==='模拟建议稿'")
    assert len(received) == 2
    path, request, auth = received[1]
    assert path == "/v1/chat/completions" and auth == "Bearer placeholder-test-only"
    assert "潮水留下的信" in request["messages"][1][
        "content"
    ] and "塔顶的风" not in str(request)
    assert "模拟建议稿" not in p.input_value("#source")
    browser.close()
print(
    "PASS AI test connection, model adapter, single selected chapter, original retained"
)
