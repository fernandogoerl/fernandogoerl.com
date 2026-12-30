// Everything that is drawn: cars, scenery, fences. One grid cell is 100 units.
// Cars are drawn facing right, centred on 0,0.
(function () {
  const R = (x, y, w, h, r, f, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${more}/>`;
  const C = (x, y, r, f, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${more}/>`;
  const P = (d, f, more = '') => `<path d="${d}" fill="${f}" ${more}/>`;

  // Red and pink stay out of this list, they belong to the main car
  const PAINT = [['#3d8bff', '#2467cc', 'blue'], ['#ffc928', '#dd9d00', 'yellow'], ['#8a63e8', '#6540c0', 'purple'],
    ['#19c2b5', '#0b958b', 'teal'], ['#f5f2ea', '#c9c3b4', 'white'], ['#5b6b8c', '#414e6b', 'grey'], ['#7fd6ff', '#4badde', 'sky blue']];
  const RED = ['#ff3347', '#c4152c', 'red'];
  const GLASS = '#26324d';

  const eyes = (x, g, main) => {
    const one = y => `<g class="open"><g class="lid">${C(x, y, 11.5, '#fff')}${C(x + 3.5, y, 6, '#1c2338')}${C(x + 5.5, y - 2, 2, '#fff')}</g></g>`
      + (main ? `<path class="shut" d="M${x + 4} ${y - 9}q-9 9 0 18" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` : '');
    return one(-g) + one(g);
  };
  const star = (r, f) => { let d = ''; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, k = i % 2 ? r * .48 : r; d += (i ? 'L' : 'M') + (Math.cos(a) * k).toFixed(1) + ' ' + (Math.sin(a) * k).toFixed(1); } return P(d + 'z', f, `stroke="${f}" stroke-width="5" stroke-linejoin="round"`); };

  // Roof details, v picks a variant
  const ROOF = {
    a: [(h, w, c) => R(-26, -9, 20, 18, 5, '#fff') + R(-22, -4, 12, 8, 2, GLASS),                       // taxi sign
      (h, w, c) => R(-34, -20, 32, 40, 10, '#ffffff40'),                                               // sunroof
      (h, w, c) => C(-24, -14, 6, c[1]) + C(-10, 12, 6, c[1]) + C(-26, 12, 5, c[1]) + C(-8, -14, 5, c[1]), // spots
      (h, w, c) => R(-40, -8, 38, 16, 8, '#ff9f43') + R(-36, -1.5, 30, 3, 1, '#fff')],                   // surfboard
    b: [(h, w, c) => R(-82, -28, 72, 56, 8, c[1]) + R(-72, -20, 24, 24, 4, '#c98d4e') + R(-44, -6, 26, 26, 4, '#e0a867') + R(-68, 8, 18, 12, 3, '#e0a867'), // pickup
      (h, w, c) => R(-14, -26, 14, 26, 5, '#3d8bff') + R(-14, 0, 14, 26, 5, '#ff9f43') + R(-70, -24, 40, 48, 10, '#ffffff38'),  // patrol
      (h, w, c) => R(-76, -28, 78, 56, 10, '#ffffff38') + R(-66, -3, 58, 6, 3, '#fff') + R(-40, -20, 6, 40, 3, '#fff'), // roof rack
      (h, w, c) => R(-72, -10, 70, 20, 10, c[1]) + R(-72, -3, 70, 6, 3, '#ffffff66')],
    c: [(h, w, c) => [-116, -78, -40, -2, 36].map(x => R(x, -30, 28, 8, 3, GLASS) + R(x, 22, 28, 8, 3, GLASS)).join('') + R(-112, -14, 142, 28, 12, '#ffffff45'), // bus
      (h, w, c) => R(-124, -30, 160, 60, 10, c[1]) + [-108, -76, -44, -12, 20].map(x => R(x, -30, 7, 60, 2, '#ffffff3a')).join(''), // truck
      (h, w, c) => R(-120, -10, 160, 5, 2, '#fff') + R(-120, 6, 160, 5, 2, '#fff') + [-110, -86, -62, -38, -14, 10, 30].map(x => R(x, -8, 5, 16, 2, '#fff')).join('')], // ladder
    d: [(h, w, c) => R(-184, -38, 252, 76, 10, '#eef1f7') + R(-184, -38, 252, 76, 10, 'none', 'stroke="#c3cbdb" stroke-width="5"') + R(-160, -9, 204, 18, 9, c[0]),
      (h, w, c) => R(-184, -36, 252, 72, 36, '#dfe5ef') + R(-164, -26, 212, 14, 7, '#fff') + C(-120, 0, 10, c[1]) + C(-58, 0, 10, c[1]) + C(4, 0, 10, c[1])],
    e: [(h, w, c) => R(-74, -52, 84, 104, 16, c[1]) + C(-32, 0, 34, '#ffffff45') + `<g transform="translate(-32 0)">${star(20, '#fff')}</g>`,
      (h, w, c) => R(-78, -56, 90, 112, 12, c[1]) + R(-66, -44, 66, 88, 8, '#b98248') + C(-48, -18, 15, '#8d5f30') + C(-22, 10, 18, '#a06d38') + C(-48, 26, 12, '#8d5f30')],
    f: [(h, w, c) => R(-128, -60, 164, 120, 14, c[1]) + R(-112, -46, 132, 92, 10, '#e8c27a') + C(-80, -14, 20, '#d1a558') + C(-34, 12, 26, '#d9b066') + C(-86, 24, 14, '#c79a4c'),
      (h, w, c) => R(-120, -46, 150, 92, 46, '#eef1f7') + [-96, -56, -16].map(x => P(`M${x} -46l24 0 -10 92 -24 0z`, c[0])).join('')]
  };
  const kinds = s => ROOF[s].length;

  function car(size, colour, v, main) {
    const [L, W] = Rules.SIZES[size], hw = L * 50 - 9, hh = W * 50 - 13, c = main ? RED : PAINT[colour % PAINT.length];
    const cab = size === 'a' ? 6 : hw - 44, g = W === 2 ? 26 : 14;
    const wheels = (L === 1 ? [-22, 20] : L === 2 ? [-hw + 24, hw - 26] : [-hw + 24, -hw + 56, hw - 26]).map(x =>
      R(x - 12, -hh - 5, 24, 14, 5, '#262c3d') + R(x - 12, hh - 9, 24, 14, 5, '#262c3d')).join('');
    let s = wheels + R(-hw, -hh, hw * 2, hh * 2, W === 2 ? 26 : 22, c[1]) + R(-hw, -hh, hw * 2, hh * 2 - 6, W === 2 ? 24 : 20, c[0]);
    s += R(hw - 10, -hh + 7, 11, 15, 5, '#fff3b0') + R(hw - 10, hh - 24, 11, 15, 5, '#fff3b0');
    s += R(-hw - 1, -hh + 8, 7, 13, 3, '#ff7a5c') + R(-hw - 1, hh - 23, 7, 13, 3, '#ff7a5c');
    s += main ? (L === 1 ? `<g transform="translate(-20 0)">${star(13, '#fff')}</g>` : R(-hw + 12, -hh + 10, hw + 24, 6, 3, '#ffffff80') + R(-hw + 12, hh - 16, hw + 24, 6, 3, '#ffffff80') + `<g transform="translate(-32 0)">${star(15, '#fff')}</g>`)
      : ROOF[size][v % kinds(size)](hh, hw, c);
    s += R(cab - 8, -hh + 8, 34, hh * 2 - 16, 13, GLASS) + eyes(cab + 8, g, main);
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
  const HAND = '<g class="hand"><path d="M0 0c-7 0-11 5-11 11v44l-8-9c-5-5-12-5-16-1s-4 10 0 15l26 34c5 7 12 10 20 10h16c15 0 25-10 25-25V52c0-6-4-10-9-10s-8 3-9 6c0-6-4-10-9-10s-9 3-10 7c-1-4-4-7-9-7V11C11 5 7 0 0 0z" fill="#fff" stroke="#2f3a56" stroke-width="6" stroke-linejoin="round"/></g>';
  const starIcon = on => `<svg class="${on ? 'on' : ''}" viewBox="-30 -30 60 60"><g transform="rotate(-90)">${star(22, on ? '#ffcb2e' : '#d8dde8')}</g></svg>`;
  window.Art = { R, C, car, kinds, shadow, tree, DECO, THEMES, PAINT, fence, HAND, starIcon };
})();
