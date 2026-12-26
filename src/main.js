// Boot, main loop, keys, and the order in which things are said. Everything else lives in its module.
import { Game } from './sim/game.js';
import { DT } from './sim/state.js';
import { CHAPTER_KEYS } from './data/chapters.js';
import { DIFFICULTY } from './data/goods.js';
import { PERKS } from './data/perks.js';
import { STRUCTS } from './data/structures.js';
import { ABILITIES } from './data/abilities.js';
import { PROLOGUE, CHAPTER_STORY, EPILOGUE } from './data/story.js';
import { createInput } from './input.js';
import { createView } from './render/view.js';
import { createHUD } from './ui/hud.js';
import { createScreens } from './ui/screens.js';
import { createAudio } from './audio/audio.js';
import { createPacer, createPlatform } from './platform.js';

const KEY = 'old-money-profile-v1';
const FRESH = () => ({ v: 1, difficulty: 'normal', chapters: {}, pages: 0, perks: [], settings: { music: 0.6, sfx: 0.8, quality: 'auto', shake: true, battery: false }, tutorial: true, prologue: false, save: null });

/** A profile we can rely on, whatever an older version, a full disk or a curious player left behind. Null if there is nothing to save. */
function tidy(p) {
  if (!p || typeof p !== 'object' || p.v !== 1) return null;
  const f = FRESH(), o = { ...f, ...p }, rec = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), whole = (v, hi) => Math.max(0, Math.min(hi, Math.trunc(Number(v)) || 0)), part = (v, d) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d);
  o.settings = { ...f.settings, ...rec(p.settings) };
  for (const k of ['music', 'sfx']) o.settings[k] = part(o.settings[k], f.settings[k]);
  if (!Object.hasOwn(DIFFICULTY, o.difficulty)) o.difficulty = f.difficulty;
  o.chapters = {};
  for (const k of CHAPTER_KEYS) if (rec(p.chapters)[k]) { const c = rec(p.chapters[k]); o.chapters[k] = { won: !!c.won, stars: whole(c.stars, 3), best: whole(c.best, 9999) }; }
  o.pages = whole(p.pages, 999);
  o.perks = Array.isArray(p.perks) ? [...new Set(p.perks)].filter(k => Object.hasOwn(PERKS, k)) : [];
  if (!['auto', 'low', 'medium', 'high'].includes(o.settings.quality)) o.settings.quality = 'auto';
  o.settings.battery = o.settings.battery === true;
  if (o.save) { try { new Game({ load: o.save }); } catch { o.save = null; } } else o.save = null;   // an evening that cannot be continued is not offered
  if (o.nick !== undefined) o.nick = { ...rec(o.nick) };
  return o;
}
function loadProfile() {
  let p = null;
  try { p = tidy(JSON.parse(localStorage.getItem(KEY))); } catch { /* private browsing, or a smudged page: play on without a memory */ }
  return p || tidy(globalThis.claude?.hot?.data?.profile) || FRESH();
}

