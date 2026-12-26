// A headless player, for balance. It plays like a competent person on a second attempt: it reads tonight's guest list (which the
// game shows everyone), remembers earlier nights, looks at the road and at resistances, judges a factory by how soon it pays for itself,
// keeps the ammunition coming, and throws the loudest party it thinks it can survive. It never looks at a night it could not see.
//   node tools/bot.js [chapter|all] [difficulty] [style|all] [seeds]
import { Game } from '../src/sim/game.js';
import { CHAPTERS, CHAPTER_KEYS, unlocked, MAP_W, MAP_H } from '../src/data/chapters.js';
import { STRUCTS, statRow, HQ_LINK } from '../src/data/structures.js';
import { ENEMIES } from '../src/data/enemies.js';
import { GOODS, GOOD_KEYS, PARTIES, STOCKS, STOCK_KEYS, MOON_YIELD, ECON } from '../src/data/goods.js';
import { EVENTS } from '../src/data/dayevents.js';
import { HERO } from '../src/data/abilities.js';
import { perk, mod } from '../src/sim/state.js';
import { costOf, upgradeCost } from '../src/sim/build.js';
import { stored, capacity, netWorth, buyQuote, bribeCost, creditLimit, canAfford } from '../src/sim/economy.js';
import { forecast, COMBAT, roadsFrom } from '../src/sim/combat.js';
import { pathAt } from '../src/sim/map.js';

/**
 * Styles. `only` / `ban`: tower keys allowed or refused. `industry`: 0 none, 1 judged by payback, >1 greedier.
 * `safety`: how much sturdier than advertised it assumes the guests to be. `party`: loudest it will go.
 * `works`: how many industrial buildings it can be bothered to run. `pace`: seconds between purchases at night.
 */
const PLAYER = { industry: 1, safety: 1.5, abilities: true, hero: true, rewind: true, party: 3, trade: true, bonds: 12, serve: true, bribe: true, silver: true, works: 30, pace: 4 };
export const STYLES = {
  naive: { ...PLAYER, industry: 0, abilities: false, hero: false, rewind: false, party: 0, trade: false, bonds: 0, serve: false, only: ['champagne'], simple: true },   // spams the first tower, ignores everything else
  guns: { ...PLAYER, industry: 0, party: 0, trade: false, bonds: 0, serve: false },      // towers only, no factory
  steady: { ...PLAYER, safety: 1.35, party: 2, trade: false, bonds: 0, serve: false, works: 14, pace: 15, rewind: false },   // sensible, unhurried, forgets the exchange
  casual: { ...PLAYER, industry: 0.6, safety: 1.15, party: 1, trade: false, bonds: 0, serve: false, bribe: false, works: 8, pace: 25, rewind: false, hasty: true },   // a first evening: a small factory, reasonable corners
  magnate: { ...PLAYER, trade: false, bonds: 0 },                                        // the whole estate, but no exchange
  sharp: { ...PLAYER, loan: 1 },                                                         // everything, and Mr. Wolfsheim's money on the first afternoon
};

export const styled = y => (typeof y === 'string' ? STYLES[y] : { ...PLAYER, ...y });

// what a two-star player has usually bought by the time they get there
export const EARNED = { westegg: [], ashes: ['tilt', 'cork'], speakeasy: ['tilt', 'cork', 'seed'], plaza: ['tilt', 'cork', 'seed', 'wick'], eastegg: ['tilt', 'cork', 'seed', 'wick', 'tubes'] };

export function play({ chapter, difficulty = 'normal', style = 'steady', seed = 1, perks = EARNED[chapter], endless = false, maxNight = 40, log = false, onDay = null, load = null }) {
  const st = styled(style), g = new Game(load ? { load } : { chapter, difficulty, seed, perks, endless });
  const mind = newMind(g), rows = [];
  while (g.s.phase === 'day' && g.s.night <= maxNight) {
    const before = { cash: g.s.cash, dream: g.s.dream, n: g.s.night };
    day(g, st, mind);
    if (onDay && onDay(g, mind) === false) break;
    const party = g.s.party, margin = mind.margin, r = night(g, st, mind);
    const b = r.won ? g.s.books[g.s.books.length - 1] : g.s.ledger, of = k => g.s.structs.filter(x => x.kind === k).length;
    rows.push({ night: before.n, secs: r.secs, gap: r.gap, dream: g.s.dream, party, margin: +margin.toFixed(2), cash0: Math.round(before.cash), cash1: Math.round(g.s.cash), bounty: Math.round(b.bounty || 0), speak: Math.round(b.speakeasy || 0), sales: Math.round(b.sales || 0), tips: Math.round(b.tips || 0), bonds: Math.round(b.bonds || 0), trades: Math.round(b.trades || 0), stip: b.stipend, built: Math.round(b.built), towers: of('tower'), ind: of('industry'), leaks: b.leaks, rew: g.s.stats.rewinds });
  }
  if (log) console.table(rows);
  return { won: g.s.phase === 'won', night: g.s.night, dream: g.s.dream, max: g.s.dreamMax, worth: Math.round(netWorth(g.s)), rows, s: g.s };
}

/** Play out one night. `gap` is the longest stretch in the middle of it with nobody on the lawn. */
function night(g, st, mind) {
  g.act({ type: 'night' });
  let t = 0, empty = 0, gap = 0;
  while (g.s.phase === 'night' && t < 400 * 30) {
    g.step(); t++;
    if (t % 15 === 0) nightThink(g, st, mind);
    if (g.s.enemies.length || g.s.spawnI === 0) empty = 0; else gap = Math.max(gap, ++empty);
    g.events.length = 0;
  }
  return { secs: Math.round(t / 30), gap: Math.round(gap / 30), won: g.s.phase !== 'lost' && g.s.phase !== 'night' };
}

