"""Compile text into a closed set of reader blocks. All author text stays data."""

import base64
import hashlib
import io
import itertools
import re
from pathlib import PurePosixPath
from urllib.parse import unquote

from markdown_it import MarkdownIt
from PIL import Image, UnidentifiedImageError

from .publisher import collect_chars, font_for
from .settings import READING, fields


def identifier(text):
    return hashlib.sha256(text.encode()).hexdigest()[:16]


def chapter_ranges(text, plain=False):
    tokens = [] if plain else MarkdownIt().parse(text)
    starts = [t.map[0] for t in tokens if t.type == "heading_open" and t.tag == "h1"]
    if not starts or starts[0] != 0:
        starts.insert(0, 0)
    lines = text.splitlines(keepends=True)
    starts.append(len(lines))
    return [
        "".join(lines[a:b])
        for a, b in itertools.pairwise(starts)
        if "".join(lines[a:b]).strip()
    ]


def image_meta(record):
    result = {}
    for variant in ("src", "full"):
        if variant not in record:
            continue
        raw = record[variant]
        if not isinstance(raw, str) or not re.match(
            r"^data:image/(png|jpeg|webp|gif);base64,", raw
        ):
            raise ValueError("图片格式有误，请使用 PNG、JPEG、WebP 或 GIF")
        try:
            data = base64.b64decode(raw.split(",", 1)[1], validate=True)
            with Image.open(io.BytesIO(data)) as image:
                if image.format not in ("PNG", "JPEG", "WEBP", "GIF"):
                    raise ValueError("图片格式有误")
                if image.width * image.height > 40_000_000:
                    raise ValueError("图片过大，请缩小后导入")
                if variant == "src":
                    result.update(w=image.width, h=image.height)
                image.verify()
        except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
            raise ValueError("图片无法解码，请重新选择") from exc
        result[variant] = raw
    if "src" not in result:
        raise ValueError("缺少图片数据")
    return result


def inline_blocks(tokens, prefix, kind, image):
    text, styles, opened = prefix, [], []
    tags = {"em": "em", "strong": "strong", "link": "a"}
    for t in tokens:
        # CommonMark leaves file: image references as plain text. Report them
        # instead of quietly printing the reference in a finished book.
        if t.type == "text" and re.search(r"!\[[^\]]*\]\(\s*<?file:", t.content, re.IGNORECASE):
            raise ValueError("Use relative paths for local images instead of file: URLs")
        if t.type == "image":
            if text.strip():
                yield {"type": kind, "text": text, "styles": styles}
            text, styles, opened = "", [], []
            yield image(t.attrGet("src") or "", t.content)
        elif t.type in ("softbreak", "hardbreak"):
            text += "\n"
        elif t.type == "code_inline":
            styles.append(
                {"tag": "code", "from": len(text), "to": len(text) + len(t.content)}
            )
            text += t.content
        elif t.type.endswith("_open") and t.type[:-5] in tags:
            span = {"tag": tags[t.type[:-5]], "from": len(text)}
            if span["tag"] == "a":
                span["href"] = t.attrGet("href") or ""
            opened.append(span)
        elif t.type.endswith("_close") and opened:
            span = opened.pop()
            span["to"] = len(text)
            if span["tag"] != "a" or re.match(
                "^(https?://|mailto:)", span["href"], re.IGNORECASE
            ):
                styles.append(span)
        else:
            text += t.content
    if text:
        # Markdown offsets are Unicode characters; the browser indexes UTF-16 units.
        for span in styles:
            for edge in ("from", "to"):
                span[edge] = len(text[: span[edge]].encode("utf-16-le")) // 2
        yield {"type": kind, "text": text, "styles": styles}


