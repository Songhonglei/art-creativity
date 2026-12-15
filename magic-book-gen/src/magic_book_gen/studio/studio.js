'use strict';
const web = window.bookWeb;
const sampleUrl = theme => web ? './' + theme + '.html' : '/?theme=' + theme;
const $ = (q) => document.querySelector(q);
const reader = $('#reader'),
  stage = $('#stage'),
  source = $('#source');
const text = (tag, value) => {
  const el = document.createElement(tag);
  el.textContent = value;
  return el;
};
function button(label, fn) {
  const el = text('button', label);
  el.onclick = fn;
  return el;
}
let id = crypto.randomUUID(),
  images = {},
  result = null,
  revision = 0,
  queuedRevision = null,
  busy = false,
  phone = false;
function status(message, error = false) {
  $('#message').textContent = message;
  $('#message').classList.toggle('error', error);
}
function dimensions() {
  const w = phone ? 390 : 1280,
    h = phone ? 844 : 780;
  reader.width = w;
  reader.height = h;
  reader.style.transform = 'scale(' + Math.min(stage.clientWidth / w, stage.clientHeight / h) + ')';
  $('#wide').setAttribute('aria-pressed', !phone);
  $('#narrow').setAttribute('aria-pressed', phone);
}
new ResizeObserver(dimensions).observe(stage);
$('#wide').onclick = () => {
  phone = false;
  dimensions();
};
$('#narrow').onclick = () => {
  phone = true;
  dimensions();
};
$('#full').onclick = async () => {
  try {
    await stage.requestFullscreen();
  } catch {
    status('浏览器未允许全屏，可下载 HTML 打开', true);
  }
};
$('#open').onclick = () => $('#project').click();
$('#import').onclick = () => $('#document').click();
$('#image').onclick = () => $('#photos').click();
let reading = {},
  imageSettings = { previewSide: 1080, zoomSide: 2600, quality: 89 };
let localDefaults = null,
  modelRevision = null;
