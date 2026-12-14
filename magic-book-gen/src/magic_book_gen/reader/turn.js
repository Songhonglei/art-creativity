// A leaf is pulled from either outer corner. The resting spread stays intact
// until the turn is accepted. A cancelled gesture never writes a new bookmark.
let movingLeaf = null;

function nextPosition(direction) {
  const to = index + direction * columns;
  if (to >= 0 && to < pages.length) return { which: chapter, layout: pages, first: to };
  const which = chapter + direction;
  if (!chapters[which]) return null;
  const layout = pagesFor(which);
  const first = direction > 0 ? 0 : Math.floor((layout.length - 1) / columns) * columns;
  return { which, layout, first };
}

function liftLeaf(direction, target, fromTop = false) {
  stopWarming();
  const width = spread.clientWidth / columns;
  const height = spread.clientHeight;
  const original = [...spread.children];
  const incoming = sheetsFor(target.which, target.layout, target.first);
  const outer = direction > 0 ? columns - 1 : 0;
  const front = original[outer];
  const back = columns === 2 ? incoming[1 - outer] : paper('sheet blank');
  const layer = make('div', 'turning');
  layer.inert = true;
  layer.setAttribute('aria-hidden', 'true');
  layer.dataset.side = direction > 0 ? 'right' : 'left';
  const face = make('div', 'paper-face');
  const flap = make('div', 'paper-back');
  const shade = make('div', 'shadow-window');
  const cast = make('div', 'cast');
  const roll = make('div', 'roll');
  flap.style.transformOrigin = (direction > 0 ? 'left' : 'right') + (fromTop ? ' top' : ' bottom');
  if (columns === 2) layer.append(original[1 - outer]);
  face.append(front);
  flap.append(back, roll);
  shade.append(cast);
  layer.append(shade, face, flap);
  // Reuse both live pages, including any large table or figure, without cloning.
  spread.replaceChildren(incoming[outer]);
  spread.classList.add(direction > 0 ? 'expose-right' : 'expose-left');
  volume.append(layer);
  movingLeaf = {
    layer,
    face,
    flap,
    cast,
    roll,
    width,
    height,
    direction,
    fromTop,
    target,
    incoming,
    original,
    accepted: false,
  };
  return movingLeaf;
}

function acceptPosition({ which, layout, first }) {
  chapter = which;
  pages = layout;
  index = first;
  anchor = point(pages[index][0]);
}
function commitLeaf(leaf) {
  acceptPosition(leaf.target);
  leaf.accepted = true;
  lastTurn = performance.now();
  syncPosition();
  rustle();
}

function finishTurn() {
  const leaf = movingLeaf;
  if (!leaf) return;
  movingLeaf = null;
  if (activeTurn) {
    activeTurn.onfinish = null;
    activeTurn.cancel();
    activeTurn = null;
  }
  const sheets = leaf.accepted ? leaf.incoming : leaf.original;
  spread.classList.remove('expose-left', 'expose-right');
  spread.replaceChildren(...sheets);
  leaf.layer.remove();
  prepareImages();
}

