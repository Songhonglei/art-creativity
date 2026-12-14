---
name: magic-book-gen
description: "将用户提供的 Markdown、TXT 或魔法书工程制作成可独立阅读的翻页书。用于用户要离线 HTML、静态目录或 ZIP、主题排版、配图检查和翻页阅读验收时。Use when a user wants to turn a manuscript into an offline HTML flipbook or validate its layout."
---

# Magic Book Gen

## 依赖

需要 Python 3.10+ 和已安装的 magic-book-gen。先执行 `magic-book-gen --help`。若命令缺失，使用安装该包的解释器执行 `python3 -m magic_book_gen --help`。两者均不可用时，在获准的虚拟环境中从仓库的 magic-book-gen 子目录安装。仅有此 Skill 时，安装来源见 [使用说明](README.md)。

完整排版验证需要可选的 Playwright 和 Chromium。在项目目录内使用 `python3 -m pip install ".[check]"`，再运行 `python3 -m playwright install chromium`。Windows 可使用当前虚拟环境的 python。基本制书无需模型或浏览器。

## 制书流程

1. 使用用户指定的 UTF-8 稿件。用户直接提供文本时，将其作为正文写入任务目录内的新稿件。保留文字、插图和顺序，改写或调用外部服务需有对应授权。
2. 按用户指定选择 html 单文件、folder 静态目录或 zip 压缩包，未指定时交付 html。选择新输出路径。示例中的 book.md 和 book.html 替换为实际路径，带空格的路径作为一个参数传入。
3. 运行下面的命令。build 会先进行基础检查，只检查时使用 check。已安装浏览器或用户要求完整验收时，在命令末尾加 `--verify-layout`。

```sh
magic-book-gen check book.md --json
magic-book-gen build book.md --format html --output book.html --json
```

4. 检查退出码与 JSON。只有退出码 0、ok 为 true 且 build 的 output 实际存在时才交付文件。说明章节数、主题、产物路径和 issues 中的警告。layout 为 passed 表示桌面与手机视口均通过，not_run 表示只做了基础检查，failed 表示排版验证失败。

## 选项与恢复

- 输入支持 Markdown、TXT 和版本 1 的工程 JSON。相对图片默认从稿件目录读取，用 `--assets` 指定其他图片根目录，`--cover` 指向其中的相对图片。缺图时核对路径，禁止读取资源根目录外的文件或自行下载远程素材。
- `--theme forest` 为夜航，`--theme dawn` 为晨曦。覆盖书名和作者用 `--title`、`--author`，显示或跳过开卷用 `--intro`、`--no-intro`。默认沿用工程值或新书默认值。显式设置文件用 `--config`。输出目录必须是新目录。
- 非零退出时检查 issues。修正具体问题后重试，重复失败时说明原因。输出冲突时改用新路径，只有用户明确允许覆盖已有文件时才使用 `--force`。完整验收依赖缺失时补齐依赖再验收，无法安装时标明未验收。
- folder 交付整个目录，zip 保留包内结构。保留随书许可和署名。对外发布须有相应授权。
