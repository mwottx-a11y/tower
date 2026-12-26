// A guest with no manners at all: he presses everything, in any order, with whatever is in his pockets.
// Every seed is fixed, so a failure can be repeated: the message names the seed, the night and the last few things he did.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/sim/game.js';
import { DT, hqCap, perk } from '../src/sim/state.js';
import { statRow, STRUCTS } from '../src/data/structures.js';
import { CHAPTERS, CHAPTER_KEYS, unlocked } from '../src/data/chapters.js';
import { ENEMIES } from '../src/data/enemies.js';
import { GOOD_KEYS, STOCK_KEYS, DIFFICULTY, ECON } from '../src/data/goods.js';
import { PERK_KEYS } from '../src/data/perks.js';
import { ABILITY_KEYS, CHARM } from '../src/data/abilities.js';
import { EVENTS } from '../src/data/dayevents.js';
import { rnd } from '../src/sim/rng.js';
import { towerStats, forecast } from '../src/sim/combat.js';
import { netWorth } from '../src/sim/economy.js';

// ───────── the auditor ─────────
/** Every number finite, nothing that JSON would lose. */
function plain(v, at = 's') {
  if (typeof v === 'number') { if (!Number.isFinite(v)) assert.fail(`${at} is ${v}`); }
  else if (v && typeof v === 'object') {
    if (Array.isArray(v)) for (let i = 0; i < v.length; i++) plain(v[i], `${at}[${i}]`);
    else { if (Object.getPrototypeOf(v) !== Object.prototype) assert.fail(`${at} is not a plain object`); for (const k in v) plain(v[k], `${at}.${k}`); }
  } else if (v === undefined || typeof v === 'function' || typeof v === 'bigint' || typeof v === 'symbol') assert.fail(`${at} is ${typeof v}`);
}
const near = (a, b, e, m) => { if (!(Math.abs(a - b) <= e)) assert.fail(`${m}: ${a} should be ${b}`); };
const between = (v, a, b, m) => { if (!(v >= a - 1e-9 && v <= b + 1e-9)) assert.fail(`${m}: ${v} is not within ${a}..${b}`); };
const held = (s, g) => s.structs.reduce((a, st) => a + (st.stock[g] || 0), 0) + s.capsules.reduce((a, c) => a + (c.good === g ? c.n : 0), 0);
const books = s => [s.ledger, ...s.books];
/** Goods in hand less goods the books say came and went: must never change. */
const goodsBase = (s, g) => books(s).reduce((a, b) => { const f = k => (b[k] && b[k][g]) || 0; return a - f('made') - f('bought') + f('used') + f('sold') + f('lost'); }, held(s, g));
const IN = ['bounty', 'tips', 'sales', 'speakeasy', 'trades', 'bonds', 'events', 'stipend', 'refunds'], OUT = ['built', 'bribes', 'interest', 'stolen'];
/** Money in hand, at cost, less what the books say came and went: must never change either. */
const cashBase = s => books(s).reduce((a, b) => a - IN.reduce((q, k) => q + (b[k] || 0), 0) + OUT.reduce((q, k) => q + (b[k] || 0), 0),
  s.cash - s.debt + s.bonds * ECON.bondCost + STOCK_KEYS.reduce((a, k) => a + Math.max(0, s.stock[k].cost), 0));