// Coordinates in the paper plane: x runs from the spine to the outer edge,
// y from the lifted corner to the opposite one. Reflecting the pulled corner
// about x = a + slope*y gives the reverse face its rotation and translation.
function curlFrame(leaf, progress, tilt = 0) {
  const { width: w, height: h, direction: d, fromTop } = leaf;
  const v = fromTop ? 1 : -1;
  const p = progress;
  const lift = Math.sin(Math.PI * p);
  const slope = (0.62 + tilt) * Math.min(1, h / w) * Math.pow(1 - p, 2.32);
  const a = w * (1 - p * (1 + slope * slope));
  const angle = Math.atan(slope) * v * d;
  const cornerX = w * (1 - 2 * p);
  const cornerY = 2 * w * p * slope;
  const bend = 0.046 * w * lift;
  const front = [],
    back = [];
  const root = d > 0 ? 0 : w;

  // A gently bowed crest joins the flat and lifted paper. Only the two masks
  // change shape; their text, pictures and page furniture keep their layout.
  const contact = slope > 0 ? Math.min(1, (w - a) / (slope * h)) : 1;
  for (let i = 0; i <= 10; i++) {
    const t = (i / 10) * contact;
    const distance = a + slope * h * t;
    // Taper the roll where the fold meets the outer edge. The tip must
    // never extend beyond the unturned page while its corner lifts.
    const curve = Math.min(4 * t * (1 - t) * bend, Math.max(0, w - distance) * 0.22);
    const y = (fromTop ? t : 1 - t) * 100 + '%';
    const x = root + d * Math.min(w, Math.max(0, distance + curve));
    const reverse = root + d * Math.max(0, w - distance + curve);
    front.push(x.toFixed(2) + 'px ' + y);
    back.push(reverse.toFixed(2) + 'px ' + y);
  }
  const edge = d > 0 ? '0%' : '100%';
  const far = fromTop ? '100%' : '0%';
  // End the flipped triangle exactly at the contact point, not outside
  // the paper. Duplicate the last point once the curl reaches the far edge.
  front.push(contact < 1 ? root + d * w + 'px ' + far : front.at(-1));
  const mask = (points) =>
    'polygon(' + edge + ' ' + (fromTop ? '0%' : '100%') + ',' + points.join(',') + ')';
  front.push(edge + ' ' + far);
  back.push(edge + ' ' + (fromTop ? contact : 1 - contact) * 100 + '%');
  const width = 0.07 + 0.3 * lift;
  const y = fromTop ? 0 : h;
  function band(x, rotation, scale) {
    return 'translate(' + x + 'px,' + y + 'px) rotate(' + rotation + 'rad) scaleX(' + scale + ')';
  }
  return {
    face: { clipPath: mask(front) },
    flap: {
      clipPath: mask(back),
      transform:
        'translate(' + d * cornerX + 'px,' + v * cornerY + 'px) rotate(' + -2 * angle + 'rad)',
    },
    cast: { transform: band(root + d * a, -angle, d * width), opacity: Math.min(1, lift * 3.5) },
    roll: {
      transform: band(root + d * (w - a + bend), angle, -d * width),
      opacity: Math.min(1, lift * 3),
    },
  };
}

function paintDrag(drag) {
  const frame = curlFrame(drag.leaf, drag.progress, drag.tilt);
  for (const key of Object.keys(frame)) Object.assign(drag.leaf[key].style, frame[key]);
}

// Profile one uninterrupted turn on this display. Slow compositors can use
// moving rectangular windows instead of repainting curved masks every frame.
let turnQuality = 'sampling';
function sampleCadence(leaf) {
  let previous = 0;
  let slow = 0;
  let frames = 0;
  function sample(now) {
    if (leaf !== movingLeaf || document.hidden) return;
    if (previous) {
      frames++;
      if (now - previous > 27) slow++;
    }
    previous = now;
    if (slow >= 4) turnQuality = 'light';
    else if (frames >= 18) turnQuality = 'curved';
    else requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
}

function slidingFold(leaf, duration) {
  const d = leaf.direction;
  const travel = d * leaf.width;
  const skew = d * Math.atan((0.21 * leaf.width) / leaf.height);
  const timings = { duration, fill: 'both', easing: 'cubic-bezier(.36,.08,.35,1)' };
  const windowFrames = [0, 0.5, 1].map((p) => ({
    transform: 'translateX(' + -travel * p + 'px) skewX(' + (p === 0.5 ? skew : 0) + 'rad)',
  }));
  // Counter-transform the printed side so only the fold crosses the text.
  for (const side of [leaf.face, leaf.flap]) {
    side.style.overflow = 'hidden';
    side.style.transformOrigin = 'center';
    side.style.willChange = 'transform';
  }
  leaf.face.animate(windowFrames, timings);
  leaf.face.firstElementChild.animate(
    [0, 0.5, 1].map((p) => ({
      transform: 'skewX(' + (p === 0.5 ? -skew : 0) + 'rad) translateX(' + travel * p + 'px)',
    })),
    timings,
  );
  leaf.flap.firstElementChild.animate(
    [
      { transform: 'translateX(' + travel + 'px)' },
      { transform: 'translateX(' + travel / 2 + 'px) rotate(' + -skew * 0.65 + 'rad)' },
      { transform: 'translateX(0px)' },
    ],
    timings,
  );
  leaf.roll.style.transform =
    'translate(' + (d > 0 ? '100%' : '0%') + ', 50%) scaleX(' + -d * 0.38 + ')';
  leaf.roll.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], timings);
  leaf.cast.animate(
    [0, 0.5, 1].map((p) => ({
      transform: `translate(${(d > 0 ? 1 - p : p) * 100}%, 16.6667%) skewX(${p === 0.5 ? skew : 0}rad) scaleX(${d * 0.4})`,
      opacity: p === 0.5 ? 1 : 0,
    })),
    timings,
  );
  return leaf.flap.animate(windowFrames, timings);
}

