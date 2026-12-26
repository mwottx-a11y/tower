// The hand on the lawn: mouse, fingers, and whatever is being held over the grass. Keys are in main.js, and the arrows' own cursor in ui/hud/cursor.js.
//
// The mouse points, so it does as it always did. A finger covers what it points at, so by touch a thing is aimed first and agreed to afterwards:
//   drag a card, an ability or Mr. Gatsby himself out of the HUD: it rides above the finger; let go on the lawn to use it, on the HUD to think better of it
//   tap a card, tap the lawn: a ghost, which can be pushed about; "Build", or a second tap on the ghost, buys it
//   tap an ability, then tap the lawn or press, slide and let go
// Which of the two it is, is asked of every pointer as it arrives. A machine may have both.
import { STRUCTS } from './data/structures.js';
import { ABILITIES, HERO } from './data/abilities.js';
import { canBuild, costOf } from './sim/build.js';
import { bestSpot } from './ui/tutorial.js';

const LIFT = 56;              // px between the fingertip and what it is carrying
const WOBBLE = 10;            // px a finger may stray and still be said to have tapped
const GRAB = 44, SURE = 28;   // px from the ghost: to take hold of it, and to mean "yes, there"
const SLOP = 24;              // px by which a fingertip may miss a building
const FINE = 26, SNUG = 32;   // px across a tile: too small to aim at, and what we lean in to instead
const EDGE = 46;              // px from the edge of the lawn at which it starts to come to meet you
const GREEN = 0x3dffa2;
const HUM = { build: 14, cast: 22, leak: 45, refuse: [18, 50, 18], boss: [70, 60, 70, 60, 160] };

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createInput(app, canvas) {
  const playing = () => app.game && !app.screens.open;
  let touch = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;      // a first guess, for the wording; the first pointer settles it
  let tool = null, tapped = false;

  // ───────────────────────── What is in the hand ─────────────────────────
  function toolTile(p) {
    const t = app.ui.tool; if (!p || !t || !t.build) return null;
    const n = STRUCTS[t.build].size, o = (n - 1) / 2;
    return { x: Math.round(p.x - o), y: Math.round(p.y - o) };
  }
  /** The tool may have been changed by anybody: a card, a key, nightfall. */
  function sync() {
    const t = app.ui.tool; if (t === tool) return;
    if (g && g.k === 'carry' && !g.walk && g.tool !== t) g = null;      // taken out of our hand
    if (touch && t && !tool) app.ui.hover = null;                       // a finger that has left points at nothing
    if (!t) { if (touch) app.ui.hover = null; if (leaned) back = 0.8; }
    tool = t; lean(); dress();
  }
  function refresh() {
    sync(); const v = app.view, t = app.ui.tool, h = app.ui.hover; if (!v) return;
    if (app.s && t && t.build && h) { const q = toolTile(h); v.ghost({ key: t.build, x: q.x, y: q.y, ok: canBuild(app.s, app.game.map, t.build, q.x, q.y).ok }); }
    else if (t && t.build && app.s) v.ghost({ key: t.build, x: null, y: null, ok: false });
    else v.ghost(null);
    if (app.s && t && t.ability && h) v.aim({ x: h.x, y: h.y, r: ABILITIES[t.ability].radius, color: GREEN }); else v.aim(null);
  }
  const canAfford = key => costOf(app.s, key).cash <= app.s.cash;
  /** What the HUD needs to know to get out of the way. */
  function dress() {
    const n = document.getElementById('hud'), c = g && g.k === 'carry' && (g.moved || g.from), t = app.ui.tool; if (!n) return;
    n.classList.toggle('by-touch', !!(touch && (t || c))); n.classList.toggle('to-build', !!(touch && t && t.build)); n.classList.toggle('carrying', !!c);
  }
  function build(once) {
    const t = app.ui.tool, q = toolTile(app.ui.hover); if (!t || !t.build || !q) return false;
    const r = app.do({ type: 'build', key: t.build, x: q.x, y: q.y }); if (!r.ok) return false;
    app.ui.hover = null; if (once || !canAfford(t.build)) app.setTool(null); else refresh();
    return true;
  }
  function cast(p) { const r = app.do({ type: 'ability', key: app.ui.tool.ability, x: p.x, y: p.y }); if (r.ok) app.setTool(null); return r.ok; }
  function choose(id) { app.select(id === app.ui.sel ? null : id); app.audio.ui('select'); }

  // ───────────────────────── The mouse ─────────────────────────
  let drag = null;
  function click(e) {
    const p = app.view.pick(e.clientX, e.clientY); if (!p) return;
    const t = app.ui.tool;
    if (t && t.build) {
      const q = toolTile(p), r = app.do({ type: 'build', key: t.build, x: q.x, y: q.y });
      if (r.ok && !e.shiftKey && !canAfford(t.build)) app.setTool(null);
      refresh(); return;
    }
    if (t && t.ability) { cast(p); return; }
    if (p.struct !== null && p.struct !== undefined && p.struct !== 0) choose(p.struct); else if (app.ui.sel !== null) app.select(null);
  }
  const mouse = {
    down(e) { drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, button: e.button }; },
    move(e) {
      if (drag) {
        if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true;
        if (drag.moved) { if (drag.button === 1 || (e.shiftKey && !app.ui.tool)) app.view.cam.rotate((e.clientX - drag.lx) * 0.005); else app.view.cam.pan(e.clientX - drag.lx, e.clientY - drag.ly); }
        drag.lx = e.clientX; drag.ly = e.clientY;
      }
      if (g) return;                                                    // a finger has the floor
      app.ui.hover = app.view.pick(e.clientX, e.clientY); refresh();
    },
    up(e) {
      const d = drag; drag = null;
      if (!d || d.moved || !playing() || e.type !== 'pointerup') return;
      if (d.button === 2) {
        if (app.ui.tool) app.setTool(null);
        else { const p = app.view.pick(e.clientX, e.clientY); if (p) app.do({ type: 'hero', x: p.x, y: p.y }); }
      } else if (d.button === 0) click(e);
    },
  };

  // ───────────────────────── Fingers ─────────────────────────
  // One gesture at a time, g. Fingers that are not part of it are kept in pts and otherwise ignored.
  //   press: one finger, undecided    pan: one finger, the lawn follows    pinch: two (a, b), the lawn follows both
  //   carry: something rides above the finger. from: the HUD element it was dragged out of, or null if it was taken hold of on the lawn
  const pts = new Map(); let g = null, glide = null, last = null, back = 0, leaned = false, settle = 0;
  const spot = () => { const q = toolTile(app.ui.hover); if (!q) return null; const o = (STRUCTS[app.ui.tool.build].size - 1) / 2, p = app.view.project(q.x + o, q.y + o, 0.2); return p.behind ? null : p; };

  function press(id, p, e) {
    const t = app.ui.tool, s = t && t.build && spot();
    if (t && t.ability) { g = { k: 'carry', id, tool: t, from: null, x: p.x, y: p.y, sx: p.x, sy: p.y, ox: 0, oy: 0, t: e.timeStamp, held: 0, far: 0, moved: false, out: {} }; aim(); }
    else if (s && far(s, p) < GRAB) g = { k: 'carry', id, tool: t, from: null, x: p.x, y: p.y, sx: p.x, sy: p.y, ox: s.x - p.x, oy: s.y - p.y, t: e.timeStamp, held: 0, far: 0, moved: false, out: {} };
    else g = { k: 'press', id, x: p.x, y: p.y, t: e.timeStamp, trail: [] };
  }
  function pinch() {
    const [a, b] = [...pts.keys()], p = pts.get(a), q = pts.get(b); if (g && g.k === 'carry' && g.tool && g.tool.ability) { app.ui.hover = null; refresh(); }
    g = { k: 'pinch', a, b, d: Math.max(20, far(p, q)), x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; app.view.cam.hold(); app.view.cam.stay(); leaned = false; dress();
  }
  /** Something is lifted out of the HUD. t: a tool, or { walk: true } for Mr. Gatsby. */
  function take(e, t, from) {
    if (!playing()) return; touch = true; glide = null; last = null;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { canvas.setPointerCapture(e.pointerId); } catch { /* it will do without */ }
    g = null; if (t.walk) app.setTool(null); else app.setTool(t);
    g = { k: 'carry', id: e.pointerId, tool: t.walk ? null : app.ui.tool, walk: !!t.walk, from, pen: e.pointerType === 'pen', x: e.clientX, y: e.clientY, t: e.timeStamp, far: 99, moved: true, held: 1, out: {} };
    dress(); aim();
  }
  /** Where the carried thing is on the screen: where it was taken hold of at first, and clear of the fingertip by the time it has gone anywhere. */
  function tip() {
    const k = g.from ? 1 : clamp(Math.max(g.far / 64, g.tool.ability ? (g.held - 0.26) / 0.16 : 0), 0, 1);
    return { x: g.x + (g.ox || 0) * (1 - k), y: g.y + (g.oy || 0) * (1 - k) - (g.pen ? 20 : LIFT) * k };
  }
  const $ = s => document.querySelector('#hud ' + s), within = (n, p, m = 0) => { const r = n && n.getBoundingClientRect(); return !!r && r.width > 0 && p.x > r.left - m && p.x < r.right + m && p.y > r.top - m && p.y < r.bottom + m; };
  /** Over the furniture, where letting go means never mind. */
  const home = p => within($('.hud-tray'), p) || within($('.hud-top .tb'), p) || (!!g.from && !(g.tool && g.tool.build) && within($('.hud-hero'), p));
  function aim() {
    const at = tip(), over = (g.over = home(g)), p = over ? null : app.view.pick(at.x, at.y);
    if (g.walk) { g.p = p; app.view.aim(p && { x: p.x, y: p.y, r: HERO.aura.range, color: GREEN }); return; }      // the ring is how far his good opinion carries
    app.ui.hover = p; refresh();
  }
  /** The finger is lifted. sure: false if the gesture was taken from us, which is never a decision. */
  function drop(sure, now) {
    const c = g; if (!c) return; if (c.k !== 'carry') { g = null; return; }
    if (sure && (c.moved || (c.tool && c.tool.ability))) aim();
    g = null; dress(); const t = app.ui.tool, h = app.ui.hover;
    if (c.walk) { app.view.aim(null); if (sure && c.p) app.do({ type: 'hero', x: c.p.x, y: c.p.y }); return; }
    if (!sure) { if (c.from) app.setTool(null); else if (t && t.ability) { app.ui.hover = null; refresh(); } return; }
    if (c.over || (c.from && t && t.build && now - c.t < 350 && within($('.hud-tray'), c, 90))) { app.setTool(null); return; }      // that was the row being flicked along, by a thumb that moves in arcs
    if (!t || !h) return;
    if (t.ability) { if (!cast(h) && c.from) app.setTool(null); return; }
    if (!c.moved) { tap(c); return; }
    if (c.from && app.s.phase === 'day' && !canAfford(t.build)) { app.buzz('refuse'); app.setTool(null); return; }      // money does not arrive by day: there is nothing to wait there for, and he has been told the price
    // By day a mistake is refunded in full, so letting go is as good as a signature. After dark it costs thirty cents in the dollar, and is asked about.
    const q = toolTile(h);
    if (c.from && app.s.phase === 'day' && canBuild(app.s, app.game.map, t.build, q.x, q.y).ok) build(true);
    else { if (c.from && app.s.phase === 'day') app.buzz('refuse'); settle = 0.12; app.emit('ui'); }
  }
  /** The building a fingertip meant, if it only just missed. */
  function near(p) {
    let best = null, d = SLOP; for (const st of app.s.structs) { if (st.kind === 'hq') continue; const q = app.view.project(st.cx, st.cy, 0.35), e = q.behind ? 1e9 : far(q, p); if (e < d) { d = e; best = st.id; } }
    return best;
  }
  function tap(at) {
    const t = app.ui.tool, p = app.view.pick(at.x, at.y); if (!p) return;
    if (t && t.build) { const s = spot(); if (s && far(s, at) < SURE) build(); else { app.ui.hover = p; refresh(); settle = 0.12; app.emit('ui'); } return; }
    // Twice on the same grass: look closer, or stand back. The first tap has already sent him walking, rather than wait and see; so he is called back.
    const now = at.t, twice = last && at.t0 - last.t < 300 && far(last, at) < 34 ? last : null; last = null;
    if (twice) { if (twice.was) app.do({ type: 'hero', ...twice.was }); const c = app.view.cam; c.stay(); leaned = false; if (c.closeness > 1.4) c.reset(); else c.move(2.3 / c.closeness, at.x, at.y, at.x, at.y); return; }
    const beside = app.hud.tutorial.step === 'walk', on = app.s.structs.find(q => q.kind !== 'hq' && p.tile.x >= q.x && p.tile.x < q.x + q.size && p.tile.y >= q.y && p.tile.y < q.y + q.size);
    const id = beside ? (on ? on.id : null) : p.struct !== null && p.struct !== undefined ? p.struct : near(at);      // Nick has this minute asked for him to be stood beside a battery, so beside is what is meant
    if (id !== null) { choose(id); return; }
    if (app.ui.sel !== null) { app.select(null); return; }
    const H = app.s.hero, was = { x: H.tx ?? H.x, y: H.ty ?? H.y }, r = app.do({ type: 'hero', x: p.x, y: p.y });
    last = { x: at.x, y: at.y, t: now, was: r.ok ? was : null };
  }
  const finger = {
    down(e) {
      const p = { x: e.clientX, y: e.clientY }; glide = null;
      if (e.isPrimary && pts.size) { pts.clear(); drop(false); }          // the first finger down is alone, whatever we may have been led to believe
      pts.set(e.pointerId, p);
      if (g && g.k === 'carry' && g.moved) return;                        // one hand is full, and the other may wait
      if (g && g.k === 'pinch') return;                                   // a third finger is only resting
      if (pts.size > 1) pinch(); else { press(e.pointerId, p, e); if (g.k === 'carry') g.pen = e.pointerType === 'pen'; }
    },
    move(e) {
      const q = pts.get(e.pointerId); if (!q) return; const lx = q.x, ly = q.y; q.x = e.clientX; q.y = e.clientY; if (!g) return;
      const cam = app.view.cam;
      if (g.k === 'pinch') {
        if (e.pointerId !== g.a && e.pointerId !== g.b) return;
        const a = pts.get(g.a), b = pts.get(g.b), d = Math.max(20, far(a, b)), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
        cam.move(d / g.d, g.x, g.y, x, y, true); g.d = d; g.x = x; g.y = y; return;
      }
      if (e.pointerId !== g.id) return;
      if (g.k === 'press') { if (far(q, g) <= WOBBLE) return; g = { k: 'pan', id: g.id, trail: [] }; cam.hold(); cam.stay(); leaned = false; last = null; cam.move(1, lx, ly, q.x, q.y, true); trace(e); return; }
      if (g.k === 'pan') { cam.move(1, lx, ly, q.x, q.y, true); trace(e); return; }
      g.x = q.x; g.y = q.y; g.far = Math.max(g.far, Math.hypot(q.x - g.sx, q.y - g.sy) || 0);
      if (!g.moved && g.far > WOBBLE) { g.moved = true; dress(); }
      if (g.moved || g.tool.ability) aim();
    },
    up(e) {
      if (!pts.delete(e.pointerId) || !g) return;
      const sure = e.type === 'pointerup' && playing();
      if (g.k === 'pinch') {
        if (e.pointerId !== g.a && e.pointerId !== g.b) return;
        if (pts.size > 1) pinch(); else if (pts.size) g = { k: 'pan', id: [...pts.keys()][0], trail: [] }; else g = null;      // the finger that stays goes on holding the lawn, and nothing else
        return;
      }
      if (e.pointerId !== g.id) return;
      if (g.k === 'press') { const at = { x: g.x, y: g.y, t: e.timeStamp, t0: g.t }; g = null; if (sure) tap(at); return; }
      if (g.k === 'pan') { if (sure) fling(g.trail, e.timeStamp); g = null; return; }
      drop(sure, e.timeStamp);
    },
  };
  /** Where the finger has lately been, including the stops a slow frame lumped together. */
  function trace(e) { const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const c of l.length ? l : [e]) g.trail.push({ x: c.clientX, y: c.clientY, t: c.timeStamp }); if (g.trail.length > 40) g.trail.splice(0, g.trail.length - 40); }
  function fling(trail, now) {
    const q = trail.filter(p => now - p.t < 110), a = q[0], b = q[q.length - 1]; if (app.view.calm || q.length < 2 || now - b.t > 60 || b.t - a.t < 8) return;
    const k = 1000 / (b.t - a.t), vx = (b.x - a.x) * k, vy = (b.y - a.y) * k, v = Math.hypot(vx, vy); if (v < 160) return;
    const c = Math.min(1, 1800 / v); glide = { x: vx * c, y: vy * c };
  }

  // ───────────────────────── The camera's manners ─────────────────────────
  /** Tiles too small to hit: step closer to where this sort of thing is usually wanted. */
  function lean(again) {
    const t = app.ui.tool, v = app.view; if (!touch || !t || !t.build || !app.s || !v || !v.cam.move) return;
    back = 0; if ((leaned && !again) || v.cam.tile >= FINE) return;
    const m = app.game.map, c = { x: (m.w - 1) / 2, y: (m.h - 1) / 2 }, b = app.ui.hover || bestSpot(app.s, m, t.build) || c;
    v.cam.lean(c.x + (b.x - c.x) * 0.7, c.y + (b.y - c.y) * 0.7, Math.min(2.4, v.cam.closeness * SNUG / v.cam.tile)); leaned = true;
  }
  /** The lawn between the brass and whatever is lowest. */
  const lawn = () => { const top = n => { const q = n && n.getBoundingClientRect(); return q && q.height ? q.top : innerHeight; }, tray = top($('.hud-tray')), jay = $('.hud-hero'); return { l: 0, r: innerWidth, t: app.hud.insets().t, b: tray < innerHeight || innerHeight < innerWidth ? tray : top(jay) }; };
  /** Carried close to an edge, the lawn comes to meet it: but only at an edge one has approached, not one that was started from. */
  function crowd(dt) {
    if (g.over || app.view.cam.closeness < 1.08) return;
    const p = tip(), f = lawn(), push = (d, k) => { if (d > EDGE) { g.out[k] = true; return 0; } return g.out[k] ? clamp((EDGE - d) / EDGE, 0, 1.4) : 0; };
    const dx = push(p.x - f.l, 'l') - push(f.r - p.x, 'r'), dy = push(p.y - f.t, 't') - push(f.b - LIFT + 14 - p.y, 'b'); if (!dx && !dy) return;
    app.view.cam.move(1, p.x, p.y, p.x + dx * 380 * dt, p.y + dy * 380 * dt);
  }
  /** What is proposed must be in sight, and the card with the Build button on it must not be lying on top of it. */
  function clear() {
    const n = $('.hud-placing'), p = spot(); if (!n || !p) return; const f = lawn(), x = clamp(p.x, f.l + EDGE, f.r - EDGE), y = clamp(p.y, f.t + EDGE, f.b - EDGE);
    if (x !== p.x || y !== p.y) { app.view.cam.move(1, p.x, p.y, x, y); p.x = x; p.y = y; }
    const r = n.getBoundingClientRect(), m = 34; if (!within(n, p, m)) return;
    const up = r.top - m - p.y, aside = r.left > innerWidth * 0.3 ? r.left - m - p.x : -1e9;
    if (up > aside) app.view.cam.move(1, p.x, p.y, p.x, p.y + up); else app.view.cam.move(1, p.x, p.y, p.x + aside, p.y);
  }
  app.on('frame', dt => {
    if (!app.s) return;
    if (glide) { const x = innerWidth / 2, y = innerHeight / 2; app.view.cam.move(1, x, y, x + glide.x * dt, y + glide.y * dt, true); const k = Math.exp(-5.5 * dt); glide.x *= k; glide.y *= k; if (Math.hypot(glide.x, glide.y) < 24) glide = null; }
    if (g && g.k === 'carry') { g.held += dt; if (!playing()) { pts.clear(); drop(false); } else if (g.moved || g.tool.ability) { crowd(dt); aim(); } }      // the camera may be moving under a finger that is not
    if (settle && (settle -= dt) <= 0) { settle = 0; if (touch && !g) clear(); }
    if (back && (back -= dt) <= 0) { back = 0; if (leaned && !app.ui.tool) { leaned = false; app.view.cam.leave(); } }
  });
  app.on('ui', sync);
  app.on('start', () => { pts.clear(); g = glide = last = drag = null; back = settle = 0; leaned = false; dress(); });
  /** Nothing on the glass outlives the window losing it, or the phone being turned over. */
  function letGo() { pts.clear(); glide = null; drop(false); }
  addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
  let tall = innerHeight > innerWidth, turned = 0;
  addEventListener('resize', () => {
    if (tall === innerHeight > innerWidth) return; tall = !tall; letGo(); last = null;
    clearTimeout(turned); turned = setTimeout(() => { if (app.s && app.ui.tool) { lean(true); settle = 0.6; } }, 500);      // once the HUD has been measured again
  });

  // ───────────────────────── Listening ─────────────────────────
  const which = e => (e.pointerType === 'mouse' ? mouse : finger);
  function used(e) { const was = touch; touch = e.pointerType ? e.pointerType !== 'mouse' : false; if (touch) tapped = true; if (was !== touch) dress(); }
  addEventListener('pointerdown', used, true); addEventListener('keydown', used, true);
  addEventListener('pointermove', e => { if (touch && !g && e.pointerType === 'mouse' && (e.movementX || e.movementY)) used(e); }, true);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    app.audio.unlock(); if (!playing()) return;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
    which(e).down(e);
  });
  canvas.addEventListener('pointermove', e => { if (playing()) which(e).move(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, e => which(e).up(e));
  canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !drag && !g) { app.ui.hover = null; refresh(); } });
  canvas.addEventListener('wheel', e => { e.preventDefault(); if (playing()) app.view.cam.zoom(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });

  // ───────────────────────── Something to feel ─────────────────────────
  let hummed = 0;
  /** app.buzz('build' | 'refuse' | 'cast' | 'leak' | 'boss'), for a hand that is actually on the machine and has not asked us to stop. */
  app.buzz = kind => {
    if (!touch || !tapped || !navigator.vibrate || !HUM[kind] || (app.profile.settings && app.profile.settings.haptics === false)) return;
    const now = performance.now(); if (kind === 'leak' && now - hummed < 450) return; hummed = now;      // they do tend to arrive together
    try { navigator.vibrate(HUM[kind]); } catch { /* it did not care to */ }
  };
  // He leaned in to put something down; the evening comes from every side of the lawn, and is watched from further off.
  app.on('event', e => { if (e.e === 'dusk' && touch && app.view.cam.closeness > 1.25) { glide = null; leaned = false; app.view.cam.stay(); app.view.cam.reset(); } });
  const FELT = { built: 'build', upgraded: 'build', ability: 'cast', leak: 'leak', boss: 'boss' };
  app.on('event', e => { if (FELT[e.e]) app.buzz(FELT[e.e]); });

  return {
    refresh, take, build,
    /** For a finger whose pointer events have stopped coming (see tray.js): the same thing, by hand. */
    lead(e) { if (e.type !== 'pointermove') finger.up(e); else if (playing()) finger.move(e); },
    /** Was it a finger that spoke last? */ get touch() { return touch; },
    /** What letting go now would mean, while something is being carried: 'yes', 'maybe' (it stays there to be agreed to) or 'home' (put back). Otherwise null. */
    get carrying() { return !g || g.k !== 'carry' || !g.moved ? null : g.over ? 'home' : !g.tool || g.tool.ability || (g.from && app.s.phase === 'day') ? 'yes' : 'maybe'; },
    /** Where the thing in hand is on the screen. */ get tip() { return g && g.k === 'carry' ? tip() : null; },
    /** For tests: the gesture in progress. */ get doing() { return g ? g.k : null; },
  };
}
