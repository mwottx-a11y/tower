// The road after dusk, examined in daylight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, DT, zeroGoods } from '../src/sim/state.js';
import { getMap, pathAt, nearestOnPath } from '../src/sim/map.js';
import { STRUCTS, TOWER_KEYS, statRow } from '../src/data/structures.js';
import { ENEMIES, ENEMY_KEYS } from '../src/data/enemies.js';
import { CHAPTERS, CHAPTER_KEYS } from '../src/data/chapters.js';
import { HERO, ABILITIES } from '../src/data/abilities.js';
import * as K from '../src/sim/combat.js';

// ───────── bench ─────────
const FORMS = [[1, null], [2, null], [3, 'a'], [3, 'b']];

function bench(opts = {}) {
  const s = createState({ chapter: 'westegg', ...opts }), map = getMap(s.chapter);
  s.phase = 'night'; K.beginNight(s, map, []);
  s.spawns = []; s.spawnI = 0; s.dream = s.dreamMax = 1e6;
  s.hero.x = s.hero.px = 0; s.hero.y = s.hero.py = 0;                    // out of the way
  return { s, map, out: [] };
}
function put(s, key, x, y, lvl = 1, branch = null, extra = {}) {
  const d = STRUCTS[key], o = (d.size - 1) / 2;
  const st = {
    id: s.nextId++, key, kind: d.kind, x, y, size: d.size, cx: x + o, cy: y + o, lvl, branch, spent: { cash: 0, silver: 0 }, night: 1,
    stock: zeroGoods(), inc: {}, resv: {}, parent: null, comp: 0, depth: 0, out: 0, lock: 0, on: true, ...extra,
  };
  s.structs.push(st);
  return st;
}
const stocked = st => { for (const g of Object.keys(st.stock)) st.stock[g] = 1e6; return st; };
function tick(b, secs, each) {
  const n = Math.round(secs / DT), from = b.out.length;
  for (let i = 0; i < n; i++) { b.s.t += DT; b.s.nightT += DT; K.stepCombat(b.s, b.map, DT, b.out); if (each && each(b.s, i) === false) break; }
  return b.out.slice(from);
}
const seen = (list, e) => list.filter(o => o.e === e);
const finite = (v, at = 's') => {
  if (typeof v === 'number') assert.ok(Number.isFinite(v), `${at} is ${v}`);
  else if (typeof v === 'function' || v === undefined) assert.fail(`${at} is ${typeof v}`);
  else if (v && typeof v === 'object') for (const k of Object.keys(v)) finite(v[k], `${at}.${k}`);
};
// The long straight in West Egg runs down x = 15 from (15,3) to (15,14); d = 26 is its middle, (15,8).
const MID = nearestOnPath(getMap('westegg').paths[0], 15, 8).d;
/** Somebody large who stands still and takes it. */
function dummy(b, key = 'crasher', d = MID, hp = 1e7) {
  const e = K.spawnEnemy(b.s, b.map, key, 0, d, { lane: 0 });
  e.spd = 0; e.hp = e.max = e.max0 = hp;
  return e;
}
/** Where to stand a tower so that MID is comfortably in range and outside any dead zone. */
const post = key => (STRUCTS[key].size === 2 ? [16, 7] : [17, 8]);

// ───────── the guest list ─────────
test('the forecast is the guest list, exactly, with every extra', () => {
  for (const chapter of CHAPTER_KEYS) for (let night = 1; night <= CHAPTERS[chapter].nights.length; night++) {
    const s = createState({ chapter }), map = getMap(chapter);
    s.night = night; s.party = 3; s.heat = 95; s.collection = 4;
    const before = JSON.stringify(s), told = K.forecast(s);
    assert.equal(JSON.stringify(s), before, 'forecast must not touch the state');
    s.phase = 'night'; K.beginNight(s, map, []);
    const came = {};
    for (const g of s.spawns) { came[g.key] = (came[g.key] || 0) + 1; assert.ok(g.path < map.paths.length && ENEMIES[g.key]); }
    assert.deepEqual(Object.fromEntries(told.map(f => [f.key, f.n])), came);
    assert.deepEqual(told, K.forecast(s), 'and stays true after dusk');
    assert.ok(came.agent >= 3 && came.wolf >= 4);
    assert.equal(s.collection, 0);
    for (let i = 1; i < s.spawns.length; i++) assert.ok(s.spawns[i].t >= s.spawns[i - 1].t);
  }
});
test('a louder party brings more people, and sturdier ones', () => {
  const quiet = createState(), loud = createState(); loud.party = 3;
  const n = s => K.forecast(s).reduce((a, f) => a + f.n, 0);
  assert.ok(n(loud) > n(quiet));
  assert.ok(K.enemyHp(loud, 'crasher', 1) > K.enemyHp(quiet, 'crasher', 1));
  assert.equal(K.enemyHp(loud, 'klipspringer', 1), K.enemyHp(quiet, 'klipspringer', 1));
});
test('hp grows by night, difficulty and moon, and endlessly past the end', () => {
  const s = createState({ endless: true });
  let last = 0;
  for (let n = 1; n < 40; n++) { const hp = K.enemyHp(s, 'oldmoney', n); assert.ok(hp > last); last = hp; }
  assert.ok(K.forecast(s, 12).length > 3);
  s.moon = 0; const dark = K.enemyHp(s, 'wolf', 1); s.moon = 4;
  assert.ok(Math.abs(K.enemyHp(s, 'wolf', 1) / dark - 1.45) < 0.02);
  assert.deepEqual([0, 2, 4, 6, 8].map(K.fullness), [0, 0.5, 1, 0.5, 0]);
});

