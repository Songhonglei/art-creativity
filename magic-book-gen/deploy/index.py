"""CloudBase SCF event handler. No request or manuscript logging."""

import base64
import binascii

from service import handle, reply


def main(event, context):
    try:
        headers = {
            str(k).lower(): str(v) for k, v in (event.get("headers") or {}).items()
        }
        body = event.get("body") or ""
        raw = (
            base64.b64decode(body, validate=True)
            if event.get("isBase64Encoded")
            else body.encode()
        )
        action = event.get("path", "").split("?")[0].strip("/").split("/")[-1]
        code, text = handle(
            action, event.get("httpMethod", ""), headers, raw, cloud=True
        )
    except (AttributeError, TypeError, ValueError, binascii.Error):
        code, text = reply(400, {"error": "无效请求"})
    return {
        "statusCode": code,
        "isBase64Encoded": False,
        "headers": {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
        "body": text,
    }
