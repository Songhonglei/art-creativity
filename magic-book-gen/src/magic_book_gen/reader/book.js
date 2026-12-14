'use strict';
const book = JSON.parse(document.querySelector('#data').textContent);
const $ = (selector) => document.querySelector(selector);
const spread = $('#spread'),
  menu = $('#menu'),
  tools = $('#tools');
const make = (tag, cls = '', text = '') => {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  return node;
};
const paths = {
  expand: 'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4',
  contract: 'M4 8h4V4m8 0v4h4M4 16h4v4m8 0v-4h4',
  note: 'M5 4h9M5 9h6M5 14h3M4 20h16M11 16l1-4 7-7 3 3-7 7z',
  silent: 'M11 4L5 9H2v6h3l6 5zM16 9l6 6m0-6l-6 6',
  sound: 'M11 4L5 9H2v6h3l6 5zM15 8q4 4 0 8m3-11q7 7 0 14',
  list: 'M3 6h2m4 0h12M3 12h2m4 0h12M3 18h2m4 0h12',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
};
function icons() {
  for (const el of document.querySelectorAll('[data-icon]')) {
    el.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
      paths[el.dataset.icon] +
      '"/></svg>';
  }
}
function action(label, fn, cls = '') {
  const button = make('button', cls, label);
  button.onclick = fn;
  return button;
}
let noticeTimer;
function notify(text) {
  $('#status').textContent = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($('#status').textContent = ''), 2600);
}
function dialog(title, cls = '') {
  tools.replaceChildren();
  $('#heading').textContent = title;
  menu.className = cls;
  menu.setAttribute('aria-label', title);
  if (!menu.open) menu.showModal();
  menu.scrollTop = 0;
}
$('#dismiss').onclick = () => menu.close();
menu.addEventListener('click', (e) => {
  const r = menu.getBoundingClientRect();
  if (
    e.target === menu &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    menu.close();
});
const storageKey = 'folio:' + book.id;
function load(name, fallback) {
  if (location.href === 'about:srcdoc') return fallback;
  try {
    return JSON.parse(localStorage.getItem(storageKey + name)) ?? fallback;
  } catch {
    return fallback;
  }
}
function save(name, value) {
  if (location.href === 'about:srcdoc') return true;
  try {
    localStorage.setItem(storageKey + name, JSON.stringify(value));
    return true;
  } catch {
    notify('浏览器存储不可用，本次阅读期间保留');
    return false;
  }
}
const chapters = book.chapters;
const reading = book.reading || {};
const prefs = load(':settings', { size: reading.size ?? 17, scroll: reading.scroll ?? false });
document.documentElement.style.setProperty('--line-height', reading.lineHeight ?? 1.72);
let anchor = load(':anchor', null),
  previous = null;
let chapter = 0,
  index = 0,
  columns = 1,
  pages = [],
  ready = false;
let pageHeight = 0,
  pageWidth = 0,
  scrollFrame = 0;
const measure = make('div', 'content');
measure.id = 'measure';
measure.setAttribute('aria-hidden', 'true');
document.body.append(measure);
$('#bookName').textContent = book.title;
$('#titleButton').ariaLabel = book.title + '，查看封面';
$('#titleButton').onclick = () => closeCover(false);
function renderText(el, b, start, end, section) {
  const cuts = new Set([start, end]);
  const styles = [...(b.styles || [])];
  for (const note of highlights.get(section + ':' + b.id) || []) {
    if (b.text.slice(note.offset, note.offset + note.quote.length) === note.quote)
      styles.push({ tag: 'mark', from: note.offset, to: note.offset + note.quote.length, note });
  }
  for (const span of styles) {
    if (span.from > start && span.from < end) cuts.add(span.from);
    if (span.to > start && span.to < end) cuts.add(span.to);
  }
  const range = [...cuts].sort((a, b) => a - b);
  for (let n = 1; n < range.length; n++) {
    const from = range[n - 1],
      to = range[n];
    let part = document.createTextNode(b.text.slice(from, to));
    for (const s of styles) {
      if (s.from <= from && to <= s.to) {
        const wrap = make(s.tag);
        if (s.tag === 'a') {
          wrap.href = s.href;
          wrap.target = '_blank';
          wrap.rel = 'noopener noreferrer';
        }
        if (s.tag === 'mark') {
          wrap.tabIndex = 0;
          wrap.onclick = () => showNotes(s.note);
          wrap.onkeydown = (e) => {
            if (e.key === 'Enter') showNotes(s.note);
          };
        }
        wrap.append(part);
        part = wrap;
      }
    }
    el.append(part);
  }
}
function renderPiece(piece, measuring = false) {
  const { block: b, start, end } = piece;
  let el;
  if (b.type === 'aside' || b.type === 'star') {
    const isStar = b.type === 'star';
    const parts = b.text.split('\n');
    el = make('div', 'insert');
    const caption = isStar ? '✧  ' + (parts.length > 1 ? parts.shift() : '打开星盘') : '✎  作者批注';
    el.append(
      action(caption, () => {
        dialog(isStar ? '星盘' : '作者批注');
        if (isStar) tools.append(make('div', 'astrolabe', '✧'));
        tools.append(make('p', 'prose', parts.join('\n')));
      }),
    );
  } else if (b.type === 'img') {
    el = make('figure', 'figure');
    const img = make('img');
    const info = book.images[b.key];
    img.alt = b.text;
    const zoom = action('', () => {
      dialog('查看插图', 'view');
      const large = make('img');
      large.alt = img.alt;
      large.src = info.full || info.src;
      tools.append(large, make('figcaption', '', b.text));
    });
    zoom.ariaLabel = '放大' + (b.text || '插图');
    const height = Math.max(50, Math.min((pageWidth * info.h) / info.w, pageHeight * 0.69));
    img.style.setProperty('--img-height', height + 'px');
    if (!measuring) {
      if (prefs.scroll) img.loading = 'lazy';
      img.onerror = () => {
        img.alt = '图片读取失败 · ' + b.text;
        el.dataset.failed = 'true';
      };
      img.src = info.src;
    }
    zoom.append(img);
    el.append(zoom);
    if (b.text) el.append(make('figcaption', '', b.text));
  } else if (b.type === 'table') {
    el = make('div', 'table');
    const table = make('table');
    b.rows.forEach((row, i) => {
      const tr = make('tr');
      row.forEach((value) => tr.append(make(i ? 'td' : 'th', '', value)));
      table.append(tr);
    });
    el.tabIndex = 0;
    el.append(table);
  } else if (b.type === 'pre') {
    el = make('pre', '', b.text);
    el.tabIndex = 0;
  } else {
    el = make(b.type);
    renderText(el, b, start, end, piece.section);
  }
  el.dataset.id = b.id;
  el.dataset.start = start;
  el.dataset.end = end;
  return el;
}
function paper(className) {
  const el = make('div', className);
  const texture = make('div', 'paper-texture');
  texture.setAttribute('aria-hidden', 'true');
  el.append(texture);
  return el;
}
function sheet(left, which = chapter) {
  const el = paper(columns === 1 ? 'sheet' : left ? 'sheet verso' : 'sheet recto');
  const tag = make('div', 'running');
  tag.append(make('span', '', left ? book.title : chapters[which].title));
  el.append(tag, make('div', 'content'), make('div', 'folio'));
  return el;
}
const chapterLayouts = new Map();
function configure() {
  cancelDrag();
  finishTurn();
  chapterLayouts.clear();
  document.documentElement.style.setProperty('--font', prefs.size + 'px');
  document.body.classList.remove('single');
  const volume = $('#volume');
  const w = volume.clientWidth / 2 - Math.min(128, Math.max(68, innerWidth * 0.07));
  const h = volume.clientHeight - 102;
  columns =
    !prefs.scroll &&
    innerWidth > 820 &&
    w >= 21.5 * prefs.size &&
    h >= 15 * prefs.size * (reading.lineHeight ?? 1.72)
      ? 2
      : 1;
  document.body.classList.toggle('single', columns === 1);
  document.body.classList.toggle('flow', prefs.scroll);
  document.documentElement.style.setProperty('--book-width', volume.clientWidth + 'px');
  const probe = sheet(false);
  spread.replaceChildren(probe);
  if (columns === 2) spread.append(sheet(false));
  const area = probe.querySelector('.content');
  pageWidth = parseFloat(getComputedStyle(area).width);
  pageHeight = area.clientHeight;
  measure.style.width = pageWidth + 'px';
  document.documentElement.style.setProperty('--limit', Math.max(1, pageHeight - 2) + 'px');
}
function point(piece) {
  return { chapter: chapters[chapter].id, block: piece.block.id, offset: piece.start };
}
function splitEnd(el, b, start, limit, section) {
  const source = b.text.slice(start, limit);
  const offsets = [0];
  for (const c of source) offsets.push(offsets.at(-1) + c.length);
  let lo = 0,
    hi = offsets.length - 1;
  const line = parseFloat(getComputedStyle(el).lineHeight);
  while (hi - lo > 1) {
    const mid = (hi + lo) >> 1;
    el.replaceChildren();
    renderText(el, b, start, start + offsets[mid], section);
    if (measure.offsetHeight <= pageHeight - 2) lo = mid;
    else hi = mid;
  }
  if (!lo) return start;
  let stop = start + offsets[lo];
  const lineChars = Math.floor(pageWidth / prefs.size);
  if (b.text.length - stop < lineChars && lo > lineChars * 3) stop = start + offsets[lo - lineChars];
  const tail = b.text.slice(start, stop);
  const word = tail.match(/[a-zA-Z0-9_-]{1,18}$/);
  if (word && /[a-zA-Z0-9]/.test(b.text[stop]) && tail.length > word[0].length + 2)
    stop -= word[0].length;
  if (/[，。？！、；：）》」]/.test(b.text[stop]) && stop - start > 2)
    stop -= Array.from(b.text.slice(start, stop)).at(-1).length;
  el.replaceChildren();
  renderText(el, b, start, stop, section);
  if (el.offsetHeight < line * 1.4 && measure.children.length > 1) return start;
  return stop;
}
function pagesFor(which) {
  if (chapterLayouts.has(which)) return chapterLayouts.get(which);
  const { id: section, blocks } = chapters[which];
  if (prefs.scroll) {
    return [
      blocks
        .filter((b) => b.type !== 'break')
        .map((block) => ({ block, section, start: 0, end: block.text.length })),
    ];
  }
  measure.replaceChildren();
  const result = [];
  // Bound measurement for pasted chapters with no paragraph breaks. Expand
  // only if narrow glyphs let more than the estimated prefix fit on a page.
  const windowSize = Math.max(96, Math.ceil((pageHeight * pageWidth) / (prefs.size * prefs.size)));
  let current = [];
  const finish = () => {
    if (current.length) result.push(current);
    measure.replaceChildren();
    current = [];
  };
  for (const block of blocks) {
    if (block.type === 'break') {
      finish();
      continue;
    }
    let start = 0;
    const end = block.text.length;
    do {
      const heading = block.type === 'h1' || block.type === 'h2';
      const textBlock = heading || block.type === 'p' || block.type === 'blockquote';
      const shortProbe = textBlock && end - start > windowSize;
      const piece = { block, start, end: shortProbe ? start + windowSize : end, section };
      const el = renderPiece(piece, true);
      measure.append(el);
      while (piece.end < end && measure.offsetHeight <= pageHeight - 2) {
        piece.end = Math.min(end, start + (piece.end - start) * 2);
        el.replaceChildren();
        renderText(el, block, start, piece.end, section);
      }
      const reserve = heading ? prefs.size * 4 : 0;
      if (measure.offsetHeight + (current.length ? reserve : 0) > pageHeight - 2) {
        if (textBlock && (!heading || el.offsetHeight > pageHeight - 2)) {
          const stop = splitEnd(el, block, start, piece.end, section);
          if (stop > start && stop < end) {
            current.push({ ...piece, end: stop });
            finish();
            start = stop;
            continue;
          }
        }
        if (current.length) {
          finish();
          continue;
        }
      }
      piece.end = end;
      current.push(piece);
      break;
    } while (true);
  }
  finish();
  chapterLayouts.set(which, result);
  return result;
}
// Small neighbouring chapters can be measured while the reader is idle. Skip
// large tables and oversized chapters: these should not interrupt a gesture.
let nearby = new Map();
let warmTimer;
let idleLayout;
function stopWarming() {
  clearTimeout(warmTimer);
  if (idleLayout != null) window.cancelIdleCallback?.(idleLayout);
  idleLayout = null;
}
function prepareImages() {
  stopWarming();
  if (window !== window.top || document.hidden || prefs.scroll || !cover.hidden) return;
  warmTimer = setTimeout(() => {
    const next = pages.slice(index + columns, index + 2 * columns).flat();
    const before = pages.slice(Math.max(0, index - columns), index).flat();
    const images = new Map();
    for (const { block } of [...next, ...before]) {
      if (block.type !== 'img' || images.has(block.key)) continue;
      let image = nearby.get(block.key);
      if (!image) {
        image = new Image();
        image.decoding = 'async';
        image.src = book.images[block.key].src;
      }
      images.set(block.key, image);
      if (images.size === 4) break;
    }
    nearby = images;
    if (!window.requestIdleCallback) return;
    const which = index + 2 * columns >= pages.length ? chapter + 1 : chapter - 1;
    if (which < 0 || which >= chapters.length || chapterLayouts.has(which)) return;
    if (which < chapter && index >= 2 * columns) return;
    const blocks = chapters[which].blocks;
    if (
      blocks.length > 80 ||
      blocks.some((b) => b.type === 'table' || b.type === 'pre') ||
      blocks.reduce((sum, b) => sum + b.text.length, 0) > 4000
    )
      return;
    idleLayout = requestIdleCallback((deadline) => {
      idleLayout = null;
      if (!movingLeaf && !document.hidden && deadline.timeRemaining() > 20) pagesFor(which);
    });
  }, 140);
}
function sheetsFor(which, layoutPages, first) {
  const sheets = [];
  for (let i = 0; i < columns; i++) {
    const page = layoutPages[first + i];
    const node = sheet(columns === 2 && i === 0, which);
    const content = node.querySelector('.content');
    if (page) {
      content.append(...page.map((piece) => renderPiece(piece)));
      node.querySelector('.folio').textContent = String(first + i + 1);
    } else {
      node.classList.add('endleaf');
      const leaf = make('div', 'ornament');
      const upcoming = chapters[which + 1];
      leaf.append(
        make('span', '', '✧'),
        action(upcoming ? '下一章 · ' + upcoming.title : '合书', () => turn(1)),
      );
      content.append(leaf);
    }
    sheets.push(node);
  }
  return sheets;
}
function show() {
  spread.replaceChildren(...sheetsFor(chapter, pages, index));
  syncPosition();
}
function syncPosition() {
  cancelAnimationFrame(scrollFrame);
  for (const which of chapterLayouts.keys())
    if (Math.abs(which - chapter) > 1) chapterLayouts.delete(which);
  if (!movingLeaf) prepareImages();

  const end = index + columns >= pages.length && chapter === chapters.length - 1;
  $('#next').ariaLabel = end ? '合书' : '下一页';
  $('#next').title = end ? '合书' : '下一页';
  $('#prev').disabled = false;
  $('#prev').ariaLabel = index === 0 && chapter === 0 ? '封面' : '上一页';
  $('#prev').title = $('#prev').ariaLabel;
  const progress = (chapter + (index + 1) / pages.length) / chapters.length;
  $('#volume').style.setProperty('--read', progress);
  $('#ribbon').textContent = load(':mark', null)?.block === anchor.block ? '★' : '✧';
  $('#position').textContent = chapters[chapter].title;
  $('#scrub').max = pages.length;
  $('#scrub').value = index + 1;
  $('#scrub').hidden = pages.length <= columns;
  $('#count').textContent = prefs.scroll
    ? chapter + 1 + ' / ' + chapters.length + ' 章'
    : index +
      1 +
      (columns === 2 && index + 1 < pages.length ? ' – ' + (index + 2) : '') +
      ' / ' +
      pages.length;
  $('#back').hidden = !previous;
  if (!$('#cover').hidden) return;
  save(':anchor', anchor);
}
function locate(where) {
  return pages.findIndex((pg) =>
    pg.some(
      (p) =>
        p.block.id === where?.block &&
        p.start <= where.offset &&
        (p.end > where.offset || p.end === 0),
    ),
  );
}
function layout(which = chapter, where = anchor, last = false, recheck = true) {
  finishClosing();
  chapter = which;
  configure();
  pages = pagesFor(chapter);
  const found = last ? pages.length - 1 : locate(where);
  index = Math.floor(Math.max(0, found) / columns) * columns;
  anchor = !last && found >= 0 ? where : point(pages[index][0]);
  show();
  const area = spread.querySelector('.content');
  // On rotation WebKit can update the viewport units between probing the
  // page and drawing it. Re-measure once before choosing a reading mode.
  if (
    recheck &&
    !prefs.scroll &&
    (Math.abs(area.clientWidth - pageWidth) > 1 || area.clientHeight !== pageHeight)
  ) {
    layout(which, where, last, false);
    return;
  }
  const overflow = [...spread.querySelectorAll('.content')].some(
    (node) => node.scrollHeight > node.clientHeight + 1,
  );
  if (!prefs.scroll && overflow && window === window.top) {
    prefs.scroll = true;
    notify('当前版心较小，已切换为连续阅读');
    layout(which, anchor);
    return;
  }
  if (prefs.scroll) {
    const target = [...area.children].find((n) => n.dataset.id === anchor.block);
    if (target)
      area.scrollTop =
        target.offsetTop -
        area.offsetTop +
        (target.offsetHeight * anchor.offset) / Math.max(1, target.textContent.length);
    area.onscroll = () => {
      cancelAnimationFrame(scrollFrame);
      scrollFrame = requestAnimationFrame(() => {
        if (!area.isConnected) return;
        const first = [...area.children].find(
          (n) => n.offsetTop + n.offsetHeight > area.scrollTop + area.offsetTop,
        );
        if (!first) return;
        const ratio = Math.max(
          0,
          (area.scrollTop + area.offsetTop - first.offsetTop) / first.offsetHeight,
        );
        anchor = {
          chapter: chapters[chapter].id,
          block: first.dataset.id,
          offset: Math.floor(ratio * Number(first.dataset.end)),
        };
        save(':anchor', anchor);
      });
    };
  }
}
function jumpTo(where) {
  const n = chapters.findIndex((ch) => ch.id === where?.chapter);
  layout(Math.max(0, n), where);
}
function go(to) {
  if (to < 0) {
    if (chapter > 0) layout(chapter - 1, null, true);
    return;
  }
  if (to >= pages.length) {
    if (chapter < chapters.length - 1) layout(chapter + 1, null);
    return;
  }
  index = Math.floor(to / columns) * columns;
  anchor = point(pages[to][0]);
  show();
}
function turn(direction) {
  if (!ready || menu.open || closingBook) return;
  cancelDrag();
  finishTurn();
  if (!cover.hidden) {
    openCover();
    return;
  }
  if (prefs.scroll) {
    if (!chapters[chapter + direction]) closeCover(direction > 0);
    else {
      go(index + direction);
      rustle();
    }
    return;
  }
  const target = nextPosition(direction);
  if (!target) {
    closeCover(direction > 0);
    return;
  }
  const fast = performance.now() - lastTurn < 190;
  if (reduced.matches || fast || document.hidden) {
    acceptPosition(target);
    show();
    lastTurn = performance.now();
    if (!fast) rustle();
    return;
  }
  const leaf = liftLeaf(direction, target);
  commitLeaf(leaf);
  settleLeaf(leaf, true);
}
$('#scrub').oninput = (e) => {
  cancelDrag();
  finishTurn();
  go(Number(e.target.value) - 1);
};
$('#prev').onclick = () => turn(-1);
$('#next').onclick = () => turn(1);
$('#toc').onclick = () => {
  dialog('目录');
  for (const [n, ch] of chapters.entries()) {
    const btn = action(
      ch.title,
      () => {
        menu.close();
        previous = anchor;
        layout(n, null);
      },
      'row' + (n === chapter ? ' active' : ''),
    );
    const length = ch.blocks.reduce((total, b) => total + b.text.length, 0);
    const minutes = Math.max(1, Math.ceil(length / (reading.readingRate ?? 430)));
    btn.append(make('small', '', minutes + ' 分钟'));
    tools.append(btn);
    if (n === chapter) btn.scrollIntoView({ block: 'nearest' });
  }
};
$('#back').onclick = () => {
  const where = previous;
  previous = null;
  jumpTo(where);
};
function settings() {
  dialog('阅读设置');
  tools.append(make('p', '', '正文字号'));
  for (const size of [16, 17, 19, 22, 26]) {
    const button = action(size + '', () => {
      prefs.size = size;
      update();
    });
    button.setAttribute('aria-pressed', prefs.size === size);
    tools.append(button);
  }
  tools.append(make('p', '', '阅读方式'));
  for (const scroll of [false, true]) {
    const button = action(scroll ? '连续阅读' : '翻页阅读', () => {
      prefs.scroll = scroll;
      update();
    });
    button.setAttribute('aria-pressed', scroll === prefs.scroll);
    tools.append(button);
  }
  tools.append(
    make('p', '', '书籍'),
    action('查看封面', () => {
      menu.close();
      closeCover(false);
    }),
  );
  if (matchMedia('(max-width: 620px)').matches) {
    const audio = action(sound ? '关闭翻页音效' : '开启翻页音效', () => {
      $('#sound').click();
      audio.textContent = sound ? '关闭翻页音效' : '开启翻页音效';
    });
    tools.append(audio);
    if (document.querySelector('.make')) {
      const studio = make('a', 'make', '制书');
      studio.href = '/studio';
      tools.append(studio);
    }
  }
  if (location.protocol.startsWith('http')) {
    tools.append(
      action('复制本段链接', async () => {
        const url = new URL(location.href);
        url.hash = new URLSearchParams(anchor).toString();
        try {
          await navigator.clipboard.writeText(url.href);
          menu.close();
          notify('已复制阅读链接');
        } catch {
          const box = make('input');
          box.value = url.href;
          tools.append(box);
          box.select();
        }
      }),
    );
  }
  function update() {
    save(':settings', prefs);
    layout();
    settings();
  }
}
$('#settings').onclick = settings;
document.addEventListener('keydown', (e) => {
  if (
    menu.open ||
    e.target.matches('input, textarea, pre, .table') ||
    e.altKey ||
    e.metaKey ||
    e.ctrlKey
  )
    return;
  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    if (e.repeat && !cover.hidden) return;
    turn(e.key === 'ArrowLeft' ? -1 : 1);
  }
});
const focusButton = $('#focusMode');
let fadeTimer,
  lastWake = 0;
