// Shared rules: used by the page, the level generator and the checker.
// Level row: [w, h, lot, cars, fences]
//   lot    "" for a full rectangle, else w*h chars: "." parking, "T" tree island, "_" outside the lot
//   cars   4 chars each: x, y, facing (0 right, 1 down, 2 left, 3 up), size letter
//   fences 3 chars each: x, y, side. Side "r" is the right edge of the cell, "b" its bottom edge.
//          x or y may be "z", meaning the edge before column or row 0.
// A car only drives straight forward, never in reverse, and leaves if nothing is in its way
// up to the edge of the grid. Every car has to leave, and the main car (always the first
// in the list, id 0) has to be the last one out.
(function (root) {
  const SIZES = { a: [1, 1], b: [2, 1], c: [3, 1], d: [4, 1], e: [2, 2], f: [3, 2] };
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  const num = c => c === 'z' ? -1 : parseInt(c, 36);
  function parse(row) {
    const [w, h, lot, cars, fences] = row;
    const L = { w, h, lot: lot || '.'.repeat(w * h), cars: [], fr: new Set(), fb: new Set() };
    for (let i = 0; i < cars.length; i += 4) {
      const d = +cars[i + 2], size = cars[i + 3], [len, wid] = SIZES[size];
      L.cars.push({ id: i / 4, x: num(cars[i]), y: num(cars[i + 1]), d, size, len, wid,
        w: d % 2 ? wid : len, h: d % 2 ? len : wid });
    }
    for (let i = 0; i < fences.length; i += 3)
      (fences[i + 2] === 'r' ? L.fr : L.fb).add(num(fences[i]) + ',' + num(fences[i + 1]));
    return L;
  }
  // grid of car ids, -1 when empty, -2 for a tree
  function grid(L, gone) {
    const g = new Int16Array(L.w * L.h).fill(-1);
    for (let i = 0; i < g.length; i++) if (L.lot[i] === 'T') g[i] = -2;
    for (const c of L.cars) if (!gone || !gone.has(c.id))
      for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) g[y * L.w + x] = c.id;
    return g;
  }
  // Drive car c in direction d. Returns {free, steps, hit}: hit is a car id, -2 tree or -3 fence.
  function look(L, g, c, d) {
    const dx = DX[d], dy = DY[d];
    let steps = 0;
    for (;; steps++) {
      const fx = dx > 0 ? c.x + c.w - 1 + steps : c.x - steps;
      const fy = dy > 0 ? c.y + c.h - 1 + steps : c.y - steps;
      const n = dx ? c.h : c.w;
      let out = true;
      for (let k = 0; k < n; k++) {
        const x = dx ? fx : c.x + k, y = dy ? fy : c.y + k;
        const fence = dx > 0 ? L.fr.has(x + ',' + y) : dx < 0 ? L.fr.has((x - 1) + ',' + y)
          : dy > 0 ? L.fb.has(x + ',' + y) : L.fb.has(x + ',' + (y - 1));
        if (fence) return { free: false, steps, hit: -3 };
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= L.w || ny >= L.h) continue;
        out = false;
        const v = g[ny * L.w + nx];
        if (v !== -1) return { free: false, steps, hit: v };
      }
      if (out) return { free: true, steps, hit: null };
    }
  }
  const clear = (L, g, c) => look(L, g, c, c.d).free;
  // The main car waits until it is alone
  const mustWait = (L, gone, c) => c.id === 0 && gone.size < L.cars.length - 1;
  const canLeave = (L, g, gone, c) => !mustWait(L, gone, c) && clear(L, g, c);
  // Waves of cars that can leave together. ok is false if some can never leave.
  // A car leaving never blocks another one, so no order of moves can spoil a level.
  function solve(L, gone) {
    const out = new Set(gone || []), waves = [];
    while (out.size < L.cars.length) {
      const g = grid(L, out), wave = L.cars.filter(c => !out.has(c.id) && canLeave(L, g, out, c));
      if (!wave.length) return { ok: false, waves, left: L.cars.filter(c => !out.has(c.id)).map(c => c.id) };
      wave.forEach(c => out.add(c.id)); waves.push(wave.map(c => c.id));
    }
    return { ok: true, waves, left: [] };
  }
  root.Rules = { SIZES, DX, DY, parse, grid, look, clear, mustWait, canLeave, solve };
})(typeof module !== 'undefined' ? module.exports : window);
