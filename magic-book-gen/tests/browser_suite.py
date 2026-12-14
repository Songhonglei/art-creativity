"""Run offline UI tests with a private temporary settings file and port."""
import os
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def run():
    env = {k:v for k,v in os.environ.items() if not k.startswith("MAGIC_BOOK_")}
    with tempfile.TemporaryDirectory() as tmp:
        config = Path(tmp) / "settings.json"
        server = subprocess.Popen(
            [sys.executable, "-m", "magic_book_gen", "serve", "--port", "0", "--config", str(config)],
            cwd=tmp, stdout=subprocess.PIPE, text=True, env=env,
        )
        try:
            url = server.stdout.readline().strip()
            if not url.startswith("http://127.0.0.1:") or not url.endswith("/studio"):
                raise RuntimeError("Studio did not start")
            env["BOOK_STUDIO_URL"] = url.removesuffix("/studio")
            for name in ("publish", "interactive", "preferences", "layout", "turn", "large"):
                print("Running", name, flush=True)
                subprocess.run([sys.executable, str(ROOT/"tests"/f"{name}.py")],env=env,cwd=ROOT,timeout=180,check=True)
        finally:
            server.terminate()
            server.wait(timeout=10)


if __name__ == "__main__":
    run()
