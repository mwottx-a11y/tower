// Beginnings, endings, second chances and interrupted evenings. Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/sim/game.js';
import { DT } from '../src/sim/state.js';
import { CHAPTERS, CHAPTER_KEYS } from '../src/data/chapters.js';
import { ENEMIES } from '../src/data/enemies.js';
import { GOOD_KEYS, STOCK_KEYS } from '../src/data/goods.js';
import { spawnEnemy } from '../src/sim/combat.js';
import { setup } from '../tools/bot.js';

const run = (g, secs) => { for (let i = Math.round(secs / DT); i > 0 && g.s.phase === 'night'; i--) g.step(); };
const outlast = g => { let n = 0; const m = g.s.dreamMax; while (g.s.phase === 'night' && n++ < 18000) { g.s.dream = g.s.dreamMax = 1000; g.step(); } g.s.dream = g.s.dreamMax = m; assert.notEqual(g.s.phase, 'night', 'every night ends'); };
/** Everything that must be true of the state at any instant. */
function sound(s, note) {
  const walk = (v, at) => { if (typeof v === 'number') assert.ok(Number.isFinite(v), `${note}: ${at} is ${v}`); else if (v && typeof v === 'object') for (const k in v) walk(v[k], `${at}.${k}`); else assert.ok(v !== undefined && typeof v !== 'function', `${note}: ${at}`); };
  walk(s, 's');
  const ids = s.structs.map(q => q.id), all = new Set(ids); assert.equal(all.size, ids.length, `${note}: ids are unique`);
  const due = {}; for (const c of s.capsules) { due[c.to + c.good] = (due[c.to + c.good] || 0) + c.n; assert.ok(all.has(c.to), `${note}: a capsule is addressed to somebody`); }
  for (const st of s.structs) for (const g of GOOD_KEYS) { assert.ok(Math.abs((st.inc[g] || 0) - (due[st.id + g] || 0)) < 1e-6, `${note}: ${st.key} is promised what is coming`); assert.ok((st.stock[g] || 0) >= -1e-9, `${note}: stock`); }
  assert.ok(s.cash >= 0 && s.dream >= 0 && s.dream <= s.dreamMax && s.heat >= 0 && s.heat <= 100, `${note}: ${s.cash} ${s.dream} ${s.heat}`);
  for (const k of STOCK_KEYS) assert.ok(s.stock[k].p >= 2, `${note}: ${k}`);
}

test('the first chapter and the last can be played from the first afternoon to the last dawn, and the last night pays once', () => {
  for (const chapter of [CHAPTER_KEYS[0], CHAPTER_KEYS[4]]) {
    const g = new Game({ chapter, seed: 11 }); setup(g, 'steady', g.s.nights);
    assert.equal(g.s.night, CHAPTERS[chapter].nights.length); g.act({ type: 'night' }); outlast(g);
    assert.equal(g.s.phase, 'won'); assert.equal(g.s.books.length, g.s.nights);
    for (const e of ['won', 'dawn']) assert.equal(g.events.filter(q => q.e === e).length, 1, e);
    const cash = g.s.cash; for (let i = 0; i < 90; i++) g.step(); assert.equal(g.s.cash, cash); assert.equal(g.s.books.length, g.s.nights);
    for (const a of ['night', 'retry']) assert.equal(g.act({ type: a }).ok, false, a);
    const h = new Game({ load: g.save() }); assert.equal(h.s.phase, 'won'); sound(h.s, chapter);
  }
});

