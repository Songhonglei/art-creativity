# Magic Book Gen · 魔法书制书台

把 Markdown、TXT 或制书工程做成可以翻页的单文件 HTML、静态目录或 ZIP。支持桌面双页、手机单页、连续阅读、目录、批注与两套装帧。书籍可离线阅读。制书与验收均可在没有 AI 账号时使用。

[English](README.en.md) · [Agent 工作流](skills/magic-book-gen/SKILL.md) · [成书商用授权](OUTPUT-LICENSE.md)

![夜航主题阅读器](https://raw.githubusercontent.com/Songhonglei/art-creativity/main/docs/images/magic-book-gen.jpg)

## 从源码安装

安装 Python 3.10 或以上版本，推荐 3.13。在仓库根目录创建虚拟环境。macOS、Linux 使用以下命令。

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install ./magic-book-gen
magic-book-gen serve
```

Windows PowerShell 可直接使用虚拟环境内的程序。

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install .\magic-book-gen
.\.venv\Scripts\magic-book-gen.exe serve
```

打开终端显示的[制书台](http://127.0.0.1:8731/studio)。默认只在本机运行。端口被占用时用 `serve --port 0` 自动分配，或用 `--port 9000` 指定。按 Ctrl+C 停止。也可以用安装该包的解释器执行 `python3 -m magic_book_gen` 代替命令名。

要让同一套工作台支持本机 Web 服务、CloudBase 云函数和浏览器排版，请用[双端部署指南](deploy/README.md)。普通本机使用无需构建部署版。

## 制书

- **网页**　粘贴正文或导入稿件。Markdown 一级标题分章，单独一行的 `---` 前后各留一空行可分页。网页中用「配图」添加引用的本地图片。选择「生成预览」检查桌面和手机排版。用「保存工程」保存可重开的稿件，用「导出书籍」获取成品。
- **命令行**　在仓库根目录运行下面的示例。自动读取本地相对配图，支持不同子目录下的同名文件。输入使用 UTF-8。示例输出路径需未被占用。

```sh
magic-book-gen check magic-book-gen/examples/journal.md --json
magic-book-gen build magic-book-gen/examples/journal.md --output journal.html --json
magic-book-gen build magic-book-gen/examples/journal.md --config magic-book-gen/examples/reading.json --format folder --output site --json
magic-book-gen build magic-book-gen/examples/journal.md --theme dawn --format zip --output book.zip --json
```

单 HTML 可双击。目录或解压后的 ZIP 以 index.html 为入口，保留完整目录和许可文件。可用 `python3 -m http.server 8000 --directory site --bind 127.0.0.1` 预览目录。阅读进度和读者笔记保存在该读者的浏览器中，可导出批注 JSON。

## 参数与返回

| 参数 | 含义 |
| --- | --- |
| check / build 的输入 | .md、.markdown、.txt 或版本 1 的 .book.json 工程。工程自带其配图。 |
| --assets、--cover | 本地图片根目录和相对封面路径。默认以稿件目录为根，支持 PNG、JPEG、WebP、GIF 的静态画面。拒绝越界路径或网络图片。 |
| --title、--author | 可覆盖自动书名或工程署名。Markdown 默认取一级标题，否则使用文件名。 |
| --theme、--intro、--no-intro | forest 夜航，dawn 晨曦。新稿默认夜航和首次显示封面。 |
| --config | 显式指定 JSON，优先于 MAGIC_BOOK_CONFIG。离线命令默认使用内置值，工程自带设置优先，命令参数可覆盖。 |
| --format、-o / --output | build 的格式为 html（默认）、folder 或 zip，必须传输出路径。 |
| --force | 允许替换已有文件。目录需新建。 |
| --json | check/build 在标准输出写一条 JSON。退出码 0 表示成功，1 表示失败。 |
| --verify-layout | 追加 Chromium 双尺寸真实排版检查，缺依赖或排版异常会失败。 |

`ok` 表示命令是否成功，`output` 为成功生成的绝对路径。检查后还有 `theme`、`chapters`、`issues`。每条问题含 error 和 message。layout 取值为 not_run、passed、failed。基础检查包括内容解析、配图读取和缺字提示。完整验收另需安装浏览器，在仓库根执行：

```sh
python3 -m pip install "./magic-book-gen[check]"
python3 -m playwright install chromium
magic-book-gen check magic-book-gen/examples/journal.md --verify-layout --json
```

单个输入或网页提交上限 72 MiB，图片上限 4000 万像素。缺图或检查报错时修复源文件后重试。已有目录请换路径。

## AI 与设置

在[本机设置](http://127.0.0.1:8731/settings)维护新书默认值、阅读动效、图片压缩、模型和任务提示词。网页默认使用 `~/.config/magic-book-gen/model.json`。可通过 `serve --config` 指定本机私有文件。原版工程可直接导入，原版设置文件也可通过此参数选择。

AI 为可选项。可连接 Magpie 等本机兼容网关或 HTTPS 接口，地址包含版本路径，服务追加 /chat/completions。也可以在启动前设置 MAGIC_BOOK_API_BASE 和 MAGIC_BOOK_MODEL，密钥由环境变量 MAGIC_BOOK_API_KEY 提供。设置这三个变量中任一个时，整组连接参数由环境接管。测试连接会发送一次短句，生成建议会发送选定章稿，可能产生模型费用。关闭浏览器请求时，提供方仍可能继续运行。命令行制书不调用模型。

## Agent 与开发

将 [skills/magic-book-gen](skills/magic-book-gen) 复制到 Agent 的 Skills 目录，并在它使用的环境中安装命令行。支持命令执行的 Agent 也可直接阅读 [AGENTS.md](AGENTS.md)。制作前保留用户提供的原稿，完整验收时检查 layout 字段。

维护者在本子目录使用 uv。运行浏览器测试前安装 Playwright 依赖，并生成三本样书。Linux 可在 install 后添加 --with-deps。

```sh
uv sync --locked --extra dev
uv run --extra dev python -m playwright install chromium webkit
uv run --extra dev python -m magic_book_gen.publisher
uv run --extra dev python tests/test_cli.py
uv run --extra dev python tests/browser_suite.py
uv build
```

## 许可

生成器采用 [PolyForm Noncommercial 1.0.0](LICENSE)，源码公开、限制商业使用。另授予[成书许可](OUTPUT-LICENSE.md)，允许为自己或客户制作成书并销售和分发，随书保留声明。商业化制书服务、生成器集成及单独使用随包组件的边界见授权原文。[署名](NOTICE) · [素材及第三方许可](CREDITS.md) · [许可清单](project-license.json)
