"""Local fan demo. Form data stays in this process and is discarded on restart."""

from collections import deque
from datetime import date
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import secrets
from threading import Lock
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
PAGES = {"index.html", "about.html", "contact.html", "privacy.html", "terms.html"}
ASSET_DIRS = {"assets", "css", "js"}
reviews = deque(maxlen=100)
reservations = deque(maxlen=200)
store_lock = Lock()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def serve_static(self, method):
        path = Path(self.translate_path(self.path)).resolve()
        if path == ROOT:
            self.path = "/index.html"
        elif path.is_relative_to(ROOT):
            relative = path.relative_to(ROOT)
            if not path.is_file() or not (relative.as_posix() in PAGES or relative.parts[0] in ASSET_DIRS):
                return self.send_error(404)
        else:
            return self.send_error(404)
        return method()

    def do_GET(self):
        if urlsplit(self.path).path == "/api/reviews":
            with store_lock:
                rows = list(reviews)
            return self.send_json(200, rows)
        return self.serve_static(super().do_GET)

    def do_HEAD(self):
        return self.serve_static(super().do_HEAD)

    def do_POST(self):
        path = urlsplit(self.path).path
        routes = {
            "/api/reviews": self.post_review,
            "/api/reserve": self.reserve,
            "/api/retrieve_code": self.retrieve,
            "/api/subscribe": self.subscribe,
        }
        if path not in routes:
            return self.send_error(404)
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 16_384 or self.headers.get_content_type() != "application/json":
                raise ValueError("请提交有效的 JSON 请求")
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError("请提交有效的表单")
            status, response = routes[path](data)
        except (ValueError, TypeError, UnicodeError) as error:
            message = str(error) if not isinstance(error, (json.JSONDecodeError, UnicodeError)) else "表单格式无效"
            status, response = 400, {"status": "error", "message": message}
        return self.send_json(status, response)

    def post_review(self, data):
        name = self.field(data, "name", 50) or "匿名用户"
        content = self.field(data, "content", 1000)
        if not content:
            raise ValueError("请输入评论")
        with store_lock:
            reviews.appendleft({"name": name, "content": content, "date": date.today().isoformat()})
        return 200, {"status": "success", "message": "演示评论发布成功"}

    def reserve(self, data):
        name = self.field(data, "name", 80)
        email, phone = self.contact(data)
        date_text = self.field(data, "date", 10)
        tickets = self.field(data, "tickets", 2)
        if not name or not tickets.isdecimal() or not 1 <= int(tickets) <= 10:
            raise ValueError("请填写姓名并选择有效的票数")
        try:
            if date.fromisoformat(date_text) < date.today():
                raise ValueError
        except ValueError:
            raise ValueError("请选择今天或之后的日期") from None
        code = f"{secrets.randbelow(100_000_000):08d}"
        with store_lock:
            reservations.appendleft({"email": email, "phone": phone, "code": code})
        return 200, {"status": "success", "message": "演示预约成功", "code": code}

    def retrieve(self, data):
        email, phone = self.contact(data)
        with store_lock:
            match = next((row for row in reservations if (row["email"], row["phone"]) == (email, phone)), None)
        if not match:
            return 404, {"status": "error", "message": "本次演示中找不到该预约"}
        return 200, {"status": "success", "message": f'演示预约码：{match["code"]}'}

    def subscribe(self, data):
        self.email(data)
        return 200, {"status": "success", "message": "演示订阅提交成功"}

    @staticmethod
    def field(data, key, maximum):
        value = data.get(key, "")
        if not isinstance(value, str) or len(value) > maximum:
            raise ValueError(f"字段 {key} 的格式无效")
        return value.strip()

    def email(self, data):
        email = self.field(data, "email", 254).casefold()
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
            raise ValueError("请输入有效的邮箱")
        return email

    def contact(self, data):
        phone = self.field(data, "phone", 11)
        if not re.fullmatch(r"[0-9]{11}", phone):
            raise ValueError("请输入 11 位手机号")
        return self.email(data), phone

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "8000"))
    with ThreadingHTTPServer((host, port), Handler) as httpd:
        print(f"演示站 http://{host}:{port}", flush=True)
        httpd.serve_forever()