const row0 = (key, lvl, branch) => statRow({ key, lvl, branch });

// ───────── towers ─────────
for (const key of TOWER_KEYS) for (const [lvl, branch] of FORMS) {
  if (key === 'orchestra') continue;                                     // plays no part in actual killing
  test(`${key} ${lvl}${branch || ''} kills a guest`, () => {
    const b = bench(), st = stocked(put(b.s, key, ...post(key), lvl, branch));
    const e = K.spawnEnemy(b.s, b.map, 'crasher', 0, MID - 3); e.spd = 0.15;
    const evs = tick(b, 60, s => s.enemies.length > 0);
    assert.equal(seen(evs, 'death').length, 1);
    assert.equal(st.kills, 1);
    assert.ok(st.dmg > 0 && b.s.stats.dmgBy[key] > 0);
    finite(b.s); finite(b.out);
  });
  test(`${key} ${lvl}${branch || ''} states an honest dps`, () => {
    const b = bench({ seed: 5 }), st = stocked(put(b.s, key, ...post(key), lvl, branch));
    // The hole in one is measured on somebody important, whom it does not simply remove.
    const e = dummy(b, row0(key, lvl, branch).execute ? 'klipspringer' : 'crasher', key === 'garage' ? MID - 4 : MID); e.cd = 1e9;
    const told = K.towerStats(b.s, st), row = statRow(st);
    // Undo the crasher's own preferences and any mark the Eyes put on him: the panel promises raw damage.
    const res = (ENEMIES[e.key].res[row.type] || 1) * (1 + (row.mark || 0));
    const secs = row.atk === 'beam' ? 6 : 240;
    tick(b, secs, () => { e.d = key === 'garage' ? MID - 4 : MID; });
    const did = (1e7 - e.hp) / res / secs;
    assert.ok(Math.abs(did / told.dps - 1) < 0.12, `told ${told.dps.toFixed(1)}, did ${did.toFixed(1)}`);
    assert.ok(told.dpsAll >= told.dps - 1e-9);
  });
}
test('upgrades never make a tower worse, and can be previewed without building', () => {
  const { s } = bench();
  for (const key of TOWER_KEYS) {
    if (key === 'orchestra' || key === 'eyes') continue;
    const at = (lvl, branch) => K.towerStats(s, { key, lvl, branch, cx: 17, cy: 8 }).dpsAll;
    assert.ok(at(2) > at(1) && at(3, 'a') > at(2) && at(3, 'b') > at(2), key);
  }
});
test('targeting orders are obeyed', () => {
  const b = bench(), st = put(b.s, 'champagne', 17, 8);
  const a = dummy(b, 'crasher', MID + 1.8, 50000), c = dummy(b, 'crasher', MID - 1.8, 90000), n = dummy(b, 'crasher', MID, 40000);
  for (const [mode, want] of [['first', a], ['last', c], ['strong', c], ['near', n]]) {
    st.mode = mode; st.target = null; tick(b, 1);
    assert.equal(st.target, want.id, mode);
  }
  st.mode = 'strong'; const w = dummy(b, 'dowager', MID + 0.5, 100);
  w.hp = w.max = 5000; tick(b, 0.7);
  assert.equal(st.target, w.id, 'the Chaperone counts as strongest');
});
test('"first" compares roads and wings by distance left to run', () => {
  const b = bench(), st = put(b.s, 'jordan', 9, 5);
  dummy(b, 'crasher', b.map.paths[0].len - 12, 1e6);
  const bat = dummy(b, 'bat', b.map.fly[0].len - 6, 1e6);
  tick(b, 0.1);
  assert.equal(st.target, bat.id);
});
test('a cork whose target dies finds another, or lands where the last one fell', () => {
  const b = bench(), st = put(b.s, 'champagne', 17, 8);
  const a = dummy(b, 'crasher', MID, 100), c = dummy(b, 'crasher', MID - 0.8, 1e6);
  tick(b, DT * 1); assert.equal(b.s.shots.length, 1); assert.equal(b.s.shots[0].tid, a.id);
  a.hp = 0; tick(b, 0.5);
  assert.ok(c.hp < 1e6);
  c.d = 0; c.hp = 1e6; st.on = false; tick(b, 1);
  assert.equal(b.s.shots.length, 0);
});
test('Methuselah and the Column strike three at once', () => {
  for (const key of ['champagne', 'typewriter']) {
    const b = bench(); stocked(put(b.s, key, 17, 8, 3, 'b'));
    const es = [-1, 0, 1].map(o => dummy(b, 'crasher', MID + o));
    tick(b, 2);
    for (const e of es) assert.ok(e.hp < 1e7);
  }
});
test('mortars lead a moving target', () => {
  const b = bench(); stocked(put(b.s, 'fireworks', 18, 8));
  const e = K.spawnEnemy(b.s, b.map, 'crasher', 0, MID - 4); e.hp = e.max = 1e6;
  const booms = seen(tick(b, 5), 'boom');
  assert.ok(booms.length >= 2 && e.hp < 1e6 - 30 * booms.length, 'every shell should have found him');
});
test('lightning hops, fades by 15% a hop, and will not jump a gap', () => {
  const b = bench(); stocked(put(b.s, 'chandelier', 16, 8));
  const es = [0, 1.8, 3.6, 7].map(o => dummy(b, 'oldmoney', MID + 2 - o));
  const evs = tick(b, DT * 2), hits = seen(evs, 'hit').map(h => h.n), chain = seen(evs, 'chain')[0];
  assert.equal(chain.pts.length, 4);
  assert.equal(hits.length, 3);
  assert.ok(Math.abs(hits[1] / hits[0] - 0.85) < 1e-6 && Math.abs(hits[2] / hits[1] - 0.85) < 1e-6);
  assert.ok(es[3].hp > 1e6);
});
test('beams warm to one target and start again on the next', () => {
  const b = bench(), st = stocked(put(b.s, 'moonbeam', 17, 8, 3, 'b')), e = dummy(b);
  tick(b, 3.2); assert.equal(st.ramp, 1); assert.deepEqual(st.beams, [e.id]);
  const h = e.hp; tick(b, 1); assert.ok(Math.abs((h - e.hp) / (76 * 4) - 1) < 0.02);
  dummy(b, 'crasher', MID + 1); e.hp = 0; tick(b, 0.1);
  assert.ok(st.ramp < 0.1);
});
test('Harvest Moon splits in three', () => {
  const b = bench(), st = stocked(put(b.s, 'moonbeam', 17, 8, 3, 'a'));
  for (const o of [-1, 0, 1, 2]) dummy(b, 'crasher', MID + o);
  tick(b, 1); assert.equal(st.beams.length, 3);
});
test('the Eyes reveal, mark and, when promoted, smite', () => {
  const b = bench(), st = put(b.s, 'eyes', 17, 8, 3, 'a'), e = dummy(b, 'drowned');
  assert.ok(!K.isVisible(b.s, e));
  const evs = tick(b, 7);
  assert.ok(K.isVisible(b.s, e) && e.mark === 0.32 && seen(evs, 'smite').length === 1 && seen(evs, 'reveal').length === 1);
  st.on = false; tick(b, 1.7); assert.ok(!K.isVisible(b.s, e) && e.markT === 0 && e.mark === 0);
});
test('nobody shoots what nobody can see, but a splash is a splash', () => {
  const b = bench(), st = put(b.s, 'champagne', 17, 8), e = dummy(b, 'drowned');
  tick(b, 2); assert.equal(st.target, null); assert.equal(e.hp, 1e7);
  st.lvl = 3; st.branch = 'a'; dummy(b, 'crasher', MID); tick(b, 2);
  assert.ok(e.hp < 1e7);
});
test('orchestras slow, and compel; flappers are unmoved; three bands cannot hold the road for ever', () => {
  const b = bench(); put(b.s, 'orchestra', 16, 7, 3, 'a'); put(b.s, 'orchestra', 16, 9, 3, 'a'); put(b.s, 'orchestra', 12, 8, 3, 'a');
  const e = dummy(b), f = dummy(b, 'flapper', MID), h = dummy(b, 'hearse', MID);
  let danced = 0; const n = 30 / DT;
  const evs = tick(b, 30, () => { if (e.danceT > 0) danced++; assert.equal(f.slow, 0); assert.equal(f.danceT, 0); assert.equal(h.danceT, 0); });
  assert.ok(e.slow > 0.4 && h.slow > 0.4);
  assert.ok(seen(evs, 'aura').length > 4);
  assert.ok(danced / n > 0.4 && danced / n < 0.75, `danced ${danced / n}`);
});
test('the House Band, a warm junction, Gatsby and a cold drink all hurry a tower', () => {
  const b = bench({ chapter: 'plaza' }), st = put(b.s, 'champagne', 17, 8), rate = () => K.towerStats(b.s, st).rate / 1.7;
  assert.ok(Math.abs(rate() - 0.85) < 1e-9, 'heatwave');
  st.servT = 5; assert.ok(Math.abs(rate() - 1.35) < 1e-9, 'drink'); st.servT = 0;
  put(b.s, 'orchestra', 19, 8, 3, 'b'); assert.ok(Math.abs(rate() / 0.85 - 1.33) < 1e-9);
  put(b.s, 'orchestra', 19, 10, 3, 'b'); assert.ok(Math.abs(rate() / 0.85 - 1.33) < 1e-9, 'bands do not stack');
  st.parent = put(b.s, 'junction', 18, 6, 3).id; assert.ok(Math.abs(rate() / 0.85 - 1.45) < 1e-9);
  b.s.hero.x = 17; b.s.hero.y = 9; assert.ok(Math.abs(rate() / 0.85 - 1.6) < 1e-9);
  tick(b, DT); assert.ok(Math.abs(st.buff - 0.6) < 1e-9);
});
test('perks and modifiers reach the guns', () => {
  const s = createState({ perks: ['cork'] }), st = { key: 'champagne', lvl: 1, branch: null, cx: 5, cy: 5 };
  s.mods.push({ stat: 'dmg', v: 0.1, nights: 1 }, { stat: 'rate', v: 0.2, nights: 1 }, { stat: 'range', v: -0.1, nights: 1 });
  const o = K.towerStats(s, st);
  assert.ok(Math.abs(o.dmg - 9 * 1.18) < 1e-9 && Math.abs(o.rate - 1.7 * 1.2) < 1e-9 && Math.abs(o.range - 3.1 * 0.9) < 1e-9);
});
test('ammunition is drawn at the advertised rate, and a dry gun is a poor one', () => {
  for (const key of ['typewriter', 'moonbeam', 'fireworks', 'chandelier', 'garage']) {
    const b = bench(), st = put(b.s, key, ...post(key)), good = STRUCTS[key].lv[0].ammo.good;
    dummy(b, 'crasher', key === 'garage' ? MID - 3 : MID);
    const dry = K.towerStats(b.s, { ...st, dry: true }).dps, wet = K.towerStats(b.s, st);
    assert.ok(dry < wet.dps * 0.5, key);
    st.stock[good] = 50; tick(b, 40, s => { s.enemies[0].d = key === 'garage' ? MID - 3 : MID; });
    const used = 50 - st.stock[good] - st.ammo;
    assert.ok(Math.abs(used - wet.uses.perSec * 40) <= Math.max(3, used * 0.1), `${key} used ${used}, said ${wet.uses.perSec * 40}`);
    assert.equal(b.s.ledger.used[good], 50 - st.stock[good]);
    st.stock[good] = 0; st.ammo = 0; tick(b, 0.2); assert.equal(st.dry, true, key);
    st.stock[good] = 5; tick(b, DT); assert.equal(st.dry, false, key);
  }
});
test('the mulligan is taken about half the time; the hole in one is fatal, except to the important', () => {
  const b = bench(), st = put(b.s, 'jordan', 17, 8, 3, 'a'); dummy(b);
  const evs = tick(b, 300);
  const share = seen(evs, 'again').length / (st.shots - seen(evs, 'again').length);
  assert.ok(share > 0.35 && share < 0.65, `${share}`);
  const c = bench(); put(c.s, 'jordan', 17, 8, 3, 'b');
  dummy(c, 'crasher'); assert.equal(seen(tick(c, 120, s => s.enemies.length > 0), 'execute').length, 1); assert.equal(c.s.enemies.length, 0);
  const d = bench(); put(d.s, 'jordan', 17, 8, 3, 'b');
  dummy(d, 'klipspringer'); const ev = tick(d, 120); assert.equal(seen(ev, 'execute').length, 0); assert.ok(d.s.enemies.length >= 1);
});
test('every fifth volley is the finale', () => {
  const b = bench(); stocked(put(b.s, 'fireworks', 18, 8, 3, 'a')); dummy(b);
  let shots = 0, vol = 0, last = -1;
  tick(b, 20); const by = [];
  for (const e of seen(b.out, 'shot')) by.push(e);
  shots = by.length; vol = b.s.structs.at(-1).shots;
  assert.equal(shots, vol + 7 * Math.floor(vol / 5));
  assert.ok(vol >= 10 && last < 0);
});
test('the Catherine Wheel leaves the lawn burning, and it goes out', () => {
  const b = bench(), st = stocked(put(b.s, 'fireworks', 18, 8, 3, 'b')), e = dummy(b);
  tick(b, 3); assert.ok(b.s.zones.some(z => z.kind === 'fire') && e.burnT > 0);
  assert.equal(b.s.zones.length, 1, 'one fire per spot');
  st.on = false; tick(b, 10); assert.equal(b.s.zones.length, 0); assert.equal(e.burnT, 0); assert.equal(e.burn, 0);
});
test('shirts tangle and make them weep; the stiff collar roots', () => {
  const b = bench(); put(b.s, 'haberdasher', 17, 8, 3, 'b'); const e = dummy(b); let rooted = 0;
  tick(b, 10, () => { if (e.stunT > 0) rooted++; });
  assert.ok(e.weep === 0.28 && e.slow === 0.6 && rooted > 20);
  b.s.structs.at(-1).on = false; tick(b, 5);
  for (const k of ['slow', 'slowT', 'weep', 'weepT', 'stunT', 'stunRest']) assert.equal(e[k], 0, k);
});
test('the Yellow Car drives from the garage toward the spawn, hits each guest once, spares wings, and half spares bosses', () => {
  const b = bench(), st = stocked(put(b.s, 'garage', 16, 7));
  const es = [2, 4, 6].map(o => dummy(b, 'crasher', MID - o)), boss = dummy(b, 'klipspringer', MID - 8), bat = dummy(b, 'bat', 0);
  boss.lockT = 0; boss.cd = 1e6; const behind = dummy(b, 'crasher', MID + 3);
  bat.x = 15; bat.y = 5; tick(b, 0.1);
  const car = b.s.cars[0]; assert.ok(car && Math.abs(car.d - MID) < 1.5);
  const d0 = car.d; tick(b, 1); assert.ok(b.s.cars[0].d < d0);
  st.cd = 1e6; tick(b, 5);
  assert.equal(b.s.cars.length, 0);
  for (const e of es) assert.ok(Math.abs(1e7 - e.hp - 120) < 1e-3);
  assert.ok(Math.abs(1e7 - boss.hp - 60) < 1e-3);
  assert.equal(bat.hp, 1e7); assert.equal(behind.hp, 1e7);
});
test('the Death Car knocks them back, and the Circus Wagon is two cars and small change', () => {
  const b = bench(); stocked(put(b.s, 'garage', 16, 7, 3, 'a')); const e = dummy(b, 'crasher', MID - 4);
  tick(b, 2); assert.ok(e.d < MID - 5);
  const c = bench(); const st = stocked(put(c.s, 'garage', 16, 7, 3, 'b')); dummy(c, 'crasher', MID - 4); const cash = c.s.cash;
  const evs = tick(c, 5); assert.equal(seen(evs, 'car').length, 2); assert.equal(c.s.cash - cash, 8); assert.ok(st.shots === 1);
});
test('five Death Cars and a band delay a mending guest, but cannot hold him for ever', () => {
  const b = bench(); b.s.moon = 4;
  for (const [x, y] of [[13, 0], [16, 0], [18, 1], [18, 4], [12, 5]]) stocked(put(b.s, 'garage', x, y, 3, 'a'));
  put(b.s, 'orchestra', 16, 5, 3, 'a'); for (const y of [4, 5, 6]) put(b.s, 'haberdasher', 14, y, 3, 'b');
  const e = K.spawnEnemy(b.s, b.map, 'wolf', 0, 10); e.hp = e.max = e.max0 = 1e6;
  tick(b, 600, s => s.enemies.length > 0);
  assert.equal(b.s.stats.leaks + b.s.stats.kills, 1, `still there at ${e.d.toFixed(1)} of ${e.len}, after ${e.knocks} cars`);
  // and the first few cars are as good as they ever were
  const c = bench(), one = dummy(c, 'crasher', MID - 4); stocked(put(c.s, 'garage', 16, 7, 3, 'a')); let at = one.d;
  for (let i = 0; i < 4; i++) { at = one.d; tick(c, 60, () => one.d === at); assert.ok(Math.abs(at - one.d - 1.6) < 1e-6, `car ${i + 1} threw him ${at - one.d}`); one.d = MID - 4; }
});
test('a garage far from the road says so', () => {
  const { s } = bench();
  assert.ok(K.towerStats(s, { key: 'garage', lvl: 1, cx: 3, cy: 2 }).noRoad);
  assert.equal(K.towerStats(s, { key: 'garage', lvl: 1, cx: 3, cy: 2 }).dps, 0);
  assert.ok(K.towerStats(s, { key: 'garage', lvl: 1, cx: -99, cy: -99 }).dps > 0, 'a brochure figure, for one not yet built');
});