// ───────────────────────────── Reading the road ─────────────────────────────
const STEP = 0.5;
/** Notes the player keeps: the shape of the road, and who has called before. */
export function newMind(g) {
  const lanes = [], np = g.map.paths.length;
  for (const p of g.map.paths) { const pts = []; for (let d = 1; d < p.len; d += STEP) { const q = pathAt(p, d); pts.push([q.x, q.y, d]); } lanes.push({ pts, len: p.len, fly: false }); }
  for (const f of g.map.fly) { const pts = []; for (let d = 1; d < f.len; d += STEP) pts.push([f.x0 + (f.x1 - f.x0) * d / f.len, f.y0 + (f.y1 - f.y0) * d / f.len, d]); lanes.push({ pts, len: f.len, fly: true }); }
  return { lanes, np, covers: new Map(), met: {}, margin: 1, fear: 1 };
}
/** For each lane, which half-tiles of it lie within reach of (cx, cy). */
function cover(mind, cx, cy, r, min = 0) {
  const key = `${cx},${cy},${r.toFixed(2)},${min}`; let c = mind.covers.get(key);
  if (!c) { c = mind.lanes.map(l => { const a = []; l.pts.forEach(([x, y], i) => { const d = Math.hypot(x - cx, y - cy); if (d <= r && d >= min) a.push(i); }); return a; }); mind.covers.set(key, c); }
  return c;
}
/** Is there anything on the lawn that would stop Old Money compounding early? */
const moonlit = g => g.s.structs.some(o => o.key === 'moonbeam');
/** Who is coming: tonight's list, and (counting for less) those who have come before, since they do come back. */
export function guests(g, mind) {
  const s = g.s, out = [], fc = forecast(s), piano = fc.find(f => f.key === 'klipspringer'), hush = piano ? 1 + 0.5 * piano.n : 1;     // half the lawn asleep, half the time
  const add = (f, w, hpMul) => {
    const d = ENEMIES[f.key];
    for (const p of f.paths) {
      const n = f.n / f.paths.length, lane = d.fly ? mind.np + p : p;
      const secs = mind.lanes[lane].len / d.spd;
      let hp = f.hp * hpMul * Math.min(4, Math.exp((d.interest || 0) * secs * (moonlit(g) ? 0.3 : 0.65))) * (1 + (d.regen || 0) * 5) * (d.split ? 1.3 : 1) * (d.boss ? 1.8 : 1);
      hp *= hush;
      if (fc.some(q => q.key === 'dowager') && f.key !== 'dowager') hp *= 1.25;
      out.push({ key: f.key, d, lane, n, hp, v: d.spd * (d.charge ? 1.25 : 1), gap: d.boss ? 60 : Math.max(0.4, Math.min(5, 24 / n)), worth: w * n * d.dream });
      if (d.spawns) out.push({ key: 'crasher', d: ENEMIES.crasher, lane, n: n * d.spawns.n, hp: f.hp / d.hp * ENEMIES.crasher.hp, v: 1, gap: 0.5, worth: w * n * d.spawns.n });
    }
  };
  for (const f of fc) add(f, 1, 1);
  for (const k of Object.keys(mind.met)) if (!fc.some(f => f.key === k) && !ENEMIES[k].boss) add(mind.met[k], 0.3, 1.2);
  return out;
}
/** What a first attempt teaches about each tower: how far the lawn departs from the arithmetic below. Measured. */
const LESSONS = { champagne: 0.9, jordan: 0.9, haberdasher: 2.4, fireworks: 1.5, chandelier: 1.9, eyes: 0.8 };
/** Damage one tower does to one kind of guest, per $-free unit of nothing: just damage per head over the whole walk. */
function damageTo(row, cov, q, field, supply, o, map) {
  const type = q.d.res && q.d.res[row.type] !== undefined ? q.d.res[row.type] : 1;
  const m = type * (q.d.armor && row.type !== 'moon' && row.type !== 'electric' ? 1 - q.d.armor * (1 - (row.pierce || 0)) : 1) * (row.ammo ? supply + (1 - supply) * row.dry : 1) * field.dmg;
  if (row.atk === 'car') {
    if (q.d.fly) return 0;
    let best = 0; for (const r of roadsFrom(map, o)) if (r.path === q.lane) best = Math.min(r.d, row.reach);
    const roads = Math.max(1, field.roads(o));
    return row.dmg * (row.cars || 1) * m * (q.d.boss ? 0.5 : 1) * Math.min(3, row.rate * best / q.v / roads);
  }
  const lane = field.lanes[q.lane], sl = q.key === 'flapper' ? 0.35 : q.d.boss ? 0.3 : 1;
  let E = 0;
  for (const i of cov[q.lane]) { if (q.d.hidden && !lane.seen[i]) continue; E += (1 + (lane.slow[i] - 1) * sl) * lane.hurt[i]; }
  if (!E) return 0;
  E *= STEP / q.v;
  const space = q.v * q.gap, conc = Math.max(1, E / q.gap);
  let hits = row.targets || 1, mult = 1;
  if (row.splash) hits *= 1 + Math.min(4, 1.3 * row.splash / space);
  if (row.atk === 'chain') { hits = 0; for (let i = 0, k = 1; i < Math.min(row.chain, space < 2 ? conc * 1.5 : 1); i++, k *= 0.85) hits += k; hits = Math.max(1, hits); }
  if (row.atk === 'beam') mult = 1 + (row.ramp - 1) * Math.min(0.8, E / 5 * 0.8);
  if (row.atk === 'lob' && q.v > 1.4 && !q.d.fly) mult *= 0.8;
  if (row.crit) mult *= 1 + row.crit * ((row.execute ? Math.min(9, q.hp / row.dmg) : row.critX) - 1);
  if (row.again) mult *= 1.33;
  if (row.finale) mult *= 1.7;
  if (row.flyX && q.d.fly) mult *= row.flyX;
  let dps = row.dmg * row.rate * mult; if (row.burn) dps += row.burn.dps * 0.8; if (row.smite) dps += row.smite.dmg / row.smite.every / row.targets;
  return dps * m * E * Math.min(1, hits / conc) * (LESSONS[o.key] || 1);
}
/** Slow, tears and marks along every lane, from the towers that specialise in them. */
function makeField(g, mind, list) {
  const lanes = mind.lanes.map(l => ({ slow: l.pts.map(() => 1), hurt: l.pts.map(() => 1), seen: l.pts.map(() => false) }));
  for (const t of list) {
    const r = t.row; if (r.atk !== 'aura' && r.atk !== 'gaze' && !r.weep && !r.slow && !r.stun) continue;
    const up = r.atk === 'lob' ? Math.min(0.75, r.rate * (r.slowT || 1) * 0.7) : 1;
    let slow = 1 / (1 - (r.slow || 0) * up); if (r.atk === 'aura') slow *= 1 + r.dance * r.rate * 0.9; if (r.stun) slow *= 1.3;
    const hurt = 1 + (r.weep || 0) * up + (r.mark || 0) * Math.min(1, (r.targets || 1) / 6 + 0.35) + (r.buff || 0) * 0.8;
    t.cov.forEach((c, l) => { for (const i of c) { const L = lanes[l]; L.slow[i] = Math.max(L.slow[i], slow); L.hurt[i] = Math.max(L.hurt[i], hurt); if (r.atk === 'gaze') L.seen[i] = true; } });
  }
  return { lanes, dmg: (1 + perk(g.s, 'dmg') + mod(g.s, 'dmg')) * (1 + mod(g.s, 'rate')) * (1 - ((CHAPTERS[g.s.chapter].rules || {}).heatwave || 0)), roads: o => roadsFrom(g.map, o).length };
}
const t0 = p => p.up.o.lvl;
const soft = x => 1 - Math.exp(-1.7 * x);