function settleLeaf(leaf, complete, start = 0, tilt = 0, speed = 0) {
  const end = complete ? 1 : 0;
  const distance = Math.abs(end - start);
  if (distance < 0.004 || reduced.matches || document.hidden) {
    finishTurn();
    return;
  }
  const duration = complete
    ? Math.max(
        260,
        ((columns === 2 ? (reading.turnMs ?? 960) : (reading.singleTurnMs ?? 850)) *
          Math.sqrt(distance)) /
          (1 + speed * 0.26),
      )
    : 360;
  // Pointer gestures keep the exact geometry the user has already pulled.
  if (complete && !start && turnQuality === 'light') {
    activeTurn = slidingFold(leaf, duration);
    activeTurn.onfinish = () => {
      if (movingLeaf === leaf) finishTurn();
    };
    return;
  }
  if (complete && !start && turnQuality === 'sampling') sampleCadence(leaf);
  const count = Math.ceil(duration / 24);
  const tracks = { face: [], flap: [], cast: [], roll: [] };
  // Hermite interpolation keeps the release velocity and comes to rest at the
  // page edge. A click starts slowly and carries most momentum over the spine.
  const momentum = start ? Math.min(1.8, 0.6 + speed) : 0.22;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const eased = t * t * (3 - 2 * t) + momentum * t * (1 - t) * (1 - t);
    const frame = curlFrame(leaf, start + (end - start) * eased, tilt * (1 - t));
    for (const key of Object.keys(tracks)) tracks[key].push(frame[key]);
  }
  for (const key of Object.keys(tracks)) {
    const animation = leaf[key].animate(tracks[key], { duration, fill: 'both' });
    if (key === 'flap') activeTurn = animation;
  }
  activeTurn.onfinish = () => {
    if (movingLeaf === leaf) finishTurn();
  };
}

function cancelDrag() {
  const drag = dragState;
  dragState = null;
  if (!drag) return;
  cancelAnimationFrame(drag.frame);
  if (spread.hasPointerCapture(drag.pointer)) spread.releasePointerCapture(drag.pointer);
  if (drag.leaf) finishTurn();
}
reduced.addEventListener('change', () => {
  if (reduced.matches) {
    finishClosing();
    cancelDrag();
    finishTurn();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    finishClosing();
    cancelDrag();
    finishTurn();
    stopWarming();
  } else if (ready) prepareImages();
});
window.addEventListener('blur', cancelDrag);

