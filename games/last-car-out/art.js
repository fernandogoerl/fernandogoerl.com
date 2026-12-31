// Everything that is drawn: cars, scenery, fences. One grid cell is 100 units.
// Cars are drawn facing right, centred on 0,0. The front is the round nose with a smile, eyes and an
// arrow pointing to it.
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
  // ---- Other car designs. window.CAR picks one: frog, toy, wedge, first, or round, which is the game's own (below) ----
  const bigEye = (x, y, r, flip, main) => { const f = flip ? -1 : 1; return C(x, y, r + 3, '#26324d') + `<g class="open"><g class="lid">${C(x, y, r, '#fff')}${C(x + r * .38 * f, y, r * .56, '#1c2338')}${C(x + r * .56 * f, y - r * .2, r * .18, '#fff')}</g></g>`
    + (main ? `<g class="shut">${C(x, y, r, RED[1])}<path d="M${x + 3} ${y - r * .62}q${r * .6} ${r * .62} 0 ${r * 1.24}" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/></g>` : ''); };
  // One front end, nose at x = hw. k is the half height scale for wide vehicles. Returns the x where the cab ends at the back.
  const FRONT = {
    frog(hw, hh, c, main, big) { // headlights are the eyes, a smile on the bumper
      const r = big ? 19 : 14, y = hh - r - 1, g = hw - 27, h = hh - 9;
      return { end: g - 22, s: `<path d="M${hw - 5} ${-hh * .26}Q${hw + 1} 0 ${hw - 5} ${hh * .26}" fill="none" stroke="${c[1]}" stroke-width="5" stroke-linecap="round"/>`
        + P(`M${g - 16} ${-h + 5}Q${g - 16} ${-h} ${g - 11} ${-h}L${g + 1} ${-h - 1}Q${g + 9} 0 ${g + 1} ${h + 1}L${g - 11} ${h}Q${g - 16} ${h} ${g - 16} ${h - 5}z`, GLASS) + P(`M${g - 10} ${-h + 7}L${g - 1} ${-h + 7}L${g - 1} ${-h + 18}z`, '#ffffff55') + bigEye(hw - r + 5, -y, r, false, main) + bigEye(hw - r + 5, y, r, false, main) };
    },
    toy(hw, hh, c, main, big) { // a real car from above: bonnet, windscreen, lamps, mirrors. Only the red car has a face.
      const g = hw - 28, h = hh - 7;
      return { end: g - 20, s: `<path d="M${g + 8} ${-h * .55}L${hw - 6} ${-h * .4}M${g + 8} ${h * .55}L${hw - 6} ${h * .4}" stroke="${c[1]}" stroke-width="4" stroke-linecap="round"/>` + R(g - 8, -hh - 7, 9, 10, 4, c[1]) + R(g - 8, hh - 3, 9, 10, 4, c[1])
        + P(`M${hw - 13} ${-hh + 6}Q${hw - 1} ${-hh + 8} ${hw - 1} ${-hh + 24}L${hw - 9} ${-hh + 22}z`, '#fff3a6') + P(`M${hw - 13} ${hh - 6}Q${hw - 1} ${hh - 8} ${hw - 1} ${hh - 24}L${hw - 9} ${hh - 22}z`, '#fff3a6')
        + P(`M${g - 14} ${-h + 7}L${g + 3} ${-h}Q${g + 12} 0 ${g + 3} ${h}L${g - 14} ${h - 7}z`, main ? GLASS : '#2d3c5e') + P(`M${g - 9} ${-h + 11}L${g + 1} ${-h + 7}L${g + 3} ${-h + 20}z`, '#9fd4ff') + (main ? eyes(g - 1, 13, false, true) : '') };
    },
    wedge(hw, hh, c, main, big) { // the body itself narrows to the front, big eyes on the windscreen
      const g = hw - 34, h = hh - 8;
      return { end: g - 20, s: `<path d="M${hw - 6} ${-hh * .3}V${hh * .3}" stroke="#fff6bf" stroke-width="8" stroke-linecap="round"/>` + P(`M${g - 16} ${-h}H${g + 2}Q${g + 17} ${-h * .5} ${g + 17} 0Q${g + 17} ${h * .5} ${g + 2} ${h}H${g - 16}Q${g - 10} 0 ${g - 16} ${-h}z`, GLASS) + eyes(g + 1, big ? 26 : 14, false, main) };
    }
  };
  const SHELL = {
    frog: (hw, hh, f) => hull(-hw, -hh, hw, hh, 16, 26, f), toy: (hw, hh, f) => hull(-hw, -hh, hw, hh, 14, 24, f),
    wedge: (hw, hh, f) => P(`M${-hw + 10} ${-hh}H${hw - 44}Q${hw - 18} ${-hh} ${hw - 5} ${-hh * .5}Q${hw + 1} ${-hh * .3} ${hw + 1} 0Q${hw + 1} ${hh * .3} ${hw - 5} ${hh * .5}Q${hw - 18} ${hh} ${hw - 44} ${hh}H${-hw + 10}Q${-hw} ${hh} ${-hw} ${hh - 10}V${-hh + 10}Q${-hw} ${-hh} ${-hw + 10} ${-hh}z`, f)
  };
  function styled(style, size, colour, v, main, keyColour) {
    const two = size < 'a', [L, W] = Rules.SIZES[size], hw = L * 50 - 9, hh = W * 50 - 13, c = main ? RED : two ? BUS : PAINT[colour % PAINT.length], big = W === 2, pale = c[0] === '#f5f2ea';
    const front = FRONT[style](hw, hh, c, main, big), wheel = x => R(x - 12, -hh - 5, 24, 14, 5, '#262c3d') + R(x - 12, hh - 9, 24, 14, 5, '#262c3d');
    let s = (L === 1 ? [-22, style === 'wedge' ? 8 : 20] : [-hw + 24, ...(L > 2 && !two ? [-hw + 54] : []), hw - (style === 'wedge' ? 48 : 28)]).map(wheel).join('');
    const body = f => two && style === 'wedge' ? R(-hw, -hh, hw * 2, hh * 2, 34, f) : two ? R(-hw, -hh, hw * 2, hh * 2, 26, f) : SHELL[style](hw, hh, f);
    s += body(c[1]) + `<g transform="scale(.98 .93)">${body(c[0])}</g>`;
    if (two) {
      s += front.s + `<g transform="rotate(180)">${front.s}</g>`;
      const e = front.end + 2; s += R(-e, -22, e * 2, 44, 12, '#fff'); const a = Math.max(13, e - 18);
      s += chevron(a, .95, c[1]) + chevron(-a, .95, c[1], -1);
      return s + (keyColour ? key(0, keyColour) : '');
    }
    // back: bumper, lamps, and a rear window on short cars or a load on long ones
    s += R(-hw - 1, -hh + 9, 6, 15, 3, '#ff5a4d') + R(-hw - 1, hh - 24, 6, 15, 3, '#ff5a4d') + front.s;
    const x0 = -hw + 11, x1 = front.end, h = hh - 11;
    if (L === 1) {
      if (style === 'wedge') s += R(-hw - 3, -hh + 2, 9, hh * 2 - 4, 4, c[1]);
      else s += P(`M${x0} ${-h + 3}Q${x0 - 3} 0 ${x0} ${h - 3}L${x0 + 8} ${h - 6}V${-h + 6}z`, '#2d3c5e');
      s += keyColour ? key(-17, keyColour) : main ? `<g transform="translate(${style === 'wedge' ? -22 : -13} 0)">${star(style === 'wedge' ? 11 : 8, '#fff')}</g>` : style === 'wedge' ? chevron(-22, 1, pale ? '#8d98b3' : '#fff') : R(x0 + 13, -h + 5, Math.max(6, x1 - x0 - 15), h * 2 - 10, 6, '#ffffff38');
    } else {
      s += main ? R(x0, -h, x1 - x0 - 4, h * 2, 9, '#ffffff2e') + `<g transform="translate(${(x0 + x1) / 2} 0)">${star(15, '#fff')}</g>` : LOAD[v % 4](x0, x1 - 6, h + 1, c);
      if (keyColour) s += key((x0 + x1) / 2, keyColour);
    }
    return s;
  }