/** How well the estate would do tonight: {score, max, margin}. `margin` is damage over health for the worst-covered fifth of the guests. */
export function judge(g, mind, list, Q, st, base) {
  const f = base || makeField(g, mind, list);
  let score = 0, max = 0; const rows = [];
  Q.forEach((q, i) => {
    let D = (q.d.fly ? 0 : 30) * (q.d.boss ? 6 : 1) * Math.min(1, q.hp / 100);                  // Gatsby does his share
    for (const t of list) D += t.D && base ? t.D[i] : (t.D = t.D || [], t.D[i] = damageTo(t.row, t.cov, q, f, t.supply, t.o, g.map));
    const x = D / (q.hp * st.safety * mind.fear); score += q.worth * soft(x); max += q.worth; rows.push([D / q.hp, q.worth]);
  });
  rows.sort((a, b) => a[0] - b[0]);
  let acc = 0, margin = 9; for (const [x, w] of rows) { acc += w; if (acc >= max * 0.15) { margin = x; break; } }
  return { score, max: Math.max(1e-6, max), margin, field: f };
}

// ───────────────────────────── The factory, on paper ─────────────────────────────
const NIGHT = 75;   // seconds, about
/** Goods per second the estate makes, by structure list; and what it would all fetch in an evening. */
function flows(g, ind) {
  const s = g.s, r = { dish: 0, still: 0, press: 0, ash: 0, foundry: 0, bar: 0, prem: 1.25 };
  const moon = (MOON_YIELD[s.moon] + MOON_YIELD[(s.moon + 1) % 8] + MOON_YIELD[(s.moon + 2) % 8]) / 3, ga = 1 + perk(s, 'gather'), cr = 1 + perk(s, 'craft');
  for (const o of ind) {
    const row = statRow(o), m = row.make;
    if (o.key === 'moondish') r.dish += moon * ga * (o.pool ? 1.5 : 1) / m.time;
    else if (o.key === 'dredge') r.ash += ga / m.time;
    else if (o.key === 'still') r.still += cr * m.out.shine / m.time;
    else if (o.key === 'press') r.press += cr / m.time;
    else if (o.key === 'foundry') r.foundry += cr / m.time;
    else if (o.key === 'speakeasy') { r.bar += 1 / row.sell.time; r.prem = Math.max(r.prem, row.sell.premium); }
  }
  return r;
}
/** What is made each second once the chain has settled, ammunition first. */
function output(g, ind, uses) {
  const r = flows(g, ind), av = g.s.night;
  let moon = r.dish - (uses.moonlight || 0), ash = r.ash - (uses.ash || 0) + 0.08 * (av > 1 ? 1 : 0);
  const silver = Math.max(0, Math.min(r.foundry, ash / 3, moon)); moon -= silver; ash -= silver * 3;
  const shine = Math.max(0, Math.min(r.still, moon / 2)); moon -= shine * 2;
  const rick = Math.max(0, Math.min(r.press, shine - (uses.shine || 0)));
  return { moonlight: moon, ash, silver, shine: shine - rick, cocktail: rick, bar: r.bar, prem: r.prem };
}
const fetch$ = (good, rate) => (rate > 0 ? rate * GOODS[good].base / (1 + rate * GOODS[good].slip / ECON.recover) : rate * GOODS[good].base * (1 + ECON.buyMarkup));
function income(g, ind, uses) {
  const o = output(g, ind, uses);
  o.silver -= uses.silver || 0; o.shine -= uses.shine || 0;
  let v = 0; for (const k of GOOD_KEYS) v += fetch$(k, o[k]);
  const poured = Math.min(o.bar, Math.max(0, o.cocktail) + Math.max(0, o.shine)), c = Math.min(poured, Math.max(0, o.cocktail));
  v += (c * GOODS.cocktail.base + (poured - c) * GOODS.shine.base) * (o.prem - 1 - 0.08);
  v += Math.min(poured, 0.5) * 0.35;                                       // and nobody has to stand at the ticker
  return v * NIGHT * 0.85;
}

