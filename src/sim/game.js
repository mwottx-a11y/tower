// One playthrough of one chapter: the clock, the calendar, the past, and the only door through which the player touches the state.
import { DT, createState, perk } from './state.js';
import { getMap } from './map.js';
import { CHAPTERS } from '../data/chapters.js';
import { PARTIES, GOODS, DIFFICULTY } from '../data/goods.js';
import { STRUCTS } from '../data/structures.js';
import { ENEMIES } from '../data/enemies.js';
import { EVENTS } from '../data/dayevents.js';
import { ABILITIES, HERO } from '../data/abilities.js';
import { beginNight, stepCombat, nightOver, useAbility, stepHero, heroHome } from './combat.js';
import * as eco from './economy.js';
import { build, upgrade, sell } from './build.js';

export { DT };
const clone = o => structuredClone(o);
const no = why => ({ ok: false, why });
const int = v => Math.trunc(Number(v)) || 0;
const MODES = ['first', 'last', 'strong', 'near'];

export class Game {
  /** opts as createState, or {load: the string from save()} */
  constructor(opts = {}) {
    this.events = [];
    this.past = [];          // a snapshot for each second of tonight, oldest first
    this.dusk = null;        // the afternoon before tonight, exactly as it was when the sun went down
    if (opts.load) {
      const d = typeof opts.load === 'string' ? JSON.parse(opts.load) : clone(opts.load);
      this.s = mend(d && d.s); this.dusk = d.dusk ? mend(d.dusk) : null;
    } else {
      this.s = createState(opts); this.s.ledger = eco.openLedger();
      eco.market(this.s); eco.relink(this.s);
    }
    this.map = getMap(this.s.chapter);
    if (!opts.load) this.sendHome();
    if (this.s.phase === 'night') this.remember();
  }
  save() { const s = this.s, back = s.phase === 'night' || s.phase === 'lost'; return JSON.stringify({ v: 1, s, dusk: back ? this.dusk : null }); }   // by day there is no evening to go back to

  // ── The clock ──
  step() {
    const s = this.s, out = this.events;
    if (s.phase === 'day') { s.t += DT; eco.stepCapsules(s, DT); stepHero(s, this.map, DT); return; }   // nothing else hurries by day
    if (s.phase !== 'night') return;
    const t = (s.t += DT), nt = (s.nightT += DT);
    eco.stepEconomy(s, this.map, DT, out);
    stepCombat(s, this.map, DT, out);
    s.t = t; s.nightT = nt;                         // the clock is wound here and nowhere else
    if (s.phase === 'lost') { if (!out.some(e => e.e === 'lost')) out.push({ e: 'lost' }); return; }
    if (nightOver(s)) { this.endNight(); return; }
    if (Math.floor(nt + 1e-6) > Math.floor(nt - DT + 1e-6)) this.remember();
  }
  remember() {
    this.past.push({ t: this.s.nightT, s: clone(this.s) });
    const keep = (1 + perk(this.s, 'rewind')) * (ABILITIES.repeat.back + perk(this.s, 'back')) + 3;
    if (this.past.length > keep) this.past.shift();
  }
  /** Mr. Gatsby, rested, outside his own front door. */
  sendHome() {
    const h = this.s.hero, at = heroHome(this.map);
    h.x = h.px = at.x; h.y = h.py = at.y; h.tx = h.ty = h.gx = h.gy = null; h.way = []; h.moving = false; h.rest = 0;
  }
  startNight() {
    const s = this.s, out = this.events;
    s.event = null;                                  // a caller left waiting in the hall goes home
    this.dusk = clone(s); this.past = [];
    s.phase = 'night'; s.nightT = 0; s.drinks = 0;
    beginNight(s, this.map, out);
    eco.openMarket(s);
    out.push({ e: 'dusk', night: s.night });
    this.remember();
    return { ok: true };
  }
  endNight() {
    const s = this.s, out = this.events, last = !s.endless && s.night >= s.nights;
    s.enemies = []; s.shots = []; s.zones = []; s.cars = [];
    s.hero.target = null; if (s.hero.rest > 0) this.sendHome();
    s.hero.hp = HERO.hp;
    for (const st of s.structs) { st.lock = 0; if (st.kind === 'tower') { st.target = null; st.ramp = 0; st.silence = 0; if (st.beams) st.beams = []; } }
    this.past = [];
    eco.dawn(s, this.map, out);
    if (last) { s.phase = 'won'; s.event = null; out.push({ e: 'won' }); return; }
    s.phase = 'day'; s.night++; s.moon = (s.moon + 1) % 8; s.nightT = 0;
    const keys = CHAPTERS[s.chapter].gives[s.night];
    if (keys && keys.length) out.push({ e: 'unlock', keys: keys.slice() });
    eco.pickEvent(s);
  }
  /** Ten seconds ago, exactly, except that the ticker has forgotten what it was about to do. */
  rewind() {
    const s = this.s, A = s.abil.repeat, back = ABILITIES.repeat.back + perk(s, 'back');
    if (s.phase !== 'night') return no('There is no past to repeat until something has happened.');
    if (A.uses >= 1 + perk(s, 'rewind')) return no('Even you cannot repeat it again tonight, old sport.');
    if (!this.past.length || s.nightT < 1 || s.nightT - this.past[0].t < 1) return no('It has only just begun.');
    let i = this.past.length - 1;
    while (i > 0 && this.past[i].t > s.nightT - back + 1e-6) i--;
    const snap = this.past[i], uses = A.uses + 1, rewinds = s.stats.rewinds + 1;
    this.past.length = i + 1;
    this.s = clone(snap.s);
    this.s.abil.repeat.uses = uses; this.s.stats.rewinds = rewinds;
    eco.reshuffle(this.s, rewinds);
    this.events.push({ e: 'rewind' });
    return { ok: true, t: snap.t };
  }
  retry() {
    if (!this.dusk || (this.s.phase !== 'lost' && this.s.phase !== 'night')) return no('Nothing has gone wrong yet.');
    const { retries, rewinds } = this.s.stats;
    this.s = clone(this.dusk); this.past = [];
    this.s.stats.retries = retries + 1; this.s.stats.rewinds = rewinds;
    eco.reshuffle(this.s, 1000 + retries);
    return { ok: true };
  }

