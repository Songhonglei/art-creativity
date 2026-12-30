// 画风只切换显示。覆盖局中作答、追问、存储受限和导出，检查两套外观不会分裂进度。
module.exports = async function checkEdition({ evalJson, check, loadPage }) {
  const run = fn => evalJson('(' + fn.toString() + ')()');
  const start = await run(() => {
    const $ = sel => document.querySelector(sel);
    const btn = $('#btn-edition');
    const layout = btn.nextElementSibling === $('#btn-theme') &&
      btn.getBoundingClientRect().right <= $('#btn-theme').getBoundingClientRect().left;
    const formal = !Edition.isRough() && btn.innerText.includes('体面');
    const signatures = Object.values(Portraits).map(parts => JSON.stringify(parts.slice(2).map(p => p.d)));
    const themes = ['dark','light','fantasy','eye'].every(id => {
      $('#btn-theme').focus();
      $('#btn-theme').click();
      $('#overlay-card [data-theme-option="' + id + '"] .theme-name').click();
      return Theme.current() === id && $('#overlay').classList.contains('hidden') &&
        document.activeElement === $('#btn-theme') && !$('#screen-title').inert;
    });
    btn.click();
    const target = btn.innerText.includes('粗糙') && btn.getAttribute('aria-label').includes('切换到体面版');
    $('#btn-new').click();
    const face = $('[data-persona="huang"] .rough-glyph');
    const emoji = face.innerText === CHARACTERS.personas.huang.emoji && face.getBoundingClientRect().width > 0;
    const artHidden = !$('[data-persona="huang"] .jj-portrait').getClientRects().length;
    return { layout, formal, themes, target, distinct: new Set(signatures).size === 24, emoji, artHidden };
  });
  check("首页显示当前画风，按钮在主题左侧", start.formal && start.layout && start.target);
  check("首页点选四种配色即关闭并恢复焦点，包括已选项", start.themes);
  check("24 张头像的路径各不相同", start.distinct);
  check("粗糙版选人使用原始表情，隐藏体面版图像", start.emoji && start.artHidden);

  await loadPage(true);
  const play = await run(() => {
    const $ = sel => document.querySelector(sel);
    const persistent = Edition.isRough() && Theme.current() === 'eye' && $('.badge-row').getClientRects().length > 0;
    __e2e.fixture({job:'staff',persona:'zhan',name:'画风回归'});
    const s = App.state();
    s.slotIdx = 3;
    s.turn = { eventId:'ev_gen_at_all', round:0 };
    GameState.save(); UI.refreshTitle(); $('#btn-continue').click();
    const before = GameState.raw();
    const options = [...document.querySelectorAll('.choice-text')].map(el => el.textContent);
    const bag = !!$('#event-panel #side-toggle');
    $('#btn-settings').click();
    const paused = $('.timer-chip').textContent.includes('暂停');
    $('#settings-edition').click();
    const kept = before === GameState.raw() && $('.timer-chip').textContent.includes('暂停') &&
      !Edition.isRough() && Theme.current() === 'eye' && !!$('#topbar #side-toggle');
    $('#overlay-card [data-theme-option="light"] .theme-sample').click();
    const dismissed = Theme.current() === 'light' && $('#overlay').classList.contains('hidden') &&
      !$('#screen-main').inert && GameState.raw() === before;
    const resumed = !$('.timer-chip').textContent.includes('暂停') &&
      JSON.stringify(options) === JSON.stringify([...document.querySelectorAll('.choice-text')].map(el => el.textContent));
    $('#choices .choice').click(); $('#reply-continue').click();
    const follow = GameState.raw();
    $('#btn-settings').click(); $('#settings-edition').click();
    $('#overlay-card input[value="eye"]').click();
    const closedAgain = Theme.current() === 'eye' && $('#overlay').classList.contains('hidden');
    return { persistent, bag, paused, kept, resumed, dismissed, closedAgain, follow, unchanged: follow === GameState.raw() &&
      App.state().turn.round === 1 && App.state().journal.length === 1 && Edition.isRough() };
  });
  check("刷新保留画风和独立配色", play.persistent);
  check("限时题切换画风保持暂停和选项，关闭设置后恢复", play.bag && play.paused && play.kept && play.resumed);
  check("体面与粗糙版局内选择主题均立即收起设置", play.dismissed && play.closedAgain);
  check("追问期间切换不重复结算", play.unchanged);
  await loadPage(true);
  const end = await run(() => {
    const $ = sel => document.querySelector(sel);
    $('#btn-continue').click();
    const restored = GameState.raw();
    const continued = Edition.isRough() && !!$('.round-mark') && App.state().journal.length === 1;
    $('#side-toggle').click(); $('#overlay-card [data-item="resign"]').click(); $('#dialog-confirm').click();
    const last = localStorage.getItem(GameState.LAST_KEY);
    const archive = localStorage.getItem('niuma_collection_v1');
    $('#btn-save-card').click();
    const rough = $('#share-canvas').dataset.edition === 'rough' && $('#overlay-card img').src.startsWith('data:image/png');
    $('.sheet-close').click(); $('#btn-again').click(); $('#dialog-confirm').click();
    $('#btn-edition').click(); $('#btn-last-ending').click(); $('#btn-save-card').click();
    const formal = $('#share-canvas').dataset.edition === 'formal' && $('#overlay-card img').src.startsWith('data:image/png');
    return { restored, continued, rough, formal, kept: last === localStorage.getItem(GameState.LAST_KEY) &&
      archive === localStorage.getItem('niuma_collection_v1') && !__appErrors.length };
  });
  check("粗糙版可从体面版保存的追问续玩", end.continued && end.restored === play.follow);
  check("同一结局跨画风导出，历史与图鉴不变", end.rough && end.formal && end.kept);

  const blocked = await run(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw Error('denied'); };
    try {
      document.querySelector('#btn-edition').click();
      return Edition.isRough() && Theme.current() === 'eye';
    } finally { Storage.prototype.setItem = original; }
  });
  check("存储不可用时仍能在本页切换", blocked);
  await evalJson("localStorage.clear()");
  await loadPage(true);
};