const handlers = {};
const app = {
  game: null, view: null, audio: null, hud: null, screens: null,
  get s() { return this.game && this.game.s; },
  profile: loadProfile(),
  ui: { tool: null, sel: null, hover: null, panel: null, speed: 1 },
  on(n, f) { (handlers[n] = handlers[n] || []).push(f); return () => { handlers[n] = handlers[n].filter(x => x !== f); }; },
  emit(n, d) { for (const f of handlers[n] || []) { try { f(d); } catch (e) { report(e); } } },
  saveProfile() {
    try { localStorage.setItem(KEY, JSON.stringify(app.profile)); forgetful = false; return; } catch { /* no room, or no permission */ }
    try { localStorage.setItem(KEY, JSON.stringify({ ...app.profile, save: null })); } catch { /* not even the stars */ }   // the stars matter more than the evening
    if (forgetful === false) forgetful = true;
  },

  do(a) {
    if (!app.game) return { ok: false };
    if (a.type === 'night' && dawning === app.game) { daybreak(); return { ok: false }; }   // too eager: the paper has not been read, and there may be a caller
    const r = app.game.act(a);
    if (!r.ok && r.why) { toast(r.why, 'bad'); app.buzz('refuse'); }
    if (r.ok) {
      if (a.type !== 'hero' && a.type !== 'thumb') saveSoon();
      if (a.type === 'sell' || a.type === 'retry') reseat();
      if (a.type === 'retry') { app.setTool(null); app.audio.mood('day'); }
    }
    app.emit('ui');
    return r;
  },
  setTool(t) { app.ui.tool = t; if (t) app.ui.sel = null; app.view.select(app.ui.sel); app.hand.refresh(); app.emit('ui'); },
  select(id) { app.ui.sel = id; app.ui.tool = null; app.view.select(id); app.hand.refresh(); app.emit('ui'); },
  setPanel(p) { app.ui.panel = app.ui.panel === p ? null : p; app.emit('ui'); },
  setSpeed(n) { app.ui.speed = n; app.emit('ui'); },

  startChapter(key, { endless = false } = {}) {
    enter(new Game({ chapter: key, difficulty: app.profile.difficulty, seed: (Math.random() * 1e9) | 0, perks: app.profile.perks, endless }));
    app.audio.mood('day'); opening(); autosave();
  },
  loadSave() {
    if (!app.profile.save) return false;
    let game;
    try { game = new Game({ load: app.profile.save }); } catch (e) { report(e); app.profile.save = null; app.saveProfile(); app.screens.title(); return false; }
    enter(game);
    const s = app.s; nightMusic();
    if (s.phase === 'night') { app.setSpeed(0); toast('Everybody is where you left them. The clock is stopped until you start it.'); }
    else if (s.phase === 'lost') defeat();
    else if (s.phase === 'day' && s.night === 1 && !s.flags.begun) opening();
    else daybreak();
    return true;
  },
  quitToTitle() {
    if (app.game) {
      const g = app.game;
      // Giving up is not forgetting: the evening is kept as it was before dusk. A season concluded has nothing left to continue.
      if (g.s.phase === 'won' || (g.s.phase === 'lost' && !g.act({ type: 'retry' }).ok)) { app.profile.save = null; app.saveProfile(); } else autosave();
    }
    app.game = null; dawning = null; app.ui = { tool: null, sel: null, hover: null, panel: null, speed: 1 };
    app.view.ghost(null); app.view.select(null); app.view.title(); app.audio.mood('title');
    document.body.classList.remove('playing');
    app.emit('ui'); app.emit('screen', 'title'); app.screens.title();
  },
};
globalThis.app = app;   // handy for the curious, and for the playtester

let forgetful = false;   // true once the browser has refused to keep something; 'said' once the player has been told
let dawning = null;      // the game whose night has just ended and whose paper is not out yet
let saving = 0;
const toast = (text, tone = 'info') => app.emit('event', { e: 'toast', text, tone });
let reported = 0;
function report(e) { if (reported++ < 20) console.error(e); }
function autosave() { if (!app.game) return; try { app.profile.save = app.game.save(); app.saveProfile(); } catch (e) { report(e); } }
/** For the steady trickle of small decisions: write them down together, a moment later. */
function saveSoon() { if (!saving) saving = setTimeout(() => { saving = 0; autosave(); }, 1200); }
/** The state may have been swapped for an older one. Let go of anything that is no longer there. */
function reseat() { if (app.ui.sel !== null && !app.s.structs.some(q => q.id === app.ui.sel)) app.select(null); }
function nightMusic() { const s = app.s; app.audio.mood(s.phase !== 'night' ? 'day' : s.enemies.some(e => e.boss) ? 'boss' : 'night'); }
/** In a moment, unless the player has left by then; and never while he is in another room. */
function soon(ms, f) { const g = app.game, go = () => { if (app.game !== g) return; if (app.screens.open) setTimeout(go, 200); else f(); }; setTimeout(go, ms); }

function enter(game) {
  app.game = game; acc = 0; dawning = null;
  app.ui = { tool: null, sel: null, hover: null, panel: null, speed: 1 };
  app.screens.close(); app.view.load(app.s);
  document.body.classList.add('playing');
  app.emit('start'); app.emit('ui'); app.emit('screen', 'play');
}

