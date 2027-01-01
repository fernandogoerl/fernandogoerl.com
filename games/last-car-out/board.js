// One parking lot on screen: draws a level and moves its cars. Used for the levels and for the small lessons.
{
  const NS = 'http://www.w3.org/2000/svg', { DX, DY } = Rules;
  const el = (html, parent) => { const g = document.createElementNS(NS, 'g'); g.innerHTML = html; parent.append(g); return g; };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const random = seed => () => { let t = seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const edgeAt = e => { const [x, y] = e.slice(1).split(',').map(Number); return [x, y, e[0]]; };

  function lotArt(L, t) {
    let d = '', marks = '', things = '';
    const at = (x, y) => x < 0 || y < 0 || x >= L.w || y >= L.h ? '_' : L.lot[y * L.w + x];
    for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) {
      const v = at(x, y); if (v === '_') continue;
      d += `M${x * 100} ${y * 100}h100v100h-100z`;
      if (v === 'T') things += `<g transform="translate(${x * 100 + 50} ${y * 100 + 50})">${Art.R(-46, -46, 92, 92, 26, t.kerb)}${Art.R(-38, -38, 76, 76, 20, t.g)}${Art.tree(t.leaf, 36)}</g>`;
      if (v >= '0' && v <= '3') things += `<g transform="translate(${x * 100 + 50} ${y * 100 + 50})">${Art.sign(+v)}</g>`;
      if (at(x - 1, y) !== '_' && at(x, y - 1) !== '_' && at(x - 1, y - 1) !== '_') marks += `M${x * 100 - 12} ${y * 100}h24M${x * 100} ${y * 100 - 12}v24`;
    }
    const p = (c, w, dy = 0) => `<path d="${d}" transform="translate(0 ${dy})" fill="${c}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;
    const name = window.LOOK, edge = name === 'street' ? p('#ffffff', 26) + p(t.road, 14) : name === 'plaza' ? p('#ffffff', 40) + p('#ffc928', 28) + p(t.road, 12)
      : name === 'lanes' ? p('#ffffff', 18) + p(t.road, 6) : p('#00000026', 38, 10) + p(t.kerb, 38) + p(t.road, 18);
    return look().under(L, t) + edge + `<path d="${marks}" stroke="#ffffff55" stroke-width="5" stroke-linecap="round"/>` + things + (look().over?.(L, t) || '');
  }

  window.Board = class {
    // o: {row, theme, seed, gone, red: false when there is no red car, labels}
    constructor(root, o) {
      const L = this.L = Rules.parse(o.row), t = o.theme, r = random(o.seed || 1); this.gone = o.gone || new Set(); this.live = true;
      this.layers = { lot: el(lotArt(L, t), root), cars: el('', root), fence: el('', root), fx: el('', root) };
      this.layers.fence.style.pointerEvents = this.layers.fx.style.pointerEvents = 'none';
      for (const e of L.fences) el(Art.fence(...edgeAt(e)), this.layers.fence);
      const keys = [...new Set(L.gates.map(g => g.by))], colour = by => Art.KEYS[keys.indexOf(by) % Art.KEYS.length];
      this.gates = L.gates.map(g => { const n = el(Art.gate(...edgeAt(g.edge), colour(g.by)), this.layers.fence); if (this.gone.has(g.by)) n.classList.add('up'); return n; });
      let last = -1;
      this.cars = L.cars.map((c, i) => {
        let col = Math.floor(r() * Art.PAINT.length); if (col === last) col = (col + 1) % Art.PAINT.length; last = col;
        const v = Math.floor(r() * 12), main = i === 0 && o.red !== false;
        if (this.gone.has(i)) return null;
        const g = el(`<g class="mv"><g class="pop" style="animation-delay:${(i % 12) * 35}ms"><g class="bob">
          ${main ? `<rect class="ring" x="${-c.w * 50}" y="${-c.h * 50}" width="${c.w * 100}" height="${c.h * 100}" rx="30" fill="none" stroke="#fff" stroke-width="10"/>` : ''}
          ${Art.shadow(c.w, c.h, c.d)}<g class="d${c.d}" transform="rotate(${c.d * 90})">${Art.car(c.size, col, v, main, keys.includes(i) ? colour(i) : null)}</g>
          ${main ? [0, .9, 1.8].map(s => `<path class="zz" style="animation-delay:${s}s" d="M24 -34h18l-18 20h18" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`).join('') : ''}
          <rect class="hit" x="${-c.w * 50}" y="${-c.h * 50}" width="${c.w * 100}" height="${c.h * 100}" rx="24" fill="transparent"/></g></g></g>`, this.layers.cars);
        g.querySelector('.pop').onanimationend = e => e.target.classList.remove('pop');
        g.setAttribute('class', 'car' + (main ? ' asleep' : '')); g.dataset.id = i;
        const [x, y] = this.middle(c); g.setAttribute('transform', `translate(${x} ${y})`);
        if (o.labels) { g.setAttribute('tabindex', 0); g.setAttribute('role', 'button'); g.setAttribute('aria-label', main ? o.labels.aRed : c.bus ? o.labels.aBus : o.labels.aCar); }
        return g;
      });
    }
    middle(c) { return [(c.x + c.w / 2) * 100, (c.y + c.h / 2) * 100]; }
    inner(i) { return this.cars[i].querySelector('.mv'); }
    shake(i) { this.inner(i).animate([0, 7, -7, 5, -5, 0].map(a => ({ transform: `rotate(${a}deg)` })), { duration: 380 }); }
    puff(x, y, k = 5, colour = '#ffffffcc') {
      if (calm) return;
      for (let i = 0; i < k; i++) {
        const c = el(Art.C(0, 0, 9 + Math.random() * 10, colour), this.layers.fx), a = Math.random() * 6.3, d = 20 + Math.random() * 45;
        c.animate([{ transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * d}px,${y + Math.sin(a) * d}px) scale(1.5)`, opacity: 0 }], { duration: 450 + Math.random() * 250, easing: 'ease-out', fill: 'forwards' }).onfinish = () => c.remove();
      }
    }
    // The line a car drives along, in cells. Returns where its middle is, and how far it has turned, after s cells.
    // Long vehicles keep both axles on the line, so they swing round the corners.
    line(c, d) {
      const mid = [c.x + c.w / 2, c.y + c.h / 2], wide = c.wid > 1, reach = (c.len - 1) / 2, axle = Math.max(.3, reach);
      const pts = [[mid[0] - DX[d] * (reach + 4), mid[1] - DY[d] * (reach + 4)]], push = (x, y) => pts.push([x, y]);
      let x = mid[0] + DX[d] * reach, y = mid[1] + DY[d] * reach, way = d; push(x, y);
      if (!wide) for (const s of Rules.route(this.L, c, d).steps) { way = s.d; x += DX[way]; y += DY[way]; push(x, y); }
      if (look().turn) { // roll out to the street, turn right and follow it
        if (wide) { const r = Rules.route(this.L, c, d).steps.length; x += DX[d] * r; y += DY[d] * r; }
        const back = look().turn - 1; x += DX[way] * back; y += DY[way] * back; push(x, y); way = (way + 1) % 4;
      }
      push(x + DX[way] * 60, y + DY[way] * 60);
      const at = s => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= l || i === pts.length - 1) return [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l]; s -= l; } };
      const turn0 = d * Math.PI / 2; let was = 0;
      return s => {
        const f = at(4 + reach + s + axle), b = at(4 + reach + s - axle);
        let a = Math.atan2(f[1] - b[1], f[0] - b[0]) - turn0; while (a - was > Math.PI) a -= 2 * Math.PI; while (a - was < -Math.PI) a += 2 * Math.PI; was = a;
        return { x: ((f[0] + b[0]) / 2 - mid[0]) * 100, y: ((f[1] + b[1]) / 2 - mid[1]) * 100, a: a * 180 / Math.PI, tip: [f[0] * 100, f[1] * 100] };
      };
    }
    // frames: [time 0..1, cells] pairs
    go(i, line, frames, ms) { return this.inner(i).animate(frames.map(([offset, s]) => { const p = line(s); return { offset, transform: `translate(${p.x}px,${p.y}px) rotate(${p.a}deg)` }; }), { duration: ms, fill: 'forwards' }); }
    // Drive car i toward d. far: how many cells take it off the screen. Returns what happened and how long it takes.
    drive(i, d, far, on = {}, from = 0) {
      const { L, gone } = this, c = L.cars[i], g = this.cars[i], see = Rules.look(L, Rules.grid(L, gone), gone, c, d), line = this.line(c, d);
      const [cx, cy] = this.middle(c), tail = [cx - DX[d] * c.w * 50, cy - DY[d] * c.h * 50];
      if (see.free) {
        gone.add(i); g.classList.add('away'); g.removeAttribute('tabindex');
        // Drive over the others. Moving a node restarts its CSS animations, so the pop-in has to go first or the car blinks out and back.
        g.querySelector('.pop')?.classList.remove('pop'); if (!g.classList.contains('ready')) this.layers.cars.append(g); on.go?.(c);
        this.puff(...tail); setTimeout(() => this.live && this.puff(...tail, 3), 130);
        const dist = Rules.route(L, c, d).steps.length + far + c.len, ms = 420 + dist * 42, back = from ? from : -.09, frames = [[0, from], [.1, back]], N = 60;
        for (let k = 1; k <= N; k++) frames.push([.1 + .9 * k / N, back + (dist - back) * Math.pow(k / N, 1.9)]);
        this.go(i, line, frames, ms).onfinish = () => g.remove();
        L.gates.forEach((k, j) => { if (k.by === i) setTimeout(() => { if (this.live) { this.gates[j].classList.add('up'); on.gate?.(); } }, 260); });
        return { free: true, ms };
      }
      g.dataset.busy = 1;
      const reach = see.steps + (see.hit <= -3 ? .03 : .12), there = 130 + see.steps * 80, ms = there * 2.4 + 90, N = 5 + see.steps * 4, frames = [];
      for (let k = 0; k <= N; k++) frames.push([there / ms * k / N, reach * k / N]);
      for (let k = 0; k <= N; k++) frames.push([(there + 90) / ms + (1 - (there + 90) / ms) * k / N, reach * .92 * (1 - k / N)]);
      this.go(i, line, frames, ms).onfinish = e => { e.target.cancel(); delete g.dataset.busy; };
      setTimeout(() => this.live && this.knock(i, d, see, line(reach), on), there);
      return { free: false, ms };
    }
    // The bang when car i runs into something
    knock(i, d, see, p, on = {}) {
        const { L, gone } = this, c = L.cars[i], [cx, cy] = this.middle(c), a = (d * 90 + p.a) * Math.PI / 180; on.bump?.(see.hit);
        this.puff(cx + p.x + Math.cos(a) * c.len * 46, cy + p.y + Math.sin(a) * c.len * 46, 4, '#ffcb2ecc');
        if (see.hit >= 0 && this.cars[see.hit] && !gone.has(see.hit) && !this.cars[see.hit].dataset.busy) this.shake(see.hit);
        if (see.hit === -3 || see.hit === -4) this.layers.fence.animate([0, 5, -4, 2, 0].map(k => ({ transform: `translate(${Math.cos(a) * k}px,${Math.sin(a) * k}px)` })), { duration: 260 });
        if (see.hit === -4) L.gates.forEach(k => { if (!gone.has(k.by) && this.cars[k.by] && !this.cars[k.by].dataset.busy) this.shake(k.by); }); // "I have the key"
    }
    // Dragging: hold car i at s cells along its way, and let it roll back
    hold(i, line, s) { const p = line(s); this.inner(i).style.transform = `translate(${p.x}px,${p.y}px) rotate(${p.a}deg)`; }
    release(i, line, s) {
      const g = this.cars[i], m = this.inner(i); m.style.transform = ''; if (Math.abs(s) < .02) return;
      g.dataset.busy = 1; this.go(i, line, [0, .25, .5, .75, 1].map(k => [k, s * (1 - k) * (1 - k)]), 220).onfinish = e => { e.target.cancel(); delete g.dataset.busy; };
    }
    wakeRed(i = 0) { this.cars[i].setAttribute('class', 'car ready'); }
    // A hand that points at the end of car i that faces d
    hand(i, d) {
      const c = this.L.cars[i], [x, y] = this.middle(c), k = c.bus ? (c.len - 1) * 50 : 0;
      return el(`<g transform="translate(${x + DX[d] * k + 4} ${y + DY[d] * k + 10})">${Art.HAND}</g>`, this.layers.fx);
    }
    stop() { this.live = false; }
  };
  // Now and then one car on screen blinks, picked at random, so they never blink together however full the lot is
  const blink = () => {
    const cars = new Map();
    document.querySelectorAll('.lid').forEach(l => { if (l.getClientRects().length) { const k = l.closest('.mv') || l.parentNode.parentNode; cars.set(k, [...(cars.get(k) || []), l]); } });
    const all = [...cars.values()], lids = all[Math.floor(Math.random() * all.length)] || [];
    lids.forEach(l => l.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.08)' }, { transform: 'scaleX(1)' }], { duration: 240, easing: 'ease-in-out' }));
    setTimeout(blink, 1200 + Math.random() * 2800);
  };
  if (!calm) setTimeout(blink, 1500);
  window.Board.el = el; window.Board.random = random; window.Board.calm = calm;
}
