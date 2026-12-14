"""Run the installed command from outside the source checkout."""

import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from zipfile import ZipFile

from magic_book_gen.publisher import ASSETS


class Contract(unittest.TestCase):
    def setUp(self):
        self.work = tempfile.TemporaryDirectory(prefix="书稿 with spaces ")
        self.addCleanup(self.work.cleanup)
        self.root = Path(self.work.name)
        self.source = self.root / "journal.md"
        self.source.write_text("# 星河\n\n第一章", encoding="utf-8")

    def command(self, *args, success=True):
        env = {k: v for k, v in os.environ.items() if not k.startswith("MAGIC_BOOK_")}
        proc = subprocess.run(
            [sys.executable, "-m", "magic_book_gen", *args, "--json"],
            cwd=self.root,
            env=env,
            capture_output=True,
            check=False,
            timeout=60,
        )
        self.assertEqual(proc.returncode == 0, success, proc.stderr[-300:])
        data = json.loads(proc.stdout)
        self.assertEqual(data["ok"], success, data)
        return data

    def test_formats_and_permissions(self):
        for fmt, name in (
            ("html", "成书.html"),
            ("zip", "book.zip"),
            ("folder", "site"),
        ):
            result = self.command("build", self.source, "-o", name, "--format", fmt)
            path = Path(result["output"])
            self.assertEqual(result["layout"], "not_run")
            if fmt == "html":
                html = path.read_bytes()
            elif fmt == "folder":
                html = (path / "index.html").read_bytes()
                self.assertTrue((path / "assets/book.woff2").is_file())
            else:
                with ZipFile(path) as z:
                    self.assertIsNone(z.testzip())
                    self.assertIn("project-license.json", z.namelist())
                    html = z.read("index.html")
            self.assertIn("星河".encode(), html)
            self.assertIn(b"Additional permission for finished books", html)
            self.assertIn(b"Required Notice:", html)
            self.assertNotIn(b"/api/suggest", html)
            self.command(
                "build", self.source, "-o", name, "--format", fmt, success=False
            )
        self.command(
            "build",
            self.source,
            "-o",
            "site",
            "--format",
            "folder",
            "--force",
            success=False,
        )
        self.command("build", self.source, "-o", self.source, "--force", success=False)
        self.command(
            "build", self.source, "-o", "book.zip", "--format", "zip", "--force"
        )

    def test_relative_paths_and_duplicate_names(self):
        for name, image in [("甲", "hill.webp"), ("乙", "moth.webp")]:
            (self.root / name).mkdir()
            shutil.copyfile(ASSETS / image, self.root / name / "a b.webp")
        self.source.write_text(
            "# 图鉴\n\n![山](<甲/a b.webp>)\n\n![飞蛾](乙/a%20b.webp)", encoding="utf-8"
        )
        self.command(
            "build",
            self.source,
            "--format",
            "folder",
            "-o",
            "site",
            "--cover",
            "甲/a b.webp",
        )
        src = list((self.root / "site/assets").glob("*-src.webp"))
        self.assertEqual(len(src), 2)
        self.assertNotEqual(src[0].read_bytes(), src[1].read_bytes())

    def test_no_escape_and_no_partial_output(self):
        sub = self.root / "sub"
        sub.mkdir()
        outside = self.root / "outside.webp"
        shutil.copyfile(ASSETS / "hill.webp", outside)
        names = [
            "file:///x",
            "https://example.invalid/a.png",
            "../outside.webp",
            "%2e%2e/outside.webp",
            "missing.png",
        ]
        try:
            (sub / "link.webp").symlink_to(outside)
        except OSError:
            pass
        else:
            names.append("link.webp")
        out = self.root / "old.html"
        out.write_bytes(b"old")
        for name in names:
            self.source.write_text(f"![Image]({name})", encoding="utf-8")
            self.command(
                "build",
                self.source,
                "--assets",
                sub,
                "-o",
                out,
                "--force",
                success=False,
            )
            self.assertEqual(out.read_bytes(), b"old")

    def test_plain_and_studio_project(self):
        plain = self.root / "plain.txt"
        plain.write_text("# *text*\n\n# line", encoding="utf-8-sig")
        self.assertEqual(self.command("check", plain)["chapters"], 1)
        project = self.root / "story.book.json"
        image = base64.b64encode((ASSETS / "moth.webp").read_bytes()).decode()
        data = {
            "version": 1,
            "source": "![蛾](sub/moth.webp)",
            "images": {"moth.webp": {"src": "data:image/webp;base64," + image}},
            "theme": "dawn",
        }
        project.write_text(json.dumps(data), encoding="utf-8")
        self.assertEqual(self.command("check", project)["theme"], "dawn")
        self.assertEqual(
            self.command("check", project, "--theme", "forest")["theme"], "forest"
        )
        self.command("check", "no.txt", success=False)
        self.command("build", plain, success=False)


if __name__ == "__main__":
    unittest.main()
