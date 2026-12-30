// 牛马求生记 · 状态与存档
window.GameState = {
  SAVE_KEY: "niuma_week_save_v1",
  LAST_KEY: "niuma_last_ending_v1",
  data: null,
  // 保存读取到的原始快照。旧档也能比较版本，不需要重写存档或迁移键名。
  base: null,
  failed: new Set(),

  create(cfg) {
    const C = window.CHARACTERS;
    const job = C.jobs[cfg.job], persona = C.personas[cfg.persona];
    const stats = { mood: 0, kpi: 0, bond: 0, trust: 0, fish: 0, money: 0 };
    for (const k in job.stats) stats[k] = job.stats[k];
    for (const k in (persona.mods || {})) stats[k] = (stats[k] || 0) + persona.mods[k];
    for (const k of ["mood", "kpi", "bond", "trust", "fish"]) {
      stats[k] = Math.max(5, Math.min(100, stats[k]));
    }
    stats.money = Math.max(0.5, Math.min(6, stats.money));

    const data = {
      char: {
        job: cfg.job, persona: cfg.persona, dept: cfg.dept || "tech",
        name: cfg.name || "无名牛马", no: cfg.no || ("JJ" + String(1000 + Math.floor(Math.random() * 9000)))
      },
      day: 1, slotIdx: 0,
      stats,
      pot: 0, gang: 0, gossip: 0,
      counters: { fishToilet: 0, piesHeard: 0, duiWins: 0, wangTalks: 0, overtimeStreak: 0, piesDrawn: 0, potPassed: 0 },
      flags: {},
      npc: {},
      items: [job.startItem || "resign"],   // 一线/中层：辞职信；老板：退出协议
      skillUses: {
        persona: persona.skill && persona.skill.uses != null ? persona.skill.uses : 0,
        job: job.skill && job.skill.uses != null ? job.skill.uses : 0
      },
      armed: null,
      turn: null,          // 当前回合（事件id + 追问轮次），刷新后可原样恢复
      scheduled: [],
      forced: [],
      usedEvents: [],
      usedToday: [],
      dayDelta: {},
      minMood: stats.mood,
      firstBondDone: false,
      endingId: null, done: false,
      achievements: [],
      dayAchievements: [],
      journal: [],         // 本周决策流水（周报回顾）
      startTs: Date.now()
    };
    data.missions = window.Missions ? window.Missions.offer(data) : null;
    return data;
  },

  raw() {
    try { return localStorage.getItem(this.SAVE_KEY); }
    catch { return undefined; } // 不能读取时允许本页游玩，不能假设磁盘上没有旧局。
  },

  changed(base = this.base) {
    const current = this.raw();
    return current !== undefined && current !== (base ?? null);
  },

  begin(data, base) {
    if (this.changed(base)) return false;
    this.data = data;
    this.base = base;
    this.newRunPending = true;
    this.save();
    return true;
  },

  fresh(cfg) {
    return this.begin(this.create(cfg), this.raw());
  },

  storageResult(key, ok) {
    const wasFailed = this.failed.has(key);
    if (ok) this.failed.delete(key);
    else this.failed.add(key);
    if (wasFailed !== this.failed.has(key)) this.onStorageStatus?.();
    return ok;
  },

  writeProgress(value) {
    const current = this.raw();
    if (current === undefined) return this.storageResult(this.SAVE_KEY, false);
    if (current !== (this.base ?? null)) {
      this.onConflict?.();
      return false;
    }
    try {
      if (value === null) localStorage.removeItem(this.SAVE_KEY);
      else if (current !== value) localStorage.setItem(this.SAVE_KEY, value);
      this.base = value;
      this.newRunPending = false;
    } catch { return this.storageResult(this.SAVE_KEY, false); }
    return this.storageResult(this.SAVE_KEY, true);
  },

  save() {
    return !!this.data && this.writeProgress(JSON.stringify(this.snapshot(this.data)));
  },

  snapshot(d) {
    if (!d || !d.turn) return d;
    const t = d.turn;
    return Object.assign({}, d, { turn: {
      eventId: t.eventId, round: t.round,
      followupId: t.followupId || (t.pendingFollowup && t.pendingFollowup.id) || null
    } });
  },

  events() {
    return [].concat(window.EV_GENERAL || [], window.EV_LINE_A || [], window.EV_LINE_B || [],
      window.EV_LINE_C || [], window.EV_BOSSES || [], window.EV_RELATIONS || [], window.EV_FILLER || []);
  },

  // 可修复的旧档字段先清理；角色、时间、属性等核心字段交给 valid 拒绝非法值。
  normalize(d) {
    const record = v => v && typeof v === "object" && !Array.isArray(v);
    if (!record(d)) return null;
    const own = (obj, key) => typeof key === "string" && Object.prototype.hasOwnProperty.call(obj, key);
    const events = new Map(this.events().map(e => [e.id, e]));
    const statKeys = ["mood", "kpi", "bond", "trust", "fish", "money"];
    const numbers = (value, keys, integers = false) => Object.fromEntries(
      Object.entries(record(value) ? value : {}).filter(([k, v]) =>
        (!keys || keys.includes(k)) && Number.isFinite(v) && (!integers || (Number.isInteger(v) && v >= 0))));
    const queue = (list, forced) => (Array.isArray(list) ? list : []).flatMap(raw => {
      const x = forced && typeof raw === "string" ? { id: raw, expireDay: 7 } : raw;
      const id = record(x) && (forced ? x.id : x.eventId);
      if (!events.has(id)) return [];
      if (!forced && (!Number.isInteger(x.fireDay) || x.fireDay < 1 || x.fireDay > 7)) return [];
      const expireDay = x.expireDay === undefined ? Math.min(7, (x.fireDay || 5) + 2) : x.expireDay;
      if (!Number.isInteger(expireDay) || expireDay < 1 || expireDay > 7 || (!forced && expireDay < x.fireDay)) return [];
      return [forced ? { id, expireDay } : { eventId: id, fireDay: x.fireDay, expireDay }];
    });
    if (window.Missions && d.char && window.CHARACTERS.jobs[d.char.job]) d.missions = window.Missions.normalize(d);
    d.forced = queue(d.forced, true);
    d.scheduled = queue(d.scheduled, false);
    d.items = [...new Set((Array.isArray(d.items) ? d.items : []).filter(id => own(window.CHARACTERS.items, id)))];
    d.usedEvents = (Array.isArray(d.usedEvents) ? d.usedEvents : []).filter(id => events.has(id));
    d.usedToday = (Array.isArray(d.usedToday) ? d.usedToday : []).filter(id => events.has(id));
    d.flags = Object.fromEntries(Object.entries(record(d.flags) ? d.flags : {}).filter(([, v]) => typeof v === "boolean"));
    d.counters = Object.assign({ fishToilet: 0, piesHeard: 0, duiWins: 0, wangTalks: 0,
      overtimeStreak: 0, piesDrawn: 0, potPassed: 0 }, numbers(d.counters, null, true));
    d.dayDelta = numbers(d.dayDelta, statKeys);
    d.npc = numbers(d.npc, Object.keys(window.CHARACTERS.npcs));
    const uses = numbers(d.skillUses, ["job", "persona"], true);
    d.skillUses = { job: uses.job || 0, persona: uses.persona || 0 };
    const persona = window.CHARACTERS.personas[d.char && d.char.persona];
    const job = window.CHARACTERS.jobs[d.char && d.char.job];
    if (d.armed) {
      const valueArmed = d.armed;
      const kind = typeof d.armed === "string" ? d.armed : d.armed.kind;
      const slots = typeof d.armed === "string" ? ["persona", "job"] : [d.armed.slot];
      const slot = slots.find(k => (k === "persona" || k === "job") &&
        (k === "persona" ? persona : job)?.skill?.arm === kind && d.skillUses[k] > 0);
      d.armed = slot ? { kind, slot } : null;
      if (d.armed && kind === "forceJudge") {
        const eventId = (record(valueArmed) && valueArmed.eventId) || (d.turn && d.turn.eventId);
        if (d.turn && eventId === d.turn.eventId && events.get(eventId)?.series === "blame") d.armed.eventId = eventId;
        else d.armed = null;
      }
    }
    const knownAchievements = new Set((window.ACHIEVEMENTS || []).map(a => a.id));
    d.achievements = [...new Set((Array.isArray(d.achievements) ? d.achievements : []).filter(id => knownAchievements.has(id)))];
    d.dayAchievements = [...new Set((Array.isArray(d.dayAchievements) ? d.dayAchievements : [])
      .filter(id => d.achievements.includes(id)))];
    d.minMood = d.minMood === undefined ? d.stats && d.stats.mood : d.minMood;
    if (Number.isFinite(d.minMood) && Number.isFinite(d.stats && d.stats.mood)) {
      d.minMood = Math.min(d.minMood, d.stats.mood);
    }
    // 修正旧版在日报提前发出的整周成就；已完成且实际条件成立的短局仍保留。
    d.achievements = d.achievements.filter(id => id !== "full" || (d.done === true && d.minMood >= 50));
    d.dayAchievements = d.dayAchievements.filter(id => d.achievements.includes(id));
    if (d.luck != null) {
      const known = (window.Engine && window.Engine.MID_LUCK || [])
        .find(x => x.id === d.luck.id && x.text === d.luck.text && x.delta === d.luck.delta);
      d.luck = known ? Object.assign({}, known) : null;
    }
    const strings = list => (Array.isArray(list) ? list : []).filter(v => typeof v === "string");
    d.journal = (Array.isArray(d.journal) ? d.journal : []).filter(record).map(j => {
      const out = Object.assign({}, j, {
        day: Number.isInteger(j.day) && j.day >= 1 && j.day <= 7 ? j.day : 1,
        slot: Number.isInteger(j.slot) && j.slot >= 0 && j.slot < 6 ? j.slot : 0,
        delta: numbers(j.delta, statKeys), cdelta: numbers(j.cdelta, ["pot", "gang", "gossip"]),
        flags: strings(j.flags), counters: strings(j.counters), npc: strings(j.npc)
      });
      for (const key of ["evId", "title", "text", "series", "rarity", "reply"]) out[key] = typeof j[key] === "string" ? j[key] : "";
      out.chain = events.has(j.chain) ? j.chain : null;
      return out;
    }).slice(-80);
    // 首轮没有追问，不能让旧档中夹带的追问对象进入恢复流程。
    if (record(d.turn) && d.turn.round === 0) {
      d.turn = { eventId: d.turn.eventId, round: 0, followupId: null, pendingFollowup: null };
    }
    // 新档只保存稳定标识，从可信配置恢复效果；旧快照按父选项或逻辑形状迁移。
    if (record(d.turn) && d.turn.round > 0) {
      const ev = events.get(d.turn.eventId);
      const variant = ev && ev.variants && (ev.variants[d.char.job] || ev.variants.staff);
      const candidates = [];
      const scan = (choices, depth, priorLines = []) => (choices || []).forEach(ch => {
        if (!ch.followup || depth > 2) return;
        candidates.push({ node: ch.followup, depth, parent: ch.text, priorLines });
        scan(ch.followup.choices, depth + 1, [...priorLines, ch.followup.lines]);
      });
      scan((variant && variant.choices) || (ev && ev.choices), 1);
      const atRound = candidates.filter(x => x.depth === d.turn.round);
      const saved = d.turn.pendingFollowup;
      const id = d.turn.followupId || (record(saved) && saved.id);
      let canonical = id ? atRound.find(x => x.node.id === id) : null;
      if (!id && record(saved)) {
        const parent = d.journal.slice().reverse().find(j => j.evId === d.turn.eventId && j.round === d.turn.round - 1);
        const matched = parent && atRound.filter(x => x.parent === parent.text);
        if (matched && matched.length === 1) canonical = matched[0];
        if (!canonical) {
          // 忽略展示文案和新增 id；旧版顶层 money 与修正后的 effects.money 等价。
          const logic = value => {
            if (Array.isArray(value)) return value.map(logic);
            if (!record(value)) return value;
            const copy = Object.assign({}, value);
            if (Object.prototype.hasOwnProperty.call(copy, "text") && copy.money !== undefined) {
              copy.effects = Object.assign({}, copy.effects, { money: copy.money }); delete copy.money;
            }
            return Object.fromEntries(Object.keys(copy).sort()
              .filter(k => !["lines", "text", "reply", "successReply", "failReply"].includes(k) && !(k === "id" && copy.choices))
              .map(k => [k, logic(copy[k])]));
          };
          const key = JSON.stringify(logic(saved));
          const matches = atRound.filter(x => JSON.stringify(logic(x.node)) === key);
          if (matches.length === 1) canonical = matches[0];
        }
      }
      if (!canonical) return null;
      d.turn.followupId = canonical.node.id;
      d.turn.priorLines = canonical.priorLines;
      d.turn.pendingFollowup = JSON.parse(JSON.stringify(canonical.node));
    }
    return d;
  },

  // 结构校验：存档可能被手动改坏（或跨版本），坏档一律当没有存档，避免白屏
  valid(d) {
    if (!d || typeof d !== "object" || d.done) return false;
    const c = d.char;
    const own = (obj, key) => typeof key === "string" && Object.prototype.hasOwnProperty.call(obj, key);
    if (!c || typeof c.name !== "string" || typeof c.no !== "string" || !own(window.CHARACTERS.jobs, c.job)) return false;
    if (!own(window.CHARACTERS.personas, c.persona)) return false;
    const persona = window.CHARACTERS.personas[c.persona];
    if (!persona) return false;
    if (persona.job && persona.job !== c.job) return false;   // 人设必须属于该职级（防止改档越权）
    const st = d.stats;
    if (!st || typeof st !== "object") return false;
    for (const k of ["mood", "kpi", "bond", "trust", "fish", "money"]) {
      if (typeof st[k] !== "number" || !isFinite(st[k])) return false;
      if (st[k] < 0 || st[k] > (k === "money" ? 6 : 100)) return false;
    }
    if (!Number.isInteger(d.day) || d.day < 1 || d.day > 7) return false;
    if (!Number.isInteger(d.slotIdx) || d.slotIdx < 0 || d.slotIdx > (d.day === 7 ? 2 : 6)) return false;
    for (const k of ["pot", "gang", "gossip"]) {
      if (!Number.isInteger(d[k]) || d[k] < 0) return false;
    }
    if (!Number.isFinite(d.minMood) || d.minMood < 0 || d.minMood > 100) return false;
    if (!Array.isArray(d.usedEvents) || !Array.isArray(d.scheduled) || !Array.isArray(d.items)) return false;
    if (!d.flags || typeof d.flags !== "object" || !d.counters || typeof d.counters !== "object") return false;
    if (!Array.isArray(d.achievements)) return false;
    if (d.journal !== undefined && !Array.isArray(d.journal)) return false;
    if (!d.items.every(id => own(window.CHARACTERS.items, id))) return false;
    if (!d.scheduled.every(x => x && Number.isInteger(x.fireDay) && x.fireDay >= 1 && x.fireDay <= 7)) return false;
    if (d.turn != null) {
      if (!Number.isInteger(d.turn.round) || d.turn.round < 0 || d.turn.round > 2) return false;
      if (!this.events().some(e => e.id === d.turn.eventId)) return false;
      if (d.turn.round > 0 && !d.turn.pendingFollowup) return false;
    }
    return true;
  },

  readSave(s = this.raw()) {
    try {
      if (!s) return null;
      const d = this.normalize(JSON.parse(s));
      return this.valid(d) ? d : null;
    } catch { return null; }
  },

  load() {
    const raw = this.raw(), data = this.readSave(raw);
    if (!data) return false;
    this.data = data;
    this.base = raw;
    this.newRunPending = false;
    this.storageResult(this.SAVE_KEY, true);
    return true;
  },

  hasSave() {
    return !!this.readSave();
  },

  // ---- 结局记录：打完一周后额外存一份，刷新/重开也能回看结局与分享卡 ----
  saveLastEnding(st, ending, collectionNew) {
    this.pendingEnding = JSON.stringify({ st: this.snapshot(st), ending, collectionNew, savedAt: Date.now() });
    return this.flushEnding();
  },

  flushEnding() {
    if (!this.pendingEnding) return true;
    if (this.changed()) { this.onConflict?.(); return false; }
    try {
      localStorage.setItem(this.LAST_KEY, this.pendingEnding);
      this.pendingEnding = null;
    } catch { return this.storageResult(this.LAST_KEY, false); }
    return this.storageResult(this.LAST_KEY, true);
  },

  // 结局快照的形状校验：这份数据会被渲染进 DOM，改档者不该能注入任意 HTML
  validEnding(e) {
    if (!e || typeof e !== "object") return false;
    // 游戏文案里不会出现尖括号：出现即视为被篡改（渲染层另有 esc() 兜底）
    const clean = v => typeof v === "string" && v.indexOf("<") < 0 && v.indexOf(">") < 0;
    const ids = (window.ENDINGS || []).map(x => x.id);
    if (typeof e.id !== "string" || ids.indexOf(e.id) < 0) return false;
    if (!clean(e.name) || !clean(e.text) || !clean(e.emoji)) return false;
    if (e.name.length > 40 || e.text.length > 600 || e.emoji.length > 8) return false;
    if (typeof e.grade !== "string" || ["S", "A", "B", "C", "D"].indexOf(e.grade) < 0) return false;
    for (const k of ["gradeLabel", "perf", "bossWord", "bossNote", "bossSpin", "epilogue"]) {
      if (e[k] !== undefined && (!clean(e[k]) || e[k].length > 600)) return false;
    }
    if (e.luck !== undefined && e.luck !== null) {
      if (typeof e.luck !== "object" || !clean(e.luck.text) || e.luck.text.length > 160) return false;
      if (!Number.isFinite(e.luck.delta)) return false;
    }
    return true;
  },

  loadLastEnding() {
    try {
      const raw = localStorage.getItem(this.LAST_KEY);
      if (!raw) return null;
      const rec = JSON.parse(raw);
      if (!rec || !rec.st || !rec.ending) return null;
      rec.st = this.normalize(rec.st);
      if (!rec.st) return null;
      if (!this.valid(Object.assign({}, rec.st, { done: false }))) return null;   // 复用存档校验
      if (!this.validEnding(rec.ending)) return null;                            // 结局卡片同样校验
      return rec;
    } catch (e) { return null; }
  },

  hasLastEnding() { return !!this.loadLastEnding(); },

  clearLastEnding() {
    try { localStorage.removeItem(this.LAST_KEY); } catch (e) { /* 忽略 */ }
  },

  discardLocal() {
    this.data = null;
    this.base = null;
    this.newRunPending = false;
    this.pendingEnding = null;
    this.storageResult(this.SAVE_KEY, true);
    this.storageResult(this.LAST_KEY, true);
  },

  clear() {
    // 新局从未写入成功时，磁盘上的数据仍属于上一局。
    if (!this.newRunPending && this.raw() != null && !this.writeProgress(null)) return false;
    this.discardLocal();
    return true;
  }
};
