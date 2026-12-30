{
  const $ = s => document.querySelector(s);
  const road = $('#road'), track = $('#track'), driver = $('#driver'), stops = [...road.querySelectorAll('li')];
  const paths = track.querySelectorAll('path'), line = paths[1];
  let length = 0, height = 0;

  // Draw the road so that it swings away from each stop's text
  const draw = () => {
    const box = road.getBoundingClientRect(), W = box.width, narrow = innerWidth <= 700;
    height = box.height;
    const wide = narrow ? 46 : Math.min(120, W * .085), mid = narrow ? 42 : W / 2, swing = narrow ? 9 : Math.min(W * (W < 1200 ? .2 : .24), 330);
    const pts = [[narrow ? mid : W * .66, narrow ? 24 : 60]];
    stops.forEach((li, i) => {
      const r = li.getBoundingClientRect();
      pts.push([mid + (i % 2 ? -swing : swing), r.top - box.top + r.height / 2]);
    });
    pts.push([mid, height + 40]);
    let d = `M${pts[0]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], h = (y1 - y0) * .64;
      d += `C${x0} ${y0 + h} ${x1} ${y1 - h} ${x1} ${y1}`;
    }
    paths.forEach(p => p.setAttribute('d', d));
    paths[0].style.strokeWidth = wide + (narrow ? 12 : 26);
    paths[1].style.strokeWidth = wide;
    driver.style.setProperty('--cw', wide * 1.25 + 'px');
    length = line.getTotalLength();
    drive();
  };

  // The car sits where the road crosses the middle of the screen
  const drive = () => {
    const y = Math.max(60, Math.min(height - 70, innerHeight * .5 - road.getBoundingClientRect().top));
    let lo = 0, hi = length;
    for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; line.getPointAtLength(m).y < y ? lo = m : hi = m; }
    const p = line.getPointAtLength(lo), q = line.getPointAtLength(Math.min(length, lo + 4));
    driver.style.transform = `translate(${p.x}px,${p.y}px) rotate(${Math.atan2(q.y - p.y, q.x - p.x)}rad)`;
  };
  let frame = 0;
  addEventListener('scroll', () => { frame ||= requestAnimationFrame(() => { frame = 0; drive(); }); }, { passive: true });
  const resized = new ResizeObserver(draw); resized.observe(road);
  draw();

  let audio;
  $('#honk').onclick = e => {
    const b = e.currentTarget; b.classList.remove('beep'); void b.offsetWidth; b.classList.add('beep');
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume();
      for (const at of [0, .17]) for (const f of [392, 494]) {
        const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
        o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + .13);
        o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .14);
      }
    } catch (err) {}
  };
  $('#print').onclick = () => print();
}