  // ── The door ──
  /** act({type:'build', key, x, y}) and so on, as listed in the contract. ({a:'build', ...} is understood too.) */
  act(a) {
    const s = this.s, out = this.events, map = this.map;
    const open = s.phase === 'day' || s.phase === 'night', st = a.id === undefined ? null : s.structs.find(q => q.id === a.id);
    // Nobody deals while a caller waits: he may be about to say something that moves the price.
    const waiting = s.phase === 'day' && s.event ? no('There is a caller in the hall. Business can wait.') : null;
    const shut = no('The exchange is closed.');
    let r;
    switch (a.type || a.a) {
      case 'build': r = build(s, map, a.key, a.x, a.y); if (r.ok) out.push({ e: 'built', id: r.id }); return r;
      case 'upgrade': r = upgrade(s, map, a.id, a.branch); if (r.ok) out.push({ e: 'upgraded', id: a.id }); return r;
      case 'sell': r = sell(s, map, a.id);
        if (r.ok) {
          out.push({ e: 'sold', x: r.x, y: r.y, size: r.size });
          if (r.lost) out.push({ e: 'toast', text: `The cellar is full. ${r.lost} ${r.lost === 1 ? 'unit' : 'units'} went into the hydrangeas.`, tone: 'info' });
        }
        return r;
      case 'mode': if (!st || st.kind !== 'tower' || !MODES.includes(a.mode)) return no('It does not take instruction.'); st.mode = a.mode; return { ok: true };
      case 'toggle': if (!st || st.kind !== 'industry') return no('That has no switch.'); st.on = !st.on; return { ok: true, on: st.on };
      case 'serve': if (!st || st.kind !== 'tower') return no('The staff drink. The furniture does not.'); st.serve = !st.serve; return { ok: true, serve: st.serve };
      case 'thumb': return st ? eco.thumb(s, st, out) : no('There is no little button there.');
      case 'night': return s.phase === 'day' ? this.startNight() : no('It is already as dark as it gets.');
      case 'party': {
        const n = int(a.level);
        if (s.phase !== 'day') return no('The invitations have gone out.');
        if (!PARTIES[n]) return no('There is no louder party than that.');
        s.party = n; return { ok: true };
      }
      case 'ability':
        if (!ABILITIES[a.key]) return no('He has not learned that one.');
        if (a.key === 'repeat') return this.rewind();
        if (s.phase !== 'night') return no('Save it for the guests.');
        return useAbility(s, map, a.key, a.x, a.y, out);
      case 'hero': return walk(s, map, a.x, a.y, open);
      case 'goods': return waiting || (open ? eco.tradeGoods(s, a.good, a.n) : shut);
      case 'trade': return waiting || (open ? eco.tradeStock(s, a.sym, a.n) : shut);
      case 'close': return waiting || (open ? eco.closeStock(s, a.sym) : shut);
      case 'bond': return open ? eco.tradeBonds(s, a.n) : shut;
      case 'borrow': return open ? eco.borrow(s, a.n) : shut;
      case 'repay': return open ? eco.repay(s, a.n) : shut;
      case 'bribe': return open ? eco.bribe(s) : shut;
      case 'choice': return s.phase === 'day' ? eco.choose(s, a.i, out) : no('He has gone home.');
      case 'reserve': if (!GOODS[a.good]) return no('Nobody keeps that.'); s.reserve[a.good] = Math.max(0, Math.min(999, int(a.n))); return { ok: true, n: s.reserve[a.good] };
      case 'autosell': if (!(a.good in s.autosell)) return no('That is not sold by the glass.'); s.autosell[a.good] = !!a.on; return { ok: true };
      case 'retry': return this.retry();
      default: return no('He did not understand the instruction, and is too polite to say so.');
    }
  }

