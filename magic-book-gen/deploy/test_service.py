import base64
import io
import json
import os
import zipfile
from pathlib import Path
from unittest.mock import patch

from index import main
from server import app
from service import CLOUD_MAX, handle

from magic_book_gen.settings import TASKS


def scf(path, body, method="POST", headers=None):
    r = main(
        {
            "headers": {"content-type": "application/json", **(headers or {})},
            "httpMethod": method,
            "path": "/magic-book-gen/api/" + path,
            "body": base64.b64encode(json.dumps(body).encode()).decode(),
            "isBase64Encoded": True,
        },
        None,
    )
    return r["statusCode"], json.loads(r["body"])


with patch.dict(os.environ, {}, clear=True):
    assert scf("health", {}, "GET")[1]["mode"] == "cloud"
    assert scf("suggest", {})[0] == 503
    with patch.dict(os.environ, {"MAGIC_BOOK_ORIGIN": "https://book.invalid"}):
        assert scf("build", {}, headers={"origin": "https://book.invalid"})[0] == 400
        assert scf("build", {}, headers={"origin": "https://other.invalid"})[0] == 403
    assert scf("build", {})[0] == 400
    assert (
        scf("build", {"source": "hello"}, headers={"origin": "https://example.org"})[0]
        == 403
    )
    assert scf("build", {"source": "# a", "images": [], "cover": "x"})[0] == 400
    assert (
        handle(
            "build",
            "POST",
            {"content-type": "application/json"},
            b"a" * (CLOUD_MAX + 1),
            cloud=True,
        )[0]
        == 413
    )
    cli = app.test_client()
    assert (
        cli.get("/api/health", base_url="http://127.0.0.1:18732").json["mode"]
        == "local"
    )
    assert (
        cli.get("/api/health", base_url="http://example.com:18732").status_code == 403
    )
    image = base64.b64encode(Path("dist/web/press.webp").read_bytes()).decode()
    data = {
        "source": "# 灯塔\n\n![图](a.webp)\n\n# 归来\n\n测试",
        "theme": "dawn",
        "images": {"a.webp": {"src": "data:image/webp;base64," + image}},
    }
    for action in ("build", "zip"):
        st, out = scf(action, data)
        local = cli.post("/api/" + action, base_url="http://127.0.0.1:18732", json=data)
        assert st == local.status_code == 200, (st, local.status_code)
        if action == "build":
            assert (
                out == local.json
                and len(out["chapters"]) == 2
                and 'data-theme="dawn"' in out["html"]
            )
        else:

            def unpack(o):
                with zipfile.ZipFile(io.BytesIO(base64.b64decode(o["zip"]))) as z:
                    return {n: z.read(n) for n in z.namelist()}

            assert unpack(out) == unpack(local.json)
    with patch.dict(
        os.environ,
        {
            "MAGIC_BOOK_ACCESS_TOKEN": "t" * 32,
            "MAGIC_BOOK_API_BASE": "https://model.invalid/v1",
            "MAGIC_BOOK_MODEL": "book",
            "MAGIC_BOOK_API_KEY": "key-placeholder",
        },
    ):
        assert "key-placeholder" not in str(scf("health", {}, "GET"))
        assert scf("test-model", {})[0] == 403
        with patch("service.complete", return_value="ok") as mock:
            st, res = scf(
                "suggest",
                {
                    "api_base": "https://ignored.invalid",
                    "task": next(iter(TASKS)),
                    "chapter": "一段",
                    "generation": {"max_tokens": 6000},
                },
                headers={"x-book-access": "t" * 32},
            )
            assert (
                st == 200
                and res == {"draft": "ok"}
                and mock.call_args.args[0]["api_base"] == "https://model.invalid/v1"
                and mock.call_args.args[0]["generation"]["max_tokens"] == 4096
            )
print(
    "PASS local + event, WebP, chapter/HTML/ZIP parity, origin, size, mock AI and access control"
)
