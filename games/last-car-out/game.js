{
  const $ = id => document.getElementById(id), { DX, DY } = Rules, LEVELS = window.LEVELS;
  const scene = $('scene'), NS = 'http://www.w3.org/2000/svg';
  const el = (html, parent) => { const g = document.createElementNS(NS, 'g'); g.innerHTML = html; parent.append(g); return g; };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const isHard = n => n > 15 && ((n - 1) % 15 === 6 || (n - 1) % 15 === 11);   // the harder levels mixed in
  const theme = n => Art.THEMES[Math.floor((n - 1) / 50) % Art.THEMES.length];
  const random = seed => () => { let t = seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ---------- Progress ----------
  // Kept in this browser, and in the artifact's own storage when there is one. Merging keeps the best stars.
  const KEY = 'stuck-car'; // the game's first name, kept so saved stars still load
  let save = { stars: {}, era: 0, open: false, sound: true }, cloud = null;
  const merge = o => {
    if (!o || typeof o !== 'object' || (o.era | 0) < save.era) return;
    const stars = (o.era | 0) > save.era ? {} : { ...save.stars };
    for (const k in o.stars || {}) stars[k] = Math.max(stars[k] | 0, Math.min(3, o.stars[k] | 0));
    save = { ...save, stars, era: o.era | 0 };
  };
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) { merge(o); save.open = !!o.open; save.sound = o.sound !== false; } } catch (e) {}
  let writing = null, dirty = false;
  const push = () => {
    if (!cloud) return;
    if (writing) { dirty = true; return; }
    writing = cloud.set({ stars: save.stars, era: save.era }).catch(() => {}).then(() => { writing = null; if (dirty) { dirty = false; push(); } });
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
    win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, i === 5 ? .5 : .16, 'triangle', .24, i * .12)),
    tap: () => tone(500, 700, .08, 'sine', .15)
  };

  // ---------- Level on screen ----------
  let n = 0, L, gone, bumps, cars, layers, view, hintTimer, misses, run = 0;
  const size = () => {
    const W = innerWidth, H = innerHeight, low = H <= 480 && W > H;
    const top = $('bMap').getBoundingClientRect().bottom || 64, foot = H - ($('bHint').getBoundingClientRect().top || H - 80);
    const pad = low ? { t: 16, b: 16, l: 96, r: 96 } : { t: top + 18, b: foot + 14, l: 16, r: 16 };
    const u = Math.min((W - pad.l - pad.r) / (L.w * 100 + 30), (H - pad.t - pad.b) / (L.h * 100 + 30), Math.min(W, H) / 430);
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
      if (spots.some(s => Math.hypot(s[0] - x, s[1] - y) < 112)) continue;
      spots.push([x, y]); out.push(`<g transform="translate(${x | 0} ${y | 0})">${Art.DECO[kind](t)}</g>`);
    }
    return out.join('');
  };
  const lotArt = t => {
    let d = '', marks = '', trees = '';
    const at = (x, y) => x < 0 || y < 0 || x >= L.w || y >= L.h ? '_' : L.lot[y * L.w + x];
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (at(x, y) !== '_') {
      d += `M${x * 100} ${y * 100}h100v100h-100z`;
      if (at(x, y) === 'T') trees += `<g transform="translate(${x * 100 + 50} ${y * 100 + 50})">${Art.R(-46, -46, 92, 92, 26, t.kerb)}${Art.R(-38, -38, 76, 76, 20, t.g)}${Art.tree(t.leaf, 36)}</g>`;
    }
    for (let y = 1; y < L.h; y++) for (let x = 1; x < L.w; x++)
      if (at(x, y) !== '_' && at(x - 1, y) !== '_' && at(x, y - 1) !== '_' && at(x - 1, y - 1) !== '_')
        marks += `M${x * 100 - 12} ${y * 100}h24M${x * 100} ${y * 100 - 12}v24`;
    const p = (c, w, dy = 0) => `<path d="${d}" transform="translate(0 ${dy})" fill="${c}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;
    return p('#00000026', 38, 10) + p(t.kerb, 38) + p(t.road, 18) + `<path d="${marks}" stroke="#ffffff55" stroke-width="5" stroke-linecap="round"/>` + trees;
  };
  function start(level, state) {
    n = Math.max(1, Math.min(LEVELS.length, level)); L = Rules.parse(LEVELS[n - 1]); run++;
    gone = new Set((state?.gone || []).filter(i => L.cars[i])); bumps = state?.bumps | 0; misses = 0;
    if (gone.size >= L.cars.length) gone.clear();
    const t = theme(n), r = random(n * 101);
    document.body.style.setProperty('--g', t.g); document.querySelector('meta[name=theme-color]').content = t.g;
    scene.innerHTML = ''; size();
    layers = {}; el(scenery(t), scene); layers.lot = el(lotArt(t), scene);
    layers.cars = el('', scene); layers.fence = el('', scene); layers.fx = el('', scene);
    layers.fx.style.pointerEvents = 'none';
    for (const [set, side] of [[L.fr, 'r'], [L.fb, 'b']]) for (const k of set) { const [x, y] = k.split(',').map(Number); el(Art.fence(x, y, side), layers.fence).dataset.k = side + k; }
    layers.fence.style.pointerEvents = 'none';
    let last = -1;
    cars = L.cars.map((c, i) => {
      let col = Math.floor(r() * Art.PAINT.length); if (col === last) col = (col + 1) % Art.PAINT.length; last = col;
      const v = Math.floor(r() * 12), main = i === 0;
      if (gone.has(i)) return null;
      const g = el(`<g class="mv"><g class="pop" style="animation-delay:${(i % 12) * 35}ms"><g class="bob">
        ${main ? `<rect class="ring" x="${-c.w * 50}" y="${-c.h * 50}" width="${c.w * 100}" height="${c.h * 100}" rx="30" fill="none" stroke="#fff" stroke-width="10"/>` : ''}
        ${Art.shadow(c.w, c.h)}<g transform="rotate(${c.d * 90})">${Art.car(c.size, col, v, main)}</g>
        ${main ? [0, .9, 1.8].map(s => `<path class="zz" style="animation-delay:${s}s" d="M24 -34h18l-18 20h18" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`).join('') : ''}
        <rect class="hit" x="${-c.w * 50}" y="${-c.h * 50}" width="${c.w * 100}" height="${c.h * 100}" rx="24" fill="transparent"/></g></g></g>`, layers.cars);
      g.setAttribute('class', 'car' + (main ? ' asleep' : '')); g.dataset.id = i;
      g.setAttribute('transform', `translate(${(c.x + c.w / 2) * 100} ${(c.y + c.h / 2) * 100})`);
      g.setAttribute('tabindex', 0); g.setAttribute('role', 'button'); g.setAttribute('aria-label', main ? 'red main car, leaves last' : Art.PAINT[col][2] + ' car');
      return g;
    });
    $('num').textContent = n; $('title').classList.toggle('hard', isHard(n));
    $('win').hidden = true; count(); checkReady(true); nudge();
  }
  const count = () => { $('left').innerHTML = '<svg viewBox="-50 -36 100 72">' + Art.car('a', 5, 1) + '</svg>' + (L.cars.length - gone.size); };
  const checkReady = quiet => {
    if (gone.size !== L.cars.length - 1 || gone.has(0)) return;
    cars[0].setAttribute('class', 'car ready'); if (!quiet) SND.ready();
  };

  // ---------- Moves ----------
  const inner = g => g.querySelector('.mv');
  const slide = (g, frames, ms, easing = 'linear') => inner(g).animate(frames.map(([x, y, offset]) => ({ transform: `translate(${x}px,${y}px)`, ...(offset === undefined ? {} : { offset }) })), { duration: ms, easing, fill: 'forwards' });
  const shake = g => inner(g).animate([0, 7, -7, 5, -5, 0].map(a => ({ transform: `rotate(${a}deg)` })), { duration: 380 });
  const puff = (x, y, k = 5, colour = '#ffffffcc') => {
    if (calm) return;
    for (let i = 0; i < k; i++) {
      const c = el(Art.C(0, 0, 9 + Math.random() * 10, colour), layers.fx), a = Math.random() * 6.3, d = 20 + Math.random() * 45;
      c.animate([{ transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d}px) scale(1.5)`, opacity: 0 }], { duration: 450 + Math.random() * 250, easing: 'ease-out', fill: 'forwards' }).onfinish = () => c.remove();
    }
  };
  function press(id) {
    const c = L.cars[id], g = cars[id];
    if (!g || gone.has(id) || g.dataset.busy) return;
    clearHint();
    if (Rules.mustWait(L, gone, c)) { // the main car goes last: it says no and the others wave
      shake(g); SND.wait();
      cars.forEach((o, i) => { if (i && o && !gone.has(i) && !o.dataset.busy) inner(o).animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 300, delay: 250 + (i % 6) * 50 }); });
      return miss();
    }
    const grid = Rules.grid(L, gone), d = c.d, see = Rules.look(L, grid, c, d), cx = (c.x + c.w / 2) * 100, cy = (c.y + c.h / 2) * 100;
    const tail = [cx - DX[d] * c.w * 50, cy - DY[d] * c.h * 50];
    if (see.free) {
      gone.add(id); g.classList.add('away'); g.removeAttribute('tabindex'); misses = 0;
      const far = (DX[d] > 0 ? view.x + view.w - cx : DX[d] < 0 ? cx - view.x : DY[d] > 0 ? view.y + view.h - cy : cy - view.y) + 260;
      layers.cars.append(g); SND.go(c.len > 2 || c.wid > 1);
      puff(...tail); setTimeout(() => puff(...tail, 3), 130);
      const me = run, ms = 420 + far * .38;
      slide(g, [[0, 0], [-DX[d] * 9, -DY[d] * 9, .12], [DX[d] * far, DY[d] * far]], ms, 'cubic-bezier(.55,.05,.75,.6)').onfinish = () => g.remove();
      count(); checkReady();
      if (gone.size === L.cars.length) setTimeout(() => me === run && won(), ms * .75);
    } else {
      bumps++; g.dataset.busy = 1;
      const reach = see.steps * 100 + (see.hit === -3 ? 2 : 12), x = DX[d] * reach, y = DY[d] * reach, there = 130 + see.steps * 70;
      const ms = there + 90 + there * 1.4;
      slide(g, [[0, 0], [x, y, there / ms], [x * .9, y * .9, (there + 90) / ms], [0, 0]], ms).onfinish = e => { e.target.cancel(); delete g.dataset.busy; };
      setTimeout(() => {
        SND.bump(); puff(cx + x + DX[d] * c.w * 45, cy + y + DY[d] * c.h * 45, 4, '#ffcb2ecc');
        if (see.hit >= 0 && cars[see.hit] && !gone.has(see.hit) && !cars[see.hit].dataset.busy) shake(cars[see.hit]);
        if (see.hit === -3) layers.fence.animate([0, 5, -4, 2, 0].map(k => ({ transform: `translate(${DX[d] * k}px,${DY[d] * k}px)` })), { duration: 260 });
        if (see.hit === -2) layers.lot.animate([0, 3, -3, 0].map(k => ({ transform: `translate(${DX[d] * k}px,${DY[d] * k}px)` })), { duration: 220 });
      }, there);
      miss();
    }
    nudge();
  }
  const miss = () => { if (++misses >= 4) { misses = 0; setTimeout(hint, 700); } };

  // ---------- Help ----------
  let hand = null;
  const clearHint = () => { hand?.remove(); hand = null; };
  function hint() {
    clearHint(); if (!L || gone.size === L.cars.length || !$('home').hidden || !$('map').hidden) return;
    const grid = Rules.grid(L, gone), c = L.cars.find(c => !gone.has(c.id) && Rules.canLeave(L, grid, gone, c));
    if (c) hand = el(`<g transform="translate(${(c.x + c.w / 2) * 100 + 4} ${(c.y + c.h / 2) * 100 + 10})">${Art.HAND}</g>`, layers.fx);
  }
  // Early levels show the hand on their own when nothing happens for a while
  const nudge = () => { clearTimeout(hintTimer); if (n <= 30) hintTimer = setTimeout(hint, n <= 2 && !gone.size ? 1200 : 9000); };

  // ---------- Winning ----------
  const PRAISE = ['Great driving!', 'You did it!', 'Beep beep!', 'Everyone is out!', 'Vroom!', 'Super parking!'];
  function won() {
    const total = L.cars.length, stars = bumps <= Math.max(1, Math.floor(total / 8)) ? 3 : bumps <= Math.max(3, Math.floor(total / 2)) ? 2 : 1;
    save.stars[n] = Math.max(save.stars[n] | 0, stars); store(); clearTimeout(hintTimer);
    $('stars').innerHTML = [1, 2, 3].map(i => Art.starIcon(i <= stars)).join('');
    $('winText').textContent = n === LEVELS.length ? 'You finished every level!' : PRAISE[n % PRAISE.length];
    $('win').hidden = false; SND.win(); for (let i = 1; i <= stars; i++) tone(700 + i * 200, 1100 + i * 200, .15, 'sine', .15, .2 + i * .25);
    $('bNext').focus({ preventScroll: true, focusVisible: false });
    if (calm) return;
    const colours = ['#ff3347', '#ffcb2e', '#3d8bff', '#22b573', '#8a63e8', '#fff'], k = view.w / 1000;
    for (let i = 0; i < 70; i++) {
      const c = el(Art.R(-9 * k, -6 * k, 20 * k, 13 * k, 3, colours[i % 6]), layers.fx), x = view.x + Math.random() * view.w, y = view.y - 40, turn = Math.random() * 900 - 450;
      c.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${x + (Math.random() - .5) * 200}px,${y + view.h + 100}px) rotate(${turn}deg)` }], { duration: 1500 + Math.random() * 1600, delay: Math.random() * 500, easing: 'cubic-bezier(.3,.2,.7,1)', fill: 'both' }).onfinish = () => c.remove();
    }
  }

  // ---------- Touch: a tap or a swipe on a car drives it forward ----------
  const fingers = new Map();
  scene.addEventListener('pointerdown', e => {
    let g = e.target.closest?.('.car');
    if (!g && !$('hud').hidden) { // small fingers miss: take the nearest car within half a cell
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(scene.getScreenCTM().inverse()); let best = 50;
      L.cars.forEach(c => { if (gone.has(c.id)) return; const dx = Math.max(c.x * 100 - p.x, 0, p.x - (c.x + c.w) * 100), dy = Math.max(c.y * 100 - p.y, 0, p.y - (c.y + c.h) * 100), d = Math.hypot(dx, dy); if (d < best) { best = d; g = cars[c.id]; } });
    }
    if (g && !$('hud').hidden && $('win').hidden) fingers.set(e.pointerId, { id: +g.dataset.id, x: e.clientX, y: e.clientY, run });
  });
  addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    if (Math.hypot(dx, dy) < 26) return;
    fingers.delete(e.pointerId);
    if (f.run === run) press(f.id);
  });
  addEventListener('pointerup', e => { const f = fingers.get(e.pointerId); fingers.delete(e.pointerId); if (f && f.run === run) press(f.id); });
  addEventListener('pointercancel', e => fingers.delete(e.pointerId));
  scene.addEventListener('keydown', e => { const g = e.target.closest('.car'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); press(+g.dataset.id); } });
  addEventListener('contextmenu', e => e.preventDefault());

  // ---------- Screens ----------
  const play = (level, state) => { $('home').hidden = $('map').hidden = true; $('hud').hidden = false; start(level, state); };
  function home() {
    const at = reached(); start(at); clearTimeout(hintTimer); clearHint();
    $('hud').hidden = true; $('home').hidden = false; $('playLabel').textContent = at > 1 ? 'Level ' + at : 'Play';
    // the title picture: the main car, big, in the middle of its friends
    const u = Math.min(innerWidth / 460, innerHeight / 760), W = innerWidth / u, H = innerHeight / u;
    scene.setAttribute('viewBox', [-W / 2, -H / 2, W, H].join(' '));
    layers.cars.innerHTML = layers.fence.innerHTML = layers.lot.innerHTML = '';
    const t = theme(at); scene.firstChild.setAttribute('transform', `translate(${-L.w * 50} ${-L.h * 50})`);
    el(`<rect x="-3000" y="-118" width="6000" height="236" fill="${t.kerb}"/><rect x="-3000" y="-104" width="6000" height="208" fill="${t.road}"/><path d="M-3000 0H3000" stroke="#ffffff66" stroke-width="7" stroke-dasharray="44 34"/>`, layers.lot);
    const put = (x, y, s, art, w, h) => el(`<g transform="translate(${x} ${y}) scale(${s})"><g class="bob">${Art.shadow(w, h)}${art}</g></g>`, layers.cars);
    [[-330, -52, 'c', 0, 0], [-560, 52, 'b', 3, 0], [330, 52, 'c', 1, 2], [560, -52, 'b', 2, 1], [-800, -52, 'd', 0, 0], [800, 52, 'd', 3, 1]].forEach(([x, y, k, c, v]) => put(x, y, .9, Art.car(k, c, v), Rules.SIZES[k][0], 1));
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
  $('bGear').onclick = () => { $('set').hidden = !$('set').hidden; $('sReset').textContent = 'Erase progress'; };
  $('sSound').onchange = e => { save.sound = e.target.checked; store(); };
  $('sOpen').onchange = e => { save.open = e.target.checked; store(); drawMap(); };
  $('sReset').onclick = e => {
    if (e.target.textContent === 'Erase progress') { e.target.textContent = 'Tap again to erase all stars'; return; }
    save.stars = {}; save.era++; store(); e.target.textContent = 'Erased'; start(1); clearTimeout(hintTimer); drawMap();
  };
  let resizing; addEventListener('resize', () => { cancelAnimationFrame(resizing); resizing = requestAnimationFrame(() => $('home').hidden ? size() : home()); });

  // ---------- Go ----------
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => $('hud').hidden ? {} : { n, gone: [...gone], bumps });
  const boot = s => s?.n ? play(s.n, s) : home();
  home(); if (hot?.ready) hot.ready(boot); else if (hot?.data) boot(hot.data);
  window.game = { play, press, hint, get state() { return { n, L, gone, bumps }; } };
}