spread.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary) {
    cancelDrag();
    return;
  }
  if (
    e.button !== 0 ||
    !ready ||
    closingBook ||
    e.target.closest('button,a,pre,.table,textarea,input,mark')
  )
    return;
  const rect = spread.getBoundingClientRect();
  const x = e.clientX - rect.left;
  if (e.pointerType === 'mouse' && x > 36 && x < rect.width - 36) return;
  if (e.pointerType === 'touch' && (e.clientX < 16 || e.clientX > innerWidth - 16)) return;
  finishTurn();
  dragState = {
    pointer: e.pointerId,
    start: e.clientX,
    y: e.clientY,
    lastX: e.clientX,
    lastTime: e.timeStamp,
    velocity: 0,
    width: rect.width / columns,
    fromTop: e.clientY < rect.top + rect.height / 2,
    side: x > rect.width / 2 ? 1 : -1,
    progress: 0,
    tilt: 0,
  };
  if (e.pointerType === 'mouse') e.preventDefault();
});
window.addEventListener('pointermove', (e) => {
  const drag = dragState;
  if (!drag || drag.pointer !== e.pointerId) return;
  const dx = drag.start - e.clientX;
  const dy = e.clientY - drag.y;
  if (!drag.direction) {
    if (Math.abs(dy) > Math.abs(dx) + 6 || !getSelection().isCollapsed) {
      cancelDrag();
      return;
    }
    if (Math.abs(dx) < 7) return;
    drag.direction = Math.sign(dx);
    if (e.pointerType === 'mouse' && drag.direction !== drag.side) {
      cancelDrag();
      return;
    }
    spread.setPointerCapture(e.pointerId);
    if (!reduced.matches && !prefs.scroll) {
      const target = nextPosition(drag.direction);
      if (target) drag.leaf = liftLeaf(drag.direction, target, drag.fromTop);
    }
  }
  const dt = e.timeStamp - drag.lastTime;
  if (dt > 0) {
    drag.velocity = (drag.direction * (drag.lastX - e.clientX)) / Math.max(dt, 8);
    drag.lastX = e.clientX;
    drag.lastTime = e.timeStamp;
  }
  drag.progress = Math.min(1, Math.max(0, (drag.direction * dx) / (2 * drag.width)));
  drag.tilt = Math.max(-0.48, Math.min(0.32, (drag.fromTop ? dy : -dy) / drag.width));
  if (drag.leaf && !drag.frame) {
    drag.frame = requestAnimationFrame(() => {
      drag.frame = 0;
      paintDrag(drag);
    });
  }
});
function release(e) {
  const drag = dragState;
  if (!drag || drag.pointer !== e.pointerId) return;
  dragState = null;
  cancelAnimationFrame(drag.frame);
  if (!drag.direction) return;
  const speed = e.timeStamp - drag.lastTime < 90 ? drag.velocity : 0;
  const flick = speed > 0.48 && drag.progress * drag.width > 20;
  const complete = e.type === 'pointerup' && speed > -0.45 && (drag.progress > 0.15 || flick);
  if (drag.leaf) {
    if (complete) commitLeaf(drag.leaf);
    settleLeaf(drag.leaf, complete, drag.progress, drag.tilt, Math.min(1.5, Math.abs(speed)));
  } else if (complete) turn(drag.direction);
}
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);
spread.addEventListener('lostpointercapture', release);

// The bound page block pivots as one rigid object. The last loose leaf leads
// the board slightly, then rests against it. Only the end of the book uses it.
let closingBook = null;

