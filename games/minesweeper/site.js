// Added for this site. The game itself is in static/.
(() => {
  const root = document.getElementById('root');

  // Make the cells small enough for the whole board to fit, but never too small to tap.
  const fit = () => {
    const board = root.querySelector('.game-body'), rows = board?.children.length;
    if (!rows) return;
    const cols = board.firstElementChild.children.length, top = board.getBoundingClientRect().top + scrollY;
    const w = document.documentElement.clientWidth, h = innerHeight;
    const size = Math.max(24, Math.min(40, Math.floor(Math.min(w / cols, (h - top - 16) / rows))));
    root.style.setProperty('--cell', size + 'px');
  };
  new MutationObserver(fit).observe(root, { childList: true, subtree: true });
  addEventListener('resize', fit);

  // iPhones and iPads have no right click, so press and hold puts a flag.
  let timer, start, held = false;
  const stop = () => clearTimeout(timer);
  root.addEventListener('touchstart', e => {
    stop(); held = false;
    const cell = e.target.closest('.closed-cell');
    if (!cell || e.touches.length > 1) return;
    start = e.touches[0];
    timer = setTimeout(() => {
      held = true;
      cell.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
      navigator.vibrate?.(20);
    }, 350);
  }, { passive: true });
  root.addEventListener('touchmove', e => {
    const t = e.touches[0];
    if (start && Math.hypot(t.clientX - start.clientX, t.clientY - start.clientY) > 10) stop();
  }, { passive: true });
  root.addEventListener('touchend', e => { stop(); if (held && e.cancelable) e.preventDefault(); start = null; });
  root.addEventListener('touchcancel', () => { stop(); start = null; });
  // Android sends its own right click for a long press. Ours already did the work.
  root.addEventListener('contextmenu', e => {
    if (e.isTrusted && (held || start)) { e.preventDefault(); e.stopPropagation(); }
  }, true);
})();
