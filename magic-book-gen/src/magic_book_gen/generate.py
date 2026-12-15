"""One compilation result for Web, SCF and Pyodide."""

from .manuscript import compile_book
from .publisher import package, render


def generate(action, data):
    if action not in ("build", "zip"):
        raise ValueError("未知制书操作")
    book, issues, sections = compile_book(data)
    if action == "zip":
        if any(i["error"] for i in issues):
            raise ValueError("请先补全缺少的图片")
        return package(book)
    return {
        "html": render(book),
        "issues": issues,
        "sections": sections,
        "chapters": [
            {"title": c["title"], "sourceIndex": c["sourceIndex"]}
            for c in book["chapters"]
        ],
    }
