'use strict';
importScripts('./runtime/pyodide.js');
let engine;
async function init(id) {
  const indexURL = new URL('./runtime/', self.location.href).href;
  const archive = fetch(indexURL + 'book-v2.zip').then((r) => {
    if (!r.ok) throw Error('资源下载失败');
    return r.arrayBuffer();
  });
  const py = await loadPyodide({ indexURL, packages: ['fonttools', 'pillow', 'brotli'] });
  postMessage({ id, progress: '正在准备中文字体…' });
  py.unpackArchive(await archive, 'zip');
  py.runPython(`
from magic_book_gen.generate import generate as compile_result
import json
def generate(path,raw):
    try:
        out=compile_result(path,json.loads(raw))
        return out if path=='zip' else json.dumps(out,ensure_ascii=False)
    except ValueError as e:
        return '!' + str(e)[:150]
`);
  return py.globals.get('generate');
}
self.onmessage = async ({ data: { id, path, raw } }) => {
  try {
    const run = await (engine ??= init(id));
    postMessage({ id, progress: '正在排版和嵌入字体…' });
    const result = run(path, raw);
    if (typeof result === 'string') {
      postMessage(result.startsWith('!') ? { id, error: result.slice(1) } : { id, json: result });
    } else {
      const zip = result.toJs();
      result.destroy();
      postMessage({ id, zip }, [zip.buffer]);
    }
  } catch (e) {
    console.warn(e.name);
    engine = null;
    postMessage({ id, error: '制书未完成，请检查网络和书稿后重试，原稿已保留' });
  }
};