function closeBinding() {
  const duration = reading.closeMs ?? 2100;
  const single = columns === 1;
  const board = make('div', 'closing-board');
  const edge = make('div', 'page-edges');
  const shadow = make('div', 'binding-shadow');
  const leaf = single ? paper('sheet verso') : spread.firstElementChild;
  const controls = [$('#bar'), $('main'), $('#progress')];
  const coverSize = cover.getBoundingClientRect();
  const bounds = volume.getBoundingClientRect();
  const width = bounds.width / columns;
  const lip = single ? 7 : 13;
  const thickness = Math.min(28, width * 0.051);
  const scaleX = coverSize.width / (width + lip);
  const scaleY = coverSize.height / (bounds.height + lip * 2);
  // In a spread the spine starts at the centre. On a phone the left stack
  // starts outside the visible page and swings in from the left edge.
  const shift = ((single ? width : 0) - coverSize.width) / 2;

  board.style.setProperty('--overhang', lip + 'px');
  board.style.setProperty('--thickness', thickness + 'px');
  board.style.setProperty('--cover-w', coverSize.width + 'px');
  board.style.setProperty('--cover-h', coverSize.height + 'px');
  board.style.setProperty('--fit-x', 1 / scaleX);
  board.style.setProperty('--fit-y', 1 / scaleY);
  controls.forEach((node) => (node.inert = true));
  document.body.classList.add('closing');
  const flyleaves = single ? [] : [make('div', 'flyleaf'), make('div', 'flyleaf')];
  board.append(...flyleaves, leaf, edge, cover);
  volume.append(shadow, board);

  const animations = [];
  function play(node, frames) {
    const effect = node.animate(frames, { duration, fill: 'both' });
    animations.push(effect);
    return effect;
  }
  const pivot = single ? 0.28 : 0.455;
  const angle = (degrees) => 'perspective(3900px) rotateY(' + degrees + 'deg)';
  const block = play(board, [
    { transform: angle(single ? 64 : 0), easing: 'cubic-bezier(.45,.04,.72,.49)' },
    {
      transform: angle(90),
      offset: pivot,
      easing: single ? 'cubic-bezier(.31,.36,.6,1)' : 'cubic-bezier(.28,.49,.55,1)',
    },
    { transform: angle(180), offset: 0.88 },
    { transform: angle(180) },
  ]);
  // Some WebKit compositors flatten a container-query root in a 3D stack.
  // Reveal the print only when the board passes edge-on to avoid mirrored type.
  play(cover, [
    { opacity: 0 },
    { opacity: 0, offset: pivot - 0.004 },
    { opacity: 1, offset: pivot + 0.004 },
    { opacity: 1 },
  ]);
  // A little separation at the fore-edge makes the paper follow the
  // binding at different rates. Leave the spine pinned to the hinge.
  if (!single) {
    [...flyleaves, leaf].forEach((sheet, i) => {
      const page = (degrees) =>
        'translateZ(' + (thickness - 2 + i) + 'px) rotateY(' + degrees + 'deg)';
      play(sheet, [
        { transform: page(0), easing: 'ease-in-out' },
        { transform: page([0.9, 2.7, 4.8][i]), offset: 0.28 - 0.025 * i, easing: 'ease-in-out' },
        { transform: page(0), offset: 0.5 },
        { transform: page(0) },
      ]);
    });
  }
  const pose = (x, y, sx, sy) => 'translate(' + x + 'px,' + y + 'px) scale(' + sx + ',' + sy + ')';
  play(volume, [
    { transform: pose(0, 0, 1, 1), easing: 'cubic-bezier(.42,.03,.26,1)' },
    {
      transform: pose(shift * 0.93, -4, scaleX * 0.985, scaleY * 0.966),
      offset: 0.65,
      easing: 'ease-in',
    },
    { transform: pose(shift, 1.8, scaleX, scaleY * 0.997), offset: 0.88, easing: 'ease-out' },
    { transform: pose(shift, 0, scaleX, scaleY) },
  ]);
  play(shadow, [
    { transform: 'scaleX(.04)', opacity: 0 },
    { transform: 'scaleX(.32)', opacity: 0.55, offset: 0.32 },
    { transform: 'scaleX(.85)', opacity: 0.86, offset: 0.56 },
    { transform: 'scaleX(1.35)', opacity: 1, offset: 0.82 },
    { transform: 'scaleX(1.35)', opacity: 1 },
  ]);
  for (const control of [$('#unseal'), $('#skip')]) {
    play(control, [{ opacity: 0 }, { opacity: 0, offset: 0.84 }, { opacity: 1 }]);
  }
  closingBook = { board, leaf, shadow, animations, controls, single };
  block.onfinish = finishClosing;
  block.oncancel = finishClosing;
  rustle();
  if (sound && context) {
    // A short, damped impact at contact, scheduled on the same audio clock
    // as the paper sound. Cancelling the close also stops the pending hit.
    const impact = context.createOscillator();
    const gain = context.createGain();
    const at = context.currentTime + (duration * 0.88) / 1000;
    impact.frequency.setValueAtTime(122, at);
    impact.frequency.exponentialRampToValueAtTime(44, at + 0.13);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.052, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    impact.connect(gain).connect(context.destination);
    impact.start(at);
    impact.stop(at + 0.21);
    closingBook.impact = impact;
  }
}

function finishClosing() {
  const closing = closingBook;
  if (!closing) return;
  closingBook = null;
  const { board, leaf, shadow, animations, controls, single } = closing;
  closing.impact?.stop();
  for (const animation of animations) {
    animation.onfinish = null;
    animation.oncancel = null;
    animation.cancel();
  }
  $('#prev').before(cover);
  if (!single) spread.prepend(leaf);
  board.remove();
  shadow.remove();
  controls.forEach((node) => (node.inert = false));
  document.body.classList.remove('closing');
  showClosedBook(true);
}
