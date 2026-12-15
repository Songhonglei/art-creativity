'use strict';
const backend = (() => {
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
  const root = new URL('./api/', location.href);
  async function call(action, raw, signal, access = '') {
    const controller = new AbortController();
    const abort = () => controller.abort();
    if (signal?.aborted) throw Error('操作已停止');
    signal?.addEventListener('abort', abort);
    const timeout = setTimeout(abort, action === 'health' ? 6000 : local ? 125000 : 35000);
    try {
      const headers = {};
      if (access) headers['X-Book-Access'] = access;
      if (raw) headers['Content-Type'] = 'application/json';
      const res = await fetch(new URL(action, root), {
        method: raw ? 'POST' : 'GET',
        body: raw,
        headers,
        cache: 'no-store',
        signal: controller.signal,
        credentials: 'omit',
        mode: 'same-origin',
        redirect: 'error',
      });
      const data = await res.json();
      if (!res.ok) {
        const err = Error(data.error || '服务暂不可用');
        err.invalid = res.status === 400 && !!data.error;
        throw err;
      }
      return data;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', abort);
    }
  }
  let info;
  async function health() {
    if (!info)
      info = call('health')
        .then((d) => {
          if (!d.ok || d.version !== 2 || d.mode !== (local ? 'local' : 'cloud'))
            throw Error('服务类型不匹配');
          return d;
        })
        .catch((e) => {
          info = null;
          throw e;
        });
    return info;
  }
  async function assist(action, values, payload, signal) {
    const { ai } = await health();
    if (!ai.available) throw Error('服务端暂未配置模型，请改用浏览器直连');
    let access = '';
    if (ai.protected) {
      access = await new Promise((resolve) => {
        const dialog = document.createElement('dialog');
        dialog.innerHTML =
          '<h2>服务端 AI</h2><label>制书台访问码<input type="password" autocomplete="off"></label><p>仅用于本次请求，请勿填入模型密钥。</p><button>取消</button><button class="primary">继续</button>';
        const field = dialog.querySelector('input');
        dialog.querySelector('button').onclick = () => dialog.close();
        dialog.querySelector('.primary').onclick = () => dialog.close('ok');
        field.onkeydown = (e) => {
          if (e.key === 'Enter') dialog.close('ok');
        };
        dialog.onclose = () => {
          resolve(dialog.returnValue === 'ok' ? field.value.trim() : '');
          field.value = '';
          dialog.remove();
        };
        document.body.append(dialog);
        dialog.showModal();
        field.focus();
      });
      if (!access) throw Error('未提供访问码，未调用模型');
    }
    const { generation, prompts } = values;
    const { task, chapter } = payload;
    return call(action, JSON.stringify({ generation, prompts, task, chapter }), signal, access);
  }
  return { local, call, health, assist };
})();