// ───────────────────────────── Placing things ─────────────────────────────
const hqDist = (s, x, y) => { const h = s.structs[0], dx = Math.max(h.x - x, 0, x - (h.x + h.w - 1)), dy = Math.max(h.y - y, 0, y - (h.y + h.h - 1)); return Math.hypot(dx, dy); };
const has = (s, k) => s.structs.filter(o => o.key === k).length;
const FREE = { lawn: 1, ash: 1, pool: 1 };
/** Every tile where `key` may stand, money aside. (The same rules as canBuild, without asking it five hundred times.) */
function sites(g, key) {
  const d = STRUCTS[key], ok = [], used = new Set();
  for (const o of g.s.structs) if (o.kind !== 'hq') for (let y = 0; y < o.size; y++) for (let x = 0; x < o.size; x++) used.add((o.y + y) * MAP_W + o.x + x);
  for (let y = 0; y + d.size <= MAP_H; y++) for (let x = 0; x + d.size <= MAP_W; x++) {
    let fine = true;
    for (let j = 0; fine && j < d.size; j++) for (let i = 0; fine && i < d.size; i++) { const t = g.map.tiles[y + j][x + i]; if (!FREE[t] || (d.on && t !== d.on) || used.has((y + j) * MAP_W + x + i)) fine = false; }
    if (fine) ok.push([x, y]);
  }
  return ok;
}
/** Would the tubes of the house reach something built here? Returns a test for one kind of building, good until the next purchase. */
function reach(g, key) {
  const d = STRUCTS[key], half = (d.size - 1) / 2, own = d.kind === 'industry' ? d.link || 0 : 0, h = g.s.structs[0];
  const relays = g.s.structs.filter(o => o.kind === 'industry' && o.comp === 0).map(o => [o.cx, o.cy, Math.max(own, statRow(o).link || STRUCTS[o.key].link || 0)]);
  return (x, y) => {
    const cx = x + half, cy = y + half, dx = Math.max(h.x - 0.5 - cx, 0, cx - (h.x + h.w - 0.5)), dy = Math.max(h.y - 0.5 - cy, 0, cy - (h.y + h.h - 0.5));
    return Math.hypot(dx, dy) <= Math.max(HQ_LINK, own) || relays.some(([rx, ry, r]) => Math.hypot(rx - cx, ry - cy) <= r);
  };
}
/** Spots for a junction that would hang from the network. */
function junctions(g) { const on = reach(g, 'junction'); return sites(g, 'junction').filter(([x, y]) => on(x, y)); }
/** The spot among them that would bring the tubes to (x, y), or null. */
function bridge(spots, x, y) {
  let best = null, bd = 4.5;
  for (const q of spots) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd && d >= 1) { bd = d; best = q; } }
  return best;
}
function placeIndustry(g, key, mind) {
  const s = g.s, d = STRUCTS[key], on = reach(g, key), J = key === 'dredge' ? junctions(g) : null; let best = null;
  for (const [x, y] of sites(g, key)) {
    const cx = x + (d.size - 1) / 2, cy = y + (d.size - 1) / 2, t = g.map.tiles[y][x], near = cover(mind, cx, cy, 3.2).reduce((a, c, l) => a + (l < mind.np ? c.length : 0), 0);
    if (!on(x, y) && !(J && bridge(J, x, y))) continue;
    let v = -near * (d.size === 2 ? 0.35 : 0.12) - hqDist(s, cx, cy) * 0.3 + (key === 'moondish' ? (t === 'pool' ? 9 : 0) : t === 'pool' ? -4 : 0) - (d.on !== 'ash' && t === 'ash' ? 5 : 0) - (on(x, y) ? 0 : 3);
    if (!best || v > best.v) best = { x, y, v };
  }
  if (!best) return false;
  if (!on(best.x, best.y)) { const j = bridge(J, best.x, best.y); if (!j || !g.act({ type: 'build', key: 'junction', x: j[0], y: j[1] }).ok) return false; }
  return g.act({ type: 'build', key, x: best.x, y: best.y }).ok;
}

// ───────────────────────────── The working day ─────────────────────────────
const allowed = (g, st) => unlocked(g.s.chapter, g.s.night).filter(k => STRUCTS[k].kind === 'tower' && (!st.only || st.only.includes(k)) && !(st.ban || []).includes(k));
/** Ammunition a tower burns per second of an ordinary night: it is not always firing. */
const DUTY = 0.55;
const burn = row => (row.ammo ? DUTY * (row.atk === 'beam' ? 1 : row.rate) / row.ammo.per : 0);
function usage(s, extra) { const u = {}; for (const o of s.structs) if (o.kind === 'tower') { const r = statRow(o); if (r.ammo) u[r.ammo.good] = (u[r.ammo.good] || 0) + burn(r); } if (extra && extra.ammo) u[extra.ammo.good] = (u[extra.ammo.good] || 0) + burn(extra); return u; }
const industryOf = s => s.structs.filter(o => o.kind === 'industry').map(o => ({ key: o.key, lvl: o.lvl, id: o.id, pool: getTile(s, o) }));
let tilesNow = null; const getTile = (s, o) => tilesNow[o.y][o.x] === 'pool';
/** 0..1: how much of its ammunition a new or present tower can count on. What the factory cannot make can be bought, at a price. */
function supplyOf(g, good, uses, st) {
  if (st && st.freeAmmo) return 1;
  const o = output(g, industryOf(g.s), {}), make = { moonlight: flows(g, industryOf(g.s)).dish * 0.6, ash: flows(g, industryOf(g.s)).ash + 0.05, shine: o.shine + o.cocktail, silver: o.silver }[good] || 0;
  const need = uses[good] || 0; if (!need) return 1;
  const box = Math.min(capacity(g.s, good), stored(g.s, good) + (g.s.cash > 150 ? 25 : 0));
  return Math.min(1, (make + box / NIGHT) / need);
}
export function standing(g, mind, st) {
  const s = g.s, u = usage(s), sup = {}, R = 1 + mod(s, 'range');
  return s.structs.filter(o => o.kind === 'tower').map(o => { const row = statRow(o), good = row.ammo && row.ammo.good; if (good && sup[good] === undefined) sup[good] = supplyOf(g, good, u, st); return { o, row, cov: cover(mind, o.cx, o.cy, row.range * R, row.min), supply: good ? (o.comp === 0 || sup[good] === 1 ? sup[good] : 0) : 1 }; });
}

