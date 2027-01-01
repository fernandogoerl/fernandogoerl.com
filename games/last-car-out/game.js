{
  const $ = id => document.getElementById(id), { DX, DY } = Rules, LEVELS = window.LEVELS, { el, random, calm } = Board;
  const scene = $('scene');
  const isHard = n => n > 15 && ((n - 1) % 15 === 6 || (n - 1) % 15 === 11);   // the harder levels mixed in
  const theme = n => Art.THEMES[Math.floor((n - 1) / 50) % Art.THEMES.length];

  // ---------- Progress ----------
  // Kept in this browser, and in the artifact's own storage when there is one. Merging keeps the best stars.
  const KEY = 'stuck-car'; // the game's first name, kept so saved stars still load
  let save = { stars: {}, era: 0, open: false, sound: true, seen: {}, lang: /^pt/i.test(navigator.language || '') ? 'pt' : 'en' }, cloud = null;
  const merge = o => {
    if (!o || typeof o !== 'object' || (o.era | 0) < save.era) return;
    const stars = (o.era | 0) > save.era ? {} : { ...save.stars };
    for (const k in o.stars || {}) stars[k] = Math.max(stars[k] | 0, Math.min(3, o.stars[k] | 0));
    const seen = { ...((o.era | 0) > save.era ? {} : save.seen) }; for (const k in o.seen || {}) if (Lesson.has(k)) seen[k] = 1;
    save = { ...save, stars, seen, era: o.era | 0 };
  };
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) { merge(o); save.open = !!o.open; save.sound = o.sound !== false; if (TEXT[o.lang]) save.lang = o.lang; } } catch (e) {}
  let writing = null, dirty = false;
  const push = () => {
    if (!cloud) return;
    if (writing) { dirty = true; return; }
    writing = cloud.set({ stars: save.stars, seen: save.seen, era: save.era }).catch(() => {}).then(() => { writing = null; if (dirty) { dirty = false; push(); } });
  };
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} push(); };
  const reached = () => { let n = 1; while (n < LEVELS.length && save.stars[n]) n++; return n; };
  (async () => {
    try {
      const user = await window.claude?.use('user'), db = await window.claude?.use('db'), id = user && await user.id();
      if (!db || !id) return;
      const doc = db.doc('data/users/' + id + '/progress'), snap = await doc.get();
      if (snap.metadata?.fromCache && !snap.exists) return;
      const before = reached(), had = JSON.stringify(save.stars);
      if (snap.exists) merge(snap.data());
      cloud = doc;
      if (!snap.exists ? had !== '{}' : JSON.stringify(snap.data().stars) !== JSON.stringify(save.stars)) push();
      try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {}
      if (!$('home').hidden && reached() !== before) home();
      if (!$('map').hidden) drawMap();
    } catch (e) {}
  })();

  // ---------- Sound, all made on the spot ----------
  let ac = null;
  const wake = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch (e) {} };
  addEventListener('pointerup', wake, true); addEventListener('keydown', wake, true);
  const tone = (f0, f1, len, type = 'sine', vol = .2, at = 0) => {
    if (!ac || !save.sound) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .02);
  };
  const SND = {
    go: big => { tone(big ? 90 : 150, big ? 260 : 460, .5, 'triangle', .28); tone(big ? 60 : 100, big ? 170 : 300, .45, 'sawtooth', .05); },
    bump: () => { tone(190, 70, .16, 'sine', .4); tone(420, 400, .1, 'square', .05, .1); tone(420, 400, .12, 'square', .05, .24); },
    wait: () => { tone(330, 290, .16, 'triangle', .2); tone(270, 220, .22, 'triangle', .2, .18); },
    ready: () => [523, 659, 784].forEach((f, i) => tone(f, f, .16, 'triangle', .2, i * .1)),
    gate: () => [660, 880].forEach((f, i) => tone(f, f, .12, 'triangle', .2, i * .1)),
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, i === 5 ? .5 : .16, 'triangle', .24, i * .12)),
    tap: () => tone(500, 700, .08, 'sine', .15)
  };

  // ---------- Level on screen ----------
  let n = 0, L, gone, bumps, board, view, hintTimer, misses, run = 0;
  const T = () => TEXT[save.lang];
  const size = () => {
    const W = innerWidth, H = innerHeight, low = H <= 480 && W > H;
    const top = $('bMap').getBoundingClientRect().bottom || 64, foot = H - ($('bHint').getBoundingClientRect().top || H - 80);
    const pad = low ? { t: 16, b: 16, l: 96, r: 96 } : { t: top + 18, b: foot + 14, l: 16, r: 16 };
    const u = Math.min((W - pad.l - pad.r) / (L.w * 100 + look().pad), (H - pad.t - pad.b) / (L.h * 100 + look().pad), Math.min(W, H) / 430);
    const x = L.w * 50 - (pad.l + (W - pad.l - pad.r) / 2) / u, y = L.h * 50 - (pad.t + (H - pad.t - pad.b) / 2) / u;
    view = { x, y, w: W / u, h: H / u };
    scene.setAttribute('viewBox', [x, y, W / u, H / u].join(' '));
  };
  const scenery = t => {
    const r = random(n * 31 + 7), spots = [], out = [], M = 2600;
    for (let i = 0; i < 3500 && spots.length < 420; i++) {
      const x = L.w * 50 + (r() - .5) * M * 2, y = L.h * 50 + (r() - .5) * M * 2, kind = t.deco[Math.floor(r() * t.deco.length)];
      const q = kind === 'tree' || kind === 'pine' ? 95 : 60;
      if (x > -q && y > -q && x < L.w * 100 + q && y < L.h * 100 + q) continue;
      if (look().avoid(L, x, y, q * .6)) continue;
      if (spots.some(s => Math.hypot(s[0] - x, s[1] - y) < (look().planter ? 260 : 112))) continue;
      spots.push([x, y]); out.push(`<g transform="translate(${x | 0} ${y | 0})">${look().planter ? Art.R(-58, -50, 116, 116, 30, '#0000001c') + Art.R(-58, -58, 116, 116, 30, '#ffffff') + Art.R(-48, -48, 96, 96, 22, t.g) + `<g transform="scale(.72)">${Art.DECO[kind === 'tuft' || kind === 'flower' ? 'bush' : kind](t)}</g>` : Art.DECO[kind](t)}</g>`);
    }
    return out.join('');
  };
  // The hidden clock: only counts while the lot is on screen, so lessons, the level list and a locked phone don't count
  let spent = 0, last = 0;
  const tick = () => {
    const now = performance.now(), d = Math.min(now - last, 1000); last = now;
    if (L && gone.size < L.cars.length && !document.hidden && $('home').hidden && $('map').hidden && $('tip').hidden) spent += d;
  };
  setInterval(tick, 200);
  const clock = ms => { const s = Math.max(1, Math.round(ms / 1000)), two = v => String(v).padStart(2, '0'), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + two(m) : m) + ':' + two(s % 60); };
  function start(level, state) {
    n = Math.max(1, Math.min(LEVELS.length, level)); L = Rules.parse(LEVELS[n - 1]); run++;
    gone = new Set((state?.gone || []).filter(i => L.cars[i])); bumps = state?.bumps | 0; misses = 0; spent = state?.spent | 0; last = performance.now();
    if (gone.size >= L.cars.length) gone.clear();
    const t = theme(n);
    const g0 = look().ground(t); document.body.style.setProperty('--g', g0); document.querySelector('meta[name=theme-color]').content = g0;
    scene.innerHTML = ''; size(); board?.stop();
    el(scenery(t), scene); board = new Board(scene, { row: LEVELS[n - 1], theme: t, seed: n * 101, gone, labels: T() });
    L = board.L; board.layers.fx.style.pointerEvents = 'none';
    $('num').textContent = n; $('title').classList.toggle('hard', isHard(n));
    $('win').hidden = true; count(); checkReady(true); nudge(); if ($('home').hidden) teach();
  }
  const count = () => { $('left').innerHTML = '<svg viewBox="-50 -36 100 72">' + Art.car('a', 5, 1) + '</svg>' + (L.cars.length - gone.size); };
  const checkReady = quiet => {
    if (gone.size !== L.cars.length - 1 || gone.has(0)) return;
    board.wakeRed(); if (!quiet) SND.ready();
  };

  // ---------- Moves ----------
  const freeEnd = c => Rules.wayOut(L, Rules.grid(L, gone), gone, c);
  // side: the direction of the end that was touched. It only matters for a two-way bus.
  function press(id, side, from) {
    const c = L.cars[id], g = board.cars[id];
    if (!g || gone.has(id) || g.dataset.busy) return;
    clearHint();
    if (Rules.mustWait(L, gone, c)) { // the red car goes last: it says no and the others wave
      board.shake(id); SND.wait();
      board.cars.forEach((o, i) => { if (i && o && !gone.has(i) && !o.dataset.busy) board.inner(i).animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 300, delay: 250 + (i % 6) * 50 }); });
      return miss();
    }
    let d = c.d; if (c.bus) { d = side !== undefined && side % 2 === c.d % 2 ? side : freeEnd(c); if (d < 0) d = c.d; }
    tick(); const me = run, far = Math.ceil(Math.max(view.w, view.h) / 100);
    const { free, ms } = board.drive(id, d, far, { go: c => SND.go(c.len > 2 || c.wid > 1), gate: SND.gate, bump: SND.bump }, from);
    if (free) {
      misses = 0; count(); checkReady();
      if (gone.size === L.cars.length) setTimeout(() => me === run && won(), ms * .75);
    } else { bumps++; miss(); }
    nudge();
  }
  const miss = () => { if (++misses >= 4) { misses = 0; setTimeout(hint, 700); } };

  // ---------- Help ----------
  let hand = null;
  const clearHint = () => { hand?.remove(); hand = null; };
  function hint() {
    clearHint(); if (!L || gone.size === L.cars.length || !$('home').hidden || !$('map').hidden) return;
    if (!$('tip').hidden) return;
    const grid = Rules.grid(L, gone), c = L.cars.find(c => !gone.has(c.id) && Rules.canLeave(L, grid, gone, c));
    if (c) hand = board.hand(c.id, freeEnd(c));
  }
  // Early levels show the hand on their own when nothing happens for a while
  const nudge = () => { clearTimeout(hintTimer); if (n <= 30) hintTimer = setTimeout(hint, n <= 2 && !gone.size ? 1200 : 9000); };

  // ---------- Lessons: the intro first, then one the first time each new thing shows up ----------
  const INTRO = ['goal', 'tap', 'order', 'red'];
  let queue = [], page = 0;
  const news = { bus: () => L.cars.some(c => c.bus), island: () => L.lot.includes('T'), sign: () => /[0-3]/.test(L.lot), gate: () => L.gates.length };
  function teach() {
    const q = [...(save.seen.goal ? [] : INTRO), ...Object.keys(news).filter(k => !save.seen[k] && news[k]())];
    if (q.length) lesson(q);
  }
  function lesson(q) { queue = q; page = 0; clearTimeout(hintTimer); clearHint(); $('tip').hidden = false; showTip(); }
  function showTip() {
    $('tipText').textContent = T().tip[queue[page]];
    $('dots').innerHTML = queue.length > 1 ? queue.map((_, i) => `<i class="${i === page ? 'on' : ''}"></i>`).join('') : '';
    $('tipCard').classList.remove('in'); void $('tipCard').offsetWidth; $('tipCard').classList.add('in');
    Lesson.play($('demo'), queue[page], theme(n));
  }
  $('bTip').onclick = () => {
    wake(); SND.tap(); save.seen[queue[page]] = 1;
    if (++page < queue.length) return showTip();
    store(); Lesson.stop(); $('demo').innerHTML = ''; $('tip').hidden = true; nudge();
  };

  // ---------- Winning ----------
  function won() {
    const total = L.cars.length, stars = bumps <= Math.max(1, Math.floor(total / 8)) ? 3 : bumps <= Math.max(3, Math.floor(total / 2)) ? 2 : 1;
    save.stars[n] = Math.max(save.stars[n] | 0, stars); store(); clearTimeout(hintTimer);
    $('stars').innerHTML = [1, 2, 3].map(i => Art.starIcon(i <= stars)).join('');
    $('winText').textContent = n === LEVELS.length ? T().finished : T().praise[n % T().praise.length];
    $('timeText').textContent = clock(spent); $('time').setAttribute('aria-label', T().aTime + ' ' + clock(spent));
    $('win').hidden = false; SND.win(); for (let i = 1; i <= stars; i++) tone(700 + i * 200, 1100 + i * 200, .15, 'sine', .15, .2 + i * .25);
    $('bNext').focus({ preventScroll: true, focusVisible: false });
    if (calm) return;
    const colours = ['#ff3347', '#ffcb2e', '#3d8bff', '#22b573', '#8a63e8', '#fff'], k = view.w / 1000;
    for (let i = 0; i < 70; i++) {
      const c = el(Art.R(-9 * k, -6 * k, 20 * k, 13 * k, 3, colours[i % 6]), board.layers.fx), x = view.x + Math.random() * view.w, y = view.y - 40, turn = Math.random() * 900 - 450;
      c.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${x + (Math.random() - .5) * 200}px,${y + view.h + 100}px) rotate(${turn}deg)` }], { duration: 1500 + Math.random() * 1600, delay: Math.random() * 500, easing: 'cubic-bezier(.3,.2,.7,1)', fill: 'both' }).onfinish = () => c.remove();
    }
  }

  // ---------- Touch: tap a car or drag it. A bus goes toward the end that was tapped, or the way it is dragged ----------
  const fingers = new Map(), spot = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(scene.getScreenCTM().inverse());
  const sideOf = (c, p) => { const [x, y] = board.middle(c); return c.d % 2 ? (p.y > y ? 1 : 3) : (p.x > x ? 0 : 2); };
  scene.addEventListener('pointerdown', e => {
    if ($('hud').hidden || !$('win').hidden || !$('tip').hidden) return;
    let g = e.target.closest?.('.car'); const p = spot(e);
    if (!g) { // small fingers miss: take the nearest car within half a cell
      let best = 50;
      L.cars.forEach(c => { if (gone.has(c.id)) return; const dx = Math.max(c.x * 100 - p.x, 0, p.x - (c.x + c.w) * 100), dy = Math.max(c.y * 100 - p.y, 0, p.y - (c.y + c.h) * 100), d = Math.hypot(dx, dy); if (d < best) { best = d; g = board.cars[c.id]; } });
    }
    if (g && ![...fingers.values()].some(f => f.id === +g.dataset.id)) fingers.set(e.pointerId, { id: +g.dataset.id, p, side: sideOf(L.cars[+g.dataset.id], p), x: e.clientX, y: e.clientY, run });
  });
  // Dragging: the car follows the finger along its way. It drives off once it is pulled far enough,
  // and rolls back if something is in the way or it is let go too soon.
  const pull = (f, e) => {
    const c = L.cars[f.id], p = spot(e), v = c.d % 2 ? p.y - f.p.y : p.x - f.p.x;
    if (f.d === undefined) {
      if (Math.hypot(e.clientX - f.x, e.clientY - f.y) < 9) return;
      if (board.cars[f.id].dataset.busy || gone.has(f.id)) return void fingers.delete(e.pointerId);
      if (Rules.mustWait(L, gone, c)) { fingers.delete(e.pointerId); return press(f.id); }
      clearHint(); clearTimeout(hintTimer);
      f.d = c.bus ? (c.d % 2 ? (v > 0 ? 1 : 3) : (v > 0 ? 0 : 2)) : c.d;
      f.see = Rules.look(L, Rules.grid(L, gone), gone, c, f.d); f.line = board.line(c, f.d); board.cars[f.id].dataset.busy = 1;
    }
    const s = v * (f.d < 2 ? 1 : -1) / 100, end = f.see.free ? 99 : f.see.steps + (f.see.hit <= -3 ? .03 : .12);
    f.s = s < 0 ? Math.max(-.07, s * .15) : Math.min(s, end);
    if (f.see.free && f.s > .9) { fingers.delete(e.pointerId); return letGo(f); }
    board.hold(f.id, f.line, f.s);
    if (!f.see.free && f.s >= end && !f.hit) { f.hit = true; bumps++; board.knock(f.id, f.d, f.see, f.line(end), { bump: SND.bump }); miss(); }
    if (f.s < end - .3) f.hit = false;
  };
  const letGo = f => {
    const g = board.cars[f.id]; delete g.dataset.busy;
    if (f.see.free && f.s > .3) { board.inner(f.id).style.transform = ''; press(f.id, f.d, f.s); } else { board.release(f.id, f.line, f.s); nudge(); }
  };
  addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f) return; if (f.run !== run) return void fingers.delete(e.pointerId); pull(f, e); });
  const up = e => { const f = fingers.get(e.pointerId); fingers.delete(e.pointerId); if (!f || f.run !== run) return; if (f.d !== undefined) letGo(f); else if (e.type === 'pointerup') press(f.id, f.side); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  scene.addEventListener('keydown', e => { const g = e.target.closest('.car'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); press(+g.dataset.id); } });
  addEventListener('contextmenu', e => e.preventDefault());

  // ---------- Screens ----------
  const speak = () => { // put the chosen language everywhere
    document.documentElement.lang = save.lang === 'pt' ? 'pt-BR' : 'en';
    document.querySelectorAll('[data-t]').forEach(e => { e.textContent = T()[e.dataset.t]; });
    document.querySelectorAll('[data-a]').forEach(e => { e.setAttribute('aria-label', T()[e.dataset.a]); });
    document.querySelectorAll('[data-lang]').forEach(e => { e.setAttribute('aria-pressed', e.dataset.lang === save.lang); });
    if (!$('home').hidden) $('playLabel').textContent = reached() > 1 ? T().level + ' ' + reached() : T().play;
    if (!$('tip').hidden) $('tipText').textContent = T().tip[queue[page]];
  };
  document.querySelectorAll('[data-lang]').forEach(b => { b.onclick = () => { wake(); SND.tap(); save.lang = b.dataset.lang; store(); speak(); }; });
  const play = (level, state) => { $('home').hidden = $('map').hidden = true; $('hud').hidden = false; start(level, state); };
  function home() {
    const at = reached(); start(at); clearTimeout(hintTimer); clearHint();
    $('hud').hidden = true; $('home').hidden = false; $('playLabel').textContent = at > 1 ? T().level + ' ' + at : T().play;
    // the title picture: the main car, big, in the middle of its friends
    const u = Math.min(innerWidth / 460, innerHeight / 760), W = innerWidth / u, H = innerHeight / u;
    scene.setAttribute('viewBox', [-W / 2, -H / 2, W, H].join(' '));
    const layers = board.layers; layers.cars.innerHTML = layers.fence.innerHTML = layers.lot.innerHTML = '';
    const t = theme(at); scene.firstChild.setAttribute('transform', `translate(${-L.w * 50} ${-L.h * 50})`);
    el(`<rect x="-3000" y="-118" width="6000" height="236" fill="${t.kerb}"/><rect x="-3000" y="-104" width="6000" height="208" fill="${t.road}"/><path d="M-3000 0H3000" stroke="#ffffff66" stroke-width="7" stroke-dasharray="44 34"/>`, layers.lot);
    const put = (x, y, s, art, w, h) => el(`<g transform="translate(${x} ${y}) scale(${s})"><g class="bob">${Art.shadow(w, h)}${art}</g></g>`, layers.cars);
    [[-330, -52, 'c', 0, 0], [-560, 52, 'b', 3, 0], [330, 52, 'c', 1, 2], [560, -52, 'C', 2, 1], [-800, -52, 'd', 0, 0], [800, 52, 'd', 3, 1]].forEach(([x, y, k, c, v]) => put(x, y, .9, Art.car(k, c, v), Rules.SIZES[k][0], 1));
    put(0, 0, 2.05, Art.car('a', 0, 0, true).replace(/<path class="shut".*?\/>/g, ''), 1, 1);
  }
  function drawMap() {
    const at = reached(), list = $('list'); let h = '';
    for (let z = 0; z < LEVELS.length; z += 50) {
      h += `<div class="zone" style="background:${theme(z + 1).g}">`;
      for (let i = z + 1; i <= Math.min(z + 50, LEVELS.length); i++) {
        const s = save.stars[i] | 0, shut = !save.open && i > at && !s;
        h += `<button class="lv${isHard(i) ? ' hard' : ''}${i === at ? ' now' : ''}" data-n="${i}" ${shut ? 'disabled' : ''}>${i}${s ? '<i>' + [1, 2, 3].map(k => Art.starIcon(k <= s)).join('') + '</i>' : ''}</button>`;
      }
      h += '</div>';
    }
    list.innerHTML = h;
  }
  const openMap = () => { clearTimeout(hintTimer); clearHint(); $('set').hidden = true; $('sSound').checked = save.sound; $('sOpen').checked = save.open; $('map').hidden = false; drawMap(); $('list').querySelector(`[data-n="${n}"]`)?.scrollIntoView({ block: 'center' }); };
  $('list').addEventListener('click', e => { const b = e.target.closest('.lv'); if (b && !b.disabled) { SND.tap(); play(+b.dataset.n); } });
  $('bPlay').onclick = () => { wake(); SND.tap(); play(reached()); };
  $('bMap').onclick = () => { SND.tap(); openMap(); };
  $('bBack').onclick = () => { $('map').hidden = true; if (gone.size === L.cars.length) return; nudge(); };
  $('bAgain').onclick = () => { SND.tap(); start(n); };
  $('bHint').onclick = () => { SND.tap(); hint(); };
  $('bNext').onclick = () => { SND.tap(); if (n < LEVELS.length) start(n + 1); else { $('win').hidden = true; openMap(); } };
  $('bGear').onclick = () => { $('set').hidden = !$('set').hidden; $('sReset').textContent = T().erase; sure = false; };
  $('bHow').onclick = () => { SND.tap(); $('map').hidden = true; lesson([...INTRO, ...Object.keys(news).filter(k => save.seen[k])]); };
  $('sSound').onchange = e => { save.sound = e.target.checked; store(); };
  $('sOpen').onchange = e => { save.open = e.target.checked; store(); drawMap(); };
  let sure = false;
  $('sReset').onclick = e => {
    if (!sure) { sure = true; e.target.textContent = T().sure; return; }
    sure = false; save.stars = {}; save.seen = {}; save.era++; store(); e.target.textContent = T().erased; $('map').hidden = false; start(1); clearTimeout(hintTimer); drawMap();
  };
  let resizing; addEventListener('resize', () => { cancelAnimationFrame(resizing); resizing = requestAnimationFrame(() => $('home').hidden ? size() : home()); });

  // ---------- Go ----------
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => $('hud').hidden ? {} : { n, gone: [...gone], bumps, spent });
  const boot = s => s?.n ? play(s.n, s) : home();
  speak(); home(); if (hot?.ready) hot.ready(boot); else if (hot?.data) boot(hot.data);
  window.game = { play, press, hint, lesson, get state() { return { n, L, gone, bumps, spent }; } };
}
