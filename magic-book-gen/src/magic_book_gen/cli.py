"""Offline publishing and validation for humans and agents."""

import argparse
import io
import json
import os
import sys
import tempfile
from pathlib import Path, PureWindowsPath
from urllib.parse import urlsplit

from PIL import Image, ImageOps

from . import settings
from .manuscript import compile_book
from .publisher import data_url, folder_files, package, render
from .serve import MAX_BYTES, serve


class Parser(argparse.ArgumentParser):
    def error(self, message):
        raise ValueError(message)


def arguments(argv):
    parser = Parser(prog="magic-book-gen")
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("serve", "check", "build"):
        cmd = commands.add_parser(name)
        cmd.add_argument(
            "--config", type=Path, help="Settings JSON, overriding MAGIC_BOOK_CONFIG"
        )
        if name == "serve":
            cmd.add_argument(
                "--port", type=int, default=8731, help="0 chooses a free port"
            )
            continue
        cmd.add_argument("input", type=Path, help="UTF-8 Markdown, text or .book.json")
        cmd.add_argument(
            "--assets",
            type=Path,
            help="Root for local images (default: input directory)",
        )
        cmd.add_argument("--cover", help="Cover path relative to the image root")
        cmd.add_argument("--title")
        cmd.add_argument("--author")
        cmd.add_argument("--theme", choices=settings.CHOICES["theme"])
        cmd.add_argument("--intro", action=argparse.BooleanOptionalAction, default=None)
        cmd.add_argument(
            "--verify-layout",
            action="store_true",
            help="Require Chromium checks at desktop and mobile widths",
        )
        cmd.add_argument(
            "--json",
            action="store_true",
            help="Write one machine-readable result to stdout",
        )
        if name == "build":
            cmd.add_argument(
                "--format", choices=("html", "folder", "zip"), default="html"
            )
            cmd.add_argument("-o", "--output", type=Path, required=True)
            cmd.add_argument(
                "--force",
                action="store_true",
                help="Replace an existing output file, never a directory",
            )
    return parser.parse_args(argv)


def read_image(root, name, options):
    if not name or urlsplit(name).scheme or PureWindowsPath(name).anchor:
        raise ValueError("Expected a local relative image path")
    file = (root / name).resolve()
    if not file.is_relative_to(root):
        raise ValueError("Image outside asset root")
    if not file.is_file():
        raise ValueError("Image not found")
    if file.stat().st_size > MAX_BYTES:
        raise ValueError("Image exceeds 72 MiB")
    with Image.open(file, formats=("PNG", "JPEG", "WEBP", "GIF")) as raw:
        if raw.width * raw.height > 40_000_000:
            raise ValueError("Image exceeds 40 megapixels")
        image = ImageOps.exif_transpose(raw)
        if image.mode not in ("RGB", "RGBA"):
            image = image.convert("RGBA" if image.has_transparency_data else "RGB")

        def scaled(side):
            resized = image.copy()
            resized.thumbnail((side, side), Image.Resampling.LANCZOS)
            buf = io.BytesIO()
            resized.save(buf, format="WEBP", quality=options["quality"])
            return data_url("image/webp", buf.getvalue())

        result = {"src": scaled(options["previewSide"])}
        if min(max(image.size), options["zoomSide"]) > options["previewSide"]:
            result["full"] = scaled(options["zoomSide"])
        return result


def prepare(args):
    path = args.input
    if not path.is_file() or path.stat().st_size > MAX_BYTES:
        raise ValueError("Expected an input file of at most 72 MiB")
    text = path.read_text(encoding="utf-8-sig")
    cfg = settings.current() if args.config else settings.DEFAULTS
    root = (args.assets or path.parent).resolve(strict=True)
    if not root.is_dir():
        raise ValueError("Asset root must be a directory")

    def loader(name):
        return read_image(root, name, cfg["images"])

    embedded = path.suffix.lower() == ".json"
    if embedded:
        project = json.loads(text)
        if (
            not isinstance(project, dict)
            or project.get("version") != 1
            or not isinstance(project.get("images"), dict)
        ):
            raise ValueError("Expected a version 1 studio project with embedded images")
    elif path.suffix.lower() in (".md", ".markdown", ".txt"):
        plain = path.suffix.lower() == ".txt"
        heading = next(
            (s[2:].strip() for s in text.splitlines() if s.startswith("# ")), None
        )
        defaults = cfg["book"]
        project = dict(
            title=(not plain and heading) or path.stem,
            source=text,
            plain=plain,
            images={},
            reading=settings.fields(defaults, settings.READING),
            **{key: defaults[key] for key in ("theme", "sound", "intro")},
        )
    else:
        raise ValueError("Supported input: .md, .markdown, .txt, .book.json")
    for key in ("title", "author", "intro", "theme"):
        if getattr(args, key) is not None:
            project[key] = getattr(args, key)
    if args.cover:
        project["images"][args.cover] = loader(args.cover)
        project["cover"] = args.cover
    return compile_book(project, image_loader=None if embedded else loader)


