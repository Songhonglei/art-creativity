"""Local-only studio. Run with python3 serve.py."""

import json
from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

from .assistant_api import config, list_models, suggest, test_model
from .manuscript import compile_book
from .publisher import ASSETS, ROOT, font_for, package, render, sample
from .settings import current, public_settings, save_settings

MAX_BYTES = 72 * 1024 * 1024


@lru_cache(maxsize=6)
def demo(name, theme):
    book = sample(name)
    book["theme"] = theme
    return render(book, studio=True).encode()


class LocalHandler(BaseHTTPRequestHandler):
    def send_data(self, data, mime="application/json; charset=utf-8", status=200):
        if not isinstance(data, bytes):
            data = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def local_request(self):
        port = self.server.server_port
        host = self.headers.get("Host")
        return (
            host in (f"localhost:{port}", f"127.0.0.1:{port}")
            and self.headers.get("Origin", f"http://{host}") == f"http://{host}"
        )

    def do_GET(self):
        if not self.local_request():
            return self.send_error(403)
        url = urlsplit(self.path)
        path = url.path
        if path in ("/api/settings", "/api/models"):
            try:
                if path == "/api/models":
                    return self.send_data({"models": list_models()})
                data = public_settings(current())
                data["server"] = {
                    "port": self.server.server_port,
                    "maxBytes": MAX_BYTES,
                }
                return self.send_data(data)
            except (ValueError, TypeError) as exc:
                return self.send_data({"error": str(exc)}, status=400)
        if path == "/api/model":
            return self.send_data(config())
        samples = {"/": "story", "/atlas": "atlas", "/guide": "guide"}
        if path in samples:
            theme = "dawn" if parse_qs(url.query).get("theme") == ["dawn"] else "forest"
            return self.send_data(
                demo(samples[path], theme), "text/html; charset=utf-8"
            )
        resources = {
            "/settings": ("settings.html", "text/html"),
            "/settings.css": ("settings.css", "text/css"),
            "/settings.js": ("settings.js", "text/javascript"),
            "/studio": ("index.html", "text/html"),
            "/studio.css": ("studio.css", "text/css"),
            "/studio.js": ("studio.js", "text/javascript"),
        }
        if path in resources:
            name, mime = resources[path]
            return self.send_data(
                (ROOT / "studio" / name).read_bytes(), mime + "; charset=utf-8"
            )
        if path in ("/press.webp", "/favicon.ico"):
            return self.send_data((ASSETS / "press.webp").read_bytes(), "image/webp")
        if path == "/press.woff2":
            face, _ = font_for("魔法书制书台", "MaShanZheng-Regular.ttf")
            return self.send_data(face, "font/woff2")
        self.send_error(404)

    def do_POST(self):
        if (
            not self.local_request()
            or self.headers.get_content_type() != "application/json"
        ):
            return self.send_error(403)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= MAX_BYTES:
                raise ValueError("书稿和配图合计请控制在 72 MB 以内")
            data = json.loads(self.rfile.read(size))
            if self.path == "/api/settings":
                return self.send_data(save_settings(data))
            if self.path == "/api/test-model":
                return self.send_data(test_model(data.get("values", {})))
            if self.path == "/api/models":
                return self.send_data({"models": list_models(data["values"])})
            if self.path == "/api/suggest":
                return self.send_data(suggest(data))
            if self.path not in ("/api/build", "/api/zip"):
                return self.send_error(404)
            book, issues, ranges = compile_book(data)
            if self.path == "/api/zip":
                if any(x["error"] for x in issues):
                    raise ValueError("请先补全缺少的图片")
                return self.send_data(package(book), "application/zip")
            return self.send_data(
                {
                    "html": render(book),
                    "issues": issues,
                    "sections": ranges,
                    "chapters": [
                        {"title": ch["title"], "sourceIndex": ch["sourceIndex"]}
                        for ch in book["chapters"]
                    ],
                }
            )
        except (ValueError, KeyError, TypeError, AttributeError, IndexError) as exc:
            self.send_data(
                {
                    "error": str(exc)
                    if isinstance(exc, ValueError)
                    else "工程数据异常，请检查源稿和配图"
                },
                status=400,
            )
        except (OSError, RuntimeError, OverflowError):
            self.send_data(
                {"error": "生成中断，源稿已保留。请检查图片和字体后重试。"}, status=500
            )


def serve(port=8731):
    with ThreadingHTTPServer(("127.0.0.1", port), LocalHandler) as server:
        print(f"http://127.0.0.1:{server.server_port}/studio", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
