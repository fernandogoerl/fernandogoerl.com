// Everything that is drawn: cars, scenery, fences. One grid cell is 100 units.
// Cars are drawn facing right, centred on 0,0. The front is the round nose with lights, eyes and an
// arrow pointing to it. The back is square with a dark bumper.
(function () {
  const R = (x, y, w, h, r, f, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
  const C = (x, y, r, f, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`;
  const P = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;

  // Red and pink stay out of this list, they belong to the main car. Bright green belongs to the buses.
  const PAINT = [['#3d8bff', '#2467cc'], ['#ffc928', '#dd9d00'], ['#8a63e8', '#6540c0'], ['#19b5c2', '#0b8995'], ['#f5f2ea', '#c9c3b4'], ['#5b6b8c', '#414e6b'], ['#7fd6ff', '#4badde']];
  const RED = ['#ff3347', '#c4152c'], BUS = ['#2fcf6b', '#189a49'], GLASS = '#26324d';
  const KEYS = ['#ff9f1a', '#d94bd0', '#1fa3ff'];

  const eyes = (x, g, flip, main) => {
    const f = flip ? -1 : 1, one = y => `<g class="open"><g class="lid">${C(x, y, 12, '#fff')}${C(x + 4.5 * f, y, 6.5, '#1c2338')}${C(x + 6.5 * f, y - 2, 2, '#fff')}</g></g>`
      + (main ? `<path class="shut" d="M${x + 4} ${y - 9}q-9 9 0 18" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` : '');
    return one(-g) + one(g);
  };
  const star = (r, f) => { let d = ''; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, k = i % 2 ? r * .48 : r; d += (i ? 'L' : 'M') + (Math.cos(a) * k).toFixed(1) + ' ' + (Math.sin(a) * k).toFixed(1); } return P(d + 'z', f, `stroke="${f}" stroke-width="5" stroke-linejoin="round"`); };
  const chevron = (x, s, col = '#fff', dir = 1) => `<path d="M${x - 6 * s * dir} ${-11 * s}L${x + 6 * s * dir} 0L${x - 6 * s * dir} ${11 * s}" fill="none" stroke="${col}" stroke-width="${8 * s}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const key = (x, col) => `<g transform="translate(${x} 0) scale(1.2)">${C(0, 0, 19, '#fff')}${C(0, 0, 19, 'none', `stroke="${col}" stroke-width="5"`)}${C(-6, 0, 6, 'none', `stroke="${col}" stroke-width="5"`)}<path d="M0 0H12M8 0V6" stroke="${col}" stroke-width="5" stroke-linecap="round"/></g>`;
  // square back (radius a), round nose (radius b)
  const hull = (x0, y0, x1, y1, a, b, f) => P(`M${x0 + a} ${y0}H${x1 - b}Q${x1} ${y0} ${x1} ${y0 + b}V${y1 - b}Q${x1} ${y1} ${x1 - b} ${y1}H${x0 + a}Q${x0} ${y1} ${x0} ${y1 - a}V${y0 + a}Q${x0} ${y0} ${x0 + a} ${y0}z`, f);

  // What sits behind the cab, between x0 and x1, up to h from the middle. v picks a variant.
  const LOAD = [
    (x0, x1, h, c) => R(x0, -h, x1 - x0, h * 2, 8, c[1]) + Array.from({ length: Math.floor((x1 - x0 - 6) / 28) }, (_, i) => R(x0 + 6 + i * 28, (i % 2 ? -h + 5 : -2), 23, h - 4, 4, i % 2 ? '#e0a867' : '#c98d4e')).join(''), // crates
    (x0, x1, h, c) => R(x0, -h, x1 - x0, h * 2, 10, '#eef1f7') + R(x0 + 10, -5, x1 - x0 - 20, 10, 5, c[0]),                                  // white box
    (x0, x1, h, c) => R(x0, -h, x1 - x0, h * 2, h, '#dfe5ef') + R(x0 + 14, -h + 8, x1 - x0 - 28, 9, 4, '#fff'),                                  // tank
    (x0, x1, h, c) => R(x0, -h, x1 - x0, h * 2, 8, c[1]) + Array.from({ length: Math.floor((x1 - x0) / 18) }, (_, i) => R(x0 + 6 + i * 18, -h + 4, 6, h * 2 - 8, 3, '#ffffff3a')).join('')]; // ribbed
  const light = (x, y) => R(x, y, 11, 17, 5, '#fff6bf');

  function bus(size) { // the same at both ends
    const [len] = Rules.SIZES[size], hw = len * 50 - 9, hh = 37, c = BUS;
    let s = [-hw + 26, hw - 26].map(x => R(x - 12, -hh - 5, 24, 14, 5, GLASS) + R(x - 12, hh - 9, 24, 14, 5, GLASS)).join('');
    s += R(-hw, -hh, hw * 2, hh * 2, 27, c[1]) + R(-hw, -hh, hw * 2, hh * 2 - 6, 25, c[0]);
    s += light(hw - 10, -hh + 9) + light(hw - 10, hh - 26) + light(-hw - 1, -hh + 9) + light(-hw - 1, hh - 26);
    const e = hw - 28; s += R(e - 17, -29, 31, 58, 14, GLASS) + R(-e - 14, -29, 31, 58, 14, GLASS) + eyes(e - 1, 14) + eyes(-e + 1, 14, true);
    s += R(-e + 24, -23, 2 * e - 48, 46, 12, '#ffffff');
    const a = Math.min(e - 42, 22 + (len - 2) * 26); s += chevron(a, 1, c[1]) + chevron(-a, 1, c[1], -1);
    if (len > 2) s += chevron(a - 22, 1, '#a9e9c0') + chevron(-a + 22, 1, '#a9e9c0', -1);
    return s;
  }
  function car(size, colour, v, main, keyColour) {
    if (size < 'a') return bus(size) + (keyColour ? key(0, keyColour) : '');
    const [L, W] = Rules.SIZES[size], hw = L * 50 - 9, hh = W * 50 - 13, c = main ? RED : PAINT[colour % PAINT.length], big = W === 2;
    const cab = L === 1 ? 8 : hw - 38, g = big ? 28 : 14, nose = big ? 44 : 30;
    let s = (L === 1 ? [-20, 18] : L === 2 ? [-hw + 24, hw - 30] : [-hw + 24, -hw + 56, hw - 30]).map(x => R(x - 12, -hh - 5, 24, 14, 5, '#262c3d') + R(x - 12, hh - 9, 24, 14, 5, '#262c3d')).join('');
    s += hull(-hw, -hh, hw, hh, 9, nose, c[1]) + hull(-hw, -hh, hw, hh - 6, 8, nose, c[0]);
    s += R(-hw - 3, -hh + 5, 8, hh * 2 - 12, 4, '#39435e') + R(-hw - 2, -hh + 8, 6, 14, 3, '#ff5a4d') + R(-hw - 2, hh - 24, 6, 14, 3, '#ff5a4d'); // dark back bumper, tail lights
    s += light(hw - 12, -hh + 10) + light(hw - 12, hh - 28) + `<path d="M${hw - 7} -7Q${hw - 1} 0 ${hw - 7} 7" fill="none" stroke="${c[1]}" stroke-width="4" stroke-linecap="round"/>`; // headlights, smile
    s += R(cab - 16, -hh + 8, 32, hh * 2 - 16, 13, GLASS) + eyes(cab + 1, g, false, main);
    const back = cab - 16, x = L === 1 ? -23 : back - (big ? 22 : 16);
    if (keyColour) s += L > 2 ? LOAD[v % 4](-hw + 12, x - 26, hh - 11, c) + chevron(x, 1) + key((-hw + x) / 2 - 6, keyColour) : key(L === 1 ? -21 : -hw + 34, keyColour) + (L > 1 ? chevron(x, 1) : '');
    else if (main) s += L === 1 ? `<g transform="translate(-23 0)">${star(12, '#fff')}</g>` : chevron(x, 1) + `<g transform="translate(-56 0)">${star(15, '#fff')}</g>`;
    else s += chevron(x, big ? 1.5 : 1, c[0] === '#f5f2ea' ? '#8d98b3' : '#fff') + (L > 1 ? LOAD[v % 4](-hw + 12, x - (big ? 22 : 16), hh - 11, c) : '');
    return s;
  }
  const shadow = (w, h) => R(-w * 50 + 9, -h * 50 + 13 + 9, w * 100 - 18, h * 100 - 22, 22, '#00000030');

  const tree = (c, r = 46) => C(6, 10, r, '#00000026') + `<g class="sway">` + C(0, 0, r, c[1]) + C(-3, -4, r * .84, c[0]) + C(-r * .3, -r * .35, r * .36, '#ffffff38') + `</g>`;
  const DECO = {
    tree: t => tree(t.leaf, 58),
    bush: t => C(4, 8, 30, '#00000022') + C(-16, 4, 22, t.leaf[1]) + C(14, 6, 24, t.leaf[1]) + C(0, -6, 26, t.leaf[0]),
    pine: t => C(6, 10, 48, '#00000022') + [50, 36, 22, 9].map((r, i) => { let d = ''; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, q = k % 2 ? r * .78 : r; d += (k ? 'L' : 'M') + (Math.cos(a) * q).toFixed(1) + ' ' + (Math.sin(a) * q).toFixed(1); } return P(d + 'z', i % 2 ? t.leaf[0] : t.leaf[1]); }).join('') + C(0, 0, 5, '#fff'),
    flower: t => [0, 1, 2, 3, 4].map(i => C(Math.cos(i * 1.2566) * 11, Math.sin(i * 1.2566) * 11, 8.5, t.petal)).join('') + C(0, 0, 7, '#ffcb2e'),
    rock: t => R(-26, -14, 56, 40, 18, '#00000022') + R(-30, -20, 56, 40, 18, '#9aa3b5') + R(-22, -16, 28, 14, 7, '#bcc4d3'),
    cactus: t => C(4, 8, 32, '#00000022') + C(0, 0, 32, t.leaf[1]) + [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4; return `<path d="M${Math.cos(a) * 8} ${Math.sin(a) * 8}L${Math.cos(a) * 25} ${Math.sin(a) * 25}" stroke="${t.leaf[0]}" stroke-width="8" stroke-linecap="round"/>`; }).join('') + C(0, 0, 7, t.petal),
    tuft: t => `<path d="M-10 8q-2 -10 -8 -14M0 8V-10M10 8q2 -10 8 -14" stroke="${t.dark}" stroke-width="6" stroke-linecap="round" fill="none"/>`
  };
  const THEMES = [
    { name: 'Meadow', g: '#8fd06a', dark: '#74b94f', leaf: ['#4fb353', '#38923f'], petal: '#ffffff', road: '#69728a', kerb: '#dfe4ee', deco: ['tree', 'bush', 'flower', 'tuft', 'tuft'] },
    { name: 'Beach', g: '#fbdc95', dark: '#e9c272', leaf: ['#3fc08c', '#279a6c'], petal: '#ff9f8a', road: '#77809a', kerb: '#fff6e0', deco: ['tree', 'rock', 'tuft', 'flower', 'tuft'] },
    { name: 'Snow', g: '#dff1fb', dark: '#bcdcee', leaf: ['#4ea88f', '#35806d'], petal: '#9ccbe8', road: '#6c7793', kerb: '#ffffff', deco: ['pine', 'rock', 'pine', 'tuft', 'tuft'] },
    { name: 'Desert', g: '#f6b26b', dark: '#dc934a', leaf: ['#5cb56b', '#3f934f'], petal: '#fff0c2', road: '#6d6a80', kerb: '#ffe6c4', deco: ['cactus', 'rock', 'tuft', 'cactus', 'tuft'] },
    { name: 'Lavender', g: '#c3b1f2', dark: '#a792e0', leaf: ['#6f8fe0', '#526fc0'], petal: '#fff3a8', road: '#5f6385', kerb: '#efeaff', deco: ['tree', 'flower', 'flower', 'bush', 'tuft'] },
    { name: 'Autumn', g: '#e2c35f', dark: '#c9a741', leaf: ['#f08a3c', '#cc6a22'], petal: '#fff', road: '#6b6a7c', kerb: '#fbf0cf', deco: ['tree', 'tree', 'bush', 'tuft', 'rock'] }
  ];
  function fence(x, y, side) { // on the right or bottom edge of a cell
    const v = side === 'r', X = v ? (x + 1) * 100 : x * 100, Y = v ? y * 100 : (y + 1) * 100;
    let s = v ? R(X - 2, Y + 2, 13, 104, 5, '#00000030') : R(X, Y + 2, 104, 13, 5, '#00000030');
    s += v ? R(X - 5, Y - 3, 10, 106, 4, '#d9a066') : R(X - 3, Y - 5, 106, 10, 4, '#d9a066');
    for (let i = 0; i < 5; i++) s += v ? R(X - 10, Y + 3 + i * 20, 20, 14, 5, '#fff') + R(X - 10, Y + 13 + i * 20, 20, 4, 2, '#cfd6e4') : R(X + 3 + i * 20, Y - 12, 14, 24, 5, '#fff') + R(X + 3 + i * 20, Y + 8, 14, 4, 2, '#cfd6e4');
    return s;
  }
  // A striped bar across one cell edge, hinged at its start, with a lock in the key's colour
  function gate(x, y, side, col) {
    const v = side === 'r', X = v ? (x + 1) * 100 : x * 100, Y = v ? y * 100 : (y + 1) * 100;
    return `<g transform="translate(${X} ${Y}) rotate(${v ? 90 : 0})"><g class="bar">${R(2, -5, 98, 16, 7, '#00000030')}${R(0, -9, 100, 17, 8, col)}${[14, 72].map(k => P(`M${k} -9h9l-8 17h-9z`, '#fff')).join('')}
      <g transform="translate(50 0)">${C(0, 0, 17, '#fff')}${C(0, 0, 17, 'none', `stroke="${col}" stroke-width="5"`)}${C(0, -3, 5, col)}${R(-2.5, -2, 5, 11, 2, col)}</g></g>${C(0, 0, 11, '#39435e')}${C(0, 0, 5, '#fff')}</g>`;
  }
  const sign = d => R(-41, -41, 82, 82, 20, '#ffffff') + R(-35, -35, 70, 70, 15, '#1d6ff2') + `<g transform="rotate(${d * 90})"><path d="M-20 0H16M2 -17L19 0L2 17" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const HAND = '<g class="hand"><path d="M0 0c-7 0-11 5-11 11v44l-8-9c-5-5-12-5-16-1s-4 10 0 15l26 34c5 7 12 10 20 10h16c15 0 25-10 25-25V52c0-6-4-10-9-10s-8 3-9 6c0-6-4-10-9-10s-9 3-10 7c-1-4-4-7-9-7V11C11 5 7 0 0 0z" fill="#fff" stroke="#2f3a56" stroke-width="6" stroke-linejoin="round"/></g>';
  const starIcon = on => `<svg class="${on ? 'on' : ''}" viewBox="-30 -30 60 60"><g transform="rotate(-90)">${star(22, on ? '#ffcb2e' : '#d8dde8')}</g></svg>`;
  window.Art = { R, C, car, shadow, tree, DECO, THEMES, PAINT, KEYS, fence, gate, sign, HAND, starIcon };
})();
