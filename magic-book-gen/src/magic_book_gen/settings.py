"""Machine-wide studio settings. Project and book payloads use an explicit allowlist."""

import hashlib
import json
import os
import tempfile
import threading
from pathlib import Path
from urllib.parse import urlsplit

PATH = Path.home() / ".config" / "magic-book-gen" / "model.json"
LOCK = threading.Lock()

TASKS = {
    "撰写导语": "写一段简洁的导语，保留原文事实。只输出导语。",
    "生成摘要": "概括关键事实和结论，保留数字与边界。只输出摘要。",
    "章节结构建议": "列出可执行的结构调整建议，以及每条建议的理由。",
    "插图提示": "根据本章写一组插图创作提示，说明位置、构图、主体、色彩。",
    "改编本章": "改写得清晰自然，完整保留事实、数字、Markdown 章节标题、图链、引用、代码、表格及交互标记。只返回完整的建议章稿。",
}


READING = {
    "size": 17,
    "lineHeight": 1.72,
    "scroll": False,
    "readingRate": 430,
    "openMs": 820,
    "turnMs": 960,
    "singleTurnMs": 850,
    "closeMs": 2100,
    "idleMs": 4500,
}
DEFAULTS = {
    "api_base": "",
    "model": "",
    "enabled": True,
    "generation": {
        "temperature": None,
        "top_p": None,
        "max_tokens": None,
        "timeout": 55,
        "max_chars": 50000,
    },
    "prompts": TASKS,
    "book": {"theme": "forest", "intro": True, "sound": False, **READING},
    "images": {"previewSide": 1080, "zoomSide": 2600, "quality": 89},
}
# Field limits are also used to set the browser's native form constraints.
LIMITS = {
    "temperature": (0, 2, 0.01),
    "top_p": (0.01, 1, 0.01),
    "max_tokens": (1, 128000, 1),
    "timeout": (5, 300, 1),
    "max_chars": (1, 50000, 1),
    "lineHeight": (1.4, 2.2, 0.01),
    "readingRate": (100, 1500, 1),
    "openMs": (250, 3000, 1),
    "turnMs": (300, 3000, 1),
    "singleTurnMs": (300, 3000, 1),
    "closeMs": (600, 5000, 1),
    "idleMs": (0, 60000, 1),
    "previewSide": (320, 4096, 1),
    "zoomSide": (640, 6000, 1),
    "quality": (40, 100, 1),
}
CHOICES = {"size": (16, 17, 19, 22, 26), "theme": ("forest", "dawn")}


def managed():
    return any(
        name in os.environ
        for name in ("MAGIC_BOOK_API_BASE", "MAGIC_BOOK_MODEL", "MAGIC_BOOK_API_KEY")
    )


def read_file():
    try:
        raw = json.loads(PATH.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return {}
    except (OSError, ValueError) as exc:
        raise ValueError("无法读取本机设置，请检查 model.json 后重试") from exc
    if not isinstance(raw, dict):
        raise TypeError("本机设置格式有误，请检查 model.json")
    return raw


def fields(source, defaults):
    if not isinstance(source, dict):
        raise TypeError("设置格式有误")
    result = {}
    for name, default in defaults.items():
        value = source.get(name, default)
        if isinstance(default, dict):
            value = fields(value, default)
        elif isinstance(default, bool):
            if type(value) is not bool:
                raise ValueError("开关值有误")
        elif name in CHOICES:
            if value not in CHOICES[name]:
                raise ValueError("请选择有效的主题或字号")
        elif name in LIMITS:
            lo, hi, step = LIMITS[name]
            if value is None and default is None:
                pass
            elif (
                type(value) not in (float, int)
                or not lo <= value <= hi
                or (step == 1 and type(value) is not int)
            ):
                raise ValueError(f"{name} 需要在 {lo} 到 {hi} 之间")
        elif not isinstance(value, str) or len(value) > 3000:
            raise ValueError("单项文字设置最多 3000 字")
        else:
            value = value.strip()
        result[name] = value
    return result


def validate(raw):
    data = fields(raw, DEFAULTS)
    if managed():
        data["api_base"] = os.getenv("MAGIC_BOOK_API_BASE", "").strip()
        data["model"] = os.getenv("MAGIC_BOOK_MODEL", "").strip()
    endpoint = data["api_base"].rstrip("/")
    data["api_base"] = endpoint
    if endpoint:
        try:
            url = urlsplit(endpoint)
            _ = url.port
        except ValueError as exc:
            raise ValueError("接口地址格式有误") from exc
        local = url.hostname in ("localhost", "127.0.0.1", "::1")
        if (
            not url.hostname
            or url.username is not None
            or url.query
            or url.fragment
            or any(c.isspace() for c in endpoint)
            or not (url.scheme == "https" or (local and url.scheme == "http"))
        ):
            raise ValueError(
                "请填写 HTTPS 或本机 HTTP 接口地址，去掉账号、密码和查询参数"
            )
    if "enabled" not in raw and not (endpoint and data["model"]):
        data["enabled"] = False
    if data["images"]["zoomSide"] < data["images"]["previewSide"]:
        raise ValueError("放大图尺寸不能小于阅读图尺寸")
    if not all(data["prompts"].values()):
        raise ValueError("加工提示词不能为空")
    return data


def current():
    return validate(read_file())


def revision(data):
    return hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()


def public_settings(data):
    return {
        "values": data,
        "revision": revision(data),
        "managed": managed(),
        "hasKey": bool(os.getenv("MAGIC_BOOK_API_KEY")),
        "defaults": DEFAULTS,
        "limits": LIMITS,
    }


def save_settings(payload):
    with LOCK:
        raw = read_file()
        previous = validate(raw)
        if revision(previous) != payload.get("revision"):
            raise ValueError("设置已在其他页面更新，请刷新后再修改")
        values = payload.get("values")
        if not isinstance(values, dict) or set(values) != set(DEFAULTS):
            raise ValueError("设置不完整，请刷新后重试")
        data = validate(values)
        if data["enabled"] and not (data["api_base"] and data["model"]):
            raise ValueError("请补全接口地址和模型名，或关闭 AI 加工")
        saved = {**raw, **data}
        if managed():
            for key in ("api_base", "model"):
                if key in raw:
                    saved[key] = raw[key]
                else:
                    saved.pop(key, None)
        temp = None
        try:
            PATH.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(
                mode="w", dir=PATH.parent, encoding="utf-8", delete=False
            ) as f:
                temp = Path(f.name)
                json.dump(saved, f, ensure_ascii=False, indent=2)
                f.write("\n")
            os.replace(temp, PATH)
        except OSError as exc:
            raise ValueError("无法保存设置，请检查本机配置目录权限") from exc
        finally:
            if temp is not None:
                temp.unlink(missing_ok=True)
        return public_settings(data)