// ───────────────────────── The order of the day ─────────────────────────
// How far the day has got is written in s.flags, so that a reload picks the conversation up again instead of skipping it:
//   begun: the chapter's opening has been heard   paper: the last night whose Gazette was read   told: the last night Nick spoke about
//   award: {stars, pages} once a win has been credited   outro: what became of them has been read
/** The playbill, and whatever has to be said before the first evening. */
function opening() {
  const s = app.s, first = s.chapter === 'westegg' && !app.profile.prologue && !s.endless, lines = s.endless ? [] : [...(first ? PROLOGUE : []), ...CHAPTER_STORY[s.chapter].intro];
  const begun = () => { if (!app.s) return; app.s.flags.begun = true; if (first) app.profile.prologue = true; autosave(); morning(); };
  app.screens.chapterCard(s.chapter, () => (lines.length ? app.screens.dialogue(lines, begun) : begun()));
}
/** The paper, if it has not been read; then the ending or the caller. */
function daybreak() {
  dawning = null;
  const s = app.s, book = s.books[s.books.length - 1], next = () => (app.s.phase === 'won' ? victory() : morning());
  if (!book || s.flags.paper === book.night) { next(); return; }
  app.screens.gazette(book, s, () => { if (!app.s) return; app.s.flags.paper = book.night; autosave(); next(); });
}
/** Between waking and the evening: an event to decide, then whatever Nick has to say about tonight. */
function morning() {
  const s = app.s; if (!s) return;
  const done = () => { app.screens.close(); if (forgetful === true) { forgetful = 'said'; toast('This browser declines to keep your place. When you close the page, the summer goes with it.', 'bad'); } };
  const talk = () => {
    const lines = !s.endless && CHAPTER_STORY[s.chapter].nights[s.night];
    if (lines && s.flags.told !== s.night) app.screens.dialogue(lines, () => { s.flags.told = s.night; autosave(); done(); }); else done();
  };
  if (s.event) app.screens.choice(s.event, talk); else talk();
}
/** Stars and Pages for a chapter won: entered in the profile once, at the moment of winning, not when the curtain call is over. */
function credit() {
  const s = app.s, key = s.chapter, lost = 1 - s.dream / s.dreamMax;
  if (s.flags.award) return s.flags.award;
  const stars = lost <= 0.2 ? 3 : lost <= 0.5 ? 2 : 1, c = record(key), pages = Math.max(0, stars - c.stars);
  c.won = true; c.stars = Math.max(c.stars, stars); app.profile.pages += pages;
  return (s.flags.award = { stars, pages });
}
const record = key => (app.profile.chapters[key] = app.profile.chapters[key] || { won: false, stars: 0, best: 0 });
/** Endless: the furthest night reached counts from the moment it is reached. */
function mark() { const s = app.s; if (s.endless) { const c = record(s.chapter); c.best = Math.max(c.best || 0, s.night); } }
function victory() {
  const s = app.s, key = s.chapter, { stars, pages } = credit(); autosave();
  app.audio.mood('victory');
  const next = CHAPTER_KEYS[CHAPTER_KEYS.indexOf(key) + 1] || null, card = () => { if (!app.s) return; app.s.flags.outro = true; autosave(); app.screens.victory({ chapter: key, stars, pages, next, s: app.s }); };
  if (s.flags.outro) card(); else app.screens.dialogue([...CHAPTER_STORY[key].outro, ...(next ? [] : EPILOGUE)], card);
}
function defeat() {
  mark(); autosave();
  app.audio.mood('defeat'); app.setTool(null);
  app.screens.defeat({ s: app.s, retry: () => { if (!app.do({ type: 'retry' }).ok) return; app.screens.close(); app.view.load(app.s); app.emit('start'); app.emit('ui'); } });
}

let fell = -1e9;   // when a guest of honour last went down, by the clock on the wall
function onEvent(e) {
  if (e.e === 'death' && e.boss) fell = performance.now();
  app.view.handle(e); app.audio.handle(e); app.emit('event', e);
  if (e.e === 'dusk') { app.audio.mood('night'); autosave(); if (app.ui.speed === 0) app.setSpeed(lastSpeed || 1); }
  if (e.e === 'boss') app.audio.mood('boss');
  if (e.e === 'rewind') { reseat(); nightMusic(); }
  if (e.e === 'dawn') {
    app.audio.mood('day'); app.setTool(null);
    if (app.s.phase === 'won') credit(); else mark();
    autosave(); dawning = app.game;
    soon(Math.max(1400, fell + 3800 - performance.now()), () => { if (dawning === app.game) daybreak(); });      // if he was the last to leave, let him finish leaving
  }
  if (e.e === 'lost') { mark(); autosave(); soon(1600, () => { if (app.s.phase === 'lost') defeat(); }); }
}

// ───────────────────────── Keys, and stray clicks. The pointer is in input.js ─────────────────────────
const canvas = document.getElementById('stage');
const playing = () => app.game && !app.screens.open;
app.hand = createInput(app, canvas);   // what the player is holding over the lawn, and how

