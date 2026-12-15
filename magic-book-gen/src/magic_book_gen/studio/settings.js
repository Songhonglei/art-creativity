'use strict';
const web = window.bookWeb;
const byId = (id) => document.getElementById(id);
const form = byId('preferences');
let settings,
  dirty = false,
  testing = false;
const groups = {
  generation: {
    temperature: '温度',
    top_p: 'Top P',
    max_tokens: '最大输出（Token）',
    timeout: '请求超时（秒）',
    max_chars: '每章字符上限',
  },
  reading: { lineHeight: '行高倍数', readingRate: '阅读速度（字 / 分钟）' },
  motion: {
    turnMs: '双页翻页',
    singleTurnMs: '单页翻页',
    openMs: '开卷',
    closeMs: '合书',
    idleMs: '工具栏淡出延迟',
  },
  image: { previewSide: '阅读图长边（px）', zoomSide: '放大图长边（px）', quality: '图片质量（%）' },
};
function feedback(message, error = false, node = byId('message')) {
  node.textContent = message;
  node.classList.toggle('error', error);
}
async function api(name, payload) {
  if (web) return web.invoke(name, payload);
  const response = await fetch(
    '/api/' + name,
    payload
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      : {},
  );
  const data = await response.json();
  if (!response.ok) throw Error(data.error || '请求失败，请检查本机服务');
  return data;
}
function element(tag, value) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  return node;
}
function createFields() {
  for (const size of [16, 17, 19, 22, 26]) byId('size').add(new Option(size + ' px', size));
  for (const [group, labels] of Object.entries(groups)) {
    for (const [name, label] of Object.entries(labels)) {
      const wrap = element('div'),
        caption = element('label', label),
        input = element('input');
      const [min, max, step] = settings.limits[name];
      input.id = name;
      caption.htmlFor = name;
      input.type = 'number';
      input.min = min;
      input.max = max;
      input.step = step;
      input.inputMode = step === 1 ? 'numeric' : 'decimal';
      input.required = settings.defaults.generation[name] !== null;
      if (!input.required) input.placeholder = '模型默认';
      wrap.append(caption, input);
      byId(group + 'Fields').append(wrap);
    }
  }
  for (const task of Object.keys(settings.defaults.prompts)) {
    const details = element('details'),
      label = element('label', '任务提示词'),
      area = element('textarea');
    area.maxLength = 3000;
    area.required = true;
    area.id = 'prompt-' + task;
    label.htmlFor = area.id;
    const reset = element('button', '恢复此提示词');
    reset.type = 'button';
    reset.onclick = () => {
      area.value = settings.defaults.prompts[task];
      markDirty();
    };
    details.append(element('summary', task), label, area, reset);
    byId('promptFields').append(details);
  }
  const runtime = web
    ? [['设置保存在', '当前浏览器'], ['排版引擎', web.local ? '本机服务或浏览器' : '云函数或浏览器']]
    : [['连接配置', settings.managed ? '环境变量' : '本机配置文件'],
       ['设置文件', '启动时指定的配置，默认 ~/.config/magic-book-gen/model.json']];
  for (const [label, value] of [
    ['服务地址', location.origin],
    ['工程提交上限', settings.server.maxBytes / 1048576 + ' MiB（含图片编码）'],
    ...runtime,
  ])
    byId('runtime').append(element('dt', label), element('dd', String(value)));
}
function field(group, key) {
  return byId(group === 'prompts' ? 'prompt-' + key : key);
}
function fill(values) {
  for (const [key, value] of Object.entries(values)) {
    const input = byId(key);
    if (input.type === 'checkbox') input.checked = value;
    else input.value = value ?? '';
  }
}
function readValues() {
  const values = structuredClone(settings.values);
  for (const name of ['api_base', 'model']) values[name] = byId(name).value.trim();
  if (web) values.aiRoute = byId('aiRoute').value;
  values.enabled = byId('enabled').checked;
  for (const group of ['book', 'images', 'generation', 'prompts']) {
    for (const key of Object.keys(values[group])) {
      const input = field(group, key);
      if (input.type === 'checkbox') values[group][key] = input.checked;
      else if (input.type === 'number' || key === 'size')
        values[group][key] = input.value === '' ? null : Number(input.value);
      else values[group][key] = input.value.trim();
    }
  }
  return values;
}
let serverReady = false,
  serverText = '正在检查服务端模型…';
