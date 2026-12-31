// Shared rules: used by the page, the level generator and the checker.
// Level row: [w, h, lot, cars, fences, gates]
//   lot    "" for a full rectangle, else w*h chars: "." parking, "T" tree island, "_" outside the lot,
//          "0" to "3" a turn sign pointing right, down, left or up
//   cars   4 chars each: x, y, facing (0 right, 1 down, 2 left, 3 up), size letter.
//          A capital letter is a two-way bus: it can drive toward either end.
//   fences 3 chars each: x, y, side. Side "r" is the right edge of the cell, "b" its bottom edge.
//          x or y may be "z", meaning the edge before column or row 0.
//   gates  4 chars each: x, y, side, and the number of the car that carries the key.
//          The gate is shut until that car has left.
// A car only drives straight ahead, never in reverse (a bus has a front at both ends). A car one
// cell wide that reaches a turn sign turns the way it points. It leaves if nothing is in its way.
// Every car has to leave, and the main car (always the first in the list, id 0) goes last.
(function (root) {
  const SIZES = { a: [1, 1], b: [2, 1], c: [3, 1], d: [4, 1], e: [2, 2], f: [3, 2], B: [2, 1], C: [3, 1], D: [4, 1] };
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  const num = c => c === 'z' ? -1 : parseInt(c, 36);
  function parse(row) {
    const [w, h, lot, cars, fences, gates = ''] = row;
    const L = { w, h, lot: lot || '.'.repeat(w * h), cars: [], fences: new Set(), gates: [] };
    for (let i = 0; i < cars.length; i += 4) {
      const d = +cars[i + 2], size = cars[i + 3], [len, wid] = SIZES[size];
      L.cars.push({ id: i / 4, x: num(cars[i]), y: num(cars[i + 1]), d, size, len, wid, bus: size < 'a',
        w: d % 2 ? wid : len, h: d % 2 ? len : wid });
    }
    for (let i = 0; i < fences.length; i += 3) L.fences.add(fences[i + 2] + num(fences[i]) + ',' + num(fences[i + 1]));
    for (let i = 0; i < gates.length; i += 4) L.gates.push({ edge: gates[i + 2] + num(gates[i]) + ',' + num(gates[i + 1]), by: num(gates[i + 3]) });
    return L;
  }
  // grid of car ids, -1 when empty
  function grid(L, gone) {
    const g = new Int16Array(L.w * L.h).fill(-1);
    for (const c of L.cars) if (!gone || !gone.has(c.id))
      for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) g[y * L.w + x] = c.id;
    return g;
  }
  const crossed = (x, y, d) => d === 0 ? 'r' + x + ',' + y : d === 2 ? 'r' + (x - 1) + ',' + y : d === 1 ? 'b' + x + ',' + y : 'b' + x + ',' + (y - 1);
  // The whole way out for car c starting in direction d, ignoring other cars, fences and gates.
  // steps: [{edges, cells, d}], end: "out", "tree" or "loop"
  function trace(L, c, d) {
    const steps = [], seen = new Set();
    let front = [];
    for (let y = c.y; y < c.y + c.h; y++) for (let x = c.x; x < c.x + c.w; x++) {
      if (c.wid === 1) seen.add(x + ',' + y);
      if (d === 0 ? x === c.x + c.w - 1 : d === 2 ? x === c.x : d === 1 ? y === c.y + c.h - 1 : y === c.y) front.push([x, y]);
    }
    for (;;) {
      const edges = front.map(([x, y]) => crossed(x, y, d)), next = front.map(([x, y]) => [x + DX[d], y + DY[d]]);
      const cells = next.filter(([x, y]) => x >= 0 && y >= 0 && x < L.w && y < L.h);
      const s = { edges, cells, d }; steps.push(s);
      if (!cells.length) return { steps, end: 'out' };
      if (cells.some(([x, y]) => L.lot[y * L.w + x] === 'T')) return { steps, end: 'tree' };
      front = next;
      if (c.wid === 1) {
        const [x, y] = next[0], k = x + ',' + y, sign = L.lot[y * L.w + x];
        if (seen.has(k)) return { steps, end: 'loop' };
        seen.add(k);
        if (sign >= '0' && sign <= '3') d = +sign;
      }
    }
  }
  const route = (L, c, d) => { c.routes ||= {}; return c.routes[d] ||= trace(L, c, d); };
  // Drive car c toward d. Returns {free, steps, hit}: hit is a car id, -2 tree, -3 fence, -4 gate, -5 its own tail.
  function look(L, g, gone, c, d) {
    const r = route(L, c, d);
    for (let i = 0; i < r.steps.length; i++) {
      const s = r.steps[i];
      if (s.edges.some(e => L.fences.has(e))) return { free: false, steps: i, hit: -3 };
      if (s.edges.some(e => L.gates.some(k => k.edge === e && !gone.has(k.by)))) return { free: false, steps: i, hit: -4 };
      if (i === r.steps.length - 1 && r.end !== 'out') return { free: false, steps: i, hit: r.end === 'tree' ? -2 : -5 };
      for (const [x, y] of s.cells) { const v = g[y * L.w + x]; if (v !== -1 && v !== c.id) return { free: false, steps: i, hit: v }; }
    }
    return { free: true, steps: r.steps.length, hit: null };
  }
  const ends = c => c.bus ? [c.d, (c.d + 2) % 4] : [c.d];
  // The direction car c can leave in right now, or -1
  function wayOut(L, g, gone, c) { for (const d of ends(c)) if (look(L, g, gone, c, d).free) return d; return -1; }
  // The main car waits until it is alone
  const mustWait = (L, gone, c) => c.id === 0 && gone.size < L.cars.length - 1;
  const canLeave = (L, g, gone, c) => !mustWait(L, gone, c) && wayOut(L, g, gone, c) >= 0;
  // Waves of cars that can leave together. ok is false if some can never leave.
  // A car leaving only ever opens the way for others, so no order of moves can spoil a level.
  function solve(L, held) {
    const out = new Set(), waves = [];
    while (out.size < L.cars.length) {
      const g = grid(L, out), wave = L.cars.filter(c => !out.has(c.id) && c.id !== held && canLeave(L, g, out, c));
      if (!wave.length) return { ok: false, waves, out };
      wave.forEach(c => out.add(c.id)); waves.push(wave.map(c => c.id));
    }
    return { ok: true, waves, out };
  }
  // Is the red car boxed in until every other car has left? Hold each car back in turn and see.
  function redLast(L) {
    return L.cars.every(c => { if (!c.id) return true; const { out } = solve(L, c.id); return wayOut(L, grid(L, out), out, L.cars[0]) < 0; });
  }
  root.Rules = { SIZES, DX, DY, parse, grid, route, look, ends, wayOut, mustWait, canLeave, solve, redLast };
})(typeof module !== 'undefined' ? module.exports : window);
