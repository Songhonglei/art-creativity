// 使用与主回归相同的本地服务器、浏览器和真实 UI，刷新前后分别检查磁盘与画面。
module.exports = async function checkProgress({ evalJson, check, loadPage }) {
  const run = fn => evalJson('(' + fn.toString() + ')()');
  await loadPage(true);
  const draft = await run(() => {
    localStorage.clear();
    window.__e2e.start({job:'staff', persona:'huang', name:'老玩家'});
    document.querySelector('#choices .choice').click();
    document.querySelector('#ov-btn').click();
    const before = GameState.raw();
    UI.showScreen('screen-title'); UI.refreshTitle();
    const primary = document.querySelector('.btn-col .primary');
    const summary = primary.id === 'btn-continue' && primary.innerText.includes('老玩家') && primary.innerText.includes('周一上午');
    document.querySelector('#btn-new').click();
    document.querySelector('#btn-create-next').click();
    document.querySelector('#btn-start').click();
    document.querySelector('#overlay-card .sheet-close').click();
    const cancelOffer = GameState.raw() === before;
    document.querySelector('#btn-start').click();
    document.querySelector('#mission-accept').click();
    const confirm = document.querySelector('#dialog-confirm').textContent.includes('覆盖');
    document.querySelector('#dialog-cancel').click();
    const cancel = GameState.raw() === before && !document.querySelector('#btn-start').disabled;
    document.querySelector('#btn-start').click();
    return { before, summary, confirm, cancel, cancelOffer };
  });
  check('有存档优先续玩，显示人设与时段', draft.summary);
  check('关闭目标或取消覆盖均保留原进度', draft.confirm && draft.cancel && draft.cancelOffer);
  await loadPage(true);
  check('刷新目标页仍保留旧局', await run(() => GameState.raw()) === draft.before);
  const start = await run(() => {
    const $ = s => document.querySelector(s);
    $('#btn-new').click(); $('#btn-create-next').click();
    $('#in-name').value = '新玩家';
    $('#in-name').dispatchEvent(new Event('input'));
    $('#btn-start').click(); $('input[name=mission]').click(); $('#mission-accept').click();
    const old = JSON.parse(GameState.raw()).char.name;
    $('#dialog-confirm').click(); $('#overlay:not(.hidden) #day-skip')?.click();
    const saved = JSON.parse(GameState.raw());
    return old === '老玩家' && saved.char.name === '新玩家' && saved.missions.selected.length === 1 &&
      saved.turn.eventId === 'ev_boss_mon';
  });
  check('只接一个目标，确认覆盖后才写入新角色', start);

  const failedWrite = await run(() => {
    const before = GameState.raw(), put = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key === GameState.SAVE_KEY) throw new DOMException('quota', 'QuotaExceededError');
      return put.call(this, key, value);
    };
    try {
      document.querySelector('#choices .choice').click();
      document.querySelector('#ov-btn').click();
    } finally { Storage.prototype.setItem = put; }
    const notice = document.querySelector('#save-notice');
    const kept = before === GameState.raw() && App.state().journal.length === 1 && !!notice?.getClientRects().length;
    document.querySelector('#save-retry').click();
    return kept && !document.querySelector('#save-notice') && JSON.parse(GameState.raw()).journal.length === 1;
  });
  check('写入失败保留本页并提示，重试后进度落盘', failedWrite);

  const conflict = await run(async () => {
    // 同源的第二个文档拥有独立的游戏实例，storage 事件由浏览器实际派发。
    const other = document.createElement('iframe');
    const ready = new Promise(resolve => { other.onload = resolve; });
    other.src = location.href; other.hidden = true; document.body.appendChild(other);
    await ready;
    try {
      const doc = other.contentDocument;
      doc.querySelector('#btn-continue').click();
      const changed = new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(Error('未收到 storage 事件')), 3000);
        const onChange = e => {
          if (e.key !== GameState.SAVE_KEY) return;
          clearTimeout(timeout); window.removeEventListener('storage',onChange); resolve();
        };
        window.addEventListener('storage',onChange);
      });
      doc.querySelector('#choices .choice:enabled').click();
      await changed;
      const latest = GameState.raw();
      const paused = !!document.querySelector('#overlay:not(.hidden) #load-latest');
      App.timeout();
      const protectedSave = latest === GameState.raw();
      document.querySelector('#load-latest').click();
      return paused && protectedSave && App.state().journal.length === JSON.parse(latest).journal.length &&
        !document.querySelector('#overlay:not(.hidden) #load-latest');
    } finally { other.remove(); }
  });
  check('另一页面推进后暂停旧页，超时不回写，可载入最新进度', conflict);

  const previous = await run(() => {
    localStorage.clear();
    __e2e.fixture({job:'mid', persona:'baoyu', name:'中层'});
    const s = App.state();
    s.slotIdx = 1; s.turn = { eventId:'ev_mid_press_down', round:0 }; delete s.missions;
    GameState.save(); UI.showScreen('screen-title'); UI.refreshTitle();
    document.querySelector('#btn-continue').click();
    document.querySelector('#mission-accept').click();
    document.querySelector('#choices .choice').click();
    document.querySelector('#reply-continue').click();
    return JSON.parse(GameState.raw());
  });
  check('旧进度可接受两个目标并进入追问', previous.missions.selected.length === 2 && previous.turn.round === 1);
  await loadPage(true);
  const resumed = await run(() => {
    const $ = s => document.querySelector(s);
    $('#btn-continue').click();
    const st = App.state(), body = $('#event-card').textContent, j = st.journal[0];
    const restored = body.includes(j.text) && body.includes(j.reply) && body.includes('追问 1') &&
      st.journal.length === 1 && document.querySelectorAll('.round-mark').length === 1;
    const before = GameState.raw();
    $('#choices .choice').click(); $('#reply-continue').click();
    $('#side-toggle').click(); $('#overlay-card [data-item="resign"]').click(); $('#dialog-confirm').click();
    $('#btn-review').click();
    return { restored, before, report: $('#screen-review').textContent, errors: __appErrors };
  });
  check('刷新恢复已发送的回答和反馈，不重复计算属性或目标', resumed.restored &&
    require('node:util').isDeepStrictEqual(JSON.parse(resumed.before), previous));
  check('当天离职的周报不虚构次日结果', resumed.report.includes('本局结束前') && !resumed.report.includes('第二天'));
  const exportCheck = await run(() => {
    const ctx = document.querySelector('#share-canvas').getContext('2d');
    const original = ctx.fillText, text = [];
    ctx.fillText = function(value, ...rest) {
      text.push(String(value));
      return original.call(this, value, ...rest);
    };
    try {
      document.querySelector('#rv-back').click();
      document.querySelector('#btn-save-card').click();
      const ok = document.querySelector('#overlay-card img')?.src.startsWith('data:image/png') &&
        text.some(t => t.includes('中层')) && !text.some(t => /<svg|<use|\p{Extended_Pictographic}/u.test(t));
      document.querySelector('#overlay-card .sheet-close').click();
      return ok;
    } finally { ctx.fillText = original; }
  });
  check('结局导出保留身份信息，图标不混入文字', exportCheck);
  check('存档恢复与冲突场景无流程错误', !resumed.errors.length, JSON.stringify(resumed.errors));

  const endingRetry = await run(() => {
    __e2e.start({job:'boss', persona:'normal', name:'重试结局'});
    const put = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) {
      if (key !== GameState.SAVE_KEY) throw new DOMException('quota', 'QuotaExceededError');
      return put.call(this, key, value);
    };
    try { App.useItem('exit'); }
    finally { Storage.prototype.setItem = put; }
    const before = {
      warned: !!document.querySelector('#screen-ending #save-retry'),
      previousKept: GameState.loadLastEnding()?.st.char.name === '中层',
      pending: Collection.unsaved(),
      inMemory: !!Collection.read().endings['boss|resign'],
      priorEnding: !!Collection.read().endings['mid|resign']
    };
    document.querySelector('#save-retry').click();
    const archive = JSON.parse(localStorage.getItem('niuma_collection_v1'));
    return { ...before, recovered: !GameState.failed.size && GameState.loadLastEnding()?.st.char.name === '重试结局',
      archived: !!archive?.endings['boss|resign'] && !!archive?.endings['mid|resign'],
      cleared: !document.querySelector('#save-notice') };
  });
  check('结局与图鉴写入失败可同时重试且保留前一局', Object.values(endingRetry).every(Boolean), JSON.stringify(endingRetry));
};