// ───────── the guests ─────────
test('every enemy reaches the Dream if nobody objects, and costs what it should', () => {
  for (const key of ENEMY_KEYS) {
    const b = bench(); K.spawnEnemy(b.s, b.map, key, 0, 0); const before = b.s.dream;
    b.s.enemies[0].d = b.s.enemies[0].len - 3;
    const evs = tick(b, 90, s => s.enemies.some(e => e.key === key));
    assert.ok(seen(evs, 'leak').some(l => l.key === key && l.n === ENEMIES[key].dream), key);
    assert.ok(b.s.dream <= before - ENEMIES[key].dream);
    finite(b.s, key);
  }
});
test('the Dream runs out', () => {
  const b = bench(); b.s.dream = 1; const e = K.spawnEnemy(b.s, b.map, 'crasher'); e.d = e.len - 0.1; tick(b, 1);
  assert.equal(b.s.phase, 'lost'); assert.equal(b.s.dream, 0);
});
test('ash-grey men leave ash; hearses are occupied', () => {
  const b = bench(), hq = b.s.structs[0], ash = hq.stock.ash;
  dummy(b, 'ashman').hp = 0; tick(b, DT); assert.equal(hq.stock.ash, ash + 1);
  dummy(b, 'hearse').hp = 0; tick(b, DT * 2);
  assert.equal(b.s.enemies.filter(e => e.key === 'crasher').length, 5);
});
test('Old Money compounds until the moon finds him, and never past four times', () => {
  const b = bench(), e = K.spawnEnemy(b.s, b.map, 'oldmoney', 0, MID); e.spd = 0; const hp = e.max;
  tick(b, 10); assert.ok(Math.abs(e.max / hp - Math.exp(0.18)) < 0.01);
  const st = stocked(put(b.s, 'moonbeam', 17, 8)); st.dry = true; tick(b, 0.2); st.on = false; const m = e.max;
  tick(b, 3.5); assert.equal(e.max, m, 'suspended');
  tick(b, 2); assert.ok(e.max > m, 'and resumed');
  tick(b, 200); assert.ok(e.max <= hp * 4 + 1e-6 && e.max > hp * 3.99);
});
test('polo ponies charge, unless slowed', () => {
  const b = bench(), e = K.spawnEnemy(b.s, b.map, 'polo', 0, 0); let top = 0;
  tick(b, 10, () => { top = Math.max(top, K.speedOf(e)); }); assert.ok(top > 2.9);
  const f = dummy(b, 'polo'); put(b.s, 'orchestra', 16, 7); tick(b, 0.5); f.chargeT = 0; let ran = 0;
  tick(b, 15, () => { if (f.chargeT > 0) ran++; }); assert.equal(ran, 0);
});
test('Black Socks mend, and hurry at full moon', () => {
  const b = bench(); b.s.moon = 0; const slow = K.spawnEnemy(b.s, b.map, 'wolf').spd; b.s.moon = 4;
  const e = K.spawnEnemy(b.s, b.map, 'wolf'); assert.ok(Math.abs(e.spd / slow - 1.45) < 1e-9);
  e.hp = 10; tick(b, 5); assert.ok(e.hp > 10 + e.max * 0.09);
});
test('one agent fits one padlock, standing still to do it', () => {
  const b = bench(), a = put(b.s, 'still', 16, 7), c = put(b.s, 'press', 12, 8); put(b.s, 'moondish', 17, 10);
  const e = K.spawnEnemy(b.s, b.map, 'agent', 0, MID); tick(b, 1); assert.ok(e.lockT > 0); const d = e.d; tick(b, 0.5); assert.equal(e.d, d);
  const evs = tick(b, 12); assert.equal(seen(evs, 'padlock').length, 1);
  assert.ok((a.lock > 0) !== (c.lock > 0) && e.done && e.d > d);
});
test('two agents choose two buildings', () => {
  const b = bench(), a = put(b.s, 'still', 16, 7), c = put(b.s, 'press', 12, 8);
  K.spawnEnemy(b.s, b.map, 'agent', 0, MID); K.spawnEnemy(b.s, b.map, 'agent', 0, MID); tick(b, 2.5);
  assert.ok(a.lock > 0 && c.lock > 0);
});
test('Margin Callers take it by the second, never below nothing, and give it back with interest', () => {
  const b = bench(); b.s.cash = 100; const e = dummy(b, 'broker'); tick(b, 10);
  assert.ok(Math.abs(b.s.cash - 84) < 0.1 && Math.abs(e.took - 16) < 0.1 && Math.abs(b.s.ledger.stolen - 16) < 0.1);
  e.hp = 0; tick(b, DT); assert.ok(Math.abs(b.s.cash - (84 + 24 + K.bountyOf(b.s, 'broker'))) < 0.2);
  b.s.cash = 1; dummy(b, 'broker'); tick(b, 5); assert.equal(b.s.cash, 0);
});
test('a Chaperone shields and mends her charges, not herself', () => {
  const b = bench(), w = dummy(b, 'dowager'), e = dummy(b, 'crasher', MID + 1, 1000), far = dummy(b, 'crasher', MID + 5, 1000);
  e.hp = far.hp = w.hp = 500; w.max0 = 190; tick(b, 2);
  assert.ok(e.ward === 0.4 && far.ward === 0 && w.ward === 0 && Math.abs(e.hp - 510) < 0.5 && far.hp === 500 && w.hp === 500);
  assert.ok(Math.abs(K.damageMult(e, 'physical') - 0.6) < 1e-9);
});
test('damage arithmetic', () => {
  const b = bench(), e = dummy(b, 'hearse');
  assert.ok(Math.abs(K.damageMult(e, 'physical', 0) - 0.55) < 1e-9 && Math.abs(K.damageMult(e, 'physical', 1) - 1) < 1e-9);
  assert.ok(Math.abs(K.damageMult(e, 'electric', 0) - 1.4) < 1e-9 && Math.abs(K.damageMult(e, 'moon', 0) - 0.5) < 1e-9);
  e.mark = 0.2; e.markT = 1; e.weep = 0.5; e.weepT = 1; assert.ok(Math.abs(K.damageMult(e, 'electric') - 1.4 * 1.2 * 1.5) < 1e-9);
});