/** Spend on defence by the best improvement per dollar until it runs out of money, needs, or patience. */
export function defend(g, st, mind, purse, until) {
  let tries = 0;
  while (tries++ < 25) {
    const s = g.s, list = standing(g, mind, st), J = junctions(g), Q = guests(g, mind), now = judge(g, mind, list, Q, st);
    mind.margin = now.margin; mind.hold = now.score / now.max;
    if (mind.hold >= until) return true;
    const money = s.cash - purse; if (money < 60) return false;
    const opts = [], silver = stored(s, 'silver');
    const priced = c => c.cash + Math.max(0, (c.silver || 0) - silver) * GOODS.silver.base * 1.35;
    for (const t of list) for (const br of t.o.lvl === 2 ? ['a', 'b'] : [null]) {
      const c = upgradeCost(s, t.o.id, br); if (!c || (c.silver && !st.silver) || t.o.lvl >= (st.maxLvl || 3) || (st.branch && br && st.branch[t.o.key] && st.branch[t.o.key] !== br)) continue;
      const up = { ...t.o, lvl: t.o.lvl + 1, branch: br }, row = statRow(up);
      opts.push({ up: t, br, c, cost: priced(c), next: { o: up, row, cov: cover(mind, up.cx, up.cy, row.range * (1 + mod(s, 'range')), row.min), supply: t.supply } });
    }
    const threat = mind.lanes.map(() => 0); Q.forEach(q => (threat[q.lane] += q.worth));
    for (const key of allowed(g, st)) {
      const d = STRUCTS[key], row = d.lv[0], c = costOf(s, key), half = (d.size - 1) / 2, raw = [];
      for (const [x, y] of sites(g, key)) {
        const cx = x + half, cy = y + half, cov = cover(mind, cx, cy, row.atk === 'car' ? 3 : row.range, row.min);
        let v = 0; cov.forEach((cc, l) => { v += cc.length * threat[l]; for (const t of row.range > 6 ? [] : list) if (Math.abs(t.o.cx - cx) + Math.abs(t.o.cy - cy) < 2) v -= 0.4 * threat[l]; });
        if (s.party && hqDist(s, cx, cy) < 0) v = 0;
        if (v > 0) raw.push([v, x, y, cx, cy, cov]);
      }
      raw.sort((a, b) => b[0] - a[0]);
      const on = reach(g, key), sup = row.ammo ? supplyOf(g, row.ammo.good, usage(s, row), st) : 1;
      for (const [, x, y, cx, cy, cov] of raw.slice(0, st.simple || st.hasty ? 3 : 14)) {
        const o = { key, kind: 'tower', size: d.size, lvl: 1, branch: null, cx, cy, x, y };
        let link = null, extra = 0;
        if (row.ammo && !on(x, y) && !st.freeAmmo) { link = bridge(J, cx, cy); extra = link ? 30 : 0; if (!link && sup > 0) continue; }
        opts.push({ key, x, y, link, cost: c.cash + extra, next: { o, row, cov, supply: sup } });
      }
    }
    let best = null, wish = null;
    for (const p of opts) {
      const L = p.up ? list.map(t => (t === p.up ? p.next : t)) : [...list, p.next], r = p.next.row;
      const support = r.atk === 'aura' || r.atk === 'gaze' || r.weep || r.slow || r.stun;
      const v = judge(g, mind, support ? L.map(t => ({ ...t, D: null })) : L, Q, st, support ? null : (p.next.D = Q.map(q => damageTo(r, p.next.cov, q, now.field, p.next.supply, p.next.o, g.map)), now.field)).score - now.score;
      p.v = v / (p.cost + 25); if (p.up && st.up && t0(p) < st.up) p.v *= 50;      // (experiments: finish what you started)
      if (!wish || p.v > wish.v) wish = p;
      if (p.cost <= money && (!best || p.v > best.v)) best = p;
    }
    if (st.debug) console.log('n' + s.night, 'hold', mind.hold.toFixed(2), 'want', wish && (wish.key || wish.up.o.key + '+' + (wish.br || '')), wish && wish.cost.toFixed(0), 'take', best && (best.key || best.up.o.key + '+' + (best.br || '')), 'cash', money.toFixed(0));
    if (!best || best.v <= 0) return false;
    // worth waiting for: a much better buy that tomorrow's money will cover, if tonight is safe without it
    if (wish.v > best.v * 1.6 && mind.margin > 1.4) return false;
    if (best.up) {
      const lack = (best.c.silver || 0) - Math.floor(stored(s, 'silver')); if (lack > 0) g.act({ type: 'goods', good: 'silver', n: -lack });
      if (!g.act({ type: 'upgrade', id: best.up.o.id, branch: best.br }).ok) return false;
    } else {
      if (best.link) g.act({ type: 'build', key: 'junction', x: best.link[0], y: best.link[1] });
      const r = g.act({ type: 'build', key: best.key, x: best.x, y: best.y }); if (!r.ok) return false;
      if (best.key === 'jordan') g.act({ type: 'mode', id: r.id, mode: 'strong' });
    }
  }
  return false;
}