  /** For bots and tests: start the night if it is day, and play it out. onStep(game) may act; return false from it to stop. */
  runNight(maxSeconds = 600, onStep = null) {
    if (this.s.phase === 'day') { const r = this.act({ type: 'night' }); if (!r.ok) return r; }
    const night = this.s.night; let n = Math.ceil(maxSeconds / DT), t = 0;
    while (n-- > 0 && this.s.phase === 'night') {
      this.step(); t += DT;
      if (onStep && onStep(this) === false) break;
      this.events.length = 0;
    }
    this.events.length = 0;
    return { ok: true, phase: this.s.phase, night, seconds: t, over: this.s.phase !== 'night', book: this.s.phase === 'night' || this.s.phase === 'lost' ? null : this.s.books[this.s.books.length - 1] };
  }
}

/** A saved state, made whole: anything a later edition has added is filled in, and anything it has struck out is let go. Throws if it is not one of ours. */
function mend(s) {
  if (!s || typeof s !== 'object' || s.v !== 1 || !CHAPTERS[s.chapter] || !Array.isArray(s.structs)) throw new Error('That is not an evening we recognise.');
  if (!DIFFICULTY[s.difficulty]) s.difficulty = 'normal';
  if (!Array.isArray(s.perks)) s.perks = [];
  const blank = createState({ chapter: s.chapter, difficulty: s.difficulty, perks: s.perks, endless: s.endless }), plain = v => v && typeof v === 'object' && !Array.isArray(v);
  for (const k in blank) {
    if (s[k] === undefined || (s[k] === null && blank[k] !== null)) s[k] = blank[k];
    else if (plain(blank[k]) && plain(s[k])) for (const q in blank[k]) if (s[k][q] === undefined) s[k][q] = blank[k][q];
  }
  if (s.structs.some(st => st.kind !== 'hq' && !STRUCTS[st.key])) { s.structs = s.structs.filter(st => st.kind === 'hq' || STRUCTS[st.key]); s.capsules = []; for (const st of s.structs) { st.inc = {}; st.resv = {}; } eco.relink(s); }
  s.enemies = s.enemies.filter(e => ENEMIES[e.key]);
  s.spawns = s.spawns.filter((g, i) => i < s.spawnI || ENEMIES[g.key]);
  if (s.event && !EVENTS[s.event]) s.event = null;                 // otherwise he waits in the hall for ever, and nobody may deal
  return s;
}

/** Where combat's legs will take him. Water, walls and trees are walked around. */
function walk(s, map, x, y, open) {
  if (!open || !Number.isFinite(x) || !Number.isFinite(y)) return no('He is standing quite still.');
  if (s.hero.rest > 0) return no('He is lying down with a cold cloth. Give him a moment.');
  s.hero.tx = Math.max(0, Math.min(map.w - 1, x)); s.hero.ty = Math.max(0, Math.min(map.h - 1, y));
  return { ok: true };
}