test('the player may rewind, reload, retry, build and demolish at the worst moments, with every boss in the room', () => {
  for (const chapter of ['ashes', 'eastegg']) {
    let g = new Game({ chapter, seed: 5, perks: ['past'] }); setup(g, 'steady', 4); let seed = 7; const dice = n => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >> 8) % n;
    g.act({ type: 'night' });
    const boss = Object.keys(ENEMIES).filter(k => ENEMIES[k].boss);
    for (let sec = 0; sec < 45 && g.s.phase === 'night'; sec++) {
      const note = `${chapter} at ${sec}`;
      if (sec === 5) for (const k of boss) spawnEnemy(g.s, g.map, k, 0, 3);
      if (sec % 9 === 8) for (const e of g.s.enemies) if (e.boss) e.hp = Math.max(1, e.hp * 0.4);        // push them through their phases
      g.s.dream = g.s.dreamMax; run(g, 1);
      if (g.s.phase !== 'night') break;
      const towers = g.s.structs.slice(1), any = towers[dice(towers.length)];
      if (sec % 7 === 3 && any) g.act({ type: 'sell', id: any.id });
      g.s.cash += 60; for (let i = 0; i < 3; i++) g.act({ type: 'build', key: ['champagne', 'moondish', 'moonbeam'][dice(3)], x: dice(28), y: dice(18) });
      if (sec === 14 || sec === 30) assert.ok(g.act({ type: 'ability', key: 'repeat' }).ok, note);
      if (sec === 22) g = new Game({ load: g.save() });
      if (sec % 5 === 1) sound(g.s, note);
    }
    if (g.s.phase === 'night') { assert.equal(g.s.abil.repeat.uses, 2); assert.equal(g.act({ type: 'ability', key: 'repeat' }).ok, false); assert.ok(g.act({ type: 'retry' }).ok); assert.equal(g.s.enemies.length, 0); sound(g.s, chapter); }
  }
});

test('repeating the past just after a reload does not spend the evening’s only chance on nothing', () => {
  const g = new Game({}); g.act({ type: 'night' }); run(g, 12);
  const h = new Game({ load: g.save() });
  const r = h.act({ type: 'ability', key: 'repeat' }); assert.equal(r.ok, false); assert.ok(r.why); assert.equal(h.s.abil.repeat.uses, 0);
  run(h, 4); assert.ok(h.act({ type: 'ability', key: 'repeat' }).ok); assert.ok(h.s.nightT >= 12 - 0.1);
});

test('endless nights go on past the written ones, end in defeat, and can be tried again', () => {
  for (const chapter of ['speakeasy']) {
    const g = new Game({ chapter, endless: true, seed: 3 }); setup(g, 'steady', 14);
    assert.equal(g.s.night, 14); assert.equal(g.s.phase, 'day'); sound(g.s, chapter);
    g.act({ type: 'night' }); g.s.structs = g.s.structs.slice(0, 1); g.s.capsules = []; g.s.hero.rest = 1e6;
    let n = 0; while (g.s.phase === 'night' && n++ < 18000) g.step();
    assert.equal(g.s.phase, 'lost'); assert.equal(g.s.night, 14);
    const h = new Game({ load: g.save() }); assert.equal(h.s.phase, 'lost');
    assert.ok(h.act({ type: 'retry' }).ok); assert.equal(h.s.phase, 'day'); assert.equal(h.s.night, 14); assert.ok(h.s.structs.length > 1);
    assert.ok(h.act({ type: 'night' }).ok);
  }
});

test('a save from an older edition is mended, and one that is not ours is refused', () => {
  const g = new Game({}); g.act({ type: 'build', key: 'champagne', x: 8, y: 12 }); const o = JSON.parse(g.save());
  delete o.s.flags; delete o.s.reserve.silver; delete o.s.stats.rewinds; delete o.s.mods; delete o.s.abil.light; o.s.event = 'a-caller-since-dismissed'; o.s.structs.push({ ...o.s.structs[1], id: 77, key: 'trebuchet' });
  const h = new Game({ load: JSON.stringify(o) });
  assert.deepEqual(h.s.flags, {}); assert.equal(h.s.event, null); assert.equal(h.s.structs.length, 2);
  assert.ok(h.act({ type: 'night' }).ok); run(h, 20); sound(h.s, 'mended');
  for (const bad of ['{}', 'null', '{"v":1}', '{"s":{"v":9,"chapter":"westegg"}}', '{"s":{"v":1,"chapter":"narnia","structs":[]}}', '{"s":']) assert.throws(() => new Game({ load: bad }), bad);
});

test('by day the save does not carry last night about with it', () => {
  const g = new Game({}); setup(g, 'guns', 3);
  assert.equal(JSON.parse(g.save()).dusk, null); g.act({ type: 'night' }); assert.ok(JSON.parse(g.save()).dusk);
});