const BUNDLES = ['D', 'S', 'DS', 'DDS', 'DDSB', 'DDSP', 'B', 'P', 'DP', 'DDSPB', 'A', 'F', 'AF', 'AAF', 'DAAF', 'DAAAF'].map(b => [...b].map(c => ({ D: 'moondish', S: 'still', P: 'press', B: 'speakeasy', A: 'dredge', F: 'foundry' })[c]));
/** Buy whatever pays for itself soonest, if it does so with nights to spare. */
function invest(g, st, mind, purse) {
  let guard = 0; const refused = new Set();
  while (guard++ < 14) {
    const s = g.s, ind = industryOf(s), uses = usage(s), v0 = income(g, ind, uses), left = s.nights - s.night, money = s.cash - purse, av = unlocked(s.chapter, s.night);
    if (left < 1) return;
    const full = ind.filter(o => o.key !== 'junction').length >= st.works;
    let best = null;
    const ban = st.ban || [];
    for (const b of BUNDLES) {
      if (full || b.some(k => !av.includes(k) || refused.has(k) || ban.includes(k))) continue;
      const cost = b.reduce((a, k) => a + costOf(s, k).cash, 0); if (cost > money) continue;
      const add = [...ind, ...b.map(k => ({ key: k, lvl: 1 }))], gain = income(g, add, uses) - v0;
      if (gain > 0 && (!best || cost / gain < best.pay)) best = { pay: cost / gain, all: b, cost };
    }
    const seen = new Set();
    for (const o of ind) {
      const id = o.key + o.lvl + o.pool; if (seen.has(id) || o.lvl >= 3 || o.key === 'junction' || o.key === 'cellar') continue; seen.add(id);
      const c = upgradeCost(s, o.id), cost = c.cash + (c.silver || 0) * GOODS.silver.base * 1.2, gain = income(g, ind.map(q => (q === o ? { ...q, lvl: q.lvl + 1 } : q)), uses) - v0;
      if (c.silver > stored(s, 'silver') && !st.silver) continue;
      if (gain > 0 && (!best || cost / gain < best.pay)) best = { pay: cost / gain, up: o.id, silver: c.silver, cost };
    }
    if (st.debug && best) console.log('n' + s.night, 'invest', best.all && best.all.join() || 'up ' + ind.find(q => q.id === best.up).key, 'payback', best.pay.toFixed(2), 'income', v0.toFixed(0), 'cash', money.toFixed(0));
    // it must pay back with something over: money tonight is worth more than money on the last night
    if (!best || best.pay * (1.5 / st.industry) > left || best.cost > money) return;
    if (best.up !== undefined) {
      const lack = (best.silver || 0) - Math.floor(stored(s, 'silver')); if (lack > 0) g.act({ type: 'goods', good: 'silver', n: -lack });
      if (!g.act({ type: 'upgrade', id: best.up }).ok) return;
    } else for (const k of best.all) if (!placeIndustry(g, k, mind)) { refused.add(k); break; }
  }
}

/** What a day event is worth in dollars, roughly, to this player today. */
function appeal(g, fx, mind) {
  const s = g.s, dreamGap = s.dreamMax - s.dream; let v = fx.cash || 0;
  v += Math.min(fx.dream || 0, dreamGap) * 45 * (fx.dream > 0 ? 1 : 1) + (fx.charm ? Math.min(fx.charm, 100 - s.charm) * 0.8 : 0) - (fx.heat || 0) * 1.2 - (fx.debt || 0) * 1.15 + (fx.bonds || 0) * 95;
  for (const k in fx.goods || {}) v += fx.goods[k] * GOODS[k].base * (fx.goods[k] > 0 && stored(s, k) + fx.goods[k] > capacity(s, k) ? 0.4 : 0.95);
  const tw = s.structs.filter(o => o.kind === 'tower').reduce((a, o) => a + o.spent.cash, 0), inc = income(g, industryOf(s), usage(s));
  for (const m of fx.mod ? [].concat(fx.mod) : []) { const w = { dmg: tw * 0.35, rate: tw * 0.3, range: tw * 0.3, ehp: -tw * 0.35, espd: -tw * 0.35, bounty: 110 + 45 * s.night, gather: inc * 0.6, craft: inc * 0.6, sell: inc, tips: 100, coupon: s.bonds }[m.stat] || 0; v += w * m.v * m.nights; }
  if (fx.spawn) v -= 25; if (fx.wolves) v -= 20 * fx.wolves;
  for (const k in fx.stock || {}) v += s.stock[k].pos * s.stock[k].p * fx.stock[k] + 8;
  return v;
}
function answer(g, st, mind) {
  const ev = g.s.event && EVENTS[g.s.event]; if (!ev) return;
  const L = ev.choices.map((c, i) => ({ i, ok: canAfford(g.s, c.fx || {}).ok, v: appeal(g, c.fx || {}, mind) })).filter(q => q.ok).sort((a, b) => b.v - a.v);
  if (L.length) g.act({ type: 'choice', i: L[0].i });
  if (mind.events) mind.events.push({ k: ev.title, v: L.map(q => [q.i, Math.round(q.v)]) });
}

