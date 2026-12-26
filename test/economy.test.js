// The accounts must balance. Run with: node --test test/
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/sim/game.js';
import { DT, createState } from '../src/sim/state.js';
import { getMap } from '../src/sim/map.js';
import * as eco from '../src/sim/economy.js';
import { canBuild, build, costOf, sellValue, upgradeCost } from '../src/sim/build.js';
import { GOODS, GOOD_KEYS, STOCK_KEYS, ECON, PARTIES } from '../src/data/goods.js';
import { STRUCTS } from '../src/data/structures.js';
import { EVENTS } from '../src/data/dayevents.js';

const near = (a, b, e = 1e-6, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} expected ${b}, got ${a}`);
const flush = g => g.events.splice(0);

/** Every unit of a good, wherever it may be. */
function everywhere(s, good) {
  let v = 0;
  for (const st of s.structs) v += st.stock[good] || 0;
  for (const c of s.capsules) if (c.good === good) v += c.n;
  return v;
}
const flow = (s, field, good) => (s.ledger[field] ? s.ledger[field][good] || 0 : 0) + s.books.reduce((a, b) => a + (b[field] ? b[field][good] || 0 : 0), 0);
function audit(s, start, note = '') {
  for (const g of GOOD_KEYS)
    near(everywhere(s, g), start[g] + flow(s, 'made', g) + flow(s, 'bought', g) - flow(s, 'used', g) - flow(s, 'sold', g) - flow(s, 'lost', g), 1e-6, `${note} ${g}:`);
  // promises match what is actually in the tubes
  const due = {};
  for (const c of s.capsules) due[c.to + c.good] = (due[c.to + c.good] || 0) + c.n;
  for (const st of s.structs) for (const g of GOOD_KEYS) {
    near(st.inc[g] || 0, due[st.id + g] || 0, 1e-6, `${note} inc of ${st.key} ${g}:`);
    assert.ok((st.stock[g] || 0) >= 0, 'nothing goes negative');
  }
}
const holdings = s => Object.fromEntries(GOOD_KEYS.map(g => [g, everywhere(s, g)]));

/** A chapter with money, a full moon and everything unlocked that the chapter allows on this night. */
function sandbox(chapter = 'westegg', { night = 5, cash = 50000, ...opts } = {}) {
  const g = new Game({ chapter, ...opts });
  g.s.night = night; g.s.cash = cash; g.s.moon = 4;
  return g;
}
/** Start the night, but nobody comes and the party never ends. */
function longNight(g) {
  const r = g.act({ type: 'night' }); assert.ok(r.ok, r.why);
  g.s.spawns = [{ t: 1e6, key: 'crasher', path: 0 }]; g.s.spawnI = 0;
}
const run = (g, secs, each) => { for (let i = 0, n = Math.round(secs / DT); i < n; i++) { g.step(); if (each) each(g.s, i); } };
function place(g, key, x, y) { const r = g.act({ type: 'build', key, x, y }); assert.ok(r.ok, `${key} at ${x},${y}: ${r.why}`); return g.s.structs.find(q => q.id === r.id); }
const by = (g, id) => g.s.structs.find(q => q.id === id);

// ───────────────────────── tubes ─────────────────────────
test('the house reaches 5.2 tiles from its walls, and junctions go further', () => {
  const g = sandbox();                                              // house covers x 1..4, y 6..10
  const a = place(g, 'moondish', 9, 7);                             // 9 - 4.5 = 4.5 away
  const far = place(g, 'moondish', 17, 7);
  assert.equal(a.parent, 0); assert.equal(a.comp, 0); assert.equal(a.depth, 1);
  assert.equal(far.parent, null); assert.equal(far.comp, far.id);
  const j = place(g, 'junction', 13, 7);
  assert.equal(j.parent, a.id); assert.equal(j.depth, 2);           // 4 from the dish: the junction's own reach carries it
  assert.equal(far.parent, j.id); assert.equal(far.comp, 0); assert.equal(far.depth, 3);
  assert.equal(canBuild(g.s, g.map, 'champagne', 17, 9).link, j.id);
  assert.equal(canBuild(g.s, g.map, 'champagne', 20, 16).link, null);
});

test('towers are leaves: they never carry the tubes onward', () => {
  const g = sandbox();
  const t = place(g, 'champagne', 8, 7), d = place(g, 'moondish', 12, 7);
  assert.equal(t.comp, 0); assert.notEqual(d.comp, 0);
});

test('an island keeps its own tree and its goods still move', () => {
  const g = sandbox();
  const d1 = place(g, 'moondish', 17, 9), d2 = place(g, 'moondish', 17, 10), st = place(g, 'still', 18, 11), c = place(g, 'cellar', 20, 10);
  for (const q of [d1, d2, st]) assert.equal(q.comp, c.id, 'rooted at the cellar');
  const start = holdings(g.s);
  longNight(g); run(g, 40);
  assert.ok(by(g, c.id).stock.shine >= 5, 'the still fills the cellar');
  audit(g.s, start, 'island');
});

// ───────────────────────── chains ─────────────────────────
test('two dishes, a still and a speakeasy turn moonlight into cash', () => {
  const g = sandbox();
  place(g, 'moondish', 8, 6); place(g, 'moondish', 8, 5);
  const still = place(g, 'still', 6, 5), bar = place(g, 'speakeasy', 6, 10);
  const start = holdings(g.s), cash = g.s.cash;
  longNight(g); run(g, 60);
  const s = g.s;
  near(s.ledger.made.moonlight, 2 * 60 * 1.5 * 1.5 / 1.9, 12, 'moonlight');      // full moon, beside the pool
  assert.ok(s.ledger.made.shine >= 26, `shine ${s.ledger.made.shine}`);
  assert.ok(s.ledger.speakeasy > 120, `takings ${s.ledger.speakeasy}`);
  near(s.cash - cash, s.ledger.speakeasy, 1e-6, 'cash');
  assert.ok(eco.stored(s, 'shine') >= s.reserve.shine, 'the reserve is kept');
  near(s.heat, s.ledger.sold.shine * STRUCTS.speakeasy.lv[0].heat, 1e-6, 'heat per sale');
  assert.equal(by(g, still.id).idle === 'off', false); assert.ok(by(g, bar.id));
  audit(s, start, 'chain');
});

test('ash and moonlight become silver, and silver becomes ammunition', () => {
  const g = sandbox('ashes', { night: 2 });
  for (const [x, y] of [[20, 13], [21, 13], [20, 14], [21, 14], [22, 14]]) place(g, 'dredge', x, y);
  place(g, 'moondish', 23, 13); place(g, 'foundry', 24, 12);
  const gun = place(g, 'typewriter', 20, 10);
  const start = holdings(g.s);
  longNight(g); run(g, 45);
  assert.ok(g.s.ledger.made.silver >= 8, `silver ${g.s.ledger.made.silver}`);
  assert.ok(by(g, gun.id).stock.silver >= 4 && by(g, gun.id).stock.silver <= 9, `gun has ${by(g, gun.id).stock.silver}`);
  audit(g.s, start, 'foundry');
});

test('ammunition comes before shopkeeping', () => {
  const g = sandbox();
  g.s.reserve.shine = 0;
  const beam = place(g, 'moonbeam', 9, 7); place(g, 'speakeasy', 6, 11); place(g, 'press', 6, 4);
  longNight(g); run(g, 5);
  assert.ok(by(g, beam.id).stock.shine >= 4);
});

test('storage caps stall producers, and selling frees them', () => {
  const g = sandbox();
  const d = place(g, 'moondish', 7, 6);
  longNight(g);
  run(g, 150);
  assert.equal(eco.stored(g.s, 'moonlight'), 60);
  assert.equal(by(g, d.id).idle, 'full'); assert.equal(by(g, d.id).stock.moonlight, 4, 'four batches in the tray');
  const made = g.s.ledger.made.moonlight;
  assert.ok(g.act({ type: 'goods', good: 'moonlight', n: 30 }).ok);
  run(g, 10);
  assert.ok(g.s.ledger.made.moonlight > made);
});

test('padlocks idle a building and then come off', () => {
  const g = sandbox();
  place(g, 'moondish', 8, 6); place(g, 'moondish', 8, 5); const st = place(g, 'still', 6, 5);
  longNight(g); run(g, 20);
  by(g, st.id).lock = 14; run(g, 1); const made = g.s.ledger.made.shine;
  run(g, 12);
  assert.equal(by(g, st.id).idle, 'lock'); assert.equal(g.s.ledger.made.shine, made);
  run(g, 8);
  assert.equal(by(g, st.id).lock, 0); assert.ok(g.s.ledger.made.shine > made);
});

test('a building switched off neither works nor orders', () => {
  const g = sandbox();
  place(g, 'moondish', 8, 6); const st = place(g, 'still', 6, 5);
  assert.ok(g.act({ type: 'toggle', id: st.id }).ok);
  longNight(g); run(g, 20);
  assert.equal(g.s.ledger.made.shine, 0); assert.equal(by(g, st.id).idle, 'off'); assert.ok(!by(g, st.id).stock.moonlight);
  assert.ok(eco.stored(g.s, 'moonlight') > 5);
});

test('pools and phases of the moon', () => {
  const g = sandbox(); g.s.cash = 1e5;
  const wet = place(g, 'moondish', 8, 5), dry = place(g, 'moondish', 10, 5);
  near(eco.workRate(g.s, g.map, wet) / eco.workRate(g.s, g.map, dry), 1.5);
  g.s.moon = 0; near(eco.workRate(g.s, g.map, dry), 0.4);
});

// ───────────────────────── breaking things ─────────────────────────
test('selling a junction mid-flow strands an island, loses nothing it need not, and the books balance', () => {
  const g = sandbox();
  const start = holdings(g.s);
  const j = place(g, 'junction', 9, 7);
  const ds = [[13, 5], [13, 6], [13, 7], [12, 8]].map(([x, y]) => place(g, 'moondish', x, y));
  place(g, 'still', 6, 5);
  assert.ok(ds.every(d => d.comp === 0));
  longNight(g); run(g, 12);
  assert.ok(g.s.capsules.length > 0, 'something is in the tubes');
  const before = GOOD_KEYS.reduce((a, k) => a + everywhere(g.s, k), 0);
  assert.ok(g.act({ type: 'sell', id: j.id }).ok);
  assert.equal(GOOD_KEYS.reduce((a, k) => a + everywhere(g.s, k), 0), before, 'nothing spilled while there was room');
  assert.ok(ds.every(d => by(g, d.id).comp !== 0), 'cut off');
  audit(g.s, start, 'cut');
  for (const c of g.s.capsules) for (const id of c.route) assert.ok(by(g, id), 'no capsule heads for a hole in the ground');
  const cellar = eco.stored(g.s, 'moonlight');
  run(g, 30); audit(g.s, start, 'after');
  assert.ok(ds.every(d => by(g, d.id).idle === 'full'), 'the island stalls, full');
  assert.ok(eco.stored(g.s, 'moonlight') <= cellar + 5);
  place(g, 'junction', 9, 7); run(g, 20);
  assert.ok(ds.every(d => by(g, d.id).comp === 0)); audit(g.s, start, 'mended');
});

test('selling the destination turns capsules back to storage', () => {
  const g = sandbox('westegg', { night: 5 });
  const start = holdings(g.s);
  g.s.reserve.shine = 0;
  const bar = place(g, 'speakeasy', 7, 11);
  longNight(g);
  while (!g.s.capsules.length) g.step();
  run(g, 0.4);
  assert.ok(g.act({ type: 'sell', id: bar.id }).ok); audit(g.s, start, 'sold bar');
  run(g, 5);
  assert.equal(g.s.capsules.length, 0); audit(g.s, start, 'home again');
  assert.equal(eco.stored(g.s, 'shine') + flow(g.s, 'sold', 'shine'), 10);
});

test('a full house loses what it cannot hold, and says so in the books', () => {
  const g = sandbox();
  const c = place(g, 'cellar', 7, 7);
  assert.ok(g.act({ type: 'goods', good: 'ash', n: -100 }).ok);
  assert.equal(eco.stored(g.s, 'ash'), 100); assert.equal(eco.capacity(g.s, 'ash'), 100);
  const r = g.act({ type: 'sell', id: c.id });
  assert.equal(r.lost, 40); assert.equal(g.s.ledger.lost.ash, 40); assert.equal(eco.stored(g.s, 'ash'), 60);
});

test('conservation holds through a whole messy campaign', () => {
  const g = new Game({ chapter: 'westegg', difficulty: 'easy', seed: 77 });
  const s0 = holdings(g.s);
  g.s.cash = 6000; g.s.night = 3;
  place(g, 'moondish', 8, 5); place(g, 'moondish', 9, 6); place(g, 'moondish', 8, 6); place(g, 'moondish', 9, 5);
  place(g, 'still', 6, 4); place(g, 'speakeasy', 6, 11); place(g, 'cellar', 10, 11);
  for (const [x, y] of [[10, 9], [10, 10], [8, 12], [14, 9], [14, 7], [16, 5]]) place(g, 'champagne', x, y);
  const beam = place(g, 'moonbeam', 10, 8);
  assert.ok(g.act({ type: 'party', level: 1 }).ok); g.act({ type: 'serve', id: beam.id });
  for (let n = 0; n < 3 && g.s.phase === 'day'; n++) {
    let i = 0;
    const r = g.runNight(400, h => {
      if (++i % 97 === 0) audit(h.s, s0, `night ${h.s.night}`);
      if (i === 500) { const c = h.s.structs.find(q => q.key === 'cellar'); if (c) h.act({ type: 'sell', id: c.id }); }
      if (i === 700) h.act({ type: 'build', key: 'cellar', x: 10, y: 11 });
      if (i === 900) h.act({ type: 'goods', good: 'shine', n: -5 });
    });
    assert.ok(r.over, 'the night ends');
    audit(g.s, s0, 'dawn');
  }
  assert.ok(g.s.books.length >= 1);
});

// ───────────────────────── money ─────────────────────────
test('cash is exactly what the books say it is', () => {
  const g = sandbox('westegg', { night: 4, cash: 3000 });
  const c0 = g.s.cash; g.s.event = null;
  place(g, 'moondish', 8, 5); place(g, 'still', 6, 4); place(g, 'speakeasy', 6, 11);
  for (const [x, y] of [[10, 9], [10, 10], [8, 12], [14, 9]]) place(g, 'champagne', x, y);
  g.act({ type: 'party', level: 2 }); g.act({ type: 'goods', good: 'cocktail', n: -10 });
  g.act({ type: 'trade', sym: 'EGG', n: 5 }); g.s.heat = 20; g.act({ type: 'bribe' });
  g.runNight(400, h => { if (h.s.nightT > 20 && h.s.stock.EGG.pos) h.act({ type: 'close', sym: 'EGG' }); });
  if (g.s.phase === 'lost') assert.fail('the test party was overrun');
  const L = g.s.books[0];
  near(g.s.cash - c0, L.bounty + L.tips + L.sales + L.speakeasy + L.trades + L.bonds + L.events + L.stipend + L.refunds - L.built - L.bribes - L.stolen, 0.01, 'cash:');
});

test('no goods round trip makes money, however lavish the modifiers', () => {
  for (const mods of [[], [{ stat: 'sell', v: 0.25, nights: 1 }]]) for (const good of GOOD_KEYS) for (const n of [1, 7, 60]) {
    const g = new Game({ perks: ['margin'] }); g.s.cash = 1e5; g.s.mods = mods; takeAll(g.s, good);
    const c = g.s.cash, p = g.s.price[good];
    assert.ok(g.act({ type: 'goods', good, n: -n }).ok); assert.ok(g.act({ type: 'goods', good, n }).ok);
    assert.ok(g.s.cash < c, `${good} ×${n}: ${g.s.cash - c}`); near(g.s.price[good], p, 1e-9);
  }
});
const takeAll = (s, good) => eco.takeStored(s, good, 1e9);

test('splitting an order gains nothing', () => {
  const s = createState(); eco.relink(s);
  const whole = eco.quote(s, 'silver', 20); let parts = 0;
  s.structs[0].stock.silver = 20;
  for (let i = 0; i < 20; i++) parts += eco.tradeGoods(s, 'silver', 1).cash;
  near(parts, whole, 0.15);
});

test('pumping the spot price does not fool a druggist', () => {
  const g = sandbox(); const bar = place(g, 'speakeasy', 6, 11);
  const p = eco.barPrice(g.s, bar, 'shine');
  g.act({ type: 'goods', good: 'shine', n: -40 });
  assert.ok(g.s.price.shine > GOODS.shine.base); near(eco.barPrice(g.s, bar, 'shine'), p);
});

test('refunds: today’s money in full, yesterday’s at seventy per cent, and never at night', () => {
  const g = sandbox();
  const c = g.s.cash, t = place(g, 'champagne', 10, 9);
  g.act({ type: 'upgrade', id: t.id });
  assert.equal(sellValue(g.s, t.id).cash, 180);
  g.act({ type: 'sell', id: t.id }); assert.equal(g.s.cash, c, 'a changed mind is free');
  const u = place(g, 'champagne', 10, 9);
  longNight(g); assert.equal(sellValue(g.s, u.id).cash, 63);
  g.s.spawnI = 1; g.step(); assert.equal(g.s.phase, 'day');
  assert.equal(sellValue(g.s, u.id).cash, 63);
  g.act({ type: 'upgrade', id: u.id }); assert.equal(sellValue(g.s, u.id).cash, 63 + 90, 'only today’s part is whole');
});

test('a building bonus or surcharge refunds what was actually paid', () => {
  const g = sandbox(); g.s.mods = [{ stat: 'cost', v: -0.3, nights: 1 }];
  assert.equal(costOf(g.s, 'champagne').cash, 63);
  const t = place(g, 'champagne', 10, 9); g.s.mods = [];
  assert.equal(sellValue(g.s, t.id).cash, 63);
});

test('silver is paid from the cellar and refused without it', () => {
  const g = sandbox(); const t = place(g, 'champagne', 10, 9); g.act({ type: 'upgrade', id: t.id });
  assert.equal(g.act({ type: 'upgrade', id: t.id }).ok, false, 'must choose');
  assert.equal(g.act({ type: 'upgrade', id: t.id, branch: 'a' }).ok, false, 'no silver');
  eco.shelve(g.s, 'silver', 9);
  assert.deepEqual(upgradeCost(g.s, t.id, 'a'), { cash: 230, silver: 4 });
  assert.ok(g.act({ type: 'upgrade', id: t.id, branch: 'a' }).ok);
  assert.equal(eco.stored(g.s, 'silver'), 5); assert.equal(by(g, t.id).branch, 'a');
  assert.equal(g.act({ type: 'upgrade', id: t.id, branch: 'b' }).ok, false);
});

test('canBuild refuses with a reason', () => {
  const g = new Game({}); const why = (k, x, y) => { const r = canBuild(g.s, g.map, k, x, y); assert.equal(r.ok, false, `${k} ${x},${y}`); assert.ok(r.why.length > 5); return r.why; };
  why('champagne', 9, 10); why('champagne', 2, 7); why('champagne', 26, 2); why('champagne', 0, 0); why('still', 27, 17); why('champagne', -1, 3); why('champagne', 1.5, 3);
  why('dredge', 6, 15); why('speakeasy', 6, 11); why('nonsense', 6, 11);
  assert.ok(canBuild(g.s, g.map, 'still', 6, 11).ok);
  assert.ok(build(g.s, g.map, 'moondish', 6, 11).ok); why('still', 5, 10);
  const h = new Game({ chapter: 'ashes' }); assert.ok(canBuild(h.s, h.map, 'dredge', 20, 13).ok); assert.equal(canBuild(h.s, h.map, 'dredge', 19, 14).ok, false);
});

// ───────────────────────── stocks ─────────────────────────
const flat = s => { for (const k of STOCK_KEYS) s.stock[k].p = 40; };

test('wash trades cost two fees and nothing else', () => {
  const g = sandbox('westegg', { cash: 5000 }); const w = eco.netWorth(g.s), c = g.s.cash;
  for (const n of [20, -20]) { assert.ok(g.act({ type: 'trade', sym: 'EGG', n }).ok); assert.ok(g.act({ type: 'close', sym: 'EGG' }).ok); }
  near(g.s.cash, c - 4 * 20 * 40 * ECON.fee, 1e-6); near(eco.netWorth(g.s), w - 64, 1e-6);
  near(g.s.ledger.trades, -64, 1e-6);
  assert.deepEqual([g.s.stock.EGG.pos, g.s.stock.EGG.cost], [0, 0]);
});

test('short proceeds cannot be spent, and shorts need money behind them', () => {
  const g = sandbox('westegg', { cash: 800 }); flat(g.s);
  assert.ok(g.act({ type: 'trade', sym: 'EGG', n: -10 }).ok);
  assert.ok(g.s.cash < 800); assert.equal(g.s.stock.EGG.pos, -10); assert.equal(g.s.stock.EGG.cost, -400);
  g.s.stock.EGG.p = 30; g.act({ type: 'close', sym: 'EGG' });
  near(g.s.cash, 800 - 8 + 100 - 6, 1e-6);
  const poor = sandbox('westegg', { cash: 40 }); flat(poor.s);
  const r = poor.act({ type: 'trade', sym: 'EGG', n: -40 });
  assert.ok(!r.ok || r.n >= -3, 'forty dollars does not buy a war chest');
});

test('trading through zero closes, then opens; limits hold', () => {
  const g = sandbox('westegg', { cash: 9000 }); flat(g.s);
  g.act({ type: 'trade', sym: 'ASH', n: 10 }); g.act({ type: 'trade', sym: 'ASH', n: -25 });
  assert.equal(g.s.stock.ASH.pos, -15); near(g.s.stock.ASH.cost, -600);
  g.act({ type: 'trade', sym: 'ASH', n: -999 }); assert.equal(g.s.stock.ASH.pos, -ECON.maxPosition);
  assert.equal(g.act({ type: 'trade', sym: 'ASH', n: -1 }).ok, false);
  g.act({ type: 'trade', sym: 'ASH', n: 999 }); assert.equal(g.s.stock.ASH.pos, ECON.maxPosition);
});

test('a ruined short is closed by the broker; the shortfall becomes debt, never a negative purse', () => {
  const g = sandbox('westegg', { cash: 700 }); flat(g.s); g.s.dream = g.s.dreamMax = 99;
  g.act({ type: 'trade', sym: 'EGG', n: -40 });
  longNight(g); flush(g);
  g.s.stock.EGG.p = 70; g.step();
  assert.ok(g.events.some(e => e.e === 'margin' && e.sym === 'EGG'));
  assert.equal(g.s.stock.EGG.pos, 0); assert.equal(g.s.cash, 0); assert.ok(g.s.debt > 400, `debt ${g.s.debt}`);
});

/** Play a night's tape without the fighting: each guest arrives, and dies or leaks some seconds later. */
function tape(leakShare, { nights = 1, seed = 5, chapter = 'eastegg', noise = false } = {}) {
  const s = createState({ chapter, seed }); eco.relink(s); s.night = 2;
  const open = [], close = [], map = getMap(chapter);
  for (let n = 0; n < nights; n++) {
    s.phase = 'night'; s.nightT = 0; s.spawnI = 0;
    s.spawns = Array.from({ length: 20 }, (_, i) => ({ t: i * 3, key: i % 4 ? 'flapper' : 'oldmoney', path: 0 }));
    open.push(s.stock.EGG.p); eco.openMarket(s);
    const pending = [];
    for (let i = 0; i < 80 / DT; i++) {
      s.nightT += DT;
      while (s.spawnI < 20 && s.spawns[s.spawnI].t <= s.nightT) { pending.push({ t: s.nightT + 14, key: s.spawns[s.spawnI].key, leak: s.spawnI < 20 * leakShare }); s.spawnI++; }
      while (pending.length && pending[0].t <= s.nightT) { const p = pending.shift(); eco.marketShock(s, p.key, p.leak ? 'leak' : 'kill'); }
      if (!noise) s.mkt.noise = 0;
      eco.stepEconomy(s, map, DT, []);
    }
    close.push(s.stock.EGG.p);
  }
  return { s, open, close };
}
test('a clean night closes below the open, a leaky one above it', () => {
  const clean = tape(0), leaky = tape(0.5);
  assert.ok(clean.close[0] < clean.open[0] * 0.97, `clean ${clean.close[0]}`);
  assert.ok(leaky.close[0] > leaky.open[0] * 1.05, `leaky ${leaky.close[0]}`);
});
test('the market prices most of the massacre in, and more each time, so shorting is not a wage', () => {
  const r = tape(0, { nights: 8 }), falls = r.open.map((o, i) => 1 - r.close[i] / o);
  assert.ok(falls[0] < 0.3, `first night fell ${falls[0]}`);
  assert.ok(falls[7] < 0.045, `eighth night fell ${falls[7]}: no longer worth two fees`);
  assert.ok(r.close[7] > 15, 'and never collapses');
});
test('dusk itself moves nothing: there is no free lunch between one second and the next', () => {
  const g = sandbox(); const p = { ...Object.fromEntries(STOCK_KEYS.map(k => [k, g.s.stock[k].p])) };
  g.act({ type: 'night' });
  for (const k of STOCK_KEYS) { assert.equal(g.s.stock[k].p, p[k]); assert.equal(g.s.stock[k].open, p[k]); }
  g.step(); for (const k of STOCK_KEYS) near(g.s.stock[k].p / p[k], 1, 0.03);
});
test('the ticker stays finite, floored and short', () => {
  const r = tape(0.2, { nights: 12, noise: true });
  for (const k of STOCK_KEYS) { const q = r.s.stock[k]; assert.ok(q.p >= 2 && Number.isFinite(q.p)); assert.ok(q.hist.length <= 240 && q.hist.length > 100); }
});

// ───────────────────────── bonds, loans, law ─────────────────────────
function skipNight(g) { longNight(g); g.s.spawnI = 1; g.step(); assert.equal(g.s.phase, 'day'); g.s.event = null; }

test('bonds pay at dawn and pay back within a chapter', () => {
  const g = sandbox('eastegg', { night: 1, cash: 1000 });
  assert.equal(g.act({ type: 'bond', n: 5 }).n, 5); assert.equal(g.s.cash, 500);
  for (let i = 0; i < 6; i++) skipNight(g);
  const paid = g.s.books.reduce((a, b) => a + b.bonds, 0);
  assert.equal(paid, 6 * 5 * ECON.bondCoupon);
  const back = g.act({ type: 'bond', n: -5 }).cash; assert.ok(paid + back > 500 * 1.5);
  g.s.cash = 1e5; assert.equal(g.act({ type: 'bond', n: 50 }).n, ECON.bondMax); assert.equal(g.act({ type: 'bond', n: 1 }).ok, false);
  longNight(g); g.s.bonds = 0; assert.equal(g.act({ type: 'bond', n: 1 }).ok, false, 'no buying one second before the coupon');
});

test('loans compound, are capped, and are called', () => {
  const g = sandbox('eastegg', { night: 1, cash: 0 });
  const r = g.act({ type: 'borrow', n: 99999 }); const lim = eco.creditLimit(g.s), up = 1 + ECON.loanRate; assert.equal(r.n, lim); assert.equal(g.s.cash, lim);
  assert.equal(g.act({ type: 'borrow', n: 1 }).ok, false);
  skipNight(g); near(g.s.debt, lim * up); skipNight(g); near(g.s.debt, lim * up * up, 0.01);
  assert.equal(g.s.collection, 0);
  g.s.debt = 2000; flush(g); skipNight(g);
  assert.ok(g.s.collection >= 5); assert.ok(Math.abs(g.s.books.at(-1).interest - 2000 * ECON.loanRate) < 0.01);
  const owed = g.s.collection; g.act({ type: 'night' });
  assert.ok(g.s.spawns.filter(q => q.key === 'wolf').length >= owed, 'the boys arrive');
  g.s.cash = 1e5; g.act({ type: 'repay', n: 1e9 }); assert.equal(g.s.debt, 0);
});

test('a bribe cools things down for a price', () => {
  const g = sandbox(); assert.equal(g.act({ type: 'bribe' }).ok, false);
  g.s.heat = 60; const c = eco.bribeCost(g.s); assert.equal(c, 192);
  assert.ok(g.act({ type: 'bribe' }).ok); assert.equal(g.s.heat, 15); assert.equal(g.s.ledger.bribes, 192);
});

// ───────────────────────── parties, press, open bar ─────────────────────────
test('guests are served before the shop, and pay by the glass', () => {
  const g = sandbox('westegg', { night: 3 });
  g.s.structs[0].stock.shine = 16; g.s.reserve.shine = 0; const bar = place(g, 'speakeasy', 6, 11);
  g.act({ type: 'party', level: 1 });
  longNight(g); run(g, 25);
  assert.ok(g.s.drinks > 3 && g.s.drinks < 5, `half way: ${g.s.drinks}`);
  assert.equal(by(g, bar.id).stock.shine || 0, 0, 'the speakeasy waits');
  run(g, 27); assert.equal(g.s.drinks, 8);
  g.s.spawnI = 1; g.step();
  assert.equal(g.s.books[0].tips, Math.round(PARTIES[1].tips * 1.24));
});
test('an unserved party pays in proportion', () => {
  const g = sandbox('westegg', { night: 1 }); g.s.structs[0].stock.shine = 0; g.s.structs[0].stock.cocktail = 4;
  g.act({ type: 'party', level: 1 }); longNight(g); run(g, 55); g.s.spawnI = 1; g.step();
  assert.equal(g.s.books[0].tips, 55);
});

test('the thumb helps, tires, and cannot outrun its limes', () => {
  const make = press => {
    const g = sandbox('westegg', { night: 5 }); g.s.structs[0].stock.shine = 60; const p = place(g, 'press', 6, 5);
    longNight(g); run(g, 40, (s, i) => { if (press && i % press === 0) g.act({ type: 'thumb', id: p.id }); });
    return g.s.ledger.made.cocktail;
  };
  const none = make(0), calm = make(60), frantic = make(1);
  assert.ok(calm > none * 1.6, `calm ${calm} of ${none}`);
  assert.ok(frantic <= calm * 1.15, `frantic ${frantic} against ${calm}`);
  const g = sandbox(); const d = place(g, 'moondish', 8, 5); longNight(g); assert.equal(g.act({ type: 'thumb', id: d.id }).ok, false);
});

test('an open bar stands the staff a round while there is company', () => {
  const g = sandbox(); g.s.structs[0].stock.cocktail = 6; const t = place(g, 'champagne', 8, 7);
  assert.ok(g.act({ type: 'serve', id: t.id }).serve);
  g.act({ type: 'night' }); run(g, 6);
  assert.ok(by(g, t.id).servT > 0); assert.equal(g.s.ledger.used.cocktail, 1);
});

// ───────────────────────── the calendar ─────────────────────────
test('night, dawn, unlocks, and the end of the chapter', () => {
  const g = new Game({ chapter: 'westegg' }); const seen = [];
  assert.equal(g.s.hero.y >= 10, true);
  for (let n = 1; n <= 6; n++) {
    assert.equal(g.s.night, n); const moon = g.s.moon;
    if (n < 2) assert.equal(g.s.event, null); else { assert.ok(EVENTS[g.s.event]); assert.ok(!seen.includes(g.s.event)); seen.push(g.s.event); }
    flush(g); longNight(g);
    assert.ok(g.events.some(e => e.e === 'dusk' && e.night === n));
    g.s.spawnI = 1; g.step(); const ev = flush(g);
    assert.ok(ev.some(e => e.e === 'dawn' && e.book.night === n && e.book.stipend === 40 + 10 * n));
    if (n < 6) { assert.equal(g.s.moon, (moon + 1) % 8); assert.equal(g.s.phase, 'day'); assert.equal(ev.some(e => e.e === 'unlock'), n < 5); }
  }
  assert.equal(g.s.phase, 'won'); assert.equal(g.s.books.length, 6); assert.equal(g.act({ type: 'night' }).ok, false);
  g.step();
});
test('endless goes on', () => {
  const g = new Game({ endless: true }); for (let n = 0; n < 9; n++) skipNight(g);
  assert.equal(g.s.night, 10); assert.ok(g.s.mods.length === 0);
});

test('a caller must be seen before business, or left in the hall', () => {
  const g = sandbox('westegg', { cash: 500 }); g.s.event = 'bucket';
  assert.equal(g.act({ type: 'trade', sym: 'EGG', n: 5 }).ok, false); assert.equal(g.act({ type: 'goods', good: 'ash', n: -1 }).ok, false);
  const p = g.s.stock.EGG.p, r = g.act({ type: 'choice', i: 0 });
  assert.ok(r.ok && r.result); near(g.s.stock.EGG.p, p * 1.12, 1e-9); assert.equal(g.s.event, null);
  g.s.event = 'telephone'; g.s.structs[0].stock.shine = 3;
  assert.equal(g.act({ type: 'choice', i: 1 }).ok, false, 'fifteen quarts he has not got'); assert.equal(g.s.event, 'telephone');
  g.s.event = 'guestlist'; g.act({ type: 'choice', i: 0 }); g.act({ type: 'night' });
  assert.equal(g.s.event, null); assert.ok(g.s.spawns.length >= 12 + 20);
});
test('every event choice can be applied to a rich man without breaking the state', () => {
  for (const k in EVENTS) EVENTS[k].choices.forEach((c, i) => {
    const g = sandbox(); g.s.structs[0].stock.shine = 40; g.s.event = k; const start = holdings(g.s);
    const r = g.act({ type: 'choice', i }); assert.ok(r.ok, `${k} ${i} ${r.why}`);
    audit(g.s, start, k); assert.deepEqual(JSON.parse(JSON.stringify(g.s)), g.s);
    for (const m of g.s.mods) assert.ok(m.nights >= 1);
  });
});

// ───────────────────────── the past ─────────────────────────
const without = s => { const c = structuredClone(s); delete c.mkt.rng; delete c.stats; delete c.abil; return c; };
function busy() {
  const g = sandbox('westegg', { night: 5, cash: 4000, perks: ['past'] });
  place(g, 'moondish', 8, 5); place(g, 'still', 6, 4); place(g, 'speakeasy', 6, 11); place(g, 'moonbeam', 10, 8);
  for (const [x, y] of [[10, 9], [10, 10], [8, 12], [14, 9], [16, 5]]) place(g, 'champagne', x, y);
  return g;
}
test('repeating the past restores it exactly, all but the dice on the exchange', () => {
  const g = busy(); g.act({ type: 'night' });
  assert.equal(g.act({ type: 'ability', key: 'repeat' }).ok, false, 'too soon');
  const film = [];
  run(g, 40, s => film.push(without(s)));
  const now = g.s.nightT, old = g.s; flush(g);
  const r = g.act({ type: 'ability', key: 'repeat' }); assert.ok(r.ok);
  assert.notEqual(g.s, old); assert.ok(g.events.some(e => e.e === 'rewind'));
  assert.ok(now - g.s.nightT >= 15 - 1e-6 && now - g.s.nightT <= 16.1, `went back ${now - g.s.nightT}`);
  assert.deepEqual(without(g.s), film[Math.round(g.s.nightT / DT) - 1]);
  assert.equal(g.s.stats.rewinds, 1); assert.equal(g.s.abil.repeat.uses, 1);
  run(g, 3); const again = g.act({ type: 'ability', key: 'repeat' }); assert.ok(again.ok, 'twice, for those who have read the book');
  assert.equal(g.s.abil.repeat.uses, 2); assert.equal(g.act({ type: 'ability', key: 'repeat' }).ok, false);
});
test('what happens after a rewind is the same fight, but a different ticker', () => {
  const play = redo => {
    const g = busy(); g.act({ type: 'night' }); run(g, 20);
    if (redo) { g.act({ type: 'ability', key: 'repeat' }); run(g, 20 - g.s.nightT); }
    return g.s;
  };
  const a = play(false), b = play(true);
  assert.deepEqual(b.enemies.map(e => [e.key, e.hp, e.d]), a.enemies.map(e => [e.key, e.hp, e.d]));
  assert.notEqual(a.stock.WLF.p, b.stock.WLF.p);
});
test('retry returns to the afternoon', () => {
  const g = busy(); const noon = without(g.s); g.act({ type: 'night' });
  assert.equal(g.act({ type: 'retry' }).ok, true); assert.equal(g.s.phase, 'day'); assert.deepEqual(without(g.s), noon);
  assert.equal(g.s.stats.retries, 1); assert.equal(g.act({ type: 'retry' }).ok, false);
  g.act({ type: 'night' }); g.s.dream = 1; for (const st of g.s.structs.slice(1)) st.on = false; g.s.hero.rest = 1e9; flush(g);
  while (g.s.phase === 'night') g.step();
  assert.equal(g.s.phase, 'lost'); assert.equal(g.events.filter(e => e.e === 'lost').length, 1);
  assert.ok(g.act({ type: 'retry' }).ok); assert.equal(g.s.stats.retries, 2); assert.deepEqual(without(g.s), noon);
});
test('save and load, mid-fight, then play on identically', () => {
  const g = busy(); g.act({ type: 'night' }); run(g, 17);
  const h = new Game({ load: g.save() });
  assert.deepEqual(h.s, g.s); assert.deepEqual(h.dusk, g.dusk);
  run(g, 15); run(h, 15); assert.deepEqual(h.s, g.s);
  assert.ok(h.act({ type: 'ability', key: 'repeat' }).ok); assert.ok(h.act({ type: 'retry' }).ok); assert.equal(h.s.phase, 'day');
});
test('the same seed tells the same story', () => {
  const play = () => { const g = busy(); g.runNight(300); return g.save(); };
  assert.equal(play(), play());
});

// ───────────────────────── hygiene ─────────────────────────
test('nonsense is declined politely', () => {
  const g = new Game({});
  for (const a of [{}, { type: 'x' }, { type: 'build' }, { type: 'sell', id: 0 }, { type: 'sell', id: 99 }, { type: 'upgrade', id: 0 }, { type: 'trade', sym: 'X', n: 1 }, { type: 'trade', sym: 'EGG', n: NaN }, { type: 'goods', good: 'x', n: 1 },
    { type: 'goods', good: 'shine', n: 'abc' }, { type: 'close', sym: 'EGG' }, { type: 'bond', n: -1 }, { type: 'borrow', n: -5 }, { type: 'repay', n: 5 }, { type: 'party', level: 9 }, { type: 'mode', id: 0, mode: 'first' }, { type: 'toggle', id: 0 },
    { type: 'serve', id: 0 }, { type: 'thumb', id: 0 }, { type: 'choice', i: 0 }, { type: 'reserve', good: 'x', n: 1 }, { type: 'autosell', good: 'ash', on: true }, { type: 'retry' }, { type: 'ability', key: 'smile', x: 1, y: 1 }, { type: 'ability', key: 'repeat' }, { type: 'hero', x: NaN, y: 1 }]) {
    const r = g.act(a); assert.equal(r.ok, false, JSON.stringify(a)); assert.ok(typeof r.why === 'string' && r.why.length > 3, JSON.stringify(a));
  }
  assert.deepEqual(JSON.parse(JSON.stringify(g.s)), g.s);
});

test('sixty structures in under 0.7 ms a step', () => {
  const g = sandbox('ashes', { night: 6, cash: 1e6 });
  const s = g.s, want = [['foundry', 4], ['still', 6], ['press', 4], ['speakeasy', 4], ['junction', 4], ['cellar', 2], ['moondish', 14], ['typewriter', 8], ['moonbeam', 8], ['champagne', 8]];
  for (const st of [[20, 13], [21, 13], [20, 14], [21, 14], [22, 14]]) place(g, 'dredge', ...st);
  for (const [key, n] of want) { let left = n; for (let x = 27; x >= 0 && left; x--) for (let y = 0; y < 18 && left; y++) if (canBuild(s, g.map, key, x, y).link != null && g.act({ type: 'build', key, x, y }).ok) left--; }
  assert.ok(s.structs.length >= 60, `${s.structs.length} structures`);
  const t0 = performance.now(); for (let i = 0; i < 50; i++) eco.relink(s); const relink = (performance.now() - t0) / 50;
  longNight(g); const start = holdings(g.s); run(g, 10);
  const t1 = performance.now(), N = 1800; for (let i = 0; i < N; i++) { s.nightT += DT; eco.stepEconomy(s, g.map, DT, []); }
  const ms = (performance.now() - t1) / N;
  console.log(`# economy ${ms.toFixed(3)} ms/step, relink ${relink.toFixed(3)} ms, ${s.structs.length} structures, ${s.capsules.length} capsules aloft`);
  assert.ok(ms < 0.7); audit(s, start, 'crowd');
});