function audit(g, base) {
  const s = g.s;
  plain(s);
  for (const k of GOOD_KEYS) near(goodsBase(s, k), base.goods[k], 1e-6, `${k} is conserved`);
  near(cashBase(s), base.cash - s.flags.lent, 0.05, 'the books and the purse agree');
  between(s.cash, 0, 1e12, 'cash'); between(s.debt, 0, 1e12, 'debt'); between(s.dream, 0, s.dreamMax, 'dream'); between(s.charm, 0, CHARM.max, 'charm'); between(s.heat, 0, 100, 'heat');
  between(s.bonds, 0, ECON.bondMax, 'bonds'); between(s.hero.x, 0, g.map.w - 1, 'hero x'); between(s.hero.y, 0, g.map.h - 1, 'hero y');
  assert.ok(Number.isFinite(netWorth(s)));
  for (const k of STOCK_KEYS) { const q = s.stock[k]; between(q.pos, -ECON.maxPosition, ECON.maxPosition, k); between(q.p, 2, 1e4, k); if (!q.pos) assert.equal(q.cost, 0); assert.ok(q.pos * q.cost >= 0); }
  // one number, one thing
  const ids = new Set();
  for (const list of [s.structs, s.enemies, s.shots, s.zones, s.cars, s.capsules]) for (const o of list) { assert.ok(!ids.has(o.id), `two things are number ${o.id}`); assert.ok(o.id < s.nextId); ids.add(o.id); }
  // tubes
  const by = new Map(s.structs.map(st => [st.id, st])), due = {};
  for (const c of s.capsules) { assert.ok(c.n > 0 && by.has(c.to), 'a capsule is going somewhere'); for (const id of c.route.slice(c.leg)) assert.ok(by.has(id), 'by way of somewhere'); due[c.to + c.good] = (due[c.to + c.good] || 0) + c.n; }
  for (const st of s.structs) {
    let p = st, hops = 0;
    while (p.parent !== null) { p = by.get(p.parent); assert.ok(p && ++hops < 200, 'the tubes go round in circles'); }
    assert.equal(p.id, st.comp); assert.equal(hops, st.depth);
    const room = st.kind === 'hq' ? hqCap(s) : statRow(st).store || 0;
    for (const k of GOOD_KEYS) {
      if ((st.stock[k] || 0) < 0) assert.fail(`${st.key} holds ${st.stock[k]} ${k}`);
      near(st.inc[k] || 0, due[st.id + k] || 0, 1e-6, `${k} promised to ${st.key}`);
      if (room && (st.stock[k] || 0) + (st.inc[k] || 0) > room + 1e-6) assert.fail(`${st.key} is overfull of ${k}: ${st.stock[k]} + ${st.inc[k]} of ${room}`);
    }
    for (const f of ['lock', 'out', 'cd', 'silence', 'servT']) if (st[f] < -60) assert.fail(`${st.key} ${f} ${st[f]}`);
    if (st.lock < 0 || st.silence < 0 || st.servT < 0) assert.fail(`${st.key} has a timer below nothing`);
    if (st.kind === 'tower') { const t = towerStats(s, st); assert.ok(Number.isFinite(t.dps) && Number.isFinite(t.dpsAll) && t.dps >= 0); }
  }
  // guests
  for (const e of s.enemies) {
    between(e.d, 0, e.len, `${e.key} on the road`); between(e.hp, 0, e.max, `${e.key} hp`); between(e.max, 0, e.max0 * 4, `${e.key} max`);
    for (const k of ['stunT', 'danceT', 'charmT', 'slowT', 'weepT', 'markT', 'revealT', 'burnT', 'hasteT', 'chargeT', 'moonT', 'invT', 'lockT']) between(e[k], 0, 6, `${e.key} ${k}`);
    between(e.slow, 0, 0.75, 'slow'); assert.ok(e.path < g.map.paths.length); if (e.boss) assert.equal(e.charmT, 0);
  }
  if (s.phase !== 'night' && s.phase !== 'lost') for (const k of ['enemies', 'shots', 'zones', 'cars']) assert.equal(s[k].length, 0, `${k} by daylight`);
}

// ───────── the guest ─────────
const JUNK = [NaN, -1, 0, 0.5, 1e9, -1e9, Infinity, -Infinity, 'abc', '3', '', null, undefined, {}, [], [4], true, 'constructor', '__proto__', 'toString', 2 ** 53, -0, 1e308];
function mischief(g, dice, wild) {
  const R = n => Math.floor(rnd(dice) * n), one = a => a[R(a.length)], junk = v => (rnd(dice) < wild ? one(JUNK) : v), s = g.s;
  const id = () => junk(rnd(dice) < 0.05 ? R(s.nextId + 5) : one(s.structs).id), x = () => junk(R(g.map.w)), y = () => junk(R(g.map.h)), good = () => junk(one(GOOD_KEYS)), some = m => junk((rnd(dice) < 0.5 ? 1 : -1) * (1 + R(m)));
  const spot = () => { const e = s.enemies.length && one(s.enemies); return e ? { x: junk(e.x), y: junk(e.y) } : { x: x(), y: y() }; };
  const key = () => { const a = unlocked(s.chapter, s.night); return junk(rnd(dice) < 0.9 ? one(a) : one(Object.keys(STRUCTS))); };
  // beside something already standing, more often than not, so that networks form
  const plot = () => { if (rnd(dice) < 0.3) return { x: x(), y: y() }; const st = one(s.structs); return { x: junk(st.x - 3 + R(8)), y: junk(st.y - 3 + R(8)) }; };
  const T = {
    build: 30, upgrade: 24, sell: 5, mode: 3, toggle: 2, serve: 3, thumb: 3, ability: 8, hero: 5, goods: 8, trade: 5, close: 2, bond: 2, borrow: 2, repay: 2, bribe: 1, choice: 2, party: 1, reserve: 1, autosell: 1, retry: 0.1, nonsense: 0.5,
  };
  let pick = rnd(dice) * Object.values(T).reduce((a, b) => a + b), type;
  for (type in T) if ((pick -= T[type]) < 0) break;
  const a = { type };
  switch (type) {
    case 'build': Object.assign(a, { key: key() }, plot()); break;
    case 'upgrade': a.id = id(); a.branch = junk(one(['a', 'b'])); break;
    case 'sell': case 'toggle': case 'serve': case 'thumb': a.id = id(); break;
    case 'mode': a.id = id(); a.mode = junk(one(['first', 'last', 'strong', 'near'])); break;
    case 'ability': a.key = junk(one(ABILITY_KEYS)); Object.assign(a, spot()); break;
    case 'hero': Object.assign(a, spot()); break;
    case 'goods': a.good = good(); a.n = some(40); break;
    case 'trade': a.sym = junk(one(STOCK_KEYS)); a.n = some(60); break;
    case 'close': a.sym = junk(one(STOCK_KEYS)); break;
    case 'bond': case 'borrow': case 'repay': a.n = some(type === 'bond' ? 14 : 400); break;
    case 'choice': a.i = junk(R(4)); break;
    case 'party': a.level = junk(R(5)); break;
    case 'reserve': a.good = good(); a.n = some(80); break;
    case 'autosell': a.good = good(); a.on = junk(rnd(dice) < 0.5); break;
  }
  return a;
}
const show = a => JSON.stringify(a, (k, v) => (typeof v === 'number' && !Number.isFinite(v) ? String(v) : v));