function day(g, st, mind) {
  tilesNow = g.map.tiles;
  answer(g, st, mind);
  const s = g.s, late = (s.night - 1) / Math.max(1, Math.min(s.nights, 12) - 1);
  if (st.trade && s.stock.EGG) for (const k of STOCK_KEYS) if (s.stock[k].pos) g.act({ type: 'close', sym: k });
  if (s.debt > 0 && s.cash > s.debt * 1.5) g.act({ type: 'repay', n: Math.ceil(s.debt) });
  if (st.loan && s.night <= st.loan) g.act({ type: 'borrow', n: Math.floor(creditLimit(s) - s.debt) });
  sellSurplus(g, st, st.industry ? 1 : 0);
  if (st.trade) speculate(g, mind);                                        // before spending: the broker wants to see money, not to keep it
  g.act({ type: 'party', level: 0 });
  if (st.bonds && st.bondFirst) g.act({ type: 'bond', n: st.bonds });
  const purse = STOCK_KEYS.some(k => s.stock[k].pos < 0) ? 130 : 0;               // a cushion for the broker
  if (st.simple) defend(g, st, mind, 0, 0.9999);
  else {
    // enough to live through tonight, then the factory, then the rest on the lawn; the last nights are all lawn
    const need = 0.8 + 0.1 * late;
    defend(g, st, mind, purse, need);
    if (st.industry) invest(g, st, mind, purse);
    defend(g, st, mind, purse, left(s) > 2 ? 0.955 : left(s) ? 0.985 : 0.9999);           // on the last night there is nothing to save for
    // Money with nothing better to do goes into bonds while there are nights enough left for them to pay, and comes out for the finale.
    if (st.bonds) {
      const per = ECON.bondCoupon + perk(s, 'coupon'), spare = Math.floor((g.s.cash - 120) / ECON.bondCost);
      if (left(s) < 1 && s.bonds) { g.act({ type: 'bond', n: -s.bonds }); defend(g, st, mind, 0, 0.995); }
      else if (per * left(s) > (ECON.bondCost - ECON.bondResale) + 10 && spare > 0) g.act({ type: 'bond', n: Math.min(st.bonds - s.bonds, spare) });
    }
  }
  stockUp(g, st);
  if (st.bribe && s.heat >= 60 && g.s.cash > bribeCost(s)) g.act({ type: 'bribe' });
  chooseParty(g, st, mind);
  // An open bar for the best towers, when the night looks close or is one of the last.
  if (st.serve) {
    const want = mind.hold < 0.97 || left(g.s) < 2, glasses = stored(g.s, 'cocktail') - PARTIES[g.s.party].drinks;
    const best = g.s.structs.filter(o => o.kind === 'tower' && STRUCTS[o.key].lv[0].atk !== 'aura' && o.comp === 0).sort((a, b) => (b.dmg || 0) + b.spent.cash - (a.dmg || 0) - a.spent.cash).slice(0, want ? Math.floor(Math.max(0, glasses) / 4) : 0);
    for (const o of g.s.structs) if (o.kind === 'tower' && !!o.serve !== best.includes(o)) g.act({ type: 'serve', id: o.id });
  }
  for (const f of forecast(s)) if (!mind.met[f.key] || mind.met[f.key].n < f.n) mind.met[f.key] = f;
}
const left = s => s.nights - s.night;
/** Sell what tonight will not need. */
function sellSurplus(g, st, industry) {
  const s = g.s, u = usage(s), want = { moonlight: 4 + 40 * (u.moonlight || 0), ash: industry && has(s, 'foundry') ? 15 + 40 * (u.ash || 0) : 45 * (u.ash || 0), shine: 60 * (u.shine || 0) + (st.party ? 12 : 0), cocktail: st.party || st.serve ? 24 : 0, silver: st.silver ? 10 + 60 * (u.silver || 0) : 0 };
  for (const k of GOOD_KEYS) { const over = Math.floor(stored(s, k) - want[k]); if (over > 2) g.act({ type: 'goods', good: k, n: over }); }
}
/** Buy the ammunition the factory will not make in time. */
function stockUp(g, st) {
  const s = g.s, u = usage(s), o = output(g, industryOf(s), {}), make = { moonlight: flows(g, industryOf(s)).dish * 0.7, ash: flows(g, industryOf(s)).ash * 0.7, shine: (o.shine + o.cocktail) * 0.8, silver: o.silver * 0.8 };
  for (const k in u) {
    let n = Math.min(Math.ceil((u[k] - make[k]) * NIGHT + (make[k] ? 4 : 0) - stored(s, k)), Math.floor(capacity(s, k) - stored(s, k)));
    while (n > 0 && buyQuote(s, k, n) > s.cash * 0.6) n--;
    if (n > 1) g.act({ type: 'goods', good: k, n: -n });
  }
}
/** The loudest party that the towers can stand and the cellar can water. */
function chooseParty(g, st, mind) {
  const s = g.s; let pick = 0;
  if (st.party && !st.simple) {
    const o = output(g, industryOf(s), usage(s)), have = stored(s, 'cocktail') + 0.5 * Math.max(0, stored(s, 'shine') - 8) + 38 * Math.max(0, o.cocktail) + 16 * Math.max(0, o.shine);
    for (let l = 1; l <= st.party; l++) {
      const P = PARTIES[l]; if (P.drinks > have * 1.15) continue;
      g.act({ type: 'party', level: l });
      const j = judge(g, mind, standing(g, mind), guests(g, mind), st);
      if (j.margin > 1.5 + 0.35 * l && j.score / j.max > 0.86) pick = l;
    }
  }
  if (st.forceParty !== undefined) pick = st.forceParty;
  g.act({ type: 'party', level: pick });
}
/** Short whatever is about to be killed in numbers. */
function speculate(g, mind) {
  const s = g.s; if (mind.fear > 1.4) return;
  const W = {}; for (const f of forecast(s)) for (const k of STOCK_KEYS) if ({ EGG: 'oldmoney', ASH: 'ash', WLF: 'wolf' }[k] === ENEMIES[f.key].family) W[k] = (W[k] || 0) + f.n * ENEMIES[f.key].weight;
  // a stock that has already fallen has the news in it; only a fresh one is worth the brokerage
  for (const k of STOCK_KEYS.filter(k => W[k] >= 12 && s.stock[k].p > STOCKS[k].base * 0.93 && !s.stock[k].pos).sort((a, b) => STOCKS[b].base - STOCKS[a].base).slice(0, 2)) if (s.cash > 700) g.act({ type: 'trade', sym: k, n: -Math.min(40, Math.floor(s.cash * 1.8 / s.stock[k].p)) });
}