// ───────── bosses ─────────
test('Klipspringer’s piano puts nearby towers to sleep', () => {
  const b = bench(), near = put(b.s, 'champagne', 17, 8), far = put(b.s, 'champagne', 2, 2); dummy(b, 'klipspringer');
  const evs = tick(b, 6); assert.equal(seen(evs, 'song').length, 1); assert.ok(near.silence > 0 && !(far.silence > 0) && near.target === null);
  tick(b, 3); assert.equal(near.silence, 0); assert.ok(near.target !== null);
});
test('the Foul Dust sheds ashmen a fifth at a time', () => {
  const b = bench(), e = dummy(b, 'fouldust', MID, 1000); const st = put(b.s, 'champagne', 17, 8, 3, 'a');
  e.hp = 810; tick(b, 2); assert.equal(seen(b.out, 'shed').length, 1); assert.equal(seen(b.out, 'spawn').filter(x => x.key === 'ashman').length, 3);
  st.on = false; e.hp = 1; e.shed = 1; st.on = true; st.mode = 'strong'; b.s.enemies = [e]; tick(b, 2);
  assert.equal(b.s.stats.byEnemy.fouldust, 1); assert.ok(e.shed === 5);
});
test('Wolfsheim howls for wolves, and hastens them', () => {
  const b = bench(); dummy(b, 'wolfsheim'); const w = dummy(b, 'wolf', MID - 2); w.spd = 1; let v = 0;
  const evs = tick(b, 6, () => { v = Math.max(v, K.speedOf(w)); });
  assert.equal(seen(evs, 'howl').length, 1); assert.equal(b.s.enemies.filter(e => e.key === 'wolf').length, 4); assert.ok(Math.abs(v - 1.4) < 1e-9);
  tick(b, 4.5); assert.equal(w.haste, 0);
});
test('Biloxi sets down coffins, occupied', () => {
  const b = bench(); dummy(b, 'biloxi'); const evs = tick(b, 4.2);
  assert.equal(seen(evs, 'boxes').length, 1); assert.equal(b.s.enemies.length, 4);
});
test('Tom scatters twice, cannot be hurt while he does, and comes back faster', () => {
  const b = bench(), e = K.spawnEnemy(b.s, b.map, 'tom', 0, MID); const v0 = e.spd; e.d = MID;
  const st = put(b.s, 'jordan', 17, 8, 3, 'b'); e.max0 = e.max = 3000; e.hp = 1990;
  tick(b, 30, () => e.phase < 1);
  assert.equal(e.phase, 1); assert.ok(Math.abs(e.hp / e.max - 0.66) < 1e-6 && e.invT > 1.4 && !K.targetable(b.s, e));
  assert.equal(K.damageMult(e, 'moon'), 0);
  tick(b, DT); assert.equal(b.s.enemies.filter(x => x.key === 'bat').length, 6); const hp = e.hp; tick(b, 1); assert.ok(e.hp >= hp);
  st.mode = 'strong'; tick(b, 120, () => e.phase < 2 && b.s.enemies.includes(e));
  assert.equal(e.phase, 2); assert.ok(Math.abs(e.spd / v0 - 1.15 * 1.15) < 1e-9); assert.equal(seen(b.out, 'bats').length, 2);
});
for (const key of ENEMY_KEYS.filter(k => ENEMIES[k].boss)) test(`${key} can be killed`, () => {
  const b = bench(); b.s.moon = 0;
  for (const [x, y] of [[13, 5], [13, 7], [13, 9], [17, 5], [17, 7], [17, 9], [13, 11], [17, 11]]) stocked(put(b.s, 'typewriter', x, y, 3, 'a'));
  put(b.s, 'jordan', 12, 8, 3, 'a').mode = 'strong'; stocked(put(b.s, 'moonbeam', 18, 8, 3, 'b')).mode = 'strong';
  K.spawnEnemy(b.s, b.map, key, 0, MID - 14); const cash = b.s.cash;
  const evs = tick(b, 200, s => s.enemies.some(e => e.key === key));
  assert.ok(seen(evs, 'death').some(d => d.key === key && d.boss && d.cash >= Math.floor(K.bountyOf(b.s, key))), key);
  assert.equal(b.s.stats.bossKills, 1); assert.ok(b.s.cash > cash); finite(b.s); finite(b.out);
});
test('bosses resist slow, dance and stun, and will not be charmed', () => {
  const b = bench(), e = dummy(b, 'fouldust'); put(b.s, 'haberdasher', 17, 8, 3, 'b'); let stun = 0;
  tick(b, 6, () => { stun = Math.max(stun, e.stunT); }); assert.ok(Math.abs(e.slow - 0.24) < 1e-9 && stun <= 0.45);
  b.s.charm = 100; b.s.structs.at(-1).on = false; tick(b, 4); K.useAbility(b.s, b.map, 'smile', e.x, e.y, b.out); tick(b, 0.5);
  assert.equal(e.charmT, 0); assert.equal(e.slow, 0.4);
});

