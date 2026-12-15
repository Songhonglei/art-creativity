# 本地 Web 服务与 CloudBase 云函数

只在本机制书，继续使用 `magic-book-gen serve`。它不需要下载浏览器运行时，沿用原有配置文件。下面的可选部署版使用相同的编辑器、阅读器和制书逻辑，偏好保存在当前浏览器。

## 运行部署版

在仓库的 `magic-book-gen/` 目录下操作，使用 Python 3.11 至 3.13 和 uv。

```sh
uv sync --locked --extra dev
uv run --locked python deploy/build.py
uv run --locked --with flask==3.1.3 python deploy/server.py
```

打开 [本机制书台](http://127.0.0.1:18732/) 或 [设置](http://127.0.0.1:18732/settings.html)。可在命令末尾加 `--port 18733` 换端口。服务只监听本机。按 Ctrl+C 停止。

构建时从 PyPI、npm、jsDelivr 和 GitHub 下载运行时及许可证，按 [依赖清单](dependencies.json) 校验后缓存在 `build/downloads/`。可用 `--target web` 或 `--target scf` 单独构建。构建会替换对应的产物目录。不要把稿件和配置放进这些目录。

| 排版方式 | 数据去向 |
| --- | --- |
| 本机 Web 服务 | 本机地址默认由 Python 处理。 |
| 云端排版 | 线上首次制书时选择。预览和 ZIP 打包将书稿、配图发送到同域云函数，会消耗云资源。选择在当前标签页保留。 |
| 仅在浏览器 | 不向制书后端提交稿件。首次需要下载约 34 MiB 的引擎和字体，随后通过 Web Worker 排版。 |

单册上限 72 MiB，包含图片编码。线上超过 1.5 MiB、10 万字符或 80 张配图的工程直接用浏览器排版。服务超时、不可用、云端返回超过 4 MiB 等情况会尝试浏览器回退，已经发送的数据可能仍在服务端处理。输入错误提示修正原稿。敏感稿件请选择本机或浏览器，关闭 AI。使用「保存工程」下载可重开的稿件。

## 部署到自己的 CloudBase

使用 CloudBase CLI 3.x 登录。准备一个支持静态网站托管、事件云函数和 HTTP 网关的环境。示例假设已绑定 HTTPS 域名，根路由映射到静态托管。先检查目标函数名及子目录有没有被占用，部署会写入同名资源，可能产生费用。操作前保存上一版产物，便于回退。

1. 将 [函数配置示例](cloudbaserc.example.json) 复制到 `magic-book-gen/cloudbaserc.json`，用本机环境变量指定环境 ID。示例使用 Python 3.11、Linux x86_64 的事件函数，依赖已打入函数目录。
2. 部署函数。在函数环境变量中设置 `MAGIC_BOOK_ORIGIN` 为工作台来源，例如 `https://books.example.com`，不含路径和末尾斜杠。带 Origin 的请求必须匹配。来源检查不能代替身份验证。示例中制书 API 公开可调用，按需求在网关设置限流或额外的访问控制。
3. 在同一域名将 `/magic-book-gen/api` 映射到函数，保留其余静态路由。已有该映射时跳过新增。只将 `dist/web/` 发布到 `magic-book-gen/`，不上传仓库、下载缓存或云函数目录到静态托管。

```sh
cp deploy/cloudbaserc.example.json cloudbaserc.json
export ENV_ID='your-environment-id'
export DOMAIN='books.example.com'
tcb fn deploy magic-book-api -e "$ENV_ID" --deployMode cos --install-dependency false
# 在控制台设置上述函数环境变量，再添加路由
tcb gateway route add -e "$ENV_ID" -d "$DOMAIN" --path /magic-book-gen/api --target function:magic-book-api
tcb hosting deploy dist/web magic-book-gen -e "$ENV_ID" --verify --entry index.html,settings.html
curl -fsS "https://$DOMAIN/magic-book-gen/api/health"
```

状态应返回 `ok: true` 和 `mode: cloud`。从 `/magic-book-gen/` 打开工作台，载入示例并选择云端排版，检查「已生成预览 · 云端」。如需回退，重新发布上一版静态文件和对应函数代码，保留域名与原路由。提交前核对本地配置未进入版本控制。

## 可选 AI

默认关闭。浏览器直连支持允许跨域的 HTTPS 模型接口，密钥仅在单次请求中输入。使用服务端模型时，启动本地服务前设置环境变量，或在云函数环境中独立配置。

| 环境变量 | 用途 |
| --- | --- |
| MAGIC_BOOK_API_BASE | OpenAI 兼容接口的版本路径，自动追加 /chat/completions。云函数要求 HTTPS，本机还可使用回环 HTTP。 |
| MAGIC_BOOK_MODEL | 服务端固定的模型名称。 |
| MAGIC_BOOK_API_KEY | 供应商密钥。云函数必填，本机无鉴权网关可省略。 |
| MAGIC_BOOK_ACCESS_TOKEN | 云函数调用 AI 所需的独立随机访问码，至少 24 个 ASCII 字符。不要复用模型密钥。 |

在设置中选「服务端模型」并启用 AI。测试连接会发送短句，生成建议会发送所选章节及任务要求，均可能产生费用。云端 AI 调用会提示输入访问码。未配置时可继续制书。不要把凭据放进构建目录、网页或提交记录。

## 验收

构建后，在项目目录执行以下命令。最后两项需要本机部署版已运行。测试用模拟模型，无需真实密钥。

```sh
uv run --locked --extra dev python -m playwright install chromium webkit
uv run --locked --extra dev --with flask==3.1.3 python deploy/test_service.py
uv run --locked --extra dev --with flask==3.1.3 python deploy/test_ai.py
uv run --locked --extra dev python deploy/test_fallback.py
uv run --locked --extra dev python deploy/webtest.py http://127.0.0.1:18732 dist/test-local local
uv run --locked --extra dev python deploy/webtest.py http://127.0.0.1:18732 dist/test-private browser
```

线上验收将最后一条的网址改为自己的工作台地址，输出目录改为 `dist/test-cloud`，模式改为 `cloud`。它会提交内置样例并下载 HTML 和 ZIP。
