// Boot, main loop, input, and the order in which things are said. Everything else lives in its module.
import { Game } from './sim/game.js';
import { DT } from './sim/state.js';
import { CHAPTERS, CHAPTER_KEYS } from './data/chapters.js';
import { STRUCTS } from './data/structures.js';
import { ABILITIES } from './data/abilities.js';
import { PROLOGUE, CHAPTER_STORY, EPILOGUE } from './data/story.js';
import { canBuild } from './sim/build.js';
import { createView } from './render/view.js';
import { createHUD } from './ui/hud.js';
import { createScreens } from './ui/screens.js';
import { createAudio } from './audio/audio.js';

const KEY = 'old-money-profile-v1';
const FRESH = () => ({ v: 1, difficulty: 'normal', chapters: {}, pages: 0, perks: [], settings: { music: 0.6, sfx: 0.8, quality: 'auto', shake: true }, tutorial: true, prologue: false, save: null });

function loadProfile() {
  const hot = globalThis.claude?.hot?.data?.profile;
  try {
    const p = JSON.parse(localStorage.getItem(KEY)) || hot;
    if (p && p.v === 1) { const f = FRESH(); return { ...f, ...p, settings: { ...f.settings, ...p.settings } }; }
  } catch { /* private browsing: play on without a memory */ }
  return hot && hot.v === 1 ? { ...FRESH(), ...hot } : FRESH();
}

const handlers = {};
const app = {
  game: null, view: null, audio: null, hud: null, screens: null,
  get s() { return this.game && this.game.s; },
  profile: loadProfile(),
  ui: { tool: null, sel: null, hover: null, panel: null, speed: 1 },
  on(n, f) { (handlers[n] = handlers[n] || []).push(f); return () => { handlers[n] = handlers[n].filter(x => x !== f); }; },
  emit(n, d) { for (const f of handlers[n] || []) { try { f(d); } catch (e) { report(e); } } },
  saveProfile() { try { localStorage.setItem(KEY, JSON.stringify(app.profile)); } catch { /* fine */ } },

  do(a) {
    if (!app.game) return { ok: false };
    const r = app.game.act(a);
    if (!r.ok && r.why) toast(r.why, 'bad');
    if (r.ok) {
      if (a.type === 'build' || a.type === 'sell' || a.type === 'choice') autosave();
      if (a.type === 'sell' && app.ui.sel === a.id) app.select(null);
    }
    app.emit('ui');
    return r;
  },
  setTool(t) { app.ui.tool = t; if (t) app.ui.sel = null; app.view.select(app.ui.sel); refreshGhost(); app.emit('ui'); },
  select(id) { app.ui.sel = id; app.ui.tool = null; app.view.select(id); refreshGhost(); app.emit('ui'); },
  setPanel(p) { app.ui.panel = app.ui.panel === p ? null : p; app.emit('ui'); },
  setSpeed(n) { app.ui.speed = n; app.emit('ui'); },

  startChapter(key, { endless = false } = {}) {
    enter(new Game({ chapter: key, difficulty: app.profile.difficulty, seed: (Math.random() * 1e9) | 0, perks: app.profile.perks, endless }));
    const lines = [];
    if (key === 'westegg' && !app.profile.prologue && !endless) { lines.push(...PROLOGUE); app.profile.prologue = true; app.saveProfile(); }
    if (!endless) lines.push(...CHAPTER_STORY[key].intro);
    app.audio.mood('day');
    app.screens.chapterCard(key, () => (lines.length ? app.screens.dialogue(lines, morning) : morning()));
    autosave();
  },
  loadSave() {
    if (!app.profile.save) return false;
    try { enter(new Game({ load: app.profile.save })); } catch (e) { report(e); app.profile.save = null; app.saveProfile(); return false; }
    app.audio.mood(app.s.phase === 'night' ? 'night' : 'day');
    if (app.s.phase === 'night') app.setSpeed(0);
    if (app.s.phase === 'lost') defeat(); else if (app.s.phase === 'won') victory(); else if (app.s.event) morning();
    return true;
  },
  quitToTitle() {
    if (app.game && (app.s.phase === 'day' || app.s.phase === 'night')) autosave();
    app.game = null; app.ui = { tool: null, sel: null, hover: null, panel: null, speed: 1 };
    app.view.ghost(null); app.view.select(null); app.view.title(); app.audio.mood('title');
    document.body.classList.remove('playing');
    app.emit('ui'); app.emit('screen', 'title'); app.screens.title();
  },
};
globalThis.app = app;   // handy for the curious, and for the playtester