// ---- The game's cars: round nose with a smile, eyes in the windscreen, an arrow panel on the roof. Flat, soft colours. ----
  const SOFT = [['#7fa8d8', '#416a9e'], ['#e5bf6e', '#98722c'], ['#a898cf', '#695797'], ['#66b5af', '#2f7a76'], ['#ece5d6', '#9c9073'], ['#919db0', '#566279'], ['#a9d0de', '#56899c']];
  const SOFT_RED = ['#e5484f', '#a02a35'], SOFT_BUS = ['#94c26a', '#507a31'], INK = '#2b3547';
  const arrow = (x, l, s = 1, both) => { const h = 9 * s, e = l / 2; return `<path d="M${both ? x - e + 2 : x - e} 0H${x + e - 2}M${x + e - h} ${-h}L${x + e} 0L${x + e - h} ${h}${both ? `M${x - e + h} ${-h}L${x - e} 0L${x - e + h} ${h}` : ''}" fill="none" stroke="#fff" stroke-width="${7.5 * s}" stroke-linecap="round" stroke-linejoin="round"/>`; };
  function round(size, colour, v, main, keyColour) {
    const two = size < 'a', [L, W] = Rules.SIZES[size], big = W === 2, hw = L * 50 - 8, hh = W * 50 - 19, c = main ? SOFT_RED : two ? SOFT_BUS : SOFT[colour % SOFT.length];
    const n = big ? 50 : 34, b = big ? 34 : 21, y0 = hh; // nose and back roundness
    const wheel = x => R(x - 11, -hh - 8, 22, 18, 7, INK) + R(x - 11, hh - 10, 22, 18, 7, INK);
    const nose = `C${hw - n * .42} ${-y0} ${hw} ${-y0 * .55} ${hw} 0C${hw} ${y0 * .55} ${hw - n * .42} ${y0} ${hw - n} ${y0}`, back = `C${-hw + n * .42} ${y0} ${-hw} ${y0 * .55} ${-hw} 0C${-hw} ${-y0 * .55} ${-hw + n * .42} ${-y0} ${-hw + n} ${-y0}`;
    let s = (L === 1 ? [-19, 15] : [-hw + 25, ...(L > 2 && !two ? [-hw + 53] : []), hw - 29]).map(wheel).join('');
    s += two ? P(`M${-hw + n} ${-y0}H${hw - n}${nose}H${-hw + n}${back}z`, c[0]) : P(`M${-hw + b} ${-y0}H${hw - n}${nose}H${-hw + b}Q${-hw} ${y0} ${-hw} ${y0 - b}V${-y0 + b}Q${-hw} ${-y0} ${-hw + b} ${-y0}z`, c[0]);
    // the face
    const g0 = hw - (big ? 52 : 39), g1 = hw - (big ? 18 : 14), gh = hh - (big ? 19 : 6), r = big ? 15 : 10, ex = (g0 + g1) / 2 + 1, ey = big ? 23 : 11.5, m = big ? 9 : 5.5, grin = c[0] === '#ece5d6' ? INK : '#fff';
    const eye = y => `<g class="open"><g class="lid">${C(ex, y, r, '#fff')}${C(ex + r * .4, y, r * .55, INK)}${C(ex + r * .58, y - r * .2, r * .19, '#fff')}</g></g>` + (main ? `<path class="shut" d="M${ex + 3} ${y - 7}q-8 7 0 14" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>` : '');
    const face = P(`M${g0 + 5} ${-gh}L${g1 - 9} ${-gh + 3}Q${g1 - 1} ${-gh + 5} ${g1} ${-gh * .45}Q${g1 + 2} 0 ${g1} ${gh * .45}Q${g1 - 1} ${gh - 5} ${g1 - 9} ${gh - 3}L${g0 + 5} ${gh}Q${g0} ${gh} ${g0} ${gh - 6}Q${g0 + 3} 0 ${g0} ${-gh + 6}Q${g0} ${-gh} ${g0 + 5} ${-gh}z`, INK) + eye(-ey) + eye(ey)
      + `<path class="smile" d="M${hw - m - 4} ${-m * 1.3}Q${hw - m + 3} 0 ${hw - m - 4} ${m * 1.3}" fill="none" stroke="${grin}" stroke-width="${big ? 5 : 3.6}" stroke-linecap="round"/>`;
    s += face + (two ? `<g transform="rotate(180)">${face}</g>` : '');
    // the roof: a panel with the arrow, and a load behind it on longer vehicles
    const panel = (x0, x1, h) => R(x0, -h, x1 - x0, h * 2, 13, '#fff') + R(x0 + 3, -h + 3, x1 - x0 - 6, h * 2 - 6, 10, c[1]);
    if (two) { const e = g0 - 5; return s + panel(-e, e, hh - 7) + arrow(0, e * 2 - 26, 1.05, true) + (keyColour ? key(0, keyColour) : ''); }
    const x1 = g0 - 3, x0 = L === 1 ? -hw + 5 : x1 - (big ? 52 : 40), h = hh - (big ? 16 : 7), mid = (x0 + x1) / 2;
    s += panel(x0, x1, h);
    if (keyColour && L === 1) s += key(mid, keyColour);
    else s += main ? `<g transform="translate(${mid} 0)">${star(10, '#fff')}</g>` : arrow(mid, big ? 30 : 21, big ? 1.5 : .95);
    if (L > 1) {
      const a = -hw + 9, z = x0 - 5, k = [c[1], c[1]];
      s += main ? R(a, -h, z - a, h * 2, 11, '#ffffff40') : LOAD[v % 4](a, z, h - 1, k);
      if (keyColour) s += key((a + z) / 2, keyColour);
    }
    return s;
  }
  // d is the way the car faces, so the shadow has the car's own shape
  const shadow = (w, h, d = 0) => { const x = d % 2 ? 17 : 8, y = d % 2 ? 8 : 17; return R(-w * 50 + x, -h * 50 + y + 7, w * 100 - x * 2, h * 100 - y * 2, 28, '#00000026'); };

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
    { name: 'Meadow', g: '#a6cf8c', dark: '#8ab970', leaf: ['#6fb06c', '#548f55'], petal: '#ffffff', road: '#69728a', kerb: '#dfe4ee', deco: ['tree', 'bush', 'flower', 'tuft', 'tuft'] },
    { name: 'Beach', g: '#f1ddb0', dark: '#dcc48e', leaf: ['#68b592', '#4b9476'], petal: '#ff9f8a', road: '#77809a', kerb: '#fff6e0', deco: ['tree', 'rock', 'tuft', 'flower', 'tuft'] },
    { name: 'Snow', g: '#e1ecf2', dark: '#c3d6e1', leaf: ['#6ba893', '#4d8574'], petal: '#9ccbe8', road: '#6c7793', kerb: '#ffffff', deco: ['pine', 'rock', 'pine', 'tuft', 'tuft'] },
    { name: 'Desert', g: '#eabf90', dark: '#d3a372', leaf: ['#7bb07f', '#5c9163'], petal: '#fff0c2', road: '#6d6a80', kerb: '#ffe6c4', deco: ['cactus', 'rock', 'tuft', 'cactus', 'tuft'] },
    { name: 'Lavender', g: '#cbc1e4', dark: '#b0a3d2', leaf: ['#8b9fd3', '#6b7fb5'], petal: '#fff3a8', road: '#5f6385', kerb: '#efeaff', deco: ['tree', 'flower', 'flower', 'bush', 'tuft'] },
    { name: 'Autumn', g: '#dbca8c', dark: '#c3b06c', leaf: ['#de9a62', '#bd7a45'], petal: '#fff', road: '#6b6a7c', kerb: '#fbf0cf', deco: ['tree', 'tree', 'bush', 'tuft', 'rock'] }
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
  window.CAR ||= 'round';
  window.Art = { R, C, car: (...a) => window.CAR === 'round' ? round(...a) : FRONT[window.CAR] ? styled(window.CAR, ...a) : car(...a), shadow, tree, DECO, THEMES, PAINT, KEYS, fence, gate, sign, HAND, starIcon };
})();
