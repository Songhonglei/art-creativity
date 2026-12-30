"""检查静态入口、版本和本地资源。CI 只在确认纯文档改动时跳过游戏测试。"""
import json
import os
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parents[1]


def local_file(url):
    ref = urlsplit(url)
    if ref.scheme or not ref.path:
        return
    path = ROOT / ref.path
    if not path.is_file():
        raise ValueError(f"本地资源不存在 {url}")
    return path


class Entry(HTMLParser):
    def __init__(self, version):
        super().__init__()
        self.version = version
        self.assets = []

    def handle_starttag(self, tag, attrs):
        if tag not in ("link", "script", "img"):
            return
        url = dict(attrs).get("href" if tag == "link" else "src", "")
        path = local_file(url)
        if not path:
            return
        self.assets.append(path.name)
        if path.suffix in (".js", ".css") and parse_qs(urlsplit(url).query).get("v") != [self.version]:
            raise ValueError(f"资源版本应为 {self.version}，请检查 {url}")


def check_entry():
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    version = re.search(r"当前版本：\*\*v([0-9.]+)\*\*", readme).group(1)
    entry = Entry(version)
    entry.feed((ROOT / "index.html").read_text(encoding="utf-8"))
    for name in ("style.css", "office.css", "rough.css", "art.js", "edition.js", "portraits.js", "office.js", "ox.svg", "main.js", "manifest.json", "events_relations.js"):
        if name not in entry.assets:
            raise ValueError(f"入口缺少 {name}")
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    local_file(manifest["start_url"])
    for icon in manifest["icons"]:
        local_file(icon["src"])
    for file in ("README.md", "DESIGN.md"):
        for url in re.findall(r"\]\(([^)\s]+)\)", (ROOT / file).read_text(encoding="utf-8")):
            local_file(url)
    print(f"入口与本地链接通过，v{version}，{len(entry.assets)} 个资源")


def full_check(base):
    if not base or not re.fullmatch(r"[a-f0-9]{40}", base) or not base.strip("0"):
        return True
    # PR 使用合并提交与目标分支的差异。强推导致旧 SHA 不可用时回退到全量。
    result = subprocess.run([
        "git", "diff", "--quiet", base, "HEAD", "--", ".",
        ":(top).github/workflows/niuma-week-game.yml",
        ":(exclude)README.md", ":(exclude)DESIGN.md",
    ], cwd=ROOT)
    return result.returncode != 0


if __name__ == "__main__":
    check_entry()
    if "--ci" in sys.argv:
        full = full_check(os.environ.get("BASE"))
        with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as stream:
            print("full=" + str(full).lower(), file=stream)