/** The state as text, without the things a rewind is allowed to change. */
const still = s => JSON.stringify({ ...s, mkt: { ...s.mkt, rng: 0 }, stats: { ...s.stats, rewinds: 0 }, abil: { ...s.abil, repeat: 0 } });

/** One reckless summer. Returns counts of what was accepted. */
function summer(seed, { chapter, difficulty = 'normal', perks = [], nights = 2, night = 1, cash, endless = false, wild = 0.08, longest = 900, quiet = false }) {
  const dice = { rng: seed * 7919 }, g = new Game({ chapter, difficulty, seed, perks, endless }), diary = [], done = {}, film = new Map(); let kept = 0;
  g.s.night = night; if (cash) g.s.cash = cash; if (cash) g.s.structs[0].stock.silver = 60; g.s.flags.lent = 0;
  g.s.dream = g.s.dreamMax = quiet ? 1e6 : g.s.dreamMax;                   // `quiet`: nobody minds losing
  const base = { goods: Object.fromEntries(GOOD_KEYS.map(k => [k, goodsBase(g.s, k)])), cash: cashBase(g.s) };
  const act = () => {
    const a = mischief(g, dice, wild), ev = g.s.event && EVENTS[g.s.event];
    diary.push(`${g.s.phase} ${g.s.nightT.toFixed(1)} ${show(a)}`); if (diary.length > 12) diary.shift();
    // what the evening looked like at each second we may be sent back to
    const again = a.type === 'ability' && a.key === 'repeat' && g.s.phase === 'night', old = again ? new Map(film) : null;
    const r = g.act(a);
    if (again && r.ok) { const was = old.get(r.t); assert.ok(was === undefined || was === still(g.s), 'the past is repeated exactly'); kept = 0; }
    assert.ok(r && typeof r.ok === 'boolean', 'an answer'); if (!r.ok) assert.ok(typeof r.why === 'string' && r.why.length > 3, 'a reason');
    if (r.ok) { done[a.type] = (done[a.type] || 0) + 1; if (a.type === 'choice') g.s.flags.lent += (ev.choices[a.i].fx || {}).debt || 0; }
    return r;
  };
  try {
    for (let n = 0; n < nights && (g.s.phase === 'day' || g.s.phase === 'lost'); n++) {
      if (g.s.phase === 'lost') { assert.ok(g.act({ type: 'retry' }).ok); audit(g, base); }
      for (let i = 0; i < (quiet ? 500 : 120); i++) { act(); if (i % 10 === 0) { g.step(); g.events.length = 0; } if (i % 40 === 0) audit(g, base); }
      if (g.s.phase !== 'day') continue;
      forecast(g.s); assert.ok(g.act({ type: 'night' }).ok); diary.push('dusk');
      let steps = 0, copy = null; film.clear();
      while (g.s.phase === 'night') {
        if (rnd(dice) < (quiet ? 0.08 : 0.03)) act();
        if (g.s.phase !== 'night') break;
        g.step(); steps++;
        if (seed % 4 === 0 && g.past.length && g.past[g.past.length - 1].t === g.s.nightT && kept !== g.s.nightT) { film.set(kept = g.s.nightT, still(g.s)); if (film.size > 20) film.delete(film.keys().next().value); }
        if (steps % 150 === 0) audit(g, base);
        if (steps % 1100 === 350) copy = new Game({ load: g.save() });       // a twin, raised apart
        if (copy) { for (let i = 0; i < 45 && g.s.phase === 'night'; i++) { g.step(); copy.step(); steps++; } assert.ok(JSON.stringify(copy.s) === JSON.stringify(g.s), 'saved and loaded, the evening goes on the same'); copy = null; }
        for (const e of g.events) plain(e, 'event ' + e.e); g.events.length = 0;
        assert.ok(steps * DT < longest, `the night has lasted ${longest} s: ${g.s.enemies.map(e => `${e.key} ${Math.round(e.hp)}/${Math.round(e.max)} at ${e.d.toFixed(1)}`).slice(0, 6)}`);
      }
      audit(g, base);
    }
    if (g.s.phase === 'won') { for (let i = 0; i < 60; i++) { act(); g.step(); } assert.equal(g.s.phase, 'won'); audit(g, base); }   // nothing may be done to a summer that is over
  } catch (e) { e.message = `seed ${seed} ${chapter} night ${g.s.night} t ${g.s.nightT.toFixed(2)}: ${e.message}\n  ${diary.join('\n  ')}`; throw e; }
  return done;
}

