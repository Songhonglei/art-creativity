"""Run the same web/ release on loopback with native Python compilation."""

from pathlib import Path

from flask import Flask, Response, abort, request, send_from_directory
from service import LOCAL_MAX, handle
from werkzeug.exceptions import HTTPException

WEB = Path(__file__).resolve().parents[1] / "dist" / "web"
app = Flask(__name__, static_folder=None)
app.config["MAX_CONTENT_LENGTH"] = LOCAL_MAX
app.json.ensure_ascii = False


@app.before_request
def same_origin():
    port = request.environ["SERVER_PORT"]
    if request.host not in (f"127.0.0.1:{port}", f"localhost:{port}"):
        abort(403)
    if request.headers.get("Origin", request.host_url[:-1]) != request.host_url[:-1]:
        abort(403)


@app.after_request
def headers(res):
    res.headers.update(
        {
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "SAMEORIGIN",
            "Referrer-Policy": "no-referrer",
            "Content-Security-Policy": "frame-ancestors 'self'; object-src 'none'; base-uri 'none'",
        }
    )
    if request.path.startswith("/api/"):
        res.headers["Cache-Control"] = "no-store"
    return res


@app.errorhandler(HTTPException)
def failure(e):
    return {"error": "工程超过 72 MiB" if e.code == 413 else "请求无效"}, e.code


@app.route("/api/<action>", methods=["GET", "POST"])
def api(action):
    code, body = handle(
        action,
        request.method,
        {k.lower(): v for k, v in request.headers},
        request.get_data(),
        cloud=False,
    )
    return Response(body, status=code, content_type="application/json; charset=utf-8")


@app.get("/")
@app.get("/<path:path>")
def static_files(path="index.html"):
    aliases = {
        "studio": "index.html",
        "settings": "settings.html",
        "favicon.ico": "press.webp",
    }
    return send_from_directory(WEB, aliases.get(path, path))


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=18732)
    app.run(host="127.0.0.1", port=parser.parse_args().port, debug=False, threaded=True)