const toast = (text, tone = 'info') => app.emit('event', { e: 'toast', text, tone });
let reported = 0;
function report(e) { if (reported++ < 20) console.error(e); }
function autosave() { if (!app.game) return; try { app.profile.save = app.game.save(); app.saveProfile(); } catch (e) { report(e); } }

function enter(game) {
  app.game = game; acc = 0;
  app.ui = { tool: null, sel: null, hover: null, panel: null, speed: 1 };
  app.screens.close(); app.view.load(app.s);
  document.body.classList.add('playing');
  app.emit('start'); app.emit('ui'); app.emit('screen', 'play');
}

// ───────────────────────── The order of the day ─────────────────────────
/** Between waking and the evening: an event to decide, then whatever Nick has to say about tonight. */
function morning() {
  const s = app.s; if (!s) return;
  const talk = () => {
    const lines = !s.endless && CHAPTER_STORY[s.chapter].nights[s.night];
    if (lines && !app.game.told) { app.game.told = s.night; app.screens.dialogue(lines, () => app.screens.close()); } else app.screens.close();
  };
  if (s.event) app.screens.choice(s.event, talk); else talk();
}
function victory() {
  const s = app.s, key = s.chapter, lost = 1 - s.dream / s.dreamMax;
  const stars = lost <= 0.2 ? 3 : lost <= 0.5 ? 2 : 1;
  const c = (app.profile.chapters[key] = app.profile.chapters[key] || { won: false, stars: 0, best: 0 });
  const pages = Math.max(0, stars - c.stars);
  c.won = true; c.stars = Math.max(c.stars, stars);
  app.profile.pages += pages; app.profile.save = null; app.saveProfile();
  app.audio.mood('victory');
  const next = CHAPTER_KEYS[CHAPTER_KEYS.indexOf(key) + 1] || null;
  const lines = [...CHAPTER_STORY[key].outro, ...(next ? [] : EPILOGUE)];
  app.screens.dialogue(lines, () => app.screens.victory({ chapter: key, stars, pages, next, s: app.s }));
}
function defeat() {
  const s = app.s;
  if (s.endless) { const c = (app.profile.chapters[s.chapter] = app.profile.chapters[s.chapter] || { won: false, stars: 0, best: 0 }); c.best = Math.max(c.best || 0, s.night); app.saveProfile(); }
  app.audio.mood('defeat'); app.setTool(null);
  app.screens.defeat({ s, retry: () => { app.game.act({ type: 'retry' }); app.game.told = app.s.night; app.screens.close(); app.view.load(app.s); app.audio.mood('day'); app.emit('start'); app.emit('ui'); } });
}

function onEvent(e) {
  app.view.handle(e); app.audio.handle(e); app.emit('event', e);
  if (e.e === 'dusk') { app.audio.mood('night'); autosave(); if (app.ui.speed === 0) app.setSpeed(1); }
  if (e.e === 'boss') app.audio.mood('boss');
  if (e.e === 'dawn') {
    app.game.told = null; app.audio.mood('day'); if (app.s.phase !== 'won') autosave();
    const s = app.s; app.setTool(null);
    const g = app.game;
    setTimeout(() => { if (app.game === g) app.screens.gazette(e.book, s, () => (app.s.phase === 'won' ? victory() : morning())); }, 1400);
  }
  if (e.e === 'lost') setTimeout(() => { if (app.game && app.s.phase === 'lost') defeat(); }, 1600);
}

