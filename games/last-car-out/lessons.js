// The intro and the short lessons. Each one plays a tiny level over and over.
// play: list of [car, direction it is tapped toward]. A blocked tap shows the bump.
{
  const LESSONS = {
    goal: { row: [4, 3, '', '111a213a020a311a002b122b321a', '', ''], play: [] },
    tap: { row: [3, 1, '', '000a', '', ''], red: false, play: [[0, 0]] },
    order: { row: [3, 2, '', '010a111a', '', ''], red: false, play: [[0, 0], [1, 1], [0, 0]] },
    red: { row: [3, 2, '', '010a213a', '', ''], play: [[1, 3], [0, 0]] },
    bus: { row: [4, 1, '', '100B', 'z0r', ''], red: false, play: [[0, 2], [0, 0]] },
    island: { row: [4, 1, '...T', '100B', '', ''], red: false, play: [[0, 0], [0, 2]] },
    sign: { row: [3, 3, '.......3.', '020a', '', ''], red: false, play: [[0, 0]] },
    gate: { row: [3, 2, '', '000a011a', '', '10r1'], red: false, play: [[0, 0], [1, 1], [0, 0]] }
  };

  let run = 0;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  window.Lesson = {
    has: k => k in LESSONS,
    stop() { run++; },
    async play(svg, name, theme) {
      const me = ++run, { row, play, red } = LESSONS[name], [w, h] = row, pad = 62;
      svg.setAttribute('viewBox', [-pad, -pad, w * 100 + pad * 2, h * 100 + pad * 2].join(' '));
      while (me === run) {
        svg.innerHTML = ''; const b = new Board(svg, { row, theme, seed: 5, red });
        await wait(900);
        for (const [i, d] of play) {
          if (me !== run) return b.stop();
          if (red !== false && i === 0) { b.wakeRed(); await wait(700); }
          const hand = b.hand(i, d); await wait(850); if (me !== run) return b.stop();
          const { ms } = b.drive(i, d, 5); await wait(250); hand.remove(); await wait(Math.min(ms, 1100) + 250);
        }
        if (!play.length) return;
        await wait(600);
      }
    }
  };
}
