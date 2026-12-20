// Timeless Wisdom Quotes — floating window behavior.
// Remembers the floating window's size and position across sessions.
// Runs after popup.js in float.html; harmless when chrome.windows is absent.

(function () {
  if (!(window.chrome && chrome.windows && chrome.storage && chrome.storage.local)) return;

  const BOUNDS_KEY = "doq_float_bounds";
  const DEFAULTS = { width: 400, height: 640 };

  let winId = null;
  let saveTimer = 0;

  async function restore() {
    try {
      const win = await chrome.windows.getCurrent();
      winId = win.id;
      const { [BOUNDS_KEY]: b } = await chrome.storage.local.get(BOUNDS_KEY);
      if (b && typeof b.left === "number" && typeof b.top === "number" && b.width > 0 && b.height > 0) {
        await chrome.windows.update(winId, {
          left: Math.round(b.left),
          top: Math.round(b.top),
          width: Math.round(b.width),
          height: Math.round(b.height),
        });
      } else {
        await chrome.windows.update(winId, { width: DEFAULTS.width, height: DEFAULTS.height });
      }
    } catch { /* window may already be closing */ }
  }

  chrome.windows.onBoundsChanged.addListener((win) => {
    if (winId === null || (win && win.id !== winId)) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try {
        const cur = await chrome.windows.get(winId);
        await chrome.storage.local.set({
          [BOUNDS_KEY]: { left: cur.left, top: cur.top, width: cur.width, height: cur.height },
        });
      } catch { /* ignore */ }
    }, 400);
  });

  restore();
})();
