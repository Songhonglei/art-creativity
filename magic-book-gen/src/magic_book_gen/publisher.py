"""Shared runtime for the self-contained reader and the local publisher."""

import base64
import html
import io
import json
import re
import zipfile
from functools import lru_cache
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
READER = ROOT / "reader"


def data_url(mime, content):
    return f"data:{mime};base64," + base64.b64encode(content).decode("ascii")


@lru_cache(maxsize=6)
def font_for(chars, filename="NotoSerifSC.ttf"):
    with TTFont(ASSETS / filename, recalcTimestamp=False) as font:
        available = font.getBestCmap()
        missing = "".join(
            c for c in chars if ord(c) not in available and not c.isspace()
        )
        options = subset.Options()
        options.layout_features = []
        options.hinting = False
        sub = subset.Subsetter(options)
        sub.populate(text=chars)
        sub.subset(font)
        font.flavor = "woff2"
        out = io.BytesIO()
        font.save(out)
        return out.getvalue(), missing


def collect_chars(book):
    text = (
        book["title"]
        + book["author"]
        + "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
    )
    for ch in book["chapters"]:
        text += ch["title"]
        for b in ch["blocks"]:
            text += b["text"]
            for row in b.get("rows", []):
                text += "".join(row)
    return "".join(sorted(set(text)))


@lru_cache(maxsize=1)
def license_data():
    source = ROOT / "project-license.json"
    if not source.exists():
        source = ROOT.parents[1] / "project-license.json"
    return source.read_bytes()


def render(book, studio=False, files=None):
    def asset(name, mime, content):
        if files is None:
            return data_url(mime, content)
        files["assets/" + name] = content
        return "./assets/" + name

    font, missing = font_for(collect_chars(book))
    url = asset("book.woff2", "font/woff2", font)
    license_text = (ASSETS / "OFL.txt").read_text(encoding="utf-8")
    css = f'/* {license_text} */\n@font-face{{font-family:BookText;src:url("{url}");font-weight:200 900;font-display:swap}}\n'
    headings = book["title"] + "".join(ch["title"] for ch in book["chapters"])
    display, _ = font_for(
        "".join(sorted(set(headings + "开卷重读"))), "MaShanZheng-Regular.ttf"
    )
    title_url = asset("title.woff2", "font/woff2", display)
    title_license = (ASSETS / "OFL-MaShanZheng.txt").read_text(encoding="utf-8")
    css += f'/* {title_license} */\n@font-face{{font-family:BookDisplay;src:url("{title_url}");font-weight:400;font-display:swap}}\n'
    theme = "dawn" if book.get("theme") == "dawn" else "forest"
    prefix = "dawn-" if theme == "dawn" else ""
    for name in ("leaf", "desk", "binding"):
        filename = name + ".webp"
        url = asset(filename, "image/webp", (ASSETS / (prefix + filename)).read_bytes())
        css += ":root{--" + name + '-texture:url("' + url + '")}\n'
    css += (READER / "book.css").read_text(encoding="utf-8")
    images = {}
    for i, (key, img) in enumerate(book["images"].items()):
        images[key] = dict(img)
        for variant in ("src", "full"):
            if variant in img and files is not None:
                header, value = img[variant].split(",", 1)
                mime = header.split(";")[0][5:]
                path = f"{i}-{variant}." + mime.split("/")[1]
                images[key][variant] = asset(path, mime, base64.b64decode(value))
    payload = dict(book, images=images, missing=missing)
    values = {
        "LICENSE": license_data().decode("utf-8").replace("<", r"\u003c"),
        "TITLE": html.escape(book["title"]),
        "THEME": theme,
        "CSS": css,
        "BOOK": json.dumps(payload, ensure_ascii=False, separators=(",", ":")).replace(
            "<", r"\u003c"
        ),
        "JS": (READER / "book.js").read_text(encoding="utf-8")
        + "\n"
        + (READER / "turn.js").read_text(encoding="utf-8"),
        "STUDIO": '<a class="make" href="/studio">制书</a>' if studio else "",
    }
    return re.sub(
        "__([A-Z]+)__",
        lambda match: values[match[1]],
        (READER / "book.html").read_text(encoding="utf-8"),
    )


def folder_files(book):
    files = {"project-license.json": license_data()}
    files["index.html"] = render(book, files=files).encode()
    return files


def package(book):
    files = folder_files(book)
    out = io.BytesIO()
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for name, data in files.items():
            archive.writestr(name, data)
    return out.getvalue()


def sample(name="story"):
    book = json.loads((ROOT / "samples" / f"{name}.json").read_text(encoding="utf-8"))
    for key, img in book["images"].items():
        img["src"] = data_url("image/webp", (ASSETS / key).read_bytes())
    return book


if __name__ == "__main__":
    dest = Path("dist")
    dest.mkdir(exist_ok=True)
    for name in ("story", "atlas", "guide"):
        (dest / f"{name}.html").write_text(render(sample(name)), encoding="utf-8")
        print(name, "已生成")
    (dest / "story.zip").write_bytes(package(sample()))