// ───────── Gatsby ─────────
test('Gatsby walks, round the water, and stops', () => {
  const b = bench({ chapter: 'plaza' }), h = b.s.hero; h.x = 9; h.y = 8; h.tx = 16; h.ty = 8; let wet = 0;
  tick(b, 8, () => { if (b.map.tiles[Math.round(h.y)][Math.round(h.x)] === 'water') wet++; assert.ok(Math.hypot(h.x - h.px, h.y - h.py) <= HERO.speed * DT + 1e-9); });
  assert.equal(wet, 0); assert.deepEqual([h.x, h.y, h.tx, h.moving], [16, 8, null, false]);
});
test('sent into the Sound, he stops at the shore; and he may walk by day', () => {
  const s = createState(), map = getMap('westegg'); s.hero.tx = 26; s.hero.ty = 6;
  for (let i = 0; i < 600; i++) K.stepCombat(s, map, DT, []);
  assert.equal(map.tiles[Math.round(s.hero.y)][Math.round(s.hero.x)], 'lawn'); assert.ok(s.hero.x > 20 && s.hero.tx === null);
  for (const c of CHAPTER_KEYS) { const m = getMap(c), at = K.heroHome(m); assert.ok(['lawn', 'path', 'ash', 'pool'].includes(m.tiles[Math.round(at.y)][Math.round(at.x)]), c); }
});
test('he shoots, reveals, is knocked down, rests and returns', () => {
  const b = bench(), h = b.s.hero, e = dummy(b, 'drowned'); h.x = 15; h.y = 7.5;
  const evs = tick(b, 3); assert.ok(e.hp < 1e7 && seen(evs, 'reveal').length && b.s.stats.dmgBy.hero > 0);
  for (let i = 0; i < 6; i++) dummy(b);
  assert.ok(seen(tick(b, 4), 'herodown').length === 1 && h.rest > 0);
  assert.ok(seen(tick(b, HERO.rest + 0.1), 'heroup').length === 1 && h.hp === HERO.hp && h.rest === 0);
});