async function checkModel() {
  const info = await web.health().catch(() => null);
  serverReady = !!info?.ai?.available;
  serverText = serverReady
    ? '由服务端调用 ' +
      info.ai.host +
      ' 的 ' +
      info.ai.model +
      (info.ai.protected ? '，每次需要访问码。' : '。')
    : '服务端未配置模型或暂时不可用。可选浏览器直连，也可关闭 AI 继续制书。';
  if (settings) updateControls();
}
if (web) checkModel();
function updateControls() {
  const active = byId('enabled').checked;
  const managed = web && byId('aiRoute').value === 'server';
  byId('directSettings').hidden = managed;
  byId('api_base').disabled = byId('model').disabled = managed;
  if (web) byId('auth').textContent = managed
    ? serverText
    : '浏览器直接请求你指定的模型服务，密钥仅用于当次请求，不随设置保存。';
  byId('api_base').required = byId('model').required = active && !managed;
  byId('fetchModels').disabled = !byId('api_base').value.trim();
  byId('test').disabled = !active || testing || (managed && !serverReady);
  byId('zoomSide').setCustomValidity(
    +byId('zoomSide').value < +byId('previewSide').value ? '放大图尺寸不能小于阅读图尺寸' : '',
  );
}
function render() {
  const v = settings.values;
  if (web) byId('aiRoute').value = v.aiRoute || 'direct';
  fill({
    api_base: v.api_base,
    model: v.model,
    enabled: v.enabled,
    ...v.book,
    ...v.generation,
    ...v.images,
  });
  for (const [task, value] of Object.entries(v.prompts)) field('prompts', task).value = value;
  byId('api_base').readOnly = byId('model').readOnly = settings.managed;
  byId('auth').textContent = settings.managed
    ? '地址和模型由环境变量指定。' + (settings.hasKey ? '密钥已配置。' : '未提供独立密钥。')
    : '可选用兼容的本机网关或 HTTPS 服务。需要鉴权时，请通过服务环境变量配置密钥。';
  updateControls();
}
function markDirty() {
  dirty = true;
  feedback('未保存');
  feedback('', false, byId('testStatus'));
  updateControls();
}
form.addEventListener('input', markDirty);
byId('api_base').oninput = () => {
  byId('models').replaceChildren();
  byId('modelStatus').textContent = '';
};
form.addEventListener(
  'invalid',
  (e) => {
    const details = e.target.closest('details');
    if (details) details.open = true;
    feedback(e.target.labels?.[0]?.textContent + ' · ' + e.target.validationMessage, true);
  },
  true,
);
for (const btn of document.querySelectorAll('[data-reset]')) {
  btn.onclick = () => {
    const group = btn.dataset.reset;
    const defaults = settings.defaults[group] || settings.defaults.book;
    const keys =
      group === 'book'
        ? ['theme', 'intro', 'sound', 'scroll', 'size', ...Object.keys(groups.reading)]
        : Object.keys(groups[group] || defaults);
    fill(Object.fromEntries(keys.map((k) => [k, defaults[k]])));
    markDirty();
  };
}
byId('fetchModels').onclick = async () => {
  const status = byId('modelStatus');
  const endpoint = byId('api_base').value;
  feedback('正在读取模型…', false, status);
  try {
    const { models } = await api('models',{values: readValues()});
    if (endpoint !== byId('api_base').value) return;
    byId('models').replaceChildren(...models.map((name) => new Option(name, name)));
    feedback('已读取 ' + models.length + ' 个模型，可输入名称筛选。', false, status);
    byId('model').focus();
    byId('model').select();
  } catch (error) {
    feedback(error.message, true, status);
  }
};
byId('test').onclick = async () => {
  if (!form.reportValidity()) return;
  const status = byId('testStatus');
  const values = readValues();
  testing = true;
  byId('test').disabled = true;
  feedback('正在测试连接…', false, status);
  try {
    await api('test-model', { values });
    if (status.textContent) feedback('模型已回复，连接测试通过。', false, status);
  } catch (error) {
    if (status.textContent) feedback(error.message, true, status);
  } finally {
    testing = false;
    updateControls();
  }
};
form.onsubmit = async (event) => {
  event.preventDefault();
  const values = readValues();
  byId('commit').disabled = true;
  form.inert = true;
  feedback('正在保存…');
  try {
    settings = await api('settings', { values, revision: settings.revision });
    render();
    dirty = false;
    feedback('已保存 · AI 参数下次调用生效，阅读默认值用于新书');
    try {
      localStorage.setItem(web?.notification || 'magic-book:settings', settings.revision);
    } catch {}
  } catch (error) {
    feedback(error.message + '。本页输入已保留。', true);
  } finally {
    form.inert = false;
    byId('commit').disabled = false;
  }
};
window.addEventListener('beforeunload', (event) => {
  if (dirty) {
    event.preventDefault();
    event.returnValue = true;
  }
});
if (document.referrer && new URL(document.referrer).pathname === (web ? new URL('./', location.href).pathname : '/studio')) {
  byId('return').textContent = '关闭设置';
  byId('return').onclick = (event) => {
    event.preventDefault();
    window.close();
  };
}
const links = [...document.querySelectorAll('nav a')];
function highlight() {
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 1;
  const current = atBottom
    ? links.at(-1)
    : links
        .filter((link) => document.querySelector(link.hash).getBoundingClientRect().top <= 190)
        .at(-1) || links[0];
  for (const link of links) {
    if (link === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
api('settings')
  .then((data) => {
    settings = data;
    createFields();
    render();
    form.hidden = false;
    byId('commit').disabled = false;
    feedback(web ? '当前浏览器的设置' : '本机设置');
    if (links.some((link) => link.hash === location.hash))
      document.querySelector(location.hash).scrollIntoView();
    highlight();
    document.addEventListener('scroll', highlight, { passive: true });
  })
  .catch((error) => feedback(error.message, true));
