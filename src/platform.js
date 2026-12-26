// The premises: what a telephone asks of us that a desk does not. When to draw, when to keep the lamp lit, when the walls have finished moving.
// Whether we are being held is decided by what last touched us, not by what the brochure says; matchMedia is only the first guess.

/**
 * Which beats of requestAnimationFrame to draw on. beat(now, fps) -> true to draw; fps 0 means every one of them.
 * Counts beats instead of comparing times, so that 60 on a 120 Hz screen is every second beat, evenly, and 60 on 59.94 is never a stammer.
 */
export function createPacer() {
  const gaps = []; let last = 0, tick = 1000 / 60, credit = 1;
  return {
    get tick() { return tick; },
    beat(now, fps) {
      const gap = last ? now - last : tick; last = now;
      if (gap > 3 && gap < 100 && gaps.push(gap) >= 24) { gaps.sort((a, b) => a - b); tick = gaps[6]; gaps.length = 0; }      // the brisker quarter: a slow frame says nothing about the screen
      if (!fps) { credit = 1; return true; }
      let share = tick * fps / 1000; const n = Math.round(1 / share); if (n > 0 && Math.abs(n * share - 1) < 0.12) share = 1 / n;
      credit += Math.max(1, Math.round(gap / tick)) * Math.min(1, share); if (credit < 0.999) return false;
      credit = Math.min(credit - 1, 0.9); return true;
    },
    /** Something has changed that ought to be seen on the very next beat. */
    nudge() { credit = 1; },
  };
}

export function createPlatform({ settled, touched } = {}) {
  const coarse = matchMedia('(pointer: coarse)').matches, hand = { held: coarse, at: -1e9 };
  const feel = e => { hand.held = e.pointerType !== 'mouse'; if (hand.held) { hand.at = performance.now(); if (touched && e.type === 'pointerdown') touched(); } };
  for (const k of ['pointerdown', 'pointermove', 'pointerup']) addEventListener(k, feel, { capture: true, passive: true });

  // Safari takes "user-scalable=no" for a suggestion. The page itself is never to be pinched; the lawn does its own. (Elsewhere touch-action in base.css sees to it. No touchmove listener here: it would make every panel wait for us before scrolling.)
  for (const k of ['gesturestart', 'gesturechange']) document.addEventListener(k, e => e.preventDefault(), { passive: false });

  // Telephones announce a new size before they have it, and slide the address bar about afterwards. Ask again until the walls stop moving.
  let timers = [];
  const ask = () => {
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
    timers.forEach(clearTimeout); timers = (hand.held ? [90, 300, 700] : [0, 300]).map(ms => setTimeout(() => settled && settled(), ms));
  };
  addEventListener('resize', ask); addEventListener('orientationchange', ask); addEventListener('pageshow', ask);
  if (globalThis.visualViewport) visualViewport.addEventListener('resize', ask);

  // Keep the lamp lit while the night is running. Browsers let go by themselves when the page is hidden, and may refuse outright (a low battery is a good reason).
  let lock = null, want = false, asking = false, sulk = 0;
  const rules = document.featurePolicy, barred = !!rules && !!rules.allowsFeature && !rules.allowsFeature('screen-wake-lock');      // a page inside another page may be forbidden to ask, and asking every so often would only fill its complaints book
  async function awake(on) {
    if (on === want && (!on || lock || asking)) return;
    want = on; if (!on) { if (lock) { const l = lock; lock = null; l.release().catch(() => {}); } return; }
    if (lock || asking || barred || document.hidden || !navigator.wakeLock || performance.now() < sulk) return;
    asking = true;
    try { const l = await navigator.wakeLock.request('screen'); if (want) { lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } else l.release().catch(() => {}); } catch { sulk = performance.now() + 20000; }
    asking = false;
  }
  return { hand, awake, get lit() { return !!lock; } };
}