function bookDefaults() {
  if (!localDefaults) return {};
  const { theme, intro, sound, ...reading } = localDefaults;
  return { theme, intro, sound, reading };
}
function applyReading(book) {
  $('#theme').value = book.theme === 'dawn' ? 'dawn' : 'forest';
  $('#intro').checked = book.intro ?? true;
  $('#sound').checked = !!book.sound;
  reading = book.reading || {};
}
$('#applyDefaults').onclick = () => {
  applyReading(bookDefaults());
  changed();
  build();
};
function project() {
  return {
    version: 1,
    id,
    source: source.value,
    reading,
    images,
    plain: $('#format').value === 'txt',
    title: $('#title').value,
    author: $('#author').value,
    cover: $('#cover').value,
    theme: $('#theme').value,
    intro: $('#intro').checked,
    sound: $('#sound').checked,
  };
}
function changed() {
  revision++;
  result = null;
  clearSuggestion();
  $('#part').replaceChildren();
  $('#undo').hidden = true;
  $('#export').disabled = true;
  $('#length').textContent = source.value.replace(/\s/g, '').length + ' 字';
  $('#breakPage').disabled = $('#format').value === 'txt';
  $('#checks').textContent = '生成预览后检查桌面和手机排版';
  $('#chapters').replaceChildren(text('small', '请先生成预览'));
  status('书稿已更新');
}
for (const field of ['title', 'author', 'source', 'cover', 'intro', 'sound', 'format']) {
  $('#' + field).addEventListener('input', changed);
}
$('#theme').addEventListener('change', () => {
  changed();
  build();
});
function insert(value) {
  source.setRangeText(value, source.selectionStart, source.selectionEnd, 'end');
  source.focus();
  changed();
}
function markdown() {
  if ($('#format').value === 'txt') {
    $('#format').value = 'md';
    status('已切换至 Markdown');
  }
}
$('#breakPage').onclick = () => insert('\n\n---\n\n');
function insertPhoto(name) {
  markdown();
  insert(
    '\n\n![' +
      name.replace(/\.[^.]+$/, '').replace(/[[\]]/g, '') +
      '](<' +
      encodeURIComponent(name) +
      '>)\n\n',
  );
}
function listImages(cover = $('#cover').value) {
  $('#assets').replaceChildren();
  $('#cover').replaceChildren(new Option('默认装帧', ''));
  for (const [name, img] of Object.entries(images)) {
    $('#cover').add(new Option(name, name));
    const row = text('div', ''),
      thumb = new Image();
    thumb.src = img.src;
    row.className = 'asset';
    row.append(
      thumb,
      text('span', name),
      button('插入', () => insertPhoto(name)),
      button('移除', () => {
        delete images[name];
        listImages();
        changed();
      }),
    );
    $('#assets').append(row);
  }
  $('#cover').value = images[cover] ? cover : '';
}
function restore(p) {
  if (
    p.version !== 1 ||
    typeof p.source !== 'string' ||
    typeof p.images !== 'object' ||
    p.images === null
  )
    throw Error('请选择由制书台保存的工程');
  for (const img of Object.values(p.images)) {
    if (!/^data:image\/(png|jpeg|webp|gif);base64,/.test(img?.src))
      throw Error('工程内有无法读取的图片');
  }
  id = p.id || crypto.randomUUID();
  source.value = p.source;
  images = p.images;
  $('#title').value = p.title || '';
  $('#author').value = p.author || '';
  $('#format').value = p.plain ? 'txt' : 'md';
  applyReading(p);
  listImages(p.cover);
  changed();
}
function selected(selector, handler) {
  const el = $(selector);
  el.onchange = async () => {
    const files = Array.from(el.files);
    el.value = '';
    if (!files.length) return;
    try {
      await handler(files);
    } catch (err) {
      status(err.message || '读取失败，请检查文件', true);
    }
  };
}
function replaceable() {
  return !source.value.trim() || confirm('将替换当前书稿。需要保留时请先保存工程。');
}
selected('#project', async ([file]) => {
  const p = JSON.parse(await file.text());
  if (replaceable()) {
    restore(p);
    await build();
  }
});
selected('#document', async ([file]) => {
  const raw = await file.text();
  if (!replaceable()) return;
  const plain = /\.txt$/i.test(file.name);
  const heading = plain ? '' : raw.match(/^#\s+(.+)$/m)?.[1];
  restore({
    version: 1,
    ...bookDefaults(),
    theme: $('#theme').value,
    title: heading || file.name.replace(/\.[^.]+$/, ''),
    source: raw,
    plain,
    images: {},
  });
  await build();
});
function scaled(bitmap, limit) {
  const ratio = Math.min(1, limit / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', imageSettings.quality / 100);
}
selected('#photos', async (files) => {
  for (const file of files) {
    const image = await createImageBitmap(file);
    const photo = { src: scaled(image, imageSettings.previewSide) };
    if (
      Math.max(image.width, image.height) > imageSettings.previewSide &&
      imageSettings.zoomSide > imageSettings.previewSide
    )
      photo.full = scaled(image, imageSettings.zoomSide);
    image.close();
    images[file.name] = photo;
    listImages();
    changed();
    if (
      files.length === 1 &&
      !source.value.includes(file.name) &&
      !source.value.includes(encodeURIComponent(file.name))
    ) {
      insertPhoto(file.name);
    }
  }
  status('配图已加载，可插入正文或设为封面');
});
$('#sample').onclick = () => {
  if (!replaceable()) return;
  restore({
    version: 1,
    ...bookDefaults(),
    theme: $('#theme').value,
    title: '海上灯塔',
    author: '远行者',
    images: {},
    source:
      '# 潮水留下的信\n\n傍晚，退潮的海岸露出一条石路。我沿着石路走到灯塔脚下，拾起一枚白色的贝壳。\n\n> 请把耳朵贴近海面。\n\n贝壳里传来的声音，像远处有人在翻一本厚厚的书。\n\n# 塔顶的风\n\n螺旋梯的最后一级通向风里。灯塔照亮了大海，也照亮了我走来的路。',
  });
  build();
};
async function request(path, payload, signal) {
  if (web) return web.request(path, payload, signal, status);
  const response = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
  if (!response.ok) {
    const info = await response.json().catch(() => ({}));
    throw Error(info.error || '本机服务异常，请重试');
  }
  return path === 'zip' ? response.blob() : response.json();
}
function preview(html, frame) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      clearInterval(loop);
      reject(Error('预览加载超时，请检查书稿后重试'));
    }, 30000);
    const old = frame.contentDocument;
    frame.srcdoc = html;
    const loop = setInterval(() => {
      const doc = frame.contentDocument;
      if (doc === old || !doc?.body?.dataset.ready) return;
      clearInterval(loop);
      clearTimeout(timer);
      resolve();
    }, 30);
  });
}
function moveChapter(n, step) {
  const blocks = [...result.sections];
  const pos = result.chapters[n].sourceIndex;
  const other = result.chapters[n + step].sourceIndex;
  [blocks[pos], blocks[other]] = [blocks[other], blocks[pos]];
  source.value = blocks.map((s) => s.replace(/\n+$/, '')).join('\n\n');
  changed();
  build();
}
function chapterList() {
  $('#chapters').replaceChildren();
  $('#part').replaceChildren();
  result.chapters.forEach((ch, n) => {
    $('#part').add(new Option(ch.title, n));
    const row = text('div', '');
    row.className = 'chapter';
    row.append(text('span', ch.title));
    if (n) row.append(button('上移', () => moveChapter(n, -1)));
    if (n < result.chapters.length - 1) row.append(button('下移', () => moveChapter(n, 1)));
    row.append(button('查看', () => reader.contentWindow.previewChapter(n)));
    $('#chapters').append(row);
  });
}
async function inspectBook(data) {
  const frame = document.createElement('iframe');
  frame.style.cssText =
    'position:fixed;left:-3000px;top:0;visibility:hidden;width:390px;height:844px';
  frame.title = '检查排版';
  document.body.append(frame);
  try {
    await preview(data.html, frame);
    const mobile = await frame.contentWindow.checkLayout();
    frame.style.width = '1280px';
    frame.style.height = '720px';
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const desktop = await frame.contentWindow.checkLayout();
    return [...mobile, ...desktop];
  } finally {
    frame.remove();
  }
}
function showChecks(issues) {
  const box = $('#checks');
  box.replaceChildren();
  if (!issues.length) box.append(text('span', '桌面与手机排版检查通过'));
  for (const item of issues) {
    const link = button(item.message, () => {
      if (item.chapter != null) reader.contentWindow.previewChapter(item.chapter);
      if (item.message.startsWith('缺少图片')) $('#photos').click();
    });
    if (item.chapter == null) link.disabled = true;
    box.append(link);
  }
}
function previewSample() {
  const theme = $('#theme');
  const url = sampleUrl(theme.value);
  if (reader.getAttribute('src') !== url) reader.src = url;
  reader.removeAttribute('srcdoc');
  $('#checks').textContent = '样书《星夜观测手记》 · ' + theme.selectedOptions[0].textContent;
  status('粘贴或导入书稿后即可制书');
  if (innerWidth <= 830) stage.scrollIntoView({ block: 'center' });
}
async function build() {
  // If the theme changes during an in-flight layout check, render only the
  // newest requested revision when that check releases its preview frame.
  if (busy) {
    queuedRevision = revision;
    return;
  }
  if (!source.value.trim()) {
    previewSample();
    return;
  }
  const stamp = revision;
  busy = true;
  $('#build').disabled = true;
  $('#export').disabled = true;
  status('正在排版…');
  try {
    const data = await request('build', project());
    if (revision !== stamp) return;
    status('正在检查书页…');
    const [, checks] = await Promise.all([preview(data.html, reader), inspectBook(data)]);
    if (revision !== stamp) return;
    data.issues.push(...checks);
    result = data;
    chapterList();
    showChecks(data.issues);
    const count = data.issues.filter((x) => x.error).length;
    $('#export').disabled = count > 0;
    const where = web?.renderedBy ? ' · ' + web.renderedBy : '';
    status(count ? '需修复 ' + count + ' 项' : data.chapters.length + ' 章 · 已生成预览' + where, !!count);
    if (innerWidth <= 830) stage.scrollIntoView({ block: 'center' });
  } catch (error) {
    if (revision === stamp) status(error.message, true);
  } finally {
    busy = false;
    $('#build').disabled = false;
    const rebuild = queuedRevision === revision && revision !== stamp;
    queuedRevision = null;
    if (rebuild) await build();
  }
}
$('#build').onclick = build;
function download(blob, extension) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = ($('#title').value.trim() || '魔法书').replace(/[\\/:*?"<>|]/g, '-') + extension;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
$('#save').onclick = () =>
  download(new Blob([JSON.stringify(project())], { type: 'application/json' }), '.book.json');
$('#export').onclick = () => {
  const mb = new Blob([result.html]).size / 1048576;
  $('#estimate').textContent =
    '约 ' + mb.toFixed(1) + ' MB，双击即可阅读。' + (mb > 8 ? '图片较多，建议用静态文件夹。' : '');
  $('#report').textContent = result.chapters.length + ' 章 · 已检查桌面和手机排版';
  $('#downloadStatus').textContent = '';
  $('#downloads').showModal();
};
$('#cancel').onclick = () => $('#downloads').close();
$('#html').onclick = () =>
  download(new Blob([result.html], { type: 'text/html;charset=utf-8' }), '.html');
$('#zip').onclick = async () => {
  $('#zip').disabled = true;
  try {
    $('#downloadStatus').textContent = '正在打包…';
    const zip = await request('zip', project());
    download(zip, '.zip');
    $('#downloadStatus').textContent = '已生成 ZIP';
  } catch (err) {
    $('#downloadStatus').textContent = err.message;
  } finally {
    $('#zip').disabled = false;
  }
};
function insertCard(name, body) {
  markdown();
  insert('\n\n```' + name + '\n' + body + '\n```\n\n');
}
$('#star').onclick = () => insertCard('book-star', '星盘中藏着什么？\n一条沿着月光延伸的小路。');
$('#authorNote').onclick = () => insertCard('book-note', '在这里写下作者批注。');
let pending = null,
  undoSource = null;
function clearSuggestion() {
  if (pending) pending.abort();
  $('#suggestion').hidden = true;
  $('#aiStatus').textContent = '';
}
$('#discard').onclick = clearSuggestion;
$('#part').onchange = $('#task').onchange = clearSuggestion;
$('#stop').onclick = () => pending?.abort();
async function localSettings() {
  const response = await fetch('/api/settings');
  const data = await response.json();
  if (!response.ok) throw Error(data.error);
  return data;
}
async function refreshSettings() {
  const data = await (web ? web.settings() : localSettings());
  const settings = data.values;
  localDefaults = settings.book;
  modelRevision = data.revision;
  imageSettings = settings.images;
  $('#applyDefaults').disabled = false;
  if (!revision) {
    applyReading(bookDefaults());
    if (
      settings.book.theme === 'dawn' ||
      reader.hasAttribute('srcdoc') ||
      reader.getAttribute('src') !== (web ? './forest.html' : '/')
    ) {
      reader.src = sampleUrl(settings.book.theme);
      $('#checks').textContent =
        '样书《星夜观测手记》 · ' + $('#theme').selectedOptions[0].textContent;
    }
  }
  if (web && settings.aiRoute === 'server') {
    const info = await web.health().catch(() => null);
    const ai = info?.ai;
    $('#aiControls').hidden = !(settings.enabled && ai?.available);
    $('#provider').textContent = !settings.enabled
      ? '请在设置中启用 AI 加工。'
      : ai?.available
        ? '仅将所选章节经服务端发给 ' + ai.host + ' 的 ' + ai.model + '，可能产生费用。'
        : '服务端模型暂不可用，可在设置中切换为浏览器直连。';
    return;
  }
  const enabled = settings.enabled && settings.api_base && settings.model;
  $('#aiControls').hidden = !enabled;
  const host = enabled ? new URL(settings.api_base).host : '';
  const provider = host;
  $('#provider').textContent = enabled
    ? '生成建议时，仅将所选章节经 ' +
      provider +
      ' 提交给 ' +
      settings.model +
      '。可能消耗套餐额度或产生费用，停止后服务端可能仍在处理。'
    : '请在「设置」中配置模型并启用 AI 加工。';
}
function loadSettings() {
  refreshSettings().catch(() => {
    $('#aiControls').hidden = true;
    $('#provider').textContent = web ? '请检查浏览器存储权限和网络。' : '无法读取设置，请检查本机服务。';
  });
}
loadSettings();
window.addEventListener('storage', (event) => {
  if (event.key === (web?.notification || 'magic-book:settings')) loadSettings();
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) loadSettings();
});
$('#ask').onclick = async () => {
  if (!result) {
    $('#aiStatus').textContent = '请先生成预览，再选择章节。';
    return;
  }
  clearSuggestion();
  const section = result.chapters[$('#part').selectedIndex];
  const original = result.sections[section.sourceIndex];
  const task = $('#task').value;
  const controller = new AbortController();
  pending = controller;
  $('#ask').disabled = true;
  $('#stop').hidden = false;
  $('#aiStatus').textContent = '正在生成建议…';
  try {
    const reply = await request(
      'suggest',
      { chapter: original, task, revision: modelRevision },
      controller.signal,
    );
    if (controller.signal.aborted) return;
    $('#original').value = original;
    $('#proposal').value = reply.draft;
    $('#suggestion').hidden = false;
    $('#apply').textContent = task === '改编本章' ? '替换本章' : '插入本章';
    $('#aiStatus').textContent = '请核对建议稿后再应用。';
  } catch (err) {
    $('#aiStatus').textContent = controller.signal.aborted ? '已停止，原稿已保留。' : err.message;
  } finally {
    $('#ask').disabled = false;
    $('#stop').hidden = true;
    pending = null;
  }
};
$('#apply').onclick = async () => {
  if (!result || busy) return;
  const draft = $('#proposal').value.trim();
  if (!draft) {
    $('#aiStatus').textContent = '建议稿为空，请补充内容';
    return;
  }
  const sections = [...result.sections];
  const n = result.chapters[$('#part').selectedIndex].sourceIndex;
  const task = $('#task').value;
  const raw = sections[n];
  if (raw !== $('#original').value) {
    clearSuggestion();
    return;
  }
  undoSource = source.value;
  if (task === '改编本章') sections[n] = draft + '\n\n';
  else if (task === '章节结构建议' || task === '插图提示')
    sections[n] = raw + '\n\n' + draft + '\n\n';
  else {
    const title = raw.match(/^# [^\n]*\n/)?.[0] || '';
    sections[n] = title + '\n' + draft + '\n\n' + raw.slice(title.length);
  }
  source.value = sections.join('');
  changed();
  $('#undo').hidden = false;
  await build();
};
$('#undo').onclick = () => {
  if (undoSource === null || busy) return;
  source.value = undoSource;
  undoSource = null;
  changed();
  build();
};