function wakeControls(event) {
  const now = performance.now();
  if (event?.type === 'pointermove' && now - lastWake < 150) return;
  lastWake = now;
  document.body.classList.remove('quiet');
  clearTimeout(fadeTimer);
  if (
    reading.idleMs === 0 ||
    reduced.matches ||
    window !== window.top ||
    document.body.classList.contains('immersive')
  )
    return;
  fadeTimer = setTimeout(() => {
    if (!menu.open && cover.hidden && !document.hidden) document.body.classList.add('quiet');
  }, reading.idleMs ?? 4500);
}
function setImmersion(enabled) {
  document.body.classList.toggle('immersive', enabled);
  focusButton.setAttribute('aria-pressed', String(enabled));
  focusButton.title = enabled ? '退出沉浸阅读' : '沉浸阅读';
  focusButton.ariaLabel = focusButton.title;
  focusButton.querySelector('i').dataset.icon = enabled ? 'contract' : 'expand';
  icons();
  wakeControls();
  if (!enabled && document.fullscreenElement === document.documentElement)
    document.exitFullscreen().catch(() => {});
}
focusButton.onclick = () => {
  const enable = !document.body.classList.contains('immersive');
  setImmersion(enable);
  if (enable && document.fullscreenEnabled && window === window.top && !document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {
      /* In-page mode is already active. */
    });
  }
};
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) setImmersion(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !menu.open) {
    finishClosing();
    setImmersion(false);
  }
  wakeControls();
});
for (const name of ['pointermove', 'pointerdown', 'focusin'])
  document.addEventListener(name, wakeControls, { passive: true });
