// On a small screen the inspector is a sheet over half the lawn, and as often as not over the very thing it describes.
// So when something is selected and the sheet would hide it, the estate slides over until it can be seen, and slides back afterwards.
const EDGE = 40;   // px of clear lawn wanted between the thing and the sheet

export function keepInView(app) {
  let sel = null, step = 0, wait = 0;                 // step 1: slide the frame. step 2: if that was not enough, walk the camera
  const slid = { x: 0, y: 0 }, walked = { x: 0, y: 0 };
  const zero = q => { q.x = q.y = 0; };
  const frame = () => { const i = app.hud.insets(); app.view.insets({ t: i.t - slid.y, b: i.b + slid.y, l: i.l - slid.x, r: i.r + slid.x }); };

  /** How far the selected thing is from where it could comfortably be seen; null if it can be already. */
  function hidden() {
    const st = app.s.structs.find(q => q.id === sel), sheet = document.querySelector('#hud > .hud-insp'); if (!st || !sheet || sheet.hidden) return null;
    const p = app.view.project(st.cx, st.cy, 0.3); if (!p || p.behind) return null;
    if (sheet.offsetWidth < innerWidth * 0.7) { const e = sheet.offsetLeft; return e > innerWidth * 0.4 && p.x > e - EDGE ? { x: Math.round(p.x - e * 0.6), y: 0 } : null; }      // a sheet at the side
    const e = sheet.offsetTop, top = app.hud.insets().t; return p.y > e - EDGE ? { x: 0, y: Math.round(p.y - top - (e - top) * 0.55) } : null;                                      // a sheet at the foot
  }
  app.on('start', () => { sel = null; step = 0; zero(slid); zero(walked); });
  app.on('frame', dt => {
    if (!app.s || !app.view || !app.hud || !app.hud.insets || app.hud.el.dataset.size === 'wide') return;
    if (app.ui.sel !== sel) {
      sel = app.ui.sel; step = 1; wait = 0.12;        // a moment, for the sheet to be laid out
      if (sel === null) { step = 0; if (slid.x || slid.y) { zero(slid); frame(); } if (walked.x || walked.y) { app.view.cam.pan(walked.x, walked.y); zero(walked); } }
    }
    if (!step || (wait -= dt) > 0) return;
    const d = hidden(); if (!d) { step = 0; return; }
    if (step === 1) { slid.x += d.x; slid.y += d.y; frame(); step = 2; wait = 0.7; }
    else { app.view.cam.pan(-d.x, -d.y); walked.x += d.x; walked.y += d.y; step = 0; }      // close in, the camera keeps its place when the frame moves
  });
}