// ───────── abilities ─────────
test('abilities refuse politely', () => {
  const b = bench(); b.s.charm = 10;
  assert.equal(K.useAbility(b.s, b.map, 'light', 15, 8, []).ok, false);
  assert.equal(K.useAbility(b.s, b.map, 'nonsense', 15, 8, []).ok, false);
  assert.equal(K.useAbility(b.s, b.map, 'smile', NaN, 8, []).ok, false);
  b.s.charm = 100; assert.ok(K.useAbility(b.s, b.map, 'light', 15, 8, []).ok);
  assert.ok(!K.useAbility(b.s, b.map, 'light', 15, 8, []).ok); assert.equal(b.s.charm, 40); assert.equal(b.s.abil.light.uses, 1);
  b.s.phase = 'day'; assert.ok(!K.useAbility(b.s, b.map, 'smile', 15, 8, []).ok);
});
test('Old Sport turns them round, briefly', () => {
  const b = bench(); b.s.charm = 100; const e = K.spawnEnemy(b.s, b.map, 'crasher', 0, MID), d = e.d;
  K.useAbility(b.s, b.map, 'smile', 15, 8, b.out); tick(b, 1);
  assert.ok(Math.abs(d - e.d - 0.8 * ENEMIES.crasher.spd) < 0.1, `${d - e.d}`); tick(b, 3); assert.equal(e.charmT, 0); const back = e.d; tick(b, 1); assert.ok(e.d > back);
});
test('the shirts and the green light', () => {
  const b = bench(); b.s.charm = 100; const e = dummy(b, 'drowned');
  K.useAbility(b.s, b.map, 'shirts', 15, 8, b.out); tick(b, 1); assert.ok(e.slow === 0.65 && e.weep === 0.3 && e.hp < 1e7);
  const h = e.hp; K.useAbility(b.s, b.map, 'light', 15, 8, b.out); tick(b, 4.2);
  assert.ok(K.isVisible(b.s, e) && h - e.hp > 400); tick(b, 4); assert.equal(b.s.zones.length, 0); assert.ok(!K.isVisible(b.s, e));
  assert.equal(b.s.abil.repeat.uses, 0); assert.ok(ABILITIES.light.cd > b.s.abil.light.cd);
});

