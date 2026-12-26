// The in-game interface. This file only assembles: the pieces live in src/ui/hud/, each returning
//   { el, update(s) at ~10 Hz, frame?(dt, s) every frame, reset?(s) on a new game }.
// The DOM is built once. Nothing keeps a reference to app.s or app.ui between frames, because both are replaced.
import { h, cls, attr, money, createTips } from './hud/dom.js';
import { createTopbar } from './hud/topbar.js';
import { createTray } from './hud/tray.js';
import { createInspector } from './hud/inspector.js';
import { createGuests } from './hud/guests.js';
import { createExchange } from './hud/exchange.js';
import { createParty, createLedger } from './hud/social.js';
import { createTicker, createToasts } from './hud/ticker.js';
import { createPlacing } from './hud/placing.js';
import { createCursor } from './hud/cursor.js';
import { flick } from './hud/flick.js';
import { createTutorial } from './tutorial.js';
import { STRUCTS } from '../data/structures.js';
import { STOCKS } from '../data/goods.js';

const TICK = 0.1;

export function createHUD(root, app) {
  const tips = createTips(root);
  const top = createTopbar(app, tips), tray = createTray(app, tips), insp = createInspector(app, tips);
  // After dark a phone needs the lawn more than the catalogue: the tray goes away at dusk, and Build brings it back.
  const shelf = { out: false, turn(on = !shelf.out) { shelf.out = on; acc = TICK; } };
  const guests = createGuests(app, tips, shelf);
  const ticker = createTicker(app, tips), toasts = createToasts(), exch = createExchange(app, tips, (g, n) => top.traded(g, n)), party = createParty(app), ledger = createLedger(app), placing = createPlacing(app, createCursor(app, () => !!(app.screens && app.screens.open)));
  const bottom = h('div.hud-bottom', tray.hero, tray.tray);
  top.el.append(ticker.el);
  const tut = createTutorial(app, { anchors: { ...top.anchors, ...tray.anchors, ...guests.anchors, insp: insp.anchors, card: party.anchors.card, ex: exch.anchors } });
  root.append(top.el, top.menu, guests.boss, placing.el, insp.el, guests.el, bottom, exch.el, party.el, ledger.el, tut.el, tut.hand, toasts.el, tips.el);
  root.classList.add('hud-off');

  const parts = [top, tray, insp, guests, exch, party, ledger, ticker, toasts, placing, tut], framers = parts.filter(p => p.frame);
  let acc = 0, on = false, measureT = 0, size = '', panel = null, hand = false, tape = true, furled = false;
  const guard = (f, ...a) => { try { f(...a); } catch (e) { if (guard.n++ < 8) console.error('hud:', e); } }; guard.n = 0;

  const px = k => parseFloat(getComputedStyle(root).getPropertyValue(k)) || 0;
  let sab = 0, sal = 0, sar = 0;
  function measure() {
    const w = innerWidth, H = innerHeight, sz = w >= 1100 ? 'wide' : w >= 560 ? 'mid' : 'phone';
    if (sz !== size) { size = sz; root.dataset.size = sz; } cls(root, 'squat', H < 640); cls(root, 'short', H < 800);
    hand = size === 'phone' || (size === 'mid' && H <= 520); cls(root, 'hand', hand);      // a phone, either way up
    sab = px('--sab'); sal = px('--sal'); sar = px('--sar'); furl();
    root.style.setProperty('--top', top.el.offsetHeight + 'px'); root.style.setProperty('--bot', bottom.offsetHeight + sab + 'px'); root.style.setProperty('--traybot', tray.tray.offsetHeight + (size === 'phone' ? 8 : 14) + sab + 'px');
    root.style.setProperty('--shelf', (tray.tray.offsetHeight ? tray.tray.offsetHeight + 8 : 4) + sab + 'px');      // where whatever stands on the tray stands
  }
  /** What is put away for the night, or for want of room. */
  function furl() {
    const s = app.s, night = !!s && s.phase === 'night', t = app.ui.tool;
    const away = hand && night && !shelf.out && !(t && t.build); if (away !== furled) { furled = away; cls(root, 'furled', away); measureT = 0; }      // and have the shelf measured again at once
    tape = !(hand && (night || innerHeight < 700)); cls(root, 'no-tape', !tape);
  }
  /** Screen space the HUD keeps to itself at the edges. The view frames the estate inside what is left. */
  function insets() {
    const t = top.el.offsetHeight + 4 + (size !== 'wide' && !guests.boss.hidden ? guests.boss.offsetHeight + 4 : 0), night = !!app.s && app.s.phase === 'night', b = bottom.offsetHeight + sab;
    if (size === 'wide') return { t, b: b + 6, l: 14 + sal, r: 14 + sar };
    if (!hand) return { t, b: b + 28, l: 14 + sal, r: 14 + sar };
    const brief = size === 'phone' && night && shelf.out && innerHeight < 700, lift = (tray.tray.offsetHeight && !brief ? tray.tray.offsetHeight + 8 : 4) + sab;      // on a stubby screen the tray comes up over the lawn, which would otherwise be all but gone
    if (size === 'mid') return { t, b: lift + 6, l: (night ? 84 : 10) + sal, r: (night ? 106 : innerWidth < 760 ? 128 : 92) + sar };      // height is what is short; the sides only say where the middle is
    // Upright, the width is: the near corners of the board are scenery on every map, and may leave the glass by a hair.
    const f = lift + guests.strip.offsetHeight + (night ? tray.hero.offsetHeight + 4 : 0) + 4, side = innerHeight - t - f > innerWidth * 0.95 ? -24 : 4;      // on a stubby screen the board lies crosswise, and its ends are where the roads come in
    return { t, b: f, l: side, r: side };
  }
  let framed = '', now4 = null, goal4 = null;
  function reframe() {
    if (!app.s || !app.view || !app.view.insets) return; const i = insets(), k = JSON.stringify(i); if (k === framed) return;
    const first = !framed; framed = k; goal4 = i; if (first || size === 'wide' || !now4) { now4 = { ...i }; goal4 = null; app.view.insets(i, first || size === 'wide'); }
  }
  /** On small glass the furniture comes and goes, so the camera steps back or forward rather than blinking. Not while something is being looked at: it can wait until that is put down. */
  function glide(dt) {
    if (!goal4 || (app.ui.sel !== null && app.ui.sel !== undefined)) return; let far = 0; const k = 1 - Math.exp(-9 * dt);
    for (const e of ['t', 'r', 'b', 'l']) { now4[e] += (goal4[e] - now4[e]) * k; far = Math.max(far, Math.abs(goal4[e] - now4[e])); }
    if (far < 0.5) { now4 = goal4; goal4 = null; } app.view.insets({ ...now4 });
  }
  let tall = innerHeight > innerWidth;
  addEventListener('resize', () => { measure(); acc = TICK; if (tall !== innerHeight > innerWidth) { tall = !tall; framed = ''; } });      // turned over: frame it afresh

  function refresh() {
    const s = app.s; if (!s) return;
    for (const p of parts) guard(p.update, s);
    guard(exch.sample, s); tips.refresh();
    if (app.ui.panel !== panel) { panel = app.ui.panel; attr(root, 'data-panel', panel); tips.hide(); }
    cls(root, 'has-sel', !insp.el.hidden); cls(root, 'is-night', s.phase === 'night'); cls(root, 'has-boss', !guests.boss.hidden); cls(root, 'has-tool', !!app.ui.tool); cls(root, 'behind', !!(app.screens && app.screens.open)); furl();
    const now = performance.now(); if (now - measureT > 400) { measureT = now; measure(); if (!app.ui.panel) guard(reframe); }
  }
  app.on('frame', dt => {
    const s = app.s;
    if (!s) { if (on) { on = false; root.classList.add('hud-off'); tips.hide(); } return; }
    if (!on) { on = true; root.classList.remove('hud-off'); measure(); acc = TICK; }
    if ((acc += dt) >= TICK) { acc = 0; refresh(); }
    for (const p of framers) if (p !== ticker || tape) guard(p.frame, dt, s);      // a tape nobody can see is not printed
    guard(glide, dt);
  });
  app.on('ui', () => { acc = TICK; const s = app.s; if (s) guard(exch.mark, s); });     // answer the hand at once, on the next frame
  app.on('start', () => { const s = app.s; framed = ''; shelf.out = false; for (const p of parts) if (p.reset) guard(p.reset, s); toasts.clear(); acc = TICK; });
  app.on('event', e => { if (app.s) guard(handle, e, app.s); });

  // 1–0 choose from the tray while planning, or with a tool already in hand. After dark, empty-handed, 1–3 are the clock.
  app.on('digit', n => {
    const s = app.s; if (!s) return;
    const building = s.phase === 'day' || (app.ui.tool && app.ui.tool.build);
    if (!building && n >= 1 && n <= 3) app.setSpeed(n); else tray.digit(n);
  });
  // B turns the tray over. Shift+Tab, or Tab once something here has keyboard focus, walks the controls instead of opening the Exchange.
  addEventListener('keydown', e => {
    if (!app.s || (app.screens && app.screens.open)) return;
    if (e.key === 'Tab' && (e.shiftKey || (root.contains(document.activeElement) && document.activeElement.matches(':focus-visible')))) { e.stopImmediatePropagation(); return; }
    if (e.target.tagName === 'INPUT') { if (e.key === 'Escape') { e.target.blur(); e.stopImmediatePropagation(); } return; }
    // A focused control answers to Space itself, rather than pausing the night.
    if (e.key === ' ' && e.target.tagName === 'BUTTON' && root.contains(e.target) && e.target.matches(':focus-visible')) { e.stopImmediatePropagation(); return; }
    if (e.key.toLowerCase() === 'b' && !e.ctrlKey && !e.metaKey && !e.altKey) { if (root.classList.contains('furled')) shelf.turn(true); else tray.setTab(tray.tab === 'tower' ? 'industry' : 'tower'); acc = TICK; }
  }, true);

  function handle(e, s) {
    ticker.handle(e, s);
    switch (e.e) {
      case 'toast': toasts.toast(e.text, e.tone); break;
      case 'unlock': toasts.toast(`New on the lawn: ${e.keys.map(k => STRUCTS[k].name).join(', ')}.`, 'good', 'ui.star'); break;
      case 'padlock': { const st = s.structs.find(q => q.id === e.id); toasts.toast(`An Agent has padlocked ${st ? 'your ' + STRUCTS[st.key].name : 'something'}.`, 'bad', 'ui.lock'); break; }
      case 'margin': toasts.toast(`Margin call: ${STOCKS[e.sym] ? STOCKS[e.sym].name : 'your shares'} closed out${Number.isFinite(e.cash) ? ', ' + money(e.cash) : ''}.`, 'bad', 'ui.exchange'); break;
      case 'herodown': toasts.toast('Gatsby is down, and has gone to lie on a sofa.', 'bad'); break;
      case 'rewind': toasts.toast('Of course you can, old sport.', 'good', 'abil.repeat'); top.reset(); break;
      case 'dusk': shelf.out = false; if (app.ui.panel === 'party') app.setPanel(null); if (app.ui.tool && app.ui.tool.build) app.setTool(null); break;   // empty hands for the evening
    }
  }

  // A sheet goes back where it came from with a downward flick of its heading.
  flick(insp.el, '.insp-h', () => app.select(null)); for (const p of [exch, party, ledger]) flick(p.el, '.ph', () => app.setPanel(null));

  measure();
  return {
    el: root, toast: toasts.toast, news: ticker.news, tutorial: tut, refresh, tray,
    insets,
  };
}