def verify_layout(book):
    try:
        from playwright.sync_api import Error, sync_playwright
    except ImportError as exc:
        raise ValueError(
            "Install the check extra and run python -m playwright install chromium"
        ) from exc
    try:
        with tempfile.TemporaryDirectory() as folder, sync_playwright() as p:
            source = Path(folder) / "index.html"
            source.write_text(render(book), encoding="utf-8")
            browser = p.chromium.launch()
            issues = []
            try:
                for width, height in ((390, 844), (1280, 720)):
                    page = browser.new_page(viewport={"width": width, "height": height})
                    page.route("https://**/*", lambda route: route.abort())
                    page.route("http://**/*", lambda route: route.abort())
                    page.goto(source.as_uri())
                    page.wait_for_selector("body[data-ready]", timeout=15000)
                    errors = page.evaluate("checkLayout()")
                    issues.extend(dict(error, viewport=width) for error in errors)
                    page.close()
            finally:
                browser.close()
            return issues
    except Error as exc:
        raise ValueError(
            "Layout check failed; verify Chromium with python -m playwright install chromium"
        ) from exc


def publish(book, args):
    dest = args.output.absolute()
    if (
        dest.is_symlink()
        or dest.resolve() == args.input.resolve()
        or (args.config and dest.resolve() == args.config.resolve())
    ):
        raise ValueError(
            "Choose an output distinct from input, settings, and symbolic links"
        )
    if dest.exists() and (
        not args.force or not dest.is_file() or args.format == "folder"
    ):
        raise ValueError(
            "Output already exists; choose a fresh path or use --force for a file"
        )
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as folder:
        tmp = Path(folder) / "book"
        if args.format == "folder":
            for key, content in folder_files(book).items():
                target = tmp / key
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(content)
            tmp.rename(dest)
        else:
            payload = (
                package(book) if args.format == "zip" else render(book).encode("utf-8")
            )
            tmp.write_bytes(payload)
            if args.force:
                tmp.replace(dest)
            else:
                os.link(tmp, dest)
    return str(dest)


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    report = {"ok": False, "output": None, "layout": "not_run", "issues": []}
    try:
        args = arguments(argv)
        config_path = args.config or os.getenv("MAGIC_BOOK_CONFIG")
        if config_path:
            args.config = Path(config_path).expanduser().resolve()
            if args.command != "serve" and not args.config.is_file():
                raise ValueError("Configuration file not found")
            settings.PATH = args.config
        if args.command == "serve":
            if not 0 <= args.port <= 65535:
                raise ValueError("Port must be 0 to 65535")
            serve(args.port)
            return 0
        book, issues, _ = prepare(args)
        report.update(
            chapters=len(book["chapters"]), theme=book["theme"], issues=issues
        )
        if not any(item["error"] for item in issues) and args.verify_layout:
            report["layout"] = "failed"
            issues.extend(verify_layout(book))
            if not any(item["error"] for item in issues):
                report["layout"] = "passed"
        if not any(item["error"] for item in issues):
            if args.command == "build":
                report["output"] = publish(book, args)
            report["ok"] = True
    except (
        ValueError,
        TypeError,
        KeyError,
        AttributeError,
        IndexError,
        OSError,
        Image.DecompressionBombError,
        RuntimeError,
    ) as exc:
        report["issues"].append({"error": True, "message": str(exc)})
    if "--json" in argv:
        print(json.dumps(report, ensure_ascii=True))
    else:
        for issue in report["issues"]:
            print(issue["message"], file=sys.stderr)
        if report["ok"]:
            print(report["output"] or "OK")
    return 0 if report["ok"] else 1