menu.addEventListener('close', wakeControls);
spread.addEventListener('click', (e) => {
  if (!document.body.classList.contains('immersive') || !getSelection().isCollapsed) return;
  if (e.target.closest('button,a,mark,.table,pre') || performance.now() - lastTurn < 350) return;
  setImmersion(false);
});
let resizeTimer;
window.addEventListener('resize', () => {
  // Detach the moving board before resizing the spread.
  finishClosing();
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (ready) layout();
  }, 85);
});
function fromHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (!p.has('chapter')) return null;
  return { chapter: p.get('chapter'), block: p.get('block'), offset: Number(p.get('offset')) || 0 };
}
window.addEventListener('hashchange', () => {
  if (ready) jumpTo(fromHash());
});
async function openBook() {
  icons();
  await Promise.allSettled([
    document.fonts.load('17px BookText'),
    document.fonts.load('32px BookDisplay'),
  ]);
  if (window !== window.top) document.querySelector('.make')?.remove();
  const opening = book.intro && !fromHash() && !anchor;
  if (opening) closeCover(false);
  jumpTo(fromHash() || anchor);
  ready = true;
  document.body.dataset.ready = 'true';
  wakeControls();
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const volume = $('#volume'),
  cover = $('#cover');
let activeTurn = null,
  lastTurn = -Infinity,
  dragState = null,
  context,
  rustleBuffer;
let sound = load(':sound', book.sound === true);
function soundLabel() {
  $('#sound').setAttribute('aria-pressed', String(sound));
  $('#sound i').dataset.icon = sound ? 'sound' : 'silent';
  icons();
}
$('#sound').onclick = () => {
  sound = !sound;
  save(':sound', sound);
  soundLabel();
  if (sound) rustle();
};
function rustle() {
  if (!sound || !window.AudioContext) return;
  context ??= new AudioContext();
  if (context.state === 'suspended') context.resume().catch(() => notify('请再次点按声音开关'));
  if (!rustleBuffer) {
    rustleBuffer = context.createBuffer(1, context.sampleRate * 0.6, context.sampleRate);
    const samples = rustleBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const t = i / samples.length;
      samples[i] = (Math.random() * 2 - 1) * Math.pow(Math.sin(Math.PI * t), 2) * 0.043;
    }
  }
  const source = context.createBufferSource(),
    filter = context.createBiquadFilter();
  source.buffer = rustleBuffer;
  filter.type = 'bandpass';
  filter.frequency.value = 1250;
  filter.frequency.exponentialRampToValueAtTime(480, context.currentTime + 0.6);
  source.connect(filter).connect(context.destination);
  source.start();
}
function closeCover(end) {
  if (closingBook) return;
  cancelDrag();
  finishTurn();
  stopWarming();
  cover.hidden = false;
  volume.inert = true;
  const title = cover.querySelector('h1');
  title.textContent = book.title;
  title.dataset.length = book.title.length > 18 ? 'extra' : book.title.length > 7 ? 'long' : 'short';
  cover.querySelector('p').textContent = book.author;
  $('#unseal').toggleAttribute('data-reread', end);
  $('#unseal').textContent = end ? '重读' : '开卷';
  $('#skip').textContent = end ? '回到末页' : '直接阅读';
  if (book.cover) {
    const image = $('#coverImage');
    image.src = book.images[book.cover].src;
    image.hidden = false;
  }
  if (end && ready && !reduced.matches && !document.hidden && volume.animate) {
    closeBinding();
  } else {
    showClosedBook(end);
  }
}

