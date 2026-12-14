"""Scope CI to this project, including its own runtime assets and installation files."""

import json
import os
import re
import subprocess
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
WORKFLOW = ".github/workflows/magic-book-gen.yml"


def requires_build(paths):
    for name in paths:
        if name == WORKFLOW:
            return True
        if not name.startswith("magic-book-gen/"):
            continue
        relative = name.removeprefix("magic-book-gen/")
        if relative.startswith(("skills/", "src/", "examples/")):
            return True
        suffix = Path(relative).suffix.lower()
        if suffix == ".md" and relative != "OUTPUT-LICENSE.md":
            continue
        if relative.startswith("docs/") and suffix in {".png", ".jpg", ".webp", ".svg"}:
            continue
        return True
    return False


def documentation():
    for file in [
        *ROOT.glob("*.md"),
        *ROOT.glob("skills/**/*.md"),
        *ROOT.glob("docs/**/*.md"),
    ]:
        for path in re.findall(r"\]\(([^)]+)\)", file.read_text(encoding="utf-8")):
            target = path.partition("#")[0]
            if target and not target.startswith(("https://", "http://")):
                assert (file.parent / unquote(target)).exists(), (file, target)
    contract = json.loads((ROOT / "project-license.json").read_text(encoding="utf-8"))
    assert contract["licenseText"] == (ROOT / "LICENSE").read_text(encoding="utf-8")
    assert contract["finishedBookPermission"] == (ROOT / "OUTPUT-LICENSE.md").read_text(
        encoding="utf-8"
    )
    for notice in contract["requiredNotices"]:
        assert notice in (ROOT / "NOTICE").read_text(encoding="utf-8")
    assert (ROOT.parent / "docs/images/magic-book-gen.jpg").is_file()


if __name__ == "__main__":
    doc = "magic-book-gen/README.md"
    code = "magic-book-gen/src/magic_book_gen/cli.py"
    assert not requires_build([doc, "magic-book-gen/docs/image.png"])
    assert requires_build([code])
    assert requires_build(["magic-book-gen/docs/install.sh"])
    assert requires_build(["magic-book-gen/pyproject.toml"])
    assert requires_build([doc, code])
    assert requires_build([WORKFLOW])
    documentation()
    base = os.getenv("BASE_SHA")
    build = True
    if base and base.strip("0"):
        paths = subprocess.check_output(
            ["git", "diff", "--no-renames", "--name-only", "-z", base, "HEAD"],
            cwd=ROOT.parent,
        )
        build = requires_build(paths.decode("utf-8").split("\0"))
    print("Documentation OK. Full build:", build)
    if "GITHUB_OUTPUT" in os.environ:
        with Path(os.environ["GITHUB_OUTPUT"]).open("a", encoding="utf-8") as out:
            print("build=" + str(build).lower(), file=out)