test('a second a night is not too much to remember', () => {
  const g = busy(); g.s.cash = 1e5; for (let x = 10; x < 21; x++) for (let y = 0; y < 18; y += 2) g.act({ type: 'build', key: 'champagne', x, y });
  g.act({ type: 'night' }); g.s.books = Array.from({ length: 30 }, () => structuredClone(g.s.ledger));
  for (const k of STOCK_KEYS) g.s.stock[k].hist = Array(240).fill(40);
  run(g, 25);
  const t0 = performance.now(); for (let i = 0; i < 20; i++) g.remember(); const ms = (performance.now() - t0) / 20;
  console.log(`# snapshot ${ms.toFixed(2)} ms with ${g.s.structs.length} structures and ${g.s.enemies.length} guests; save is ${(g.save().length / 1024) | 0} kB`);
  assert.ok(ms < 8); assert.ok(g.past.length <= 34);
});
test('by day he walks where he is sent, and nothing else moves', () => {
  const g = new Game({}); const p = { ...g.s.price };
  assert.ok(g.act({ type: 'hero', x: 12, y: 10 }).ok); run(g, 8);
  near(g.s.hero.x, 12, 0.01); near(g.s.hero.y, 10, 0.01); assert.equal(g.s.hero.moving, false);
  assert.deepEqual(g.s.price, p); assert.equal(g.s.nightT, 0);
});
