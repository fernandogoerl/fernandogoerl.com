// What surrounds the parking lot. window.LOOK picks one:
//   grass   the lot on a lawn
//   street  the lot is a city block: streets on all four sides, cars turn onto them and drive off
//   plaza   everything is paved, the lot is painted on the ground with arrows pointing out
//   lanes   a hedge around the lot, with a driveway wherever a car can leave
(function () {
  const { R, C } = Art, FAR = 3000;
  const PAVE = { Meadow: '#cfd8cf', Beach: '#efe0bd', Snow: '#dfe8f0', Desert: '#edcfa8', Lavender: '#d6cdec', Autumn: '#e3d5b0' };
  const chev = (x, y, d, col, s = 1) => `<path transform="translate(${x} ${y}) rotate(${d * 90}) scale(${s})" d="M-9 -17L9 0L-9 17" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`;
  // every cell a leaving car crosses outside the asphalt, as [x, y, direction], and where it leaves the grid
  function ways(L) {
    const out = new Map();
    for (const c of L.cars) for (const d of Rules.ends(c)) {
      const r = Rules.route(L, c, d); if (r.end !== 'out' || r.steps.some(s => s.edges.some(e => L.fences.has(e)))) continue;
      let front = null;
      for (const s of r.steps) { for (const [x, y] of s.cells) if (L.lot[y * L.w + x] === '_') out.set(x + ',' + y + ',' + s.d, [x, y, s.d, false]); if (s.cells.length) front = s.cells; }
      const last = r.steps[r.steps.length - 1];
      for (const e of last.edges) { const [x, y] = e.slice(1).split(',').map(Number), d = last.d, X = d === 0 ? x + 1 : d === 2 ? x : x, Y = d === 1 ? y + 1 : y; out.set(X + ',' + Y + ',' + d + 'o', [X, Y, d, true]); }
    }
    return [...out.values()];
  }
  const Looks = {
    grass: { pad: 30, ground: t => t.g, under: () => '', avoid: () => false },
    street: {
      pad: 118, ground: t => t.g,
      under(L, t) { // four streets that run off the screen, so the lot is one block of a town
        const W = L.w * 100, H = L.h * 100, a = 20, b = 122, mid = (a + b) / 2, road = '#8a93a8', walk = t.kerb;
        const band = (p, q, f) => R(-FAR, -q, FAR * 2, q - p, 0, f) + R(-FAR, H + p, FAR * 2, q - p, 0, f) + R(-q, -FAR, q - p, FAR * 2, 0, f) + R(W + p, -FAR, q - p, FAR * 2, 0, f);
        let s = band(a, b + 20, walk) + band(a, b, road) + R(-b, -b, W + 2 * b, H + 2 * b, 0, road);
        const arrow = (n, f) => { for (let i = 0; i < n; i++) s += f(i); };
        // traffic keeps right, so arrows show the way each street flows
        arrow(L.w, i => i % 2 ? '' : chev(i * 100 + 50, -mid, 0, '#ffffff66', .8) + chev(W - i * 100 - 50, H + mid, 2, '#ffffff66', .8));
        arrow(L.h, i => i % 2 ? '' : chev(W + mid, i * 100 + 50, 1, '#ffffff66', .8) + chev(-mid, H - i * 100 - 50, 3, '#ffffff66', .8));
        for (let k = 1; k < 9; k++) s += chev(W + mid + k * 180, -mid, 0, '#ffffff66', .8) + chev(-mid - k * 180, H + mid, 2, '#ffffff66', .8) + chev(W + mid, H + mid + k * 180, 1, '#ffffff66', .8) + chev(-mid, -mid - k * 180, 3, '#ffffff66', .8);
        return s;
      },
      avoid: (L, x, y, q) => (x > -145 - q && x < L.w * 100 + 145 + q) && (y > -145 - q && y < L.h * 100 + 145 + q) || Math.min(Math.abs(x + 70), Math.abs(x - L.w * 100 - 70), Math.abs(y + 70), Math.abs(y - L.h * 100 - 70)) < 75 + q,
      turn: 1.21
    },
    plaza: {
      pad: 100, ground: t => PAVE[t.name],
      under(L, t) {
        const W = L.w * 100, H = L.h * 100; let s = '', d = '';
        for (let k = -FAR; k <= FAR; k += 200) d += `M${k} ${-FAR}V${FAR}M${-FAR} ${k}H${FAR}`;
        s += `<path d="${d}" stroke="#00000012" stroke-width="5"/>`;
        for (const [x, y, dir, out] of ways(L)) if (out) s += chev(x * 100 + 50 + Rules.DX[dir] * (out ? 8 : 0), y * 100 + 50 + Rules.DY[dir] * (out ? 8 : 0), dir, '#ffffff', .95);
        return s;
      },
      avoid: (L, x, y, q) => x > -120 - q && x < L.w * 100 + 120 + q && y > -120 - q && y < L.h * 100 + 120 + q,
      planter: true
    },
    lanes: {
      pad: 100, ground: t => t.g,
      under(L, t) {
        const W = L.w * 100, H = L.h * 100; let s = '', top = '';
        const list = ways(L);
        const box = ([x, y, d, out], grow) => { const X = x * 100, Y = y * 100, v = d % 2, len = out ? 2600 : 100; return [v ? X - grow : d === 2 ? X + 100 - len : X, v ? (d === 3 ? Y + 100 - len : Y) : Y - grow, v ? 100 + grow * 2 : len, v ? len : 100 + grow * 2]; };
        for (const w of list) s += R(...box(w, 12), 0, t.kerb);
        for (const w of list) { s += R(...box(w, 1), 0, '#8a93a8'); if (w[3]) for (let k = 0; k < 7; k++) top += chev(w[0] * 100 + 50 + Rules.DX[w[2]] * (10 + k * 170), w[1] * 100 + 50 + Rules.DY[w[2]] * (10 + k * 170), w[2], '#ffffff88', .85); }
        return s + top;
      },
      avoid: (L, x, y, q) => x > -110 - q && x < L.w * 100 + 110 + q || y > -110 - q && y < L.h * 100 + 110 + q,
      over(L, t) { // hedge along every closed border edge
        const open = new Set(ways(L).map(([x, y, d]) => [x, y, d].join())), at = (x, y) => x < 0 || y < 0 || x >= L.w || y >= L.h ? '_' : L.lot[y * L.w + x];
        let a = '', b = '';
        for (let y = 0; y < L.h; y++) for (let x = 0; x < L.w; x++) if (at(x, y) !== '_') for (let d = 0; d < 4; d++) {
          const X = x + Rules.DX[d], Y = y + Rules.DY[d]; if (at(X, Y) !== '_' || open.has([X, Y, d].join())) continue;
          const e = d === 0 ? 'r' + x + ',' + y : d === 2 ? 'r' + (x - 1) + ',' + y : d === 1 ? 'b' + x + ',' + y : 'b' + x + ',' + (y - 1); if (L.fences.has(e) || L.gates.some(g => g.edge === e)) continue;
          for (let k = 0; k < 4; k++) { const px = x * 100 + 50 + Rules.DX[d] * 64 + Rules.DY[d] * (k * 30 - 45), py = y * 100 + 50 + Rules.DY[d] * 64 + Rules.DX[d] * (k * 30 - 45); a += C(px + 2, py + 5, 19, t.leaf[1]); b += C(px, py, 16, t.leaf[0]) + C(px - 5, py - 5, 5, '#ffffff38'); }
        }
        return a + b;
      }
    }
  };
  window.LOOK ||= 'lanes'; // the game's design, the others stay for comparison
  window.Looks = Looks; window.look = () => Looks[window.LOOK] || Looks.grass;
})();