// A second click, or a key still held down, belongs to the screen it was meant for and not to whatever has just replaced it.
// Without this, folding the paper with a double click also answers the caller behind it.
let clicked = null, tapped = null;
addEventListener('click', e => {
  const at = (e.target.closest && e.target.closest('.sc')) || null, stray = (e.detail > 1 && at && clicked && at !== clicked) || hasty(e, at);
  if (stray) { e.stopPropagation(); e.preventDefault(); } else clicked = at;
}, true);
/** The same for a thumb, which drums: on a phone whatever comes next comes up in the same place, and it is usually a button that cannot be taken back. */
function hasty(e, page) {
  if (!e.detail || !app.hand.touch) return false;
  const b = e.target.closest('button') || e.target, q = tapped, now = e.timeStamp;      // when it was meant, not when we got round to it
  if (page && page.born && now - page.born < 400) return true;                    // it came up under the finger
  // Unless what he tapped before is still where it was: then the one beside it was meant. And a hand that goes on for more than a second means it too.
  const there = () => { const n = document.elementFromPoint(q.x, q.y); return !!n && (n.closest('button') || n) === q.b; };
  if (q && b !== q.b && b.tagName === 'BUTTON' && now - q.t < (b.classList.contains('night-btn') ? 900 : 420) && now - q.from < 1200 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 40 && !there()) { q.t = now; return true; }
  tapped = { b, t: now, from: now, x: e.clientX, y: e.clientY }; return false;
}
addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ') && app.screens && app.screens.open) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

// A control that was clicked gives the keyboard back to the lawn; otherwise Space presses it again instead of stopping the clock, and Tab walks the buttons.
document.getElementById('hud').addEventListener('click', e => { if (e.detail) setTimeout(() => { const a = document.activeElement; if (a && a.tagName === 'BUTTON' && document.getElementById('hud').contains(a)) a.blur(); }); }, true);