def blocks_for(source, plain, image):
    if plain:
        for p in re.split(r"\n[ \t]*\n", source.strip("\n")):
            if p.strip():
                yield {"type": "p", "text": p}
        return
    tokens = MarkdownIt("commonmark", {"html": False}).enable("table").parse(source)
    quoting = 0
    lists = []
    prefix = ""
    table = None
    for i, t in enumerate(tokens):
        kind = t.type
        if kind == "blockquote_open":
            quoting += 1
        elif kind == "blockquote_close":
            quoting -= 1
        elif kind in ("bullet_list_open", "ordered_list_open"):
            lists.append(
                int(t.attrGet("start") or 1) if kind == "ordered_list_open" else None
            )
        elif kind in ("bullet_list_close", "ordered_list_close"):
            lists.pop()
        elif kind == "list_item_open":
            prefix = "  " * (len(lists) - 1) + (
                "• " if lists[-1] is None else str(lists[-1]) + ". "
            )
            if lists[-1] is not None:
                lists[-1] += 1
        elif kind == "table_open":
            table = []
        elif kind == "tr_open":
            table.append([])
        elif kind == "table_close":
            yield {"type": "table", "text": "", "rows": table}
            table = None
        elif kind == "inline":
            if table is not None:
                table[-1].append(t.content)
                continue
            previous = tokens[i - 1]
            block_type = "blockquote" if quoting else "p"
            if previous.type == "heading_open":
                block_type = "h1" if previous.tag == "h1" else "h2"
            yield from inline_blocks(t.children or [], prefix, block_type, image)
            prefix = ""
        elif kind in ("code_block", "fence"):
            if (
                kind == "fence"
                and t.info.strip() in ("book-note", "book-star")
                and t.content.strip()
            ):
                yield {
                    "type": "aside" if t.info.strip() == "book-note" else "star",
                    "text": t.content.strip(),
                }
            else:
                yield {"type": "pre", "text": t.content}
        elif kind == "hr":
            yield {"type": "break", "text": ""}


def compile_book(project, *, image_loader=None):
    text = project.get("source", "").replace("\r\n", "\n")
    if not text.strip():
        raise ValueError("请先粘贴文字或导入书稿")
    plain = bool(project.get("plain"))
    title = project.get("title", "").strip() or "未命名手稿"
    author = project.get("author", "").strip()
    assets = project.get("images", {})
    images, chapters, issues = {}, [], []
    book_id = identifier(str(project.get("id") or title))
    ranges = chapter_ranges(text, plain)
    counts = {}

    def register(name):
        if name not in images:
            images[name] = image_meta(assets[name])

    def image(src, caption):
        path = unquote(src)
        if image_loader:
            name = path
            if name not in assets:
                try:
                    assets[name] = image_loader(path)
                except (OSError, ValueError) as exc:
                    issues.append(
                        {
                            "message": f"{name}: {exc}",
                            "chapter": len(chapters),
                            "error": True,
                        }
                    )
                    return {"type": "p", "text": f"〔缺图 · {caption or name}〕"}
        else:
            name = path if path in assets else PurePosixPath(path).name
        if name not in assets:
            issues.append(
                {
                    "message": f"缺少图片 {name or src}",
                    "chapter": len(chapters),
                    "error": True,
                }
            )
            return {"type": "p", "text": f"〔缺图 · {caption or name}〕"}
        register(name)
        return {"type": "img", "key": name, "text": caption}

    for n, part in enumerate(ranges):
        blocks = list(blocks_for(part, plain, image))
        if not any(b["type"] != "break" for b in blocks):
            continue
        if blocks[0]["type"] != "h1":
            blocks.insert(
                0, {"type": "h1", "text": title if n == 0 else f"第 {n + 1} 章"}
            )
        name = blocks[0]["text"]
        key = identifier(name)
        counts[key] = counts.get(key, 0) + 1
        chapter_id = key + "-" + str(counts[key])
        duplicates = {}
        for b in blocks:
            value = identifier(str(b))
            duplicates[value] = duplicates.get(value, 0) + 1
            b["id"] = value + "-" + str(duplicates[value])
        chapters.append(
            {"id": chapter_id, "title": name, "blocks": blocks, "sourceIndex": n}
        )
    if not chapters:
        raise ValueError("书稿中没有可排版的正文")
    cover = project.get("cover", "")
    if cover:
        if cover not in assets:
            raise ValueError("请重新选择封面图片")
        register(cover)
    book = {
        "id": book_id,
        "title": title,
        "author": author,
        "chapters": chapters,
        "reading": fields(project.get("reading", {}), READING),
        "images": images,
        "intro": bool(project.get("intro")),
        "sound": bool(project.get("sound")),
        "cover": cover,
    }
    book["theme"] = "dawn" if project.get("theme") == "dawn" else "forest"
    _, missing = font_for(collect_chars(book))
    if missing:
        issues.append(
            {"message": "这些字符将使用系统字体　" + missing[:24], "error": False}
        )
    return book, issues, ranges