function showClosedBook(end) {
  document.body.classList.add('closed');
  if (document.body.classList.contains('immersive')) setImmersion(false);
  if (end) $('#unseal').focus({ preventScroll: true });
}

function openCover(skip = false) {
  finishClosing();
  const again = $('#unseal').hasAttribute('data-reread');
  cover.hidden = true;
  volume.inert = false;
  prepareImages();
  document.body.classList.remove('closed');
  if (again && !skip) layout(0, null);
  save(':anchor', anchor);
  if (!skip && !reduced.matches) {
    volume.animate(
      [
        { transform: 'perspective(1400px) rotateY(-35deg) scale(.89)', opacity: 0.25 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: reading.openMs ?? 820, easing: 'cubic-bezier(.28,.06,.21,1)' },
    );
    rustle();
  }
}
$('#unseal').onclick = () => openCover();
$('#skip').onclick = () => openCover(true);
$('#ribbon').onclick = () => {
  const mark = load(':mark', null);
  dialog('书签');
  tools.append(
    action(
      mark ? '更新到本页' : '收藏本页',
      () => {
        save(':mark', anchor);
        menu.close();
        $('#ribbon').textContent = '★';
        notify('已收藏本页');
      },
      'row',
    ),
  );
  if (mark)
    tools.append(
      action(
        '回到书签',
        () => {
          menu.close();
          previous = anchor;
          jumpTo(mark);
        },
        'row',
      ),
      action(
        '删除书签',
        () => {
          save(':mark', null);
          $('#ribbon').textContent = '✧';
          menu.close();
        },
        'row',
      ),
    );
};
soundLabel();

// The studio uses its own offscreen reader with exactly the published geometry.
function previewChapter(n) {
  if (!cover.hidden) openCover(true);
  layout(n, null);
}
async function checkLayout() {
  const issues = [];
  prefs.scroll = false;
  prefs.size = reading.size ?? 17;
  for (const [key, record] of Object.entries(book.images)) {
    const img = new Image();
    img.src = record.src;
    try {
      await img.decode();
    } catch {
      issues.push({ error: true, message: '图片无法读取 · ' + key });
    }
  }
  for (const [n, ch] of chapters.entries()) {
    layout(n, null);
    const blocks = ch.blocks.filter((b) => b.type !== 'break');
    const parts = pages.flat();
    const unique = [...new Set(parts.map((part) => part.block.id))];
    const allText = parts.map((p) => p.block.text.slice(p.start, p.end)).join('');
    const correct =
      unique.join('/') === blocks.map((b) => b.id).join('/') &&
      allText === blocks.map((b) => b.text).join('');
    if (!correct)
      issues.push({ chapter: n, error: true, message: ch.title + ' · 内容缺失，请检查断页' });
    for (let pos = 0; pos < pages.length; pos += columns) {
      index = pos;
      show();
      const bad = [...spread.querySelectorAll('.content')].some(
        (e) => e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1,
      );
      if (bad)
        issues.push({
          chapter: n,
          error: true,
          message: ch.title + ' · 第 ' + (pos + 1) + ' 页超出边缘',
        });
    }
    if (n % 3 === 2) await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return issues;
}

const notes = load(':notes', []);
const highlights = new Map();
const annotate = $('#annotate');
let selected = [];
function updateNotes() {
  highlights.clear();
  for (const note of notes) {
    const key = note.chapter + ':' + note.block;
    if (!highlights.has(key)) highlights.set(key, []);
    highlights.get(key).push(note);
  }
  $('#notes').classList.toggle('hasNotes', notes.length > 0);
}
function storeNotes() {
  updateNotes();
  const saved = save(':notes', notes);
  layout();
  if (!saved) notify('已保留在当前页面，请导出批注备份');
}
function locateNote(note) {
  const ch = chapters.find((c) => c.id === note.chapter);
  const block = ch?.blocks.find((b) => b.id === note.block);
  return block?.text.slice(note.offset, note.offset + note.quote.length) === note.quote;
}
function showNotes(focus = null) {
  dialog('批注');
  const toolbar = make('div', 'noteBar');
  const importFile = make('input');
  importFile.type = 'file';
  importFile.accept = '.json';
  importFile.hidden = true;
  importFile.onchange = async () => {
    try {
      const data = JSON.parse(await importFile.files[0].text());
      if (data.book !== book.id || !Array.isArray(data.notes)) throw Error();
      const valid = data.notes.every(
        (n) =>
          Number.isSafeInteger(n.offset) &&
          n.offset >= 0 &&
          ['chapter', 'block', 'quote', 'body'].every((key) => typeof n[key] === 'string') &&
          n.quote,
      );
      if (!valid) throw Error();
      for (const n of data.notes) {
        if (
          !notes.some((x) =>
            ['chapter', 'block', 'offset', 'body', 'quote'].every((k) => n[k] === x[k]),
          )
        )
          notes.push(n);
      }
      storeNotes();
      showNotes();
    } catch {
      toolbar.append(make('span', '', '请使用这本书导出的批注文件'));
    }
  };
  toolbar.append(
    importFile,
    action('导入批注', () => importFile.click()),
  );
  if (notes.length)
    toolbar.append(
      action('导出批注', () => {
        const link = make('a');
        link.download = '我的批注.json';
        link.href = URL.createObjectURL(
          new Blob([JSON.stringify({ book: book.id, notes })], { type: 'application/json' }),
        );
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      }),
    );
  tools.append(toolbar);
  const authors = chapters.flatMap((ch) =>
    ch.blocks
      .filter((b) => b.type === 'aside')
      .map((b) => ({
        chapter: ch.id,
        block: b.id,
        quote: b.text,
        offset: 0,
        body: '作者批注',
        author: true,
      })),
  );
  const list = [...notes, ...authors];
  if (!list.length)
    tools.append(make('p', 'prose', '选中正文即可划线或写批注。批注保存在当前浏览器。'));
  for (const note of list) {
    const row = make('div', 'noteItem');
    const exists = locateNote(note);
    const entry = action(
      note.quote,
      () => {
        menu.close();
        previous = anchor;
        jumpTo(note);
      },
      'quote',
    );
    entry.disabled = !exists;
    row.append(entry, make('p', 'prose', note.body));
    if (!exists) row.append(make('small', '', '原段落已更新，保留原批注'));
    if (!note.author)
      row.append(
        action('编辑', () => writeNote([note], note)),
        action('删除', () => {
          notes.splice(notes.indexOf(note), 1);
          storeNotes();
          showNotes();
        }),
      );
    tools.append(row);
    if (focus === note) row.scrollIntoView({ block: 'center' });
  }
}
function writeNote(parts, editing = null) {
  dialog(editing ? '编辑批注' : '划线批注');
  const input = make('textarea', 'noteBody');
  input.placeholder = '写下想法，留空只保存划线';
  input.value = editing?.body || '';
  tools.append(
    make('blockquote', 'prose', parts.map((p) => p.quote).join('\n')),
    input,
    action(
      '保存',
      () => {
        if (editing) editing.body = input.value;
        else for (const part of parts) notes.push({ ...part, body: input.value });
        anchor = { chapter: parts[0].chapter, block: parts[0].block, offset: parts[0].offset };
        menu.close();
        storeNotes();
      },
      'saveNote',
    ),
  );
  input.focus();
}
$('#notes').onclick = () => showNotes();
document.addEventListener('selectionchange', () => {
  const selection = getSelection();
  annotate.hidden = true;
  if (
    !selection.rangeCount ||
    selection.isCollapsed ||
    menu.open ||
    !spread.contains(selection.anchorNode)
  )
    return;
  const range = selection.getRangeAt(0);
  const parts = [];
  for (const el of spread.querySelectorAll(
    'p[data-id],blockquote[data-id],h1[data-id],h2[data-id]',
  )) {
    if (!range.intersectsNode(el)) continue;
    const before = document.createRange();
    before.selectNodeContents(el);
    let start = 0,
      end = el.textContent.length;
    if (el.contains(range.startContainer)) {
      before.setEnd(range.startContainer, range.startOffset);
      start = before.toString().length;
    }
    if (el.contains(range.endContainer)) {
      before.setEnd(range.endContainer, range.endOffset);
      end = before.toString().length;
    }
    const quote = el.textContent.slice(start, end);
    if (quote.trim())
      parts.push({
        chapter: chapters[chapter].id,
        block: el.dataset.id,
        offset: Number(el.dataset.start) + start,
        quote,
      });
  }
  if (!parts.length) return;
  selected = parts;
  const r = range.getBoundingClientRect();
  annotate.style.top = (r.top > 64 ? r.top - 53 : Math.min(innerHeight - 54, r.bottom + 5)) + 'px';
  annotate.style.left = Math.max(6, Math.min(innerWidth - 117, r.left + r.width / 2 - 50)) + 'px';
  annotate.hidden = false;
});
annotate.onpointerdown = (e) => e.preventDefault();
annotate.onclick = () => {
  getSelection().removeAllRanges();
  writeNote(selected);
};
updateNotes();