let lastSpeed = 1;
const held = new Set();
addEventListener('keyup', e => held.delete(e.key));
addEventListener('blur', () => held.clear());
addEventListener('keydown', e => {
  app.audio.unlock();
  if (!playing() || e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (k.startsWith('arrow')) { held.add(e.key); e.preventDefault(); return; }
  if (e.repeat) { if (k === ' ' || k === 'tab') e.preventDefault(); return; }
  const ab = Object.keys(ABILITIES).find(a => ABILITIES[a].key.toLowerCase() === k);
  if (ab) { app.cast(ab); return; }
  if (k === ' ') { if (/button/i.test(e.target.tagName)) e.target.blur(); e.preventDefault(); app.togglePause(); }
  else if (k === 'escape') { const menu = document.querySelector('.tb-menu[aria-expanded="true"]'); if (menu) menu.click(); else if (app.ui.tool) app.setTool(null); else if (app.ui.panel) app.setPanel(null); else if (app.ui.sel !== null) app.select(null); else app.screens.settings(); }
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
const pacer = createPacer(), parlour = document.getElementById('screens');
const premises = createPlatform({ settled: () => app.view && app.view.resize(), touched: pacer.nudge });
/**
 * How often to draw, in frames a second; 0 is as often as the screen will have it, which is what a desk gets.
 * In the hand: 60 while there is anything to follow, 30 while there is not, and hardly at all behind a page that covers the lawn.
 */
function pace() {
  const v = app.view, held = premises.hand.held, save = app.profile.settings.battery; if (v.curtain || !(held || save)) return 0;
  const page = parlour.lastElementChild, c = page && page.classList, top = save ? 30 : 60;
  if (c && !v.fresh && (c.contains('sc-card') || c.contains('sc-scrim'))) return c.contains('sc-end') || c.contains('sc-event') ? 20 : 12;
  if (v.restless) return top;
  if (c) return 30;                                                          // the title's film, or a conversation with the lawn behind it
  return performance.now() - premises.hand.at < 1500 || (app.s && app.s.phase === 'night' && app.ui.speed) ? top : 30;
}
let thrift = app.profile.settings.battery;
/** Settings that somebody else has to be told about. Safe to call at any time; the loop notices the battery by itself. */
app.applySettings = () => { const st = app.profile.settings; thrift = st.battery; app.audio.setMusic(st.music); app.audio.setSfx(st.sfx); app.view.quality(st.quality); };

let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const fps = pace(); if (!pacer.beat(now, fps)) return;
  if (thrift !== app.profile.settings.battery) app.applySettings();
  const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  try {
    let run = 0;
    if (app.game && !app.screens.open && !app.view.lost) {
      const sp = app.s.phase === 'day' ? 1 : app.ui.speed;
      acc += dt * sp;
      const cap = now + 40;   // never let a slow machine spiral
      while (acc >= DT) { app.game.step(); acc -= DT; run++; if (performance.now() > cap) { acc = 0; break; } }
    }
    if (app.game) { const ev = app.game.events.splice(0); for (const e of ev) { try { onEvent(e); } catch (x) { report(x); } } }
    if (held.size) { const v = 700 * dt; app.view.cam.pan((held.has('ArrowLeft') ? v : 0) - (held.has('ArrowRight') ? v : 0), (held.has('ArrowUp') ? v : 0) - (held.has('ArrowDown') ? v : 0)); }
    app.view.frame(app.game && (app.screens.open || (app.s.phase === 'night' && !app.ui.speed)) ? dt * 0.0001 : dt, app.game ? acc / DT : 0, dt, fps ? 1000 / fps : undefined);
    premises.awake(!!(app.game && app.s.phase === 'night' && app.ui.speed && !app.screens.open));
    app.audio.update(dt, app.s);
    app.emit('frame', dt);
  } catch (e) { report(e); }
}

/** The page has been put in a pocket. It may never be told anything else, so whatever matters is done now. */
function pocketed() { if (!app.game) return; autosave(); if (app.s.phase === 'night' && app.ui.speed) app.togglePause(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) pocketed(); else pacer.nudge(); });
addEventListener('pagehide', pocketed); document.addEventListener('freeze', pocketed);

// The stage can be taken away for good (a telephone short of memory). The evening has been kept, if the browser would have it; offer the way back to it.
let dark = 0;
canvas.addEventListener('webglcontextlost', () => { clearTimeout(dark); pocketed(); const ask = () => { if (!app.view || !app.view.lost) return; if (document.hidden) { dark = setTimeout(ask, 1000); return; } notice('The lamps have gone out', 'Something else on this machine wanted the current. ' + (!app.game ? 'Nothing has been lost by it.' : forgetful ? 'This browser would not keep the evening, and relighting them will lose it. Wait a little first: they may come back by themselves.' : 'The evening has been kept.'), ['Relight them', () => location.reload()]); }; dark = setTimeout(ask, 4000); });
canvas.addEventListener('webglcontextrestored', () => { clearTimeout(dark); if (relit) { relit.remove(); relit = null; } });
let relit = null;
/** The page itself speaking, when nothing else can: before the lamps are lit, or after they have failed. */
function notice(title, text, act) {
  const b = document.getElementById('boot') || Object.assign(document.createElement('div'), { id: 'boot' }); b.className = ''; b.replaceChildren();
  const p = (t, c) => { const n = document.createElement('p'); n.textContent = t; if (c) n.className = c; b.append(n); }; p(title, 'display'); p(text);
  if (act) { const k = Object.assign(document.createElement('button'), { className: 'go', textContent: act[0], onclick: act[1] }); b.append(k); relit = b; }
  document.body.append(b);
}
/** Say what is being done, and let it be read before doing it. */
const saying = t => { const p = document.querySelector('#boot p:last-of-type'); if (p) p.textContent = t; return new Promise(r => { requestAnimationFrame(() => setTimeout(r)); setTimeout(r, 120); }); };

async function boot() {
  app.audio = createAudio(app);
  app.audio.setMusic(app.profile.settings.music); app.audio.setSfx(app.profile.settings.sfx);
  await saying('Hanging the moon…');
  app.view = createView(canvas, app);
  app.view.quality(app.profile.settings.quality);
  await saying('Letting in the band…');
  app.hud = createHUD(document.getElementById('hud'), app);
  app.screens = createScreens(document.getElementById('screens'), app);
  globalThis.claude?.hot?.snapshot?.(() => ({ profile: app.profile }));
  try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); } catch { /* fallbacks will do */ }
  app.quitToTitle();
  requestAnimationFrame(frame);
  document.getElementById('boot').classList.add('gone');
  setTimeout(() => document.getElementById('boot').remove(), 900);
}
boot().catch(e => {
  console.error(e);
  notice('The lamps won’t light', 'This entertainment needs WebGL. Try another browser, or switch on hardware acceleration.');
});