// ───────────────────────── Pointer and keys ─────────────────────────
const canvas = document.getElementById('stage');
const pts = new Map(); let drag = null, pinch = null;
function toolTile(p) {
  const t = app.ui.tool; if (!p || !t || !t.build) return null;
  const n = STRUCTS[t.build].size, o = (n - 1) / 2;
  return { x: Math.round(p.x - o), y: Math.round(p.y - o) };
}
function refreshGhost() {
  const v = app.view, t = app.ui.tool, h = app.ui.hover; if (!v) return;
  if (app.s && t && t.build && h) { const q = toolTile(h); v.ghost({ key: t.build, x: q.x, y: q.y, ok: canBuild(app.s, app.game.map, t.build, q.x, q.y).ok }); }
  else if (t && t.build && app.s) v.ghost({ key: t.build, x: null, y: null, ok: false });
  else v.ghost(null);
  if (app.s && t && t.ability && h) v.aim({ x: h.x, y: h.y, r: ABILITIES[t.ability].radius, color: 0x3dffa2 }); else v.aim(null);
}
const playing = () => app.game && !app.screens.open;
function click(e) {
  const p = app.view.pick(e.clientX, e.clientY); if (!p) return;
  const t = app.ui.tool, touch = e.pointerType !== 'mouse';
  if (t && t.build) {
    const q = toolTile(p), was = app.ui.hover && toolTile(app.ui.hover);
    if (touch && !(was && was.x === q.x && was.y === q.y && app.ui.armed)) { app.ui.hover = p; app.ui.armed = true; refreshGhost(); return; }   // first tap aims, second builds
    app.ui.armed = false;
    const r = app.do({ type: 'build', key: t.build, x: q.x, y: q.y });
    if (r.ok && !e.shiftKey && !touch && !canAfford(t.build)) app.setTool(null);
    refreshGhost(); return;
  }
  if (t && t.ability) { const r = app.do({ type: 'ability', key: t.ability, x: p.x, y: p.y }); if (r.ok) app.setTool(null); return; }
  if (p.struct !== null && p.struct !== undefined && p.struct !== 0) { app.select(p.struct === app.ui.sel ? null : p.struct); app.audio.ui('select'); return; }
  if (app.ui.sel !== null) { app.select(null); return; }
  if (touch) app.do({ type: 'hero', x: p.x, y: p.y });
}
const canAfford = key => { const s = app.s; return STRUCTS[key].lv[0].cost.cash <= s.cash; };

canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  app.audio.unlock(); if (!playing()) return;
  try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ }
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; drag = null; }
  else drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, button: e.button };
});
canvas.addEventListener('pointermove', e => {
  if (!playing()) return;
  const q = pts.get(e.pointerId); if (q) { q.x = e.clientX; q.y = e.clientY; }
  if (pinch && pts.size === 2) {
    const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    app.view.cam.zoom(d / pinch.d); app.view.cam.pan(x - pinch.x, y - pinch.y); pinch = { d, x, y }; return;
  }
  if (drag) {
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > (e.pointerType === 'mouse' ? 5 : 10)) drag.moved = true;
    if (drag.moved) { if (drag.button === 1 || (e.shiftKey && !app.ui.tool)) app.view.cam.rotate((e.clientX - drag.lx) * 0.005); else app.view.cam.pan(e.clientX - drag.lx, e.clientY - drag.ly); }
    drag.lx = e.clientX; drag.ly = e.clientY;
  }
  if (e.pointerType === 'mouse') { app.ui.hover = app.view.pick(e.clientX, e.clientY); refreshGhost(); }
});
function up(e) {
  pts.delete(e.pointerId);
  if (pinch) { if (pts.size < 2) pinch = null; drag = null; return; }
  const d = drag; drag = null;
  if (!d || d.moved || !playing() || e.type === 'pointercancel') return;
  if (d.button === 2) {
    if (app.ui.tool) app.setTool(null);
    else { const p = app.view.pick(e.clientX, e.clientY); if (p) app.do({ type: 'hero', x: p.x, y: p.y }); }
  } else if (d.button === 0) click(e);
}
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !drag) { app.ui.hover = null; refreshGhost(); } });
canvas.addEventListener('wheel', e => { e.preventDefault(); if (playing()) app.view.cam.zoom(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });

let lastSpeed = 1;
const held = new Set();
addEventListener('keyup', e => held.delete(e.key));
addEventListener('blur', () => held.clear());
addEventListener('keydown', e => {
  app.audio.unlock();
  if (!playing() || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (k.startsWith('arrow')) { held.add(e.key); e.preventDefault(); return; }
  if (e.repeat) return;
  const ab = Object.keys(ABILITIES).find(a => ABILITIES[a].key.toLowerCase() === k);
  if (ab) { app.cast(ab); return; }
  if (k === ' ') { if (/button/i.test(e.target.tagName)) e.target.blur(); e.preventDefault(); app.togglePause(); }
  else if (k === 'escape') { if (app.ui.tool) app.setTool(null); else if (app.ui.panel) app.setPanel(null); else if (app.ui.sel !== null) app.select(null); else app.screens.settings(); }
  else if (k === 'tab') { e.preventDefault(); app.setPanel('exchange'); }
  else if (k === 'p') app.setPanel('party');
  else if (k === '+' || k === '=') app.setSpeed(Math.min(3, app.ui.speed + 1));
  else if (k === '-') app.setSpeed(Math.max(1, app.ui.speed - 1));
  else if (k === 'n' && app.s.phase === 'day') app.do({ type: 'night' });
  else if (k === 'u' && app.ui.sel !== null) { const st = app.s.structs.find(x => x.id === app.ui.sel); if (st && !(st.lvl === 2 && STRUCTS[st.key].branch)) app.do({ type: 'upgrade', id: st.id }); }
  else if (k === 'x' && app.ui.sel !== null) app.do({ type: 'sell', id: app.ui.sel });
  else if (/^[0-9]$/.test(k)) app.emit('digit', +k);
});
app.togglePause = () => { if (app.ui.speed) { lastSpeed = app.ui.speed; app.setSpeed(0); } else app.setSpeed(lastSpeed || 1); };
app.cast = key => { if (ABILITIES[key].target === 'none') return app.do({ type: 'ability', key }); app.setTool(app.ui.tool && app.ui.tool.ability === key ? null : { ability: key }); };

// ───────────────────────── The loop ─────────────────────────
let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  try {
    let run = 0;
    if (app.game && !app.screens.open) {
      const sp = app.s.phase === 'day' ? 1 : app.ui.speed;
      acc += dt * sp;
      const cap = now + 40;   // never let a slow machine spiral
      while (acc >= DT) { app.game.step(); acc -= DT; run++; if (performance.now() > cap) { acc = 0; break; } }
    }
    if (app.game) { const ev = app.game.events.splice(0); for (const e of ev) { try { onEvent(e); } catch (x) { report(x); } } }
    if (held.size) { const v = 700 * dt; app.view.cam.pan((held.has('ArrowLeft') ? v : 0) - (held.has('ArrowRight') ? v : 0), (held.has('ArrowUp') ? v : 0) - (held.has('ArrowDown') ? v : 0)); }
    app.view.frame(app.game && (app.screens.open || (app.s.phase === 'night' && !app.ui.speed)) ? dt * 0.0001 : dt, app.game ? acc / DT : 0, dt);
    app.audio.update(dt, app.s);
    app.emit('frame', dt);
  } catch (e) { report(e); }
}

addEventListener('resize', () => app.view && app.view.resize());
document.addEventListener('visibilitychange', () => { if (document.hidden && app.game && app.s.phase === 'night') { autosave(); if (app.ui.speed) app.togglePause(); } });

async function boot() {
  app.audio = createAudio(app);
  app.audio.setMusic(app.profile.settings.music); app.audio.setSfx(app.profile.settings.sfx);
  app.view = createView(canvas, app);
  app.view.quality(app.profile.settings.quality);
  app.hud = createHUD(document.getElementById('hud'), app);
  app.screens = createScreens(document.getElementById('screens'), app);
  globalThis.claude?.hot?.snapshot?.(() => ({ profile: app.profile }));
  try { await document.fonts.ready; } catch { /* fallbacks will do */ }
  app.quitToTitle();
  requestAnimationFrame(frame);
  document.getElementById('boot').classList.add('gone');
  setTimeout(() => document.getElementById('boot').remove(), 900);
}
boot().catch(e => {
  console.error(e);
  const b = document.getElementById('boot');
  b.innerHTML = '<p class="display">The lamps won’t light</p><p>This entertainment needs WebGL. Try another browser, or switch on hardware acceleration.</p>';
});