const N = +process.env.FUZZ || 1;                                          // FUZZ=20 node --test test/fuzz.test.js for a longer evening
for (const [c, chapter] of CHAPTER_KEYS.entries()) test(`${chapter}: a guest who presses everything`, () => {
  const all = {};
  for (let j = 0; j < 2 * N; j++) {
    const i = j + c;
    const seed = 100 * (c + 1) + i, perks = i % 3 === 0 ? [] : PERK_KEYS.filter((k, j) => (seed * 31 + j * 17) % 3 !== 0);
    const d = summer(seed, { chapter, perks, difficulty: Object.keys(DIFFICULTY)[i % 3], night: 1 + (i * 3) % CHAPTERS[chapter].nights.length, cash: i % 3 === 1 ? 0 : 20000, nights: 2, endless: i % 3 === 2, wild: i % 2 ? 0.25 : 0.05 });
    for (const k in d) all[k] = (all[k] || 0) + d[k];
  }
  // and once with a purse and a Dream without bottom, so that whole evenings are played out
  const d = summer(900 + c * 3, { chapter, perks: c % 2 ? PERK_KEYS : [], night: c < 2 ? 14 + c : CHAPTERS[chapter].nights.length, endless: c < 2, cash: 100000, nights: 1, quiet: true, longest: 1200 });
  for (const k in d) all[k] = (all[k] || 0) + d[k];
  for (const k of ['build', 'upgrade', 'sell', 'goods', 'trade', 'ability']) assert.ok(all[k] > 0, `${k} never once worked`);
});

// ───────── what he found, and what was found while looking ─────────
test('words that every object knows are not goods, shares or choices', () => {
  const g = new Game({}), before = JSON.stringify(g.s);
  for (const w of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) for (const a of [{ type: 'goods', good: w, n: 5 }, { type: 'goods', good: w, n: -5 }, { type: 'trade', sym: w, n: 5 }, { type: 'close', sym: w }, { type: 'build', key: w, x: 9, y: 9 }]) assert.equal(g.act(a).ok, false, JSON.stringify(a));
  assert.equal(JSON.stringify(g.s), before);
  g.s.event = Object.keys(EVENTS)[0];
  for (const i of ['length', 'map', null, '', [], 1.5, -1, 99]) assert.equal(g.act({ type: 'choice', i }).ok, false, `choice ${i}`);
  assert.ok(g.s.event, 'and the caller still waits');
});
test('a brisk evening does not send the guests home thirsty', () => {
  // the first night of West Egg can be over in forty seconds; the drinks must be poured by the time the last guest arrives
  const g = new Game({}); g.s.structs[0].stock.cocktail = 60;
  assert.ok(g.act({ type: 'party', level: 2 }).ok && g.act({ type: 'night' }).ok);
  const last = g.s.spawns[g.s.spawns.length - 1].t; assert.ok(last < 35);
  while (g.s.phase === 'night') { g.step(); g.s.dream = g.s.dreamMax; if (g.s.nightT > last + 0.5) { g.s.enemies = []; g.s.spawnI = g.s.spawns.length; } }
  assert.equal(g.s.books[0].tips, 300);
});
test('a gift the cellar cannot hold is said to be so', () => {
  const g = new Game({}), key = Object.keys(EVENTS).find(k => EVENTS[k].choices.some(c => ((c.fx || {}).goods || {}).shine > 0)), i = EVENTS[key].choices.findIndex(c => ((c.fx || {}).goods || {}).shine > 0);
  g.s.event = key; g.s.structs[0].stock.shine = 55; g.s.cash = 1000; g.events.length = 0;
  assert.ok(g.act({ type: 'choice', i }).ok);
  assert.equal(g.s.structs[0].stock.shine, 60); assert.ok(g.events.some(e => e.e === 'toast' && /would fit/.test(e.text)));
});