// ───────── the whole evening ─────────
/** A plausible estate for any chapter: towers of every kind wherever they fit beside the road. */
function estate(s, map, lvl = 2) {
  const taken = new Set(), free = (x, y, n) => { for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (!['lawn', 'ash', 'pool'].includes((map.tiles[y + j] || [])[x + i]) || taken.has(`${x + i},${y + j}`)) return false; return true; };
  let k = 0; const industry = ['still', 'press', 'foundry'];
  for (const p of map.paths) for (let d = 2; d < p.len - 2; d += 1.7) {
    const at = pathAt(p, d), key = k % 9 === 8 ? industry[k % 3] : TOWER_KEYS[k % TOWER_KEYS.length], n = STRUCTS[key].size;
    out: for (const side of [1, -1]) for (const far of [1, 2]) {
      const x = Math.round(at.x + at.dy * side * far) - (n > 1 && at.dy * side < 0 ? 1 : 0), y = Math.round(at.y - at.dx * side * far) - (n > 1 && at.dx * side > 0 ? 1 : 0);
      if (!free(x, y, n)) continue;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) taken.add(`${x + i},${y + j}`);
      const l = 1 + ((k + lvl) % 3); const st = put(s, key, x, y, l, l === 3 ? 'ab'[k % 2] : null);
      if (st.kind === 'tower') { for (const g of Object.keys(st.stock)) st.stock[g] = 400; st.mode = ['first', 'last', 'strong', 'near'][k % 4]; }
      break out;
    }
    k++;
  }
}
/** Plays a night to the end. `at` lets a test intervene. */
function playNight(g, at) {
  const { s, map, out } = g;
  s.phase = 'night'; K.beginNight(s, map, out);
  for (let i = 0; i < 400 / DT && s.phase === 'night' && !K.nightOver(s); i++) {
    if (i % 200 === 0) { s.hero.tx = 6 + (i / 200 * 5) % 14; s.hero.ty = 4 + (i / 200 * 3) % 10; }
    if (i % 450 === 300 && s.enemies.length) { const e = s.enemies[0]; K.useAbility(s, map, ['smile', 'shirts', 'light'][(i / 450 | 0) % 3], e.x, e.y, out); }
    s.t += DT; s.nightT += DT; K.stepCombat(s, map, DT, out);
    if (at && at(g, i) === false) return;
  }
}
for (const chapter of CHAPTER_KEYS) test(`${chapter}: a whole chapter, every number finite, every guest accounted for`, () => {
  const s = createState({ chapter, seed: 7 }), map = getMap(chapter), g = { s, map, out: [] };
  estate(s, map); s.dream = s.dreamMax = 1e6;
  for (let n = 1; n <= CHAPTERS[chapter].nights.length; n++) {
    s.night = n; s.moon = (CHAPTERS[chapter].moon0 + n - 1) % 8; s.party = n % 4; s.heat = 40;
    playNight(g);
    assert.ok(K.nightOver(s), `night ${n} ended`);
    finite(s, chapter); finite(g.out, 'events');
    const c = {}; for (const e of g.out) c[e.e] = (c[e.e] || 0) + 1;
    assert.equal(c.spawn, (c.death || 0) + (c.leak || 0)); g.out.length = 0;
  }
});
test('same seed, same evening', () => {
  const run = () => { const s = createState({ chapter: 'speakeasy', seed: 99 }), map = getMap('speakeasy'), g = { s, map, out: [] }; estate(s, map); s.dream = 1e6; s.night = 7; s.party = 2; playNight(g); return JSON.stringify([s, g.out]); };
  assert.equal(run(), run());
});
test('a night put away as JSON and taken out again goes on exactly as it was', () => {
  for (const [chapter, night] of [['speakeasy', 7], ['eastegg', 8], ['plaza', 7]]) {
    const s = createState({ chapter, seed: 3 }), map = getMap(chapter), g = { s, map, out: [] };
    estate(s, map); s.dream = 1e6; s.night = night;
    s.mods.push({ stat: 'ehp', v: 4, nights: 9, name: 'sturdy' });      // so that the battle is still a battle, whatever the balance
    for (const stop of [30, 47]) {
      playNight(g, (_, i) => i < stop / DT);
      assert.ok(s.enemies.length && s.shots.length, 'mid-battle');
      const a = structuredClone(s), b = JSON.parse(JSON.stringify(s)), oa = [], ob = [];
      for (let i = 0; i < 25 / DT; i++) for (const [z, o] of [[a, oa], [b, ob]]) { z.t += DT; z.nightT += DT; K.stepCombat(z, map, DT, o); }
      assert.equal(JSON.stringify(a), JSON.stringify(b)); assert.equal(JSON.stringify(oa), JSON.stringify(ob));
    }
  }
});
test('sixty towers and a hundred and fifty guests in good time', () => {
  const s = createState({ chapter: 'eastegg' }), map = getMap('eastegg'); estate(s, map); estate(s, map, 3);
  s.phase = 'night'; K.beginNight(s, map, []); s.spawns = []; s.dream = 1e9;
  const towers = s.structs.filter(t => t.kind === 'tower'); while (towers.length > 60) { const t = towers.pop(); s.structs.splice(s.structs.indexOf(t), 1); }
  const fill = () => { while (s.enemies.length < 150) { const e = K.spawnEnemy(s, map, ENEMY_KEYS[s.enemies.length % 12], s.enemies.length % 2, s.enemies.length % 40); e.hp = e.max = 1e6; } };
  const run = n => { for (let i = 0; i < n; i++) { fill(); s.t += DT; s.nightT += DT; K.stepCombat(s, map, DT, []); } };
  run(300); const t0 = performance.now(); run(900); const ms = (performance.now() - t0) / 900;
  console.log(`    ${towers.length} towers, ${s.enemies.length} enemies: ${ms.toFixed(3)} ms per step`);
  assert.ok(ms < 4, `${ms} ms`);                                         // target 1.5; slack for a busy machine
});
