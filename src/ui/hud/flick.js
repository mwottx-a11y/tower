// A sheet that came up from below may be sent back the same way: take it by the heading and flick it down.
// By finger or pen only. A mouse has a close button, and better aim.

/** `grip` is a selector for the part one may take hold of; what is inside it that can be pressed is still pressed. */
export function flick(sheet, grip, close) {
  let id = null, y0 = 0, t0 = 0, dy = 0;
  const rest = () => { id = null; dy = 0; sheet.classList.remove('dragged'); sheet.style.translate = ''; };
  sheet.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || id !== null || !e.target.closest(grip) || e.target.closest('button') || getComputedStyle(sheet).getPropertyValue('--flick').trim() !== '1') return;
    id = e.pointerId; y0 = e.clientY; t0 = e.timeStamp; dy = 0; sheet.classList.add('dragged');
    try { sheet.setPointerCapture(id); } catch { /* already gone */ }
  });
  sheet.addEventListener('pointermove', e => { if (e.pointerId === id) { dy = Math.max(0, e.clientY - y0); sheet.style.translate = `0 ${dy}px`; } });
  sheet.addEventListener('pointerup', e => { if (e.pointerId !== id) return; const v = dy / Math.max(1, e.timeStamp - t0), go = dy > Math.min(110, sheet.offsetHeight * 0.3) || (dy > 28 && v > 0.45); rest(); if (go) close(); });
  sheet.addEventListener('pointercancel', e => { if (e.pointerId === id) rest(); });
}
