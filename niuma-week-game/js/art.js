// 同一组矢量路径供页面与本地分享图使用。只有这里注册的键能进入 SVG 引用。
window.Art = (() => {
  const paths = {
    company: "M3 17a6.7 6.7 0 1 1 9.7-6 4.2 4.2 0 1 1-8.4 0 1.8 1.8 0 0 1 3.6 0M12 7a6.7 6.7 0 1 1 5.7 10.5 4.2 4.2 0 1 1 0-8.4 1.8 1.8 0 0 1 0 3.6",
    palette: "M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.8-3l-.6-1A2 2 0 0 1 16 14h2a3 3 0 0 0 3-3 9 9 0 0 0-9-8ZM7 13h.1M9 9h.1M13 7h.1M17 10h.1",
    archive: "M3 4h18v5H3zM5 9v11h14V9m-9 4h4",
    arrow: "M3 12h17m-7-7 7 7-7 7",
    clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l4 2",
    settings: "M3 6h4m4 0h10M3 12h11m4 0h3M3 18h6m4 0h8M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM13 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
    bag: "M8 6V5a4 4 0 0 1 8 0v1M7 6h10q3 0 3 4v9q0 2-2 2H6q-2 0-2-2v-9q0-4 3-4ZM8 13h8v5H8zM4 11H2v7h2m16-7h2v7h-2M9 9h6",
    staff: "M4 5h6m4 0h6v16H4V5m6-3h4v5h-4zM8 17h8m-2-5a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
    mid: "M2 8h20v12H2zM8 8V4h8v4M2 11l7 3m6 0 7-3M10 13h4v3h-4z",
    boss: "M4 21V7l10-4v18M3 21h18M14 10h6v11M8 10h2m-2 4h2m-2 4h2",
    coffee: "M4 9h13v5q0 5-6 5h-1q-6 0-6-5ZM17 10h1a3 3 0 1 1 0 6h-1M3 21h16M7 3q-2 1 0 3m4-4q-2 2 0 4m4-3q-2 1 0 3",
    cookie: "M20 13a5 5 0 0 1-6-4 4 4 0 0 1-4-6 9 9 0 1 0 10 10ZM6 12h.5m2.5 4h.5m3.5-2h.5M19 5h.5M16 3h.5",
    film: "M3 5h18v14H3zM7 15l3-6m1 6 3-6m1 6 3-6",
    recorder: "M5 7q7-4 14 0v8q0 5-7 6-7-1-7-6ZM9 10h6m-6 3h6m-3 4h.1M9 2h6",
    resign: "M3 6h18v13H3ZM3 7l9 7 9-7",
    exit: "M13 6V3H4v18h9v-3m-4-6h12m-4-4 4 4-4 4",
    report: "M5 3h10l4 4v14H5zM15 3v5h4M9 13h6m-3-3v6",
    target: "M20 12a8 8 0 1 1-8-8m4 8a4 4 0 1 1-4-4m0 4 9-9m-4 4V3m0 4h4",
    check: "M4 12l5 5L20 6",
    lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3",
    sound: "M4 9h4l5-5v16l-5-5H4zM16 9q3 3 0 6m3-9q5 6 0 12",
    mute: "M4 9h4l5-5v16l-5-5H4zM17 10l4 4m0-4-4 4",
    intercept: "M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 11l3 3 5-5",
    pie: "M11 3a9 9 0 1 0 10 10H11zM15 2v7h7a8 8 0 0 0-7-7Z",
    silent: "M3 6l14 14M8 3l13 13M7 10l-4 8 3 3 8-4m-4-3-4 4m6-11 4-4 4 4-4 4",
    arbitration: "M12 3v17M8 20h8M3 7l18-2M6 7l-4 8q4 4 8 0Zm12-1-4 8q4 4 8 0Z",
    upmanage: "M3 17l6-6 4 4 8-10m-6 0h6v6",
    ppt: "M3 4h18v13H3zM8 21h8m-4-4v4m-4-8V9m4 4V7m4 6v-3",
    backup: "M4 3h4l2 5-2 2q2 5 6 6l2-2 5 2v4q-1 3-9-1T3 5z",
    smile_dagger: "M6 14 17 3h4v4L10 18m-6-6 8 8m-5-3-4 4",
    slam: "M4 15V8h3v4-7h4v6-8h4v8-6h4v10l-4 5H9z",
    hug_leg: "M4 20V5m0 4h16l-4 4 4 4H4m4-8V4h8",
    empathy: "M3 4h18v13H9l-5 4v-4H3zM7 9h10M7 13h6",
    pressure: "M12 2c0 6-7 8-7 13a7 7 0 0 0 14 0q0-4-3-6l-1 3Q16 6 12 2Zm0 11q6 7 0 8-5-1 0-8Z",
    cost_cut: "M9 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm0 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8 10l12 10m0-16L8 16",
    take_break: "M2 7l5 3c4-5 11-5 15 2-4 7-11 7-15 2l-5 3zM16 11h.2M9 8l1-4 5 3",
    good_mood: "M12 21V11Q2 12 3 3q9-1 9 8Zm0 6q0-11 9-10 1 10-9 10Z",
    good_company: "M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM1 21v-2a7 5 0 0 1 14 0v2m1-16a3.5 3.5 0 0 1 0 7m1 3q5 1 5 6",
    keep_receipt: "M8 3h12v14H8zM4 7v14h12M11 8h6m-6 4h4",
    speak_up: "M3 10h5l12-6v14L8 14H3zM6 14l2 6h3l-1-5",
    award: "M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM7 14l-2 8 7-3 7 3-2-8m-7-5 2 2 3-4",
    promotion: "M7 3h10v6q0 6-5 6T7 9zM7 5H3q0 6 5 6m9-6h4q0 6-5 6m-4 4v5m-4 1h8",
    lie_flat: "M5 11V6q0-2 3-2h8q3 0 3 2v5M6 14h12v-2a2 2 0 0 1 4 0v6H2v-6a2 2 0 0 1 4 0zm-1 4v2m14-2v2",
    leave: "M1 20l8-14 9 14zM6 12l3 1 2-2m3 2 3-5 6 12h-5M18 4h.1",
    hop_job: "M3 13l18-10-7 18-3-7zM11 14 21 3",
    boss_win: "M3 6l5 4 4-7 4 7 5-4-3 11H6zM6 21h12",
    sweeper: "M12 12 21 3m-9 6 4 4-4 7-10 1 2-6zM7 20l1-3",
    normal: "M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 5 3 3 5-5",
    n_plus_1: "M3 9l9-6 9 6v10l-9 3-9-3zM3 9l9 4 9-4m-9 4v9m-4-9 8-7",
    fall_guy: "M16 15a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM14 10l7-7m-12 9q-4 0-4 4",
    exhausted: "M2 12h5l3-8 4 16 3-8h5",
    close: "M6 6l12 12M6 18 18 6",
    shuffle: "M3 6h3q3 0 6 6t6 6h3m-3-3 3 3-3 3M3 18h3q2 0 4-3M14 9q2-3 4-3h3m-3-3 3 3-3 3",
    wait: "M5 3h14M5 21h14M7 3v4l10 10v4M7 21v-4L17 7V3",
    clip: "M20 11l-8 9a6 6 0 0 1-9-8l9-9a4 4 0 0 1 6 6l-9 9a2 2 0 0 1-3-3l8-8",
    warning: "M2 20 12 3l10 17zM12 9v5m0 3h.1",
    moon: "M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z",
    sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
    pin: "M4 3h16v13l-5 5H4zM15 21v-5h5m-13-8h9m-9 4h6",
    star: "M12 2l3 7 7 .5-5.5 5 1.5 7-6-4-6 4 1.5-7L2 9.5 9 9z"
  };
  const aliases = {
    six_replies: "resign", crazy_famous: "pressure", zhen_win: "arbitration", pot: "fall_guy",
    gang: "slam", gossip: "empathy", toilet: "clock", pies: "pie", dui: "slam",
    pingpong: "intercept", wed: "normal", weekly: "ppt", visible: "speak_up", n1: "n_plus_1",
    full: "good_mood", juan: "moon", wang: "sweeper", resignkeep: "resign", lucky: "backup", boss_pie: "pie"
  };
  const pathKey = id => Object.hasOwn(paths, id) ? id : Object.hasOwn(aliases, id) ? aliases[id] : "award";
  const symbol = (id, body, size = 24) => `<symbol id="jj-art-${id}" viewBox="0 0 ${size} ${size}">${body}</symbol>`;
  const display = (id, cls) => `<svg class="${cls}" width="24" height="24" focusable="false" aria-hidden="true"><use href="#jj-art-${id}"/></svg>`;
  // 旧版图案只从内置配置取值。两套图案共用控件，切换时保留焦点和倒计时。
  const glyphs = Object.assign(Object.create(null), {
    palette:"🎨", archive:"🗂️", company:"💬", settings:"···", clock:"⏱", close:"×",
    bag:"🎒", pot:"🍳", gang:"⚔️", gossip:"🍉", award:"🏅", target:"🎯", wait:"⏳",
    warning:"💥", check:"✓", shuffle:"🎲", lock:"🔒", moon:"☾", sun:"☀", star:"✧",
    good_company:"👥", empathy:"💬", leave:"🏔️", arrow:"→"
  });
  const people = window.CHARACTERS;
  for (const job of Object.values(people.jobs)) glyphs[job.id] = job.emoji;
  for (const [id, item] of Object.entries(people.items)) glyphs[id] = item.emoji;
  for (const actor of [...Object.values(people.jobs), ...Object.values(people.personas)]) {
    if (actor.skill) glyphs[actor.skill.id] = actor.skill.emoji;
  }
  for (const goal of window.Missions.catalog()) glyphs[goal.id] = goal.emoji;
  for (const a of window.ACHIEVEMENTS) glyphs["award-" + a.id] = a.emoji;
  for (const e of window.ENDINGS) glyphs["ending-" + e.id] = e.emoji;
  const oldFace = id => id.startsWith("npc_") ? people.npcs[id.slice(4)]?.emoji : people.personas[id]?.emoji;
  const classic = glyph => `<span class="rough-only rough-glyph" aria-hidden="true">${glyph}</span>`;
  const icon = id => display(pathKey(id), "jj-icon") + classic(glyphs[id] || "🏅");
  const endingKey = id => "ending-" + id;
  const awardKey = id => "award-" + id;
  for (const e of window.ENDINGS) aliases[endingKey(e.id)] = e.id === "resign" ? "leave" : pathKey(e.id);
  for (const a of window.ACHIEVEMENTS) aliases[awardKey(a.id)] = a.id.startsWith("sig_") ? "star" : pathKey(a.id);

  const portraits = window.Portraits;
  const portraitKey = id => Object.hasOwn(portraits, id) ? id : "huang";
  const portrait = id => display("face-" + portraitKey(id), "jj-portrait") + classic(oldFace(portraitKey(id)));
  const sprite = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  sprite.setAttribute("width", "0");
  sprite.setAttribute("height", "0");
  sprite.setAttribute("aria-hidden", "true");
  sprite.classList.add("jj-symbols");
  sprite.innerHTML = Object.entries(paths).map(([id,d]) => symbol(id, `<path d="${d}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`)).join("") +
    Object.entries(portraits).map(([id, parts]) => symbol("face-" + id, parts.map(({d,fill,width,stroke}) =>
      `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`).join(""),64)).join("");
  document.body.prepend(sprite);
  document.querySelectorAll("[data-icon]").forEach(el => { el.innerHTML = icon(el.dataset.icon); });

  function paint(ctx, key, x, y, size, color) {
    const face = !color;
    if (window.Edition.isRough()) {
      ctx.save();
      ctx.font = Math.round(size * .9) + "px sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(face ? oldFace(portraitKey(key)) : (glyphs[key] || "🏅"), x + size / 2, y + size / 2);
      ctx.restore();
      return;
    }
    const shapes = face ? portraits[portraitKey(key)] : [{d:paths[pathKey(key)],fill:"none",stroke:color,width:1.8}];
    const scale = size / (face ? 64 : 24);
    ctx.save();
    ctx.translate(x,y); ctx.scale(scale,scale); ctx.lineJoin = ctx.lineCap = "round";
    for (const {d,fill,stroke,width} of shapes) {
      const path = new Path2D(d);
      if (fill !== "none") { ctx.fillStyle = fill; ctx.fill(path); }
      if (width) { ctx.lineWidth = width; ctx.strokeStyle = stroke; ctx.stroke(path); }
    }
    ctx.restore();
  }
  return { icon, portrait, endingKey, awardKey, paint };
})();
