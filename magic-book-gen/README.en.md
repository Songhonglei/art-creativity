# Magic Book Gen

Publish a UTF-8 Markdown manuscript, text file or version 1 studio project as a self-contained HTML book, static folder or ZIP. The Chinese-language studio and command line share one renderer. No account or AI service is required.

The optional [Web and CloudBase deployment guide](deploy/README.md) covers the loopback web server, Python event function and in-browser fallback. The offline CLI works independently.

## Quick start

Use Python 3.10+ in a virtual environment. From the repository root run:

```sh
python3 -m pip install ./magic-book-gen
magic-book-gen serve --port 0
```

Visit the printed loopback URL. To build without a server:

```sh
magic-book-gen build magic-book-gen/examples/journal.md --format html -o journal.html --json
```

Use `--format folder` or `--format zip` with a fresh output path for static hosting. The default theme is forest. Use `--theme dawn` for terracotta. Image paths resolve under the manuscript's directory or an explicit `--assets` root. The CLI reads embedded images in studio projects. Missing or out-of-root images fail the build. Save a project before closing the studio to edit it later.

For browser layout checks, install `python3 -m pip install "./magic-book-gen[check]"` and `python3 -m playwright install chromium`. Use `check` or `build` with `--verify-layout --json`. Check for exit code 0 and `layout: passed`. Without the flag layout is `not_run`. See [agent workflow](skills/magic-book-gen/SKILL.md) and [CLI reference](README.md).

Offline commands never call an AI model. The optional studio AI uses a local gateway or HTTPS chat-completions endpoint. Set MAGIC_BOOK_API_BASE, MAGIC_BOOK_MODEL and, if needed, MAGIC_BOOK_API_KEY together in the service environment. AI suggestions send one selected chapter and may incur fees.

The generator is source-available under [PolyForm Noncommercial](LICENSE). [Additional permission](OUTPUT-LICENSE.md) allows making and selling finished books with the included runtime and original themes. Preserve notices. [Credits](CREDITS.md).