// ───────────────────────────── The night itself ─────────────────────────────
export function nightThink(g, st, mind) {
  tilesNow = g.map.tiles;
  const s = g.s, secs = Math.round(s.nightT * 2) / 2, E = s.enemies;
  const lens = e => (e.fly ? e.len : g.map.paths[e.path].len) - e.d;
  let lead = null, bossy = null; for (const e of E) { if (!lead || lens(e) < lens(lead)) lead = e; if (e.boss && (!bossy || lens(e) < lens(bossy))) bossy = e; }
  const near = (x, y, r) => E.reduce((a, e) => a + (Math.hypot(e.x - x, e.y - y) < r ? ENEMIES[e.key].dream * Math.min(1, e.hp / 150 + 0.2) : 0), 0);
  if (st.abilities && lead) {
    const cast = (key, cost, e, want, r) => { if (s.charm < cost || s.abil[key].cd > 0) return false; let best = null; for (const q of E) if (Math.abs(lens(q) - lens(e)) < 4) { const v = near(q.x, q.y, r); if (!best || v > best.v) best = { q, v }; } return best && best.v >= want && g.act({ type: 'ability', key, x: best.q.x, y: best.q.y }).ok; };
    const far = lens(lead), panic = far < 5;
    if (far < 13) cast('light', 60, bossy && lens(bossy) < 14 ? bossy : lead, panic ? 1 : 6, 1.7);
    if (far < 8) cast('shirts', 40, lead, panic ? 1 : 6, 2.6);
    if (far < 5) cast('smile', 30, lead, 1, 2);
    if (s.charm > 92) cast('shirts', 40, lead, 4, 2.6);
  }
  if (st.rewind) {
    const recent = (mind.dreams = mind.dreams && mind.dreams.n === s.night ? mind.dreams : { n: s.night, L: [] }).L; recent.push([s.nightT, s.dream]);
    const then = recent.filter(q => q[0] <= s.nightT - 8).pop() || recent[0], lost = then[1] - s.dream;
    if (lost >= Math.min(4, Math.max(2, s.dream)) && s.abil.repeat.uses < 1 + perk(s, 'rewind')) { if (g.act({ type: 'ability', key: 'repeat' }).ok) { mind.dreams = null; return nightThink(g, st, mind); } }
  }
  if (st.hero && lead && !(s.hero.rest > 0)) {
    if (secs % 3 === 0) {
      // stand beside the road, near the house or near whatever is hidden, and give way when bitten
      const hid = E.filter(e => ENEMIES[e.key].hidden && !(e.revealT > 0)).sort((a, b) => lens(a) - lens(b))[0], t = hid && lens(hid) < 16 ? hid : lead, p = g.map.paths[t.path], q = pathAt(p, t.fly ? p.len - 4 : Math.min(p.len - 3, Math.max(p.len - 14, t.d + 2)));
      const back = s.hero.hp < 45; g.act({ type: 'hero', x: q.x + q.dy * 1.3 + (back ? -q.dy * 3 : 0), y: q.y - q.dx * 1.3 });
    }
  }
  for (const k of GOOD_KEYS) { const c = capacity(s, k), h = stored(s, k); if (st.industry && h > c * 0.8 && !(k === 'silver' && !st.silver)) g.act({ type: 'goods', good: k, n: Math.floor(c * 0.3) }); }
  // Money burning a hole in the pocket. Once anybody has got through, all of it goes on the lawn, and the lesson is remembered.
  if (!mind.last || mind.last.n !== s.night) mind.last = { n: s.night, dream: s.dream, hurt: false };
  if (s.dream < mind.last.dream) { mind.last.dream = s.dream; if (!mind.last.hurt) { mind.last.hurt = true; mind.fear = Math.min(2.5, mind.fear * 1.3); } }
  if (s.cash > 160 && secs % (mind.last.hurt ? Math.min(6, st.pace) : st.pace) === 0 && s.nightT > 4) defend(g, st, mind, st.simple ? 0 : 20, st.simple || mind.last.hurt || left(s) < 1 ? 0.9999 : left(s) > 2 ? 0.94 : 0.985);
}

/** Advance a live game to the eve of night n by playing it. For screenshots and tests. */
export function setup(g, style, n) {
  const st = STYLES[style] || STYLES.steady, mind = newMind(g);
  while (g.s.night < n && g.s.phase === 'day') {
    g.s.dream = g.s.dreamMax; day(g, st, mind); g.act({ type: 'night' });
    let t = 0; while (g.s.phase === 'night' && t < 12000) { g.step(); if (++t % 15 === 0) nightThink(g, st, mind); g.s.dream = g.s.dreamMax; g.events.length = 0; }
  }
  day(g, st, mind); g.events.length = 0;
}

if (typeof process !== 'undefined' && process.argv && process.argv[1] && process.argv[1].endsWith('bot.js')) {
  const [ch = 'all', diff = 'normal', style = 'all', seeds = '3'] = process.argv.slice(2);
  for (const c of ch === 'all' ? CHAPTER_KEYS : [ch]) for (const y of style === 'all' ? Object.keys(STYLES) : [style]) {
    const rs = []; for (let i = 1; i <= +seeds; i++) rs.push(play({ chapter: c, difficulty: diff, style: y, seed: i * 101, log: +seeds === 1 }));
    console.log(c.padEnd(10), diff, y.padEnd(8), rs.map(r => `${r.won ? 'WON ' : 'lost'} n${r.night}/${CHAPTERS[c].nights.length} dream ${Math.round(r.dream)}/${r.max} worth ${r.worth}`).join(' | '));
  }
}
