"""Build from checkout with no cloud credentials. Never package a whole checkout."""

import argparse
import hashlib
import json
import os
import shutil
import tarfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from urllib.request import urlopen
from zipfile import ZIP_DEFLATED, ZipFile

from magic_book_gen.publisher import font_for, render, sample
from magic_book_gen.settings import public_settings, validate

HERE = Path(__file__).resolve().parent
BASE = HERE.parent
SOURCE = BASE / "src/magic_book_gen"
UI = SOURCE / "studio"
CACHE = BASE / "build/downloads"
DIST = BASE / "dist"
GROUPS = json.loads((HERE / "dependencies.json").read_text())
DEPS = GROUPS["shared"] | GROUPS["scf"] | GROUPS["web"]
LICENSES = ("LICENSE", "NOTICE", "OUTPUT-LICENSE.md", "CREDITS.md")


def download(name):
    url, check = DEPS[name]
    algo, expected = check.split(":")
    path = CACHE / name
    if not path.exists():
        with urlopen(url, timeout=90) as response:
            data = response.read()
    else:
        data = path.read_bytes()
    if hashlib.new(algo, data).hexdigest() != expected:
        raise ValueError(
            f"Checksum mismatch for {path}. Remove the cached file and retry."
        )
    if not path.exists():
        path.write_bytes(data)


def sources():
    for file in (
        "__init__.py",
        "generate.py",
        "publisher.py",
        "manuscript.py",
        "settings.py",
    ):
        yield SOURCE / file, "magic_book_gen/" + file
    for folder, suffixes in [
        ("reader", {".html", ".js", ".css"}),
        ("assets", {".webp", ".ttf", ".txt"}),
    ]:
        for p in sorted((SOURCE / folder).iterdir()):
            if p.suffix in suffixes and p.name not in (
                "hill.webp",
                "moth.webp",
                "press.webp",
            ):
                yield p, p.relative_to(BASE / "src").as_posix()
    yield BASE / "project-license.json", "magic_book_gen/project-license.json"


def function(out):
    for p, name in sources():
        (out / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(p, out / name)
    shutil.copy(SOURCE / "assistant_api.py", out / "magic_book_gen")
    for name in ("index.py", "service.py"):
        shutil.copy(HERE / name, out)
    for name in LICENSES:
        shutil.copy(BASE / name, out)
    for name in GROUPS["shared"] | GROUPS["scf"]:
        with ZipFile(CACHE / name) as z:
            z.extractall(out)


def runtime(out):
    out.mkdir()
    with tarfile.open(CACHE / "pyodide.tgz") as source:
        for f in (
            "pyodide-lock.json",
            "pyodide.js",
            "pyodide.asm.js",
            "pyodide.asm.wasm",
            "python_stdlib.zip",
        ):
            (out / f).write_bytes(source.extractfile("package/" + f).read())
    for name in GROUPS["web"]:
        if name != "pyodide.tgz":
            shutil.copy(CACHE / name, out)
    shutil.copy(HERE / "RUNTIME.txt", out)
    with ZipFile(out / "book-v2.zip", "w", compression=ZIP_DEFLATED) as z:
        for p, name in sources():
            z.write(p, name)
        for name in GROUPS["shared"]:
            with ZipFile(CACHE / name) as wheel:
                for entry in wheel.namelist():
                    z.writestr(entry, wheel.read(entry))


def template(name):
    text = (UI / name).read_text(encoding="utf-8")
    scripts = ["defaults", "backend", "browser"]
    slots = {}
    if name == "index.html":
        slots = {"layout controls": "controls", "layout choice": "choice"}
        scripts.append("layout")
        text = text.replace('href="/settings"', 'href="./settings.html"').replace(
            '="/"', '="./forest.html"'
        )
    else:
        slots = {"model route": "route"}
        text = text.replace('href="/studio"', 'href="./"')
        text = (
            text.replace("本机服务", "制书服务")
            .replace(
                "端口由启动参数 --port 指定，修改后需重启。",
                "排版方式在制书台选择。云端排版会发送书稿和配图。",
            )
            .replace("支持 HTTPS 和本机 HTTP", "使用支持跨域的 HTTPS 接口")
        )
    for marker in [*slots, "deployment scripts"]:
        if text.count(f"<!-- {marker} -->") != 1:
            raise ValueError(f"{name}: expected a single {marker} slot")
    for marker, fragment in slots.items():
        text = text.replace(
            f"<!-- {marker} -->",
            (HERE / f"web/{fragment}.html").read_text(encoding="utf-8"),
        )
    return text.replace(
        "<!-- deployment scripts -->",
        "\n    ".join(f'<script src="./{n}.js"></script>' for n in scripts),
    )


def website(out):
    runtime(out / "runtime")
    for name in LICENSES:
        shutil.copy(BASE / name, out / (name + ".txt"))
    shutil.copy(SOURCE / "assets/press.webp", out)
    (out / "press.woff2").write_bytes(
        font_for("魔法书制书台", "MaShanZheng-Regular.ttf")[0]
    )
    for theme in ("forest", "dawn"):
        book = sample()
        book["theme"] = theme
        content = render(book, studio=True).replace('href="/studio"', 'href="./"')
        (out / (theme + ".html")).write_text(content, encoding="utf-8")
    for name in ("index.html", "settings.html"):
        (out / name).write_text(template(name), encoding="utf-8")
    for name in ("studio.js", "settings.js", "settings.css"):
        shutil.copy(UI / name, out)
    (out / "studio.css").write_bytes(
        (UI / "studio.css").read_bytes()
        + b"\n"
        + (HERE / "web/layout.css").read_bytes()
    )
    for f in ("backend.js", "browser.js", "engine.js", "layout.js"):
        shutil.copy(HERE / "web" / f, out)
    with patch.dict(os.environ, {}, clear=True):
        defaults = dict(
            public_settings(validate({})), server={"maxBytes": 72 * 1024**2}
        )
    (out / "defaults.js").write_text(
        "const studioDefaults=" + json.dumps(defaults, ensure_ascii=False) + ";\n",
        encoding="utf-8",
    )


def build(target):
    CACHE.mkdir(parents=True, exist_ok=True)
    tasks = {"web": website, "functions/magic-book-api": function}
    required = DEPS if target == "all" else GROUPS["shared"] | GROUPS[target]
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(download, required))
    for path, make in tasks.items():
        if target != "all" and target != ("web" if make == website else "scf"):
            continue
        dest = DIST / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=dest.parent) as tmp:
            stage = Path(tmp) / "new"
            stage.mkdir()
            make(stage)
            previous = Path(tmp) / "previous"
            if dest.exists():
                dest.rename(previous)
            try:
                stage.rename(dest)
            except OSError:
                if previous.exists():
                    previous.rename(dest)
                raise
        print("Built", dest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--target", choices=["web", "scf", "all"], default="all")
    build(parser.parse_args().target)
