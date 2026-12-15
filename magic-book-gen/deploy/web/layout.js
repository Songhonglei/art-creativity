'use strict';
(() => {
  const $ = (query) => document.querySelector(query);
  const method = $('#layoutMethod'),
    choice = $('#layoutChoice');
  const choiceKey = 'magic-book-gen:layout:2:' + location.pathname;

  if (backend.local) {
    method.querySelector('option[value="cloud"]').remove();
    method.querySelector('option[value=""]').remove();
    method.value = 'local';
  } else {
    method.querySelector('option[value="local"]').remove();
    try {
      const saved = sessionStorage.getItem(choiceKey);
      if (['cloud', 'browser'].includes(saved)) method.value = saved;
    } catch {}
  }
  function showMethod() {
    $('#layoutNote').textContent = {
      '': '首次制书时选择是否将书稿和配图发送到云端。',
      cloud: '预览和打包会发送书稿及配图到云端。大工程自动在浏览器处理。',
      local: '使用这台电脑的 Web 服务排版，稿件不发往云端。',
      browser: '制书不上传稿件。首次使用需下载约 34 MiB 的引擎及字体。',
    }[method.value];
  }
  function saveMethod() {
    showMethod();
    if (!backend.local)
      try {
        sessionStorage.setItem(choiceKey, method.value);
      } catch {}
  }
  method.onchange = saveMethod;
  showMethod();

  async function choose() {
    if (method.value) return method.value;
    const selected = await new Promise((resolve) => {
      choice.onclose = () => resolve(choice.returnValue);
      choice.returnValue = '';
      choice.showModal();
    });
    if (!['cloud', 'browser'].includes(selected)) throw Error('已取消排版，原稿已保留');
    method.value = selected;
    saveMethod();
    return selected;
  }
  async function request(path, payload, signal, status) {
    if (path === 'suggest') return window.bookWeb.invoke(path, payload, signal);
    const raw = JSON.stringify(payload);
    const size = new Blob([raw]).size;
    if (size > 72 * 1024 * 1024) throw Error('书稿和配图合计请控制在 72 MiB 以内');
    const large =
      !backend.local &&
      (size > 1536 * 1024 || payload.source.length > 100000 || Object.keys(payload.images).length > 80);
    const mode = large ? 'browser' : await choose();
    const update = (msg) => {
      if (path === 'zip') $('#downloadStatus').textContent = msg;
      else status(msg);
    };

    method.disabled = true;
    let reason = large ? '大工程，已切换至浏览器' : '';
    try {
      if (mode !== 'browser') {
        update(mode === 'local' ? '正在本机排版…' : '正在云端排版…');
        try {
          const out = await backend.call(path, raw);
          if (path === 'zip') {
            if (!out.zip) throw Error('无效的压缩包');
            return new Blob([Uint8Array.from(atob(out.zip), (c) => c.charCodeAt(0))], {
              type: 'application/zip',
            });
          }
          if (!out.html || !Array.isArray(out.chapters)) throw Error('无效的排版结果');
          window.bookWeb.renderedBy = mode === 'local' ? '本机服务' : '云端';
          return out;
        } catch (err) {
          if (err.invalid) throw err;
          reason = '服务暂不可用，已切换至浏览器';
        }
      }
      if (reason) update(reason + '，正在加载引擎…');
      const result = await inBrowser(path, raw, reason, update);
      if (path === 'build') window.bookWeb.renderedBy = reason || '浏览器';
      return result;
    } finally {
      method.disabled = false;
    }
  }
  async function inBrowser(path, raw, reason, update) {
    if (!worker) {
      worker = new Worker('./engine.js?v=2');
      worker.onmessage = ({ data }) => {
        if (data.progress) {
          jobs.get(data.id)?.update(data.progress);
          return;
        }
        const job = jobs.get(data.id);
        if (!job) return;
        jobs.delete(data.id);
        clearTimeout(job.timer);
        if (data.error) job.reject(Error(data.error));
        else
          job.resolve(
            data.zip ? new Blob([data.zip], { type: 'application/zip' }) : JSON.parse(data.json),
          );
      };
      worker.onerror = () => resetEngine('制书引擎加载失败，请检查网络后重试');
      if (!reason && path === 'build') update('首次载入排版引擎和字体…');
    }
    return new Promise((resolve, reject) => {
      const id = ++seq;
      const timer = setTimeout(
        () => resetEngine('排版超时，原稿已保留，请检查网络或缩小工程后重试'),
        180000,
      );
      jobs.set(id, { resolve, reject, timer, update });
      worker.postMessage({ id, path, raw });
    });
  }
  let worker,
    seq = 0;
  const jobs = new Map();
  function resetEngine(msg) {
    worker?.terminate();
    worker = null;
    for (const { timer, reject } of jobs.values()) {
      clearTimeout(timer);
      reject(Error(msg));
    }
    jobs.clear();
  }
  window.bookWeb.request = request;
})();
