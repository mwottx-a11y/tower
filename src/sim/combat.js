// Everything that happens on the road after dusk: guests, statuses, towers, shots, Gatsby, and the consequences.
//
// Rules of the house:
//  - The state is plain JSON. Anything derived for speed lives in `ctx`, which is built afresh every step and thrown away.
//  - Nothing is added to s.enemies while it is being iterated. Newcomers go through ctx.born and join at the end of the step.
//  - Damage only ever goes through hurt(). Statuses only ever go through the apply* helpers. Both know about bosses.
import { statRow, STRUCTS } from '../data/structures.js';
import { ENEMIES } from '../data/enemies.js';
import { ECON, PARTIES, DIFFICULTY } from '../data/goods.js';
import { CHAPTERS, endlessNight } from '../data/chapters.js';
import { HERO, ABILITIES, CHARM } from '../data/abilities.js';
import { DT, perk, mod } from './state.js';
import { parseNight, nearestOnPath, pathAt, getMap } from './map.js';
import { rnd, rand } from './rng.js';
import { marketShock, putStored } from './economy.js';

// ───────────────────────────── Tuning that is nobody else's business ─────────────────────────────
export const COMBAT = {
  slowCap: 0.75,         // nothing is ever slower than a quarter speed
  bossSoft: 0.4,         // bosses take this share of slow, dance, stun and knockback
  charmSpeed: 0.8,       // walking backwards, politely
  revealLinger: 1.5,     // seconds a drowned guest stays visible after being seen
  interestPause: 4,      // moon damage suspends compound interest this long
  growthCap: 4,          // interest stops at this multiple of the original hp
  rampTime: 3,           // seconds for a beam to reach full intensity
  hop: 2.2, hopKeep: 0.85, // chain lightning: tiles per jump, damage kept per jump
  drinkRate: 0.35,       // open bar: fire rate while the drink lasts
  carHit: 0.8,           // half-width of the Yellow Car, morally speaking
  knockFull: 4, knockFade: 0.5, // the first four cars throw a guest the whole distance; after that he has learned to roll
  carReach: 3,           // a garage further than this from the road is an ornament
  scatter: 1.5,          // seconds Tom spends as bats
  brokerPayback: 1.5,
  summonShare: 0.5,      // things conjured by a boss are worth half: a boss is not an annuity
  crowdMax: 240,         // bosses stop summoning past this many enemies on the lawn
  flyH: 1.45,            // height at which shots aim for things with wings
};
const JAZZ_PROOF = { flapper: true };                                   // she invented it
const PADLOCKABLE = { still: true, press: true, speakeasy: true, foundry: true };
const TAU = Math.PI * 2;
const HERO_KIND = 'hero';

// ───────────────────────────── Small pure helpers (UI and FX may use these) ─────────────────────────────

/** 0 at new moon, 1 at full. */
export const fullness = moon => 1 - Math.abs(4 - (((moon % 8) + 8) % 8)) / 4;

/** Is a point or entity within `range` of a structure (measured from its centre) and outside its dead zone? */
export function inRange(st, en, range, min = 0) {
  const dx = en.x - st.cx, dy = en.y - st.cy, d2 = dx * dx + dy * dy;
  return d2 <= range * range && d2 >= min * min;
}
/** Can this enemy be seen, and so aimed at? */
export const isVisible = (s, en) => !ENEMIES[en.key].hidden || en.revealT > 0;
/** Can this enemy be aimed at right now? (Tom cannot while he is several bats.) */
export const targetable = (s, en) => en.hp > 0 && !(en.invT > 0) && (!ENEMIES[en.key].hidden || en.revealT > 0);
/** Tiles left before it reaches the Dream. */
export const remaining = en => en.len - en.d;

/** Everything between a tower's stated damage and what this enemy actually feels. */
export function damageMult(en, type, pierce = 0) {
  const def = ENEMIES[en.key];
  let m = def.res && def.res[type] !== undefined ? def.res[type] : 1;
  if (def.armor && type !== 'moon' && type !== 'electric') m *= 1 - def.armor * (1 - pierce);
  if (en.markT > 0) m *= 1 + en.mark;
  if (en.weepT > 0) m *= 1 + en.weep;
  if (en.ward) m *= 1 - en.ward;
  return en.invT > 0 ? 0 : m;
}

/** Signed tiles per second this enemy is making along its road at this instant. Negative while charmed. */
export function speedOf(en) {
  if (en.stunT > 0 || en.danceT > 0 || en.lockT > 0 || en.invT > 0) return 0;
  let v = en.spd;
  if (en.slowT > 0) v *= 1 - Math.min(COMBAT.slowCap, en.slow);
  if (en.charmT > 0) return -v * COMBAT.charmSpeed;
  if (en.chargeT > 0) v *= ENEMIES[en.key].charge.mul;
  if (en.hasteT > 0) v *= 1 + en.haste;
  return v;
}

// ───────────────────────────── The guest list ─────────────────────────────

const writtenNights = s => CHAPTERS[s.chapter].nights.length;

/** How much sturdier a chapter's guests are by night n, before difficulty, party and moon. */
function hpCurve(s, night) {
  const c = CHAPTERS[s.chapter], past = Math.max(0, night - c.nights.length);
  return c.hp0 * (1 + c.grow * (night - 1)) * Math.pow(1.06, past);
}
export function enemyHp(s, key, night = s.night) {
  const def = ENEMIES[key];
  let hp = def.hp * DIFFICULTY[s.difficulty].hp * hpCurve(s, night) * (1 + mod(s, 'ehp'));
  if (!def.boss) hp *= 1 + PARTIES[s.party].hp;
  if (def.moonrage) hp *= 1 + def.moonrage * fullness(s.moon);
  return Math.max(1, Math.round(hp));
}
/** Gatsby and his abilities keep pace with the guest list, though not quite all the way. */
export const heroPower = (s, night = s.night) => Math.pow(hpCurve(s, night), 0.8);

/** What an enemy is worth, tonight, before anything is shaken out of its pockets. */
export function bountyOf(s, key) {
  return ENEMIES[key].bounty * (CHAPTERS[s.chapter].pay || 1) * (1 + PARTIES[s.party].bounty) * Math.max(0, 1 + mod(s, 'bounty')) * (1 + 0.04 * (s.night - 1));
}

/**
 * The full guest list for a night, sorted. Pure: it rolls its own dice from the seed, so the forecast is not an
 * estimate but the actual list. Extras (party, heat, debt, events) are only known for the coming night.
 */
function guestList(s, night) {
  const c = CHAPTERS[s.chapter], np = c.paths.length;
  const str = night <= c.nights.length ? c.nights[night - 1] : endlessNight(night, np);
  const list = parseNight(str || '');
  if (night !== s.night) return clean(list, np);
  const dice = { rng: (Math.imul(s.seed | 0, 31) + Math.imul(night, 7919)) | 0 };
  if (s.guests) list.push(...parseNight(s.guests));                      // tonight's additions, from day events
  const last = list.reduce((m, g) => Math.max(m, g.t), 20);
  // A louder party: more of the ordinary sort, spread through the evening.
  const extra = PARTIES[s.party].extra;
  if (extra > 0) for (const key of ['crasher', 'flapper']) {
    const have = list.filter(g => g.key === key).length, n = Math.round(have * extra);
    for (let i = 0; i < n; i++) list.push({ t: 3 + (last - 3) * (i + rnd(dice)) / n, key, path: Math.floor(rnd(dice) * np) });
  }
  // Heat: the government takes an interest.
  const agents = Math.floor(s.heat / ECON.heatAgents);
  for (let i = 0; i < agents; i++) list.push({ t: 5 + i * 8 + rnd(dice) * 3, key: 'agent', path: Math.floor(rnd(dice) * np) });
  // Debt: Mr. Wolfsheim's associates take another.
  for (let i = 0; i < s.collection; i++) list.push({ t: 10 + i * 2.5, key: 'wolf', path: Math.floor(rnd(dice) * np) });
  return clean(list, np);
}
function clean(list, np) {
  const out = list.filter(g => ENEMIES[g.key]).map(g => ({ t: Math.round(g.t * 1000) / 1000, key: g.key, path: (g.path || 0) % np }));
  return out.sort((a, b) => a.t - b.t);                                   // Array.sort is stable, so this is deterministic
}

/** [{key, n, first, paths, hp}] in order of appearance. During the night it reports the list actually in play. */
export function forecast(s, night = s.night) {
  const live = s.phase === 'night' && night === s.night && s.spawns.length;
  const by = new Map();
  for (const g of live ? s.spawns : guestList(s, night)) {
    let f = by.get(g.key);
    if (!f) by.set(g.key, f = { key: g.key, n: 0, first: g.t, paths: [], hp: enemyHp(s, g.key, night) });
    f.n++;
    if (!f.paths.includes(g.path)) f.paths.push(g.path);
  }
  for (const f of by.values()) f.paths.sort();
  return [...by.values()];
}

export function beginNight(s, map, out = []) {
  s.spawns = guestList(s, s.night);
  s.spawnI = 0;
  s.nightT = 0;
  s.collection = 0;
  if (s.guests) s.guests = '';
  s.enemies = []; s.shots = []; s.zones = []; s.cars = [];
  for (const st of s.structs) {
    if (st.kind === 'tower') { armTower(st); idle(st); st.cd = 0; st.silence = 0; st.smiteT = 0; st.carN = 0; st.mull = false; }
    st.lock = 0;
  }
  for (const k of Object.keys(s.abil)) { s.abil[k].uses = 0; s.abil[k].cd = 0; }
  if (s.hero.rest > 0) goHome(s);
  s.hero.hp = HERO.hp; s.hero.rest = 0; s.hero.cd = 0; s.hero.target = null;
}

export const nightOver = s => s.spawnI >= s.spawns.length && s.enemies.length === 0;

// ───────────────────────────── Enemies: birth, statuses, damage ─────────────────────────────

/** opts: {x, y} start point for flyers that do not begin at the edge of the map; {summoned}; {lane}. */
function makeEnemy(s, map, key, path, d, opts = {}) {
  const def = ENEMIES[key], hp = enemyHp(s, key);
  const e = {
    id: s.nextId++, key, path, d, len: 0, x: 0, y: 0, px: 0, py: 0, dir: 0,
    hp, max: hp, max0: hp, spd: def.spd * Math.max(0.2, 1 + mod(s, 'espd')) * (1 + (def.moonrage || 0) * fullness(s.moon)),
    fly: !!def.fly, boss: !!def.boss, bounty: bountyOf(s, key) * (opts.summoned ? COMBAT.summonShare : 1),
    lane: opts.lane !== undefined ? opts.lane : def.boss || key === 'hearse' ? 0 : rand(s, -0.27, 0.27),
    ox: 0, oy: 0,                                                         // where a flyer took off
    slow: 0, slowT: 0, stunT: 0, stunRest: 0, danceT: 0, danceRest: 0, dance: 0, charmT: 0,
    weep: 0, weepT: 0, mark: 0, markT: 0, revealT: 0, burn: 0, burnT: 0, burnBy: null, moonT: 0, ward: 0,
    haste: 0, hasteT: 0, chargeT: 0, chargeCd: def.charge ? rand(s, 1.5, def.charge.every) : 0, knocks: 0,
    cd: 0, lockT: 0, lockId: null, done: false, took: 0, phase: 0, invT: 0, shed: 0, born: s.t,
  };
  if (def.song) e.cd = def.song.every * 0.55;
  if (def.howl) e.cd = def.howl.every * 0.5;
  if (def.boxes) e.cd = def.boxes.every * 0.5;
  if (e.fly) {
    const f = map.fly[path];
    e.ox = opts.x !== undefined ? opts.x : f.x0; e.oy = opts.y !== undefined ? opts.y : f.y0;
    e.len = Math.max(0.01, Math.hypot(f.x1 - e.ox, f.y1 - e.oy));
  } else e.len = map.paths[path].len;
  place(map, e, 1);
  e.px = e.x; e.py = e.y;
  return e;
}

/** Put an enemy where its distance says it is. Lanes cut corners smoothly, so crowds pour round them. */
function place(map, e, turn) {
  let dx, dy;
  if (e.fly) {
    const f = map.fly[e.path], k = e.d / e.len, ux = (f.x1 - e.ox) / e.len, uy = (f.y1 - e.oy) / e.len, l = e.lane * 1.6;
    e.x = e.ox + ux * e.d + uy * l; e.y = e.oy + uy * e.d - ux * l;
    dx = ux; dy = uy;
    if (k > 1) { e.x = f.x1; e.y = f.y1; }
  } else {
    const segs = map.paths[e.path].seg;
    let i = 0;
    while (i < segs.length - 1 && e.d > segs[i].at + segs[i].len) i++;
    const g = segs[i], along = e.d - g.at, W = 0.45;
    dx = g.dx; dy = g.dy;
    const togo = g.len - along;
    if (togo < W && i < segs.length - 1) { const k = 0.5 * (1 - Math.max(0, togo) / W), n = segs[i + 1]; dx = dx * (1 - k) + n.dx * k; dy = dy * (1 - k) + n.dy * k; }
    else if (along < W && i > 0) { const k = 0.5 * (1 - along / W), n = segs[i - 1]; dx = dx * (1 - k) + n.dx * k; dy = dy * (1 - k) + n.dy * k; }
    e.x = g.x + g.dx * along + dy * e.lane;
    e.y = g.y + g.dy * along - dx * e.lane;
  }
  if (turn) e.dir = Math.atan2(dx * turn, dy * turn);
}

/** Put an enemy on the lawn at once. For tests, tableaux and mischief; the game proper uses the guest list. */
export function spawnEnemy(s, map, key, path = 0, d = 0, opts) {
  const e = makeEnemy(s, map, key, path, d, opts);
  s.enemies.push(e);
  return e;
}

const soft = e => (e.boss ? COMBAT.bossSoft : 1);
function applySlow(e, v, t, exact) {
  v = Math.min(COMBAT.slowCap, exact ? v : v * soft(e));
  if (e.slowT <= 0 || v > e.slow) { e.slow = v; e.slowT = t; } else if (v === e.slow) e.slowT = Math.max(e.slowT, t);
}
/** After a stun or a dance there is a moment's grace, or three orchestras would hold the road until morning. */
function applyStun(e, t) {
  if (e.stunT > 0 || e.stunRest > 0) return;
  e.stunT = t * soft(e); e.stunRest = e.stunT * 0.8; e.chargeT = 0;
}
function applyDance(e, t) {
  if (ENEMIES[e.key].noDance || e.danceT > 0 || e.danceRest > 0) return false;
  e.danceT = t * soft(e); e.danceRest = e.danceT * 0.7; e.chargeT = 0;
  return true;
}
function applyWeep(e, v, t) { if (e.weepT <= 0 || v > e.weep) { e.weep = v; e.weepT = t; } else if (v === e.weep) e.weepT = Math.max(e.weepT, t); }
function applyMark(e, v, t) { if (e.markT <= 0 || v > e.mark) { e.mark = v; e.markT = t; } else if (v === e.mark) e.markT = Math.max(e.markT, t); }
function applyBurn(e, dps, t, by) {
  if (e.burnT <= 0 || dps > e.burn) { e.burn = dps; e.burnT = t; e.burnBy = by; } else if (dps === e.burn) e.burnT = Math.max(e.burnT, t);
}
function reveal(ctx, e) {
  if (!ENEMIES[e.key].hidden) return;
  if (e.revealT <= 0) ctx.out.push({ e: 'reveal', id: e.id });
  e.revealT = COMBAT.revealLinger;
}

/**
 * The only way anything gets hurt. `by` is a struct id (credited), or null. `kind` files the damage in the books.
 * Returns the hp actually removed.
 */
function hurt(ctx, e, raw, type, pierce, by, kind, show, crit) {
  if (e.hp <= 0) return 0;
  let n = raw * damageMult(e, type, pierce);
  if (!(n > 0)) return 0;
  const def = ENEMIES[e.key], s = ctx.s;
  if (type === 'moon') e.moonT = COMBAT.interestPause;
  // Count Buchanan does not die by accident: he stops at each threshold and makes an exit.
  if (def.phases && e.phase < def.phases.length) {
    const line = def.phases[e.phase] * e.max;
    if (e.hp - n <= line) { n = Math.max(0, e.hp - line); e.hp = line; scatter(ctx, e, def); tally(ctx, n, by, kind, false); return n; }
  }
  n = Math.min(n, e.hp);
  e.hp -= n;
  if (e.hp < 1e-6) e.hp = 0;
  if (def.split) {
    const due = Math.min(Math.floor(1 / def.split.every + 1e-9), Math.floor((1 - e.hp / e.max) / def.split.every + 1e-9));
    if (due > e.shed) {
      ctx.out.push({ e: 'shed', x: e.x, y: e.y });
      for (; e.shed < due; e.shed++) for (let i = 0; i < def.split.n; i++) summon(ctx, def.split.key, e, -0.5 + i * 0.5);
    }
  }
  if (show) ctx.out.push({ e: 'hit', kind, x: e.x, y: e.y, type, n, crit: !!crit, id: e.id });
  tally(ctx, n, by, kind, e.hp <= 0);
  return n;
}
function tally(ctx, n, by, kind, killed) {
  const book = ctx.s.stats.dmgBy;
  book[kind] = (book[kind] || 0) + n;
  if (by === null) return;
  const st = ctx.structs.get(by);
  if (st) { st.dmg = (st.dmg || 0) + n; if (killed) st.kills = (st.kills || 0) + 1; }
}

function scatter(ctx, e, def) {
  e.phase++; e.invT = COMBAT.scatter; e.spd *= 1.15;
  e.slowT = e.stunT = e.weepT = e.markT = e.burnT = e.charmT = e.chargeT = 0;
  ctx.out.push({ e: 'bats', x: e.x, y: e.y });
  for (let i = 0; i < def.bats; i++) {
    const a = TAU * i / def.bats;
    ctx.born.push(makeEnemy(ctx.s, ctx.map, 'bat', e.path, 0, { x: e.x + Math.cos(a) * 0.7, y: e.y + Math.sin(a) * 0.7, summoned: true, lane: 0 }));
  }
}
/** A boss (or a hearse) puts something new on the road, `ahead` tiles from itself. */
function summon(ctx, key, from, ahead, whole) {
  if (ctx.s.enemies.length + ctx.born.length >= COMBAT.crowdMax) return;
  const path = from.path, len = ctx.map.paths[path].len;
  const d = Math.max(0, Math.min(Math.max(from.d, len - 2), from.d + ahead));   // never conjured onto the doorstep
  ctx.born.push(makeEnemy(ctx.s, ctx.map, key, path, d, { summoned: !whole }));
}

function die(ctx, e) {
  const { s, out } = ctx, def = ENEMIES[e.key];
  let cash = e.bounty;
  if (e.took > 0) cash += e.took * COMBAT.brokerPayback;
  cash = Math.round(cash * 100) / 100;
  s.cash += cash; s.ledger.bounty += cash; s.stats.earned += cash;
  s.ledger.kills++; s.stats.kills++;
  s.stats.byEnemy[e.key] = (s.stats.byEnemy[e.key] || 0) + 1;
  if (e.boss) s.stats.bossKills++;
  s.charm = Math.min(CHARM.max, s.charm + CHARM.perKill);
  if (def.drops) for (const g of Object.keys(def.drops)) putStored(s, g, def.drops[g]);
  if (def.spawns) for (let i = 0; i < def.spawns.n; i++) summon(ctx, def.spawns.key, e, (i - (def.spawns.n - 1) / 2) * 0.42, true);
  marketShock(s, e.key, 'kill');
  out.push({ e: 'death', id: e.id, key: e.key, x: e.x, y: e.y, boss: e.boss, cash });
}

function leak(ctx, e) {
  const { s, out } = ctx, n = ENEMIES[e.key].dream, lost = Math.min(s.dream, n);
  s.dream = Math.max(0, s.dream - n);
  s.ledger.leaks++; s.ledger.dreamLost += lost; s.stats.leaks++;
  marketShock(s, e.key, 'leak');
  out.push({ e: 'leak', key: e.key, n, id: e.id, x: e.x, y: e.y });
  if (s.dream <= 0) s.phase = 'lost';
}

// ───────────────────────────── Enemies: a step in the life ─────────────────────────────

const TIMERS = ['stunT', 'danceT', 'charmT', 'slowT', 'weepT', 'markT', 'revealT', 'burnT', 'hasteT', 'chargeT', 'moonT', 'invT'];

function stepEnemy(ctx, e) {
  const { s, dt } = ctx, def = ENEMIES[e.key];
  e.px = e.x; e.py = e.y;
  // The rests only run once the thing itself is over.
  if (e.stunT <= 0 && e.stunRest > 0) e.stunRest = Math.max(0, e.stunRest - dt);
  if (e.danceT <= 0 && e.danceRest > 0) e.danceRest = Math.max(0, e.danceRest - dt);
  if (e.burnT > 0) { hurt(ctx, e, e.burn * dt, 'fire', 0, e.burnBy, e.burnBy === null ? 'fire' : 'fireworks'); if (e.hp <= 0) return; }
  for (const k of TIMERS) if (e[k] > 0) e[k] = Math.max(0, e[k] - dt);
  if (e.slowT <= 0) e.slow = 0;
  if (e.weepT <= 0) e.weep = 0;
  if (e.markT <= 0) e.mark = 0;
  if (e.burnT <= 0) { e.burn = 0; e.burnBy = null; }
  if (e.hasteT <= 0) e.haste = 0;

  if (def.interest && e.moonT <= 0 && e.max < e.max0 * COMBAT.growthCap) {
    const g = Math.min(e.max * def.interest * dt, e.max0 * COMBAT.growthCap - e.max);
    e.max += g; e.hp += g;
  }
  if (def.regen && e.hp < e.max) e.hp = Math.min(e.max, e.hp + e.max * def.regen * dt);

  const awake = e.stunT <= 0 && e.danceT <= 0 && e.charmT <= 0 && e.invT <= 0;
  if (awake) act(ctx, e, def);

  const v = speedOf(e);
  if (e.danceT > 0) { e.dance = Math.min(1, e.dance + dt * 5); e.dir = wrap(e.dir + dt * 5.5); return; }
  e.dance = Math.max(0, e.dance - dt * 4);
  if (v === 0) return;
  e.d += v * dt;
  if (e.d < 0) e.d = 0;
  place(ctx.map, e, v < 0 ? -1 : 1);
}

function act(ctx, e, def) {
  const { s, dt, out } = ctx;
  if (def.charge && e.chargeT <= 0) {
    e.chargeCd = Math.max(0, e.chargeCd - dt);
    if (e.chargeCd <= 0 && e.slow < 0.2) { e.chargeT = def.charge.t; e.chargeCd = def.charge.every; }   // a slowed horse will not start
  }
  if (def.drain && s.cash > 0) {
    const n = Math.min(s.cash, def.drain * dt);
    s.cash -= n; e.took += n; s.ledger.stolen += n;
  }
  if (def.padlock && !e.done) agentAct(ctx, e, def.padlock);
  else if (e.lockT > 0) e.lockT = Math.max(0, e.lockT - dt);       // bosses pause to perform
  if (!(def.song || def.howl || def.boxes)) return;
  e.cd -= dt;
  if (e.cd > 0) return;
  if (def.song) {
    e.cd = def.song.every; e.lockT = 1;
    out.push({ e: 'song', x: e.x, y: e.y, r: def.song.range });
    for (const st of s.structs) if (st.kind === 'tower' && inRange(st, e, def.song.range)) st.silence = Math.max(st.silence || 0, def.song.t);
  } else if (def.howl) {
    e.cd = def.howl.every; e.lockT = 0.8;
    out.push({ e: 'howl', x: e.x, y: e.y });
    for (let i = 0; i < def.howl.n; i++) summon(ctx, def.howl.key, e, -0.9 + i * 0.9);
    for (const list of [s.enemies, ctx.born]) for (const w of list) {
      if (w.key === def.howl.key && Math.hypot(w.x - e.x, w.y - e.y) <= 7) { w.haste = def.howl.haste; w.hasteT = def.howl.t; }
    }
  } else {
    e.cd = def.boxes.every; e.lockT = 0.7;
    out.push({ e: 'boxes', x: e.x, y: e.y });
    for (let i = 0; i < def.boxes.n; i++) summon(ctx, def.boxes.keys[Math.floor(rnd(s) * def.boxes.keys.length)], e, [-1.2, 0.8, 1.7][i % 3]);
  }
}

/** One agent, one padlock. He must stand still to fit it, and can be interrupted. */
function agentAct(ctx, e, p) {
  const { s, dt, out } = ctx;
  if (e.lockT > 0) {
    const st = ctx.structs.get(e.lockId);
    if (!st || st.lock > 0) { e.lockT = 0; e.lockId = null; return; }  // sold, or somebody beat him to it
    e.dir = Math.atan2(st.cx - e.x, st.cy - e.y);
    e.lockT -= dt;
    if (e.lockT > 0) return;
    e.lockT = 0; e.lockId = null; e.done = true;
    st.lock = p.t;
    out.push({ e: 'padlock', id: st.id });
    return;
  }
  let best = null, bd = p.range;
  for (const st of s.structs) {
    if (!PADLOCKABLE[st.key] || st.lock > 0) continue;
    const d = Math.hypot(st.cx - e.x, st.cy - e.y);
    if (d <= bd && !s.enemies.some(o => o !== e && o.lockId === st.id && o.lockT > 0)) { bd = d; best = st; }
  }
  if (best) { e.lockT = p.cast; e.lockId = best.id; }
}

// ───────────────────────────── Tower statistics ─────────────────────────────

/** Whatever applies to every tower this instant. Built once per step, or once per towerStats() call. */
function climate(s) {
  const c = { dmg: 1 + perk(s, 'dmg') + mod(s, 'dmg'), rate: mod(s, 'rate'), range: Math.max(0.3, 1 + mod(s, 'range')), heat: (CHAPTERS[s.chapter].rules || {}).heatwave || 0, bands: [], warm: {}, hero: null };
  for (const st of s.structs) {
    if (st.key === 'junction' && st.lvl >= 3) c.warm[st.id] = statRow(st).warm || 0;
    if (st.key === 'orchestra' && st.lvl >= 3 && !(st.silence > 0) && st.on !== false) {
      const row = statRow(st);
      if (row.buff) c.bands.push({ id: st.id, x: st.cx, y: st.cy, r: row.range * c.range, buff: row.buff });
    }
  }
  if (!(s.hero.rest > 0)) c.hero = s.hero;
  return c;
}

const CROWD = 6;   // how many guests we call a crowd, for `dpsAll`

function resolve(st, c, row) {
  const near = (x, y, r) => (st.cx - x) ** 2 + (st.cy - y) ** 2 <= r * r;
  const warm = st.parent !== null && st.parent !== undefined ? c.warm[st.parent] || 0 : 0;
  let band = 0;
  for (const b of c.bands) if (b.id !== st.id && b.buff > band && near(b.x, b.y, b.r)) band = b.buff;
  const aura = c.hero && near(c.hero.x, c.hero.y, HERO.aura.range) ? HERO.aura.rate : 0;
  const drink = st.servT > 0 ? COMBAT.drinkRate : 0;
  const heat = drink ? 0 : c.heat;
  const buff = warm + band + aura;
  const rate = row.rate * Math.max(0.1, 1 + c.rate + buff + drink) * (1 - heat);
  const dryMul = st.dry && row.dry !== undefined ? row.dry : 1;
  const dmul = c.dmg * dryMul;
  const o = {
    ...row, row, dmg: row.dmg * dmul, rate, range: row.range * c.range, min: row.min || 0, pierce: row.pierce || 0, targets: row.targets || 1,
    burn: row.burn ? { dps: row.burn.dps * dmul, t: row.burn.t } : null, smite: row.smite ? { dmg: row.smite.dmg * dmul, every: row.smite.every * row.rate / rate } : null,
    warm, band, aura, drink, heat, buff, dry: !!st.dry, dryMul,
  };
  estimate(o, row);
  return o;
}

/**
 * dps     what one ordinary guest standing in range would feel, sustained, before his own resistances.
 * dpsAll  the same summed over a crowd of six. `peak` is a beam at full intensity.
 * uses    ammunition per second of firing, or null.
 */
function estimate(o, row) {
  const each = o.dmg * o.rate, crowd = o.splash ? Math.min(CROWD, 1 + 1.6 * o.splash) : 1;
  let one = 0, all = 0;
  switch (row.atk) {
    case 'bolt':
      one = each * (1 + (row.crit || 0) * ((row.critX || 1) - 1)) * (1 + (row.again || 0));
      all = one * Math.min(CROWD, Math.max(o.targets, crowd)); break;
    case 'beam':
      one = each * (1 + 3 * row.ramp) / 4;                              // averaged over a six-second visit
      o.peak = each * row.ramp; all = one * o.targets; break;
    case 'lob': {
      const volleys = row.finale ? (5 + (row.finale - 1) * 0.55) / 5 : 1;   // the finale's extra shells land all about
      one = each * volleys * (1 + (row.weep || 0) * Math.min(1, (row.weepT || 0) * o.rate)) + (o.burn ? o.burn.dps : 0);
      all = one * crowd; break;
    }
    case 'chain':
      one = each;
      for (let i = 0, k = 1; i < Math.min(row.chain, CROWD); i++, k *= COMBAT.hopKeep) all += each * k;
      break;
    case 'gaze': {
      const sm = o.smite ? o.smite.dmg / o.smite.every : 0;
      one = each + sm; all = each * Math.min(CROWD, o.targets) + sm; break;
    }
    case 'car': one = each * (row.cars || 1); all = one * CROWD; break;
  }
  o.dps = one; o.dpsAll = all;
  o.uses = row.ammo ? { good: row.ammo.good, perSec: (row.atk === 'beam' ? 1 : o.rate) / row.ammo.per } : null;
}

/**
 * Fully resolved stats for a tower as it stands (or as it would stand: pass {...st, lvl: 3, branch: 'a'} to preview).
 * A garage standing on the map too far from any road reports `noRoad` and an honest dps of nothing.
 */
export function towerStats(s, st) {
  const row = statRow(st);
  if (!row || STRUCTS[st.key].kind !== 'tower') return { row, dps: 0, dpsAll: 0, buff: 0 };
  const o = resolve(st, climate(s), row);
  if (row.atk === 'car' && st.cx >= 0 && !roadsFrom(getMap(s.chapter), st).length) { o.noRoad = true; o.dps = o.dpsAll = 0; }
  return o;
}

// ───────────────────────────── Towers ─────────────────────────────

/** Defaults for fields the builder may not have set. */
function armTower(st) {
  if (st.beams !== undefined) return;
  const d = { cd: 0, target: null, ang: 0, mode: 'first', dry: false, servT: 0, ramp: 0, silence: 0, shots: 0, ammo: 0, kills: 0, dmg: 0, buff: 0 };
  for (const k of Object.keys(d)) if (st[k] === undefined) st[k] = d[k];
  st.beams = []; st.ramps = [];
  st.smiteT = 0; st.carN = 0; st.carT = 0; st.mull = false;
}
function idle(st) {
  st.target = null; st.ramp = 0;
  if (st.beams.length) { st.beams = []; st.ramps = []; }
}

const SCORE = {
  first: (e, d2) => -remaining(e),
  last: (e, d2) => remaining(e),
  strong: (e, d2) => (ENEMIES[e.key].ward ? 1e9 : 0) + e.hp,      // the Chaperone first, as the guest book advises
  near: (e, d2) => -d2,
};
/** The best `n` targets for a tower under its current orders, best first. */
function pickTargets(ctx, st, range, min, n, mode = st.mode) {
  const score = SCORE[mode] || SCORE.first, best = [], marks = [];
  for (const e of ctx.seen) {
    if (e.hp <= 0 || e.invT > 0) continue;
    const dx = e.x - st.cx, dy = e.y - st.cy, d2 = dx * dx + dy * dy;
    if (d2 > range * range || d2 < min * min) continue;
    const v = score(e, d2);
    if (best.length === n && v <= marks[n - 1]) continue;
    let i = best.length < n ? best.length : n - 1;
    while (i > 0 && marks[i - 1] < v) { best[i] = best[i - 1]; marks[i] = marks[i - 1]; i--; }
    best[i] = e; marks[i] = v;
  }
  return best;
}
const fair = (ctx, st, e, o) => !!e && targetable(ctx.s, e) && inRange(st, e, o.range, o.min);
const wrap = a => (a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a);
function face(st, x, y, dt) {
  const want = Math.atan2(x - st.cx, y - st.cy), diff = wrap(want - st.ang), step = 11 * dt;
  st.ang = wrap(Math.abs(diff) <= step ? want : st.ang + Math.sign(diff) * step);
}

/** Is there enough for one more attack? Beams burn by the second and need only a drop. */
function supplied(st, row, dt) {
  const have = st.ammo + ((st.stock && st.stock[row.ammo.good]) || 0);
  return have >= (row.atk === 'beam' ? dt : 1) / row.ammo.per - 1e-9;
}
function spend(ctx, st, row, attacks) {
  if (!row.ammo || st.dry) return;
  st.ammo -= attacks / row.ammo.per;
  while (st.ammo < -1e-9 && st.stock && st.stock[row.ammo.good] > 0) {
    const n = Math.min(1, st.stock[row.ammo.good]);
    st.stock[row.ammo.good] -= n; st.ammo += n;
    ctx.s.ledger.used[row.ammo.good] += n;
  }
  if (st.ammo < 0) st.ammo = 0;
}

function stepTower(ctx, st) {
  const { dt } = ctx, row = statRow(st);
  armTower(st);
  if (st.silence > 0) st.silence = Math.max(0, st.silence - dt);
  st.cd = Math.max(row.atk === 'car' ? -60 : -dt, st.cd - dt);
  st.dry = !!row.ammo && !supplied(st, row, dt);
  const o = resolve(st, ctx.climate, row);
  st.buff = o.buff;
  if (st.carN > 0) nextCar(ctx, st, o);                                  // a car already promised still leaves
  if (st.silence > 0 || st.on === false) { idle(st); return; }
  ATTACK[row.atk](ctx, st, o, row);
}

const ATTACK = {
  bolt(ctx, st, o, row) {
    let list;
    if (st.cd <= 0) list = pickTargets(ctx, st, o.range, o.min, o.targets);
    else { const e = ctx.byId.get(st.target); list = fair(ctx, st, e, o) ? [e] : pickTargets(ctx, st, o.range, o.min, 1); }
    st.target = list.length ? list[0].id : null;
    if (!list.length) return;
    face(st, list[0].x, list[0].y, ctx.dt);
    if (st.cd > 0) return;
    const mulligan = st.mull;
    if (!mulligan) spend(ctx, st, row, 1);
    st.shots++;
    for (const e of list) {
      const lucky = row.crit ? rnd(ctx.s) < row.crit : false;
      const sh = shoot(ctx, st, st.key, st.branch, e, o.dmg * (lucky && !row.execute ? row.critX : 1), row.type, o.pierce, row.speed);
      if (lucky) { sh.crit = true; if (row.execute) sh.exec = row.critX; }
      if (row.splash) sh.splash = row.splash;
    }
    // Miss Baker may move her ball. The second shot is free, and follows at once.
    if (mulligan) { st.mull = false; st.cd += 1 / o.rate - 0.24; }
    else if (row.again && rnd(ctx.s) < row.again) { st.mull = true; st.cd += 0.24; ctx.out.push({ e: 'again', id: st.id }); }
    else st.cd += 1 / o.rate;
  },

  beam(ctx, st, o, row) {
    const beams = [], ramps = [];
    for (let i = 0; i < st.beams.length && beams.length < o.targets; i++) {
      if (fair(ctx, st, ctx.byId.get(st.beams[i]), o)) { beams.push(st.beams[i]); ramps.push(st.ramps[i]); }
    }
    if (beams.length < o.targets) {
      for (const e of pickTargets(ctx, st, o.range, o.min, o.targets)) if (beams.length < o.targets && !beams.includes(e.id)) { beams.push(e.id); ramps.push(0); }
    }
    st.beams = beams; st.ramps = ramps;
    st.target = beams.length ? beams[0] : null;
    if (!beams.length) { st.ramp = 0; return; }
    spend(ctx, st, row, ctx.dt);
    let top = 0;
    for (let i = 0; i < beams.length; i++) {
      const e = ctx.byId.get(beams[i]);
      hurt(ctx, e, o.dmg * o.rate * ctx.dt * (1 + (row.ramp - 1) * ramps[i]), row.type, o.pierce, st.id, st.key);
      ramps[i] = Math.min(1, ramps[i] + ctx.dt / COMBAT.rampTime);
      top = Math.max(top, ramps[i]);
    }
    st.ramp = top;
    const e = ctx.byId.get(beams[0]); face(st, e.x, e.y, ctx.dt * 2);
  },

  lob(ctx, st, o, row) {
    let e = ctx.byId.get(st.target);
    if (st.cd <= 0 || !fair(ctx, st, e, o)) e = pickTargets(ctx, st, o.range, o.min, 1)[0];
    st.target = e ? e.id : null;
    if (!e) return;
    face(st, e.x, e.y, ctx.dt);
    if (st.cd > 0) return;
    spend(ctx, st, row, 1);
    st.shots++; st.cd += 1 / o.rate;
    const shells = row.finale && st.shots % 5 === 0 ? row.finale : 1;
    for (let i = 0; i < shells; i++) {
      const a = rnd(ctx.s) * TAU, r = i ? 0.5 + 1.7 * Math.sqrt(rnd(ctx.s)) : 0;
      const sh = lob(ctx, st, o, row, e, i ? Math.cos(a) * r : 0, i ? Math.sin(a) * r : 0, i * 0.09);
      if (shells > 1) sh.finale = true;
    }
  },

  chain(ctx, st, o, row) {
    let e = ctx.byId.get(st.target);
    if (st.cd <= 0 || !fair(ctx, st, e, o)) e = pickTargets(ctx, st, o.range, o.min, 1)[0];
    st.target = e ? e.id : null;
    if (!e) return;
    face(st, e.x, e.y, ctx.dt);
    if (st.cd > 0) return;
    spend(ctx, st, row, 1);
    st.shots++; st.cd += 1 / o.rate;
    const pts = [[st.cx, st.cy]], struck = [];
    let dmg = o.dmg;
    // Each hop goes to the nearest body not yet struck. Current does not care whether it can see them.
    for (let hop = 0; e && hop < row.chain; hop++) {
      struck.push(e.id); pts.push([e.x, e.y]);
      hurt(ctx, e, dmg, row.type, o.pierce, st.id, st.key, true);
      if (row.stun) applyStun(e, row.stun);
      dmg *= COMBAT.hopKeep;
      let next = null, bd = COMBAT.hop * COMBAT.hop;
      for (const n of ctx.s.enemies) {
        if (n.hp <= 0 || n.invT > 0 || struck.includes(n.id)) continue;
        const d2 = (n.x - e.x) ** 2 + (n.y - e.y) ** 2;
        if (d2 <= bd) { bd = d2; next = n; }
      }
      e = next;
    }
    ctx.out.push({ e: 'chain', pts, branch: st.branch, id: st.id });
  },

  aura(ctx, st, o, row) {
    let first = null, willing = 0;
    for (const e of ctx.s.enemies) {
      if (e.hp <= 0 || !inRange(st, e, o.range)) continue;
      first = first || e;
      if (!JAZZ_PROOF[e.key]) applySlow(e, row.slow, 0.2);
      if (!ENEMIES[e.key].noDance && e.danceT <= 0 && e.danceRest <= 0) willing++;
    }
    st.target = first ? first.id : null;
    if (st.cd > 0 || !willing) return;
    st.cd += 1 / o.rate; st.shots++;
    for (const e of ctx.s.enemies) if (e.hp > 0 && inRange(st, e, o.range)) applyDance(e, row.dance);
    ctx.out.push({ e: 'aura', id: st.id, x: st.cx, y: st.cy, r: o.range });
  },

  gaze(ctx, st, o, row) {
    // (Everything hidden within range was revealed before the towers were asked; see the reveal pass.)
    let list = null;
    if (st.cd <= 0) { list = pickTargets(ctx, st, o.range, 0, o.targets); st.cd += 0.4; }
    else { list = []; for (const id of st.beams) { const e = ctx.byId.get(id); if (fair(ctx, st, e, o)) list.push(e); } }
    st.beams = list.map(e => e.id);
    st.target = list.length ? list[0].id : null;
    for (const e of list) {
      applyMark(e, row.mark, 0.6);
      hurt(ctx, e, o.dmg * o.rate * ctx.dt, row.type, o.pierce, st.id, st.key);
    }
    if (list.length) face(st, list[0].x, list[0].y, ctx.dt * 0.4);
    if (!o.smite) return;
    st.smiteT = Math.min(o.smite.every, st.smiteT + ctx.dt);
    if (st.smiteT < o.smite.every) return;
    const e = pickTargets(ctx, st, o.range, 0, 1, 'strong')[0];
    if (!e) return;
    st.smiteT = 0; st.shots++;
    ctx.out.push({ e: 'smite', x: e.x, y: e.y, id: st.id });
    hurt(ctx, e, o.smite.dmg, row.type, o.pierce, st.id, st.key, true);
  },

  car(ctx, st, o, row) {
    if (st.cd > 0 || st.carN > 0) return;
    // Choose the road with the most people on it, and prefer a crowd to a lone early arrival.
    let best = null;
    for (const road of roadsFrom(ctx.map, st)) {
      const end = Math.max(0, road.d - row.reach);
      let n = 0, urgent = st.cd < -5;
      for (const e of ctx.s.enemies) {
        if (e.fly || e.hp <= 0 || e.path !== road.path || e.d > road.d + 0.4 || e.d < end) continue;
        n++;
        if (e.boss || road.d - e.d < 5) urgent = true;
      }
      if (n && (n >= 4 || urgent) && (!best || n > best.n)) best = { ...road, n };
    }
    if (!best) return;
    spend(ctx, st, row, 1);
    st.shots++; st.cd = Math.max(st.cd, 0) + 1 / o.rate;
    st.carN = row.cars || 1; st.carT = 0; st.carPath = best.path; st.carDmg = o.dmg;
    nextCar(ctx, st, o);
  },
};

/** The roads a garage can turn onto: [{path, d, dist}], one per path that passes close enough. */
export function roadsFrom(map, st) {
  const out = [];
  map.paths.forEach((p, path) => { const n = nearestOnPath(p, st.cx, st.cy); if (n.dist <= COMBAT.carReach) out.push({ path, d: n.d, dist: n.dist }); });
  return out;
}
function nextCar(ctx, st, o) {
  st.carT -= ctx.dt;
  if (st.carT > 0) return;
  const row = o.row, path = ctx.map.paths[st.carPath], d = nearestOnPath(path, st.cx, st.cy).d, at = pathAt(path, d);
  st.carN--; st.carT = 0.6;
  const car = {
    id: ctx.s.nextId++, from: st.id, path: st.carPath, d, end: Math.max(0, d - row.reach), spd: row.speed, x: at.x, y: at.y, px: at.x, py: at.y,
    dir: Math.atan2(-at.dx, -at.dy), dmg: st.carDmg, pierce: o.pierce, knock: row.knock || 0, coins: row.coins || 0, hit: [], branch: st.branch,
  };
  ctx.s.cars.push(car);
  st.ang = car.dir;
  ctx.out.push({ e: 'car', id: car.id, from: st.id, x: at.x, y: at.y });
}

// ───────────────────────────── Things in flight ─────────────────────────────

const bodyH = e => (e.fly ? COMBAT.flyH : e.boss ? 0.8 : 0.5);

function shoot(ctx, from, kind, branch, e, dmg, type, pierce, spd) {
  const x = from.cx, y = from.cy, z = kind === HERO_KIND ? 0.7 : 0.85;
  const sh = { id: ctx.s.nextId++, kind, branch, atk: 'bolt', x, y, z, px: x, py: y, pz: z, tx: e.x, ty: e.y, tid: e.id, from: from.id, t: 0, dmg, type, pierce, spd };
  ctx.s.shots.push(sh);
  ctx.out.push({ e: 'shot', kind, branch, id: from.id, x, y, tx: e.x, ty: e.y });
  return sh;
}

/** Where this enemy will be `secs` from now if nobody interferes. */
export function predict(map, e, secs) {
  const frozen = Math.max(e.stunT, e.danceT, e.lockT, e.invT);
  const probe = { ...e, stunT: 0, danceT: 0, lockT: 0, invT: 0 };
  probe.d = Math.max(0, Math.min(e.len, e.d + speedOf(probe) * Math.max(0, secs - frozen)));
  place(map, probe, 0);
  return probe;
}
function lob(ctx, st, o, row, e, ox, oy, late) {
  // Lead the target: guess the flight time, look where it will be, and guess once more.
  let dur = 0.4, p = e;
  for (let i = 0; i < 3; i++) { dur = Math.max(0.4, Math.hypot(p.x - st.cx, p.y - st.cy) / row.speed); p = predict(ctx.map, e, dur); }
  const sh = {
    id: ctx.s.nextId++, kind: st.key, branch: st.branch, atk: 'lob', x: st.cx, y: st.cy, z: 0.9, px: st.cx, py: st.cy, pz: 0.9, sx: st.cx, sy: st.cy,
    tx: p.x + ox, ty: p.y + oy, tid: e.id, from: st.id, t: 0, dur: dur + late, dmg: o.dmg, type: row.type, pierce: o.pierce, splash: row.splash, tz: e.fly ? COMBAT.flyH : 0,
  };
  for (const k of ['slow', 'slowT', 'weep', 'weepT', 'stun', 'flyX']) if (row[k]) sh[k] = row[k];
  if (o.burn) { sh.burn = o.burn.dps; sh.burnT = o.burn.t; }
  if (row.zone) sh.zone = row.zone;
  ctx.s.shots.push(sh);
  ctx.out.push({ e: 'shot', kind: st.key, branch: st.branch, id: st.id, x: st.cx, y: st.cy, tx: sh.tx, ty: sh.ty });
  return sh;
}

/** Returns false when the shot is spent. */
function stepShot(ctx, sh) {
  sh.px = sh.x; sh.py = sh.y; sh.pz = sh.z; sh.t += ctx.dt;
  if (sh.atk === 'lob') {
    const k = Math.min(1, sh.t / sh.dur), arc = 1.2 + Math.hypot(sh.tx - sh.sx, sh.ty - sh.sy) * 0.34;
    sh.x = sh.sx + (sh.tx - sh.sx) * k; sh.y = sh.sy + (sh.ty - sh.sy) * k;
    sh.z = 0.9 + (sh.tz - 0.9) * k + 4 * arc * k * (1 - k);
    if (k < 1) return true;
    land(ctx, sh, null);
    return false;
  }
  let e = ctx.byId.get(sh.tid);
  if (!e || e.hp <= 0) {                                                  // somebody got there first: take the next one along, if there is one
    e = null; sh.tid = null;
    let bd = 1.3 * 1.3;
    for (const n of ctx.seen) {
      if (n.hp <= 0 || n.invT > 0) continue;
      const d2 = (n.x - sh.tx) ** 2 + (n.y - sh.ty) ** 2;
      if (d2 < bd) { bd = d2; e = n; }
    }
    if (e) sh.tid = e.id;
  }
  if (e) { sh.tx = e.x; sh.ty = e.y; }
  const tz = e ? bodyH(e) : 0.1, dx = sh.tx - sh.x, dy = sh.ty - sh.y, dist = Math.hypot(dx, dy), go = sh.spd * ctx.dt;
  if (dist <= go || sh.t > 3) { sh.x = sh.tx; sh.y = sh.ty; land(ctx, sh, e); return false; }
  sh.x += dx / dist * go; sh.y += dy / dist * go; sh.z += (tz - sh.z) * go / dist;
  return true;
}

function land(ctx, sh, e) {
  if (e) strike(ctx, sh, e);
  if (!sh.splash) return;
  ctx.out.push({ e: 'boom', kind: sh.kind, branch: sh.branch, x: sh.tx, y: sh.ty, r: sh.splash });
  for (const n of ctx.s.enemies) if (n !== e && n.hp > 0 && Math.hypot(n.x - sh.tx, n.y - sh.ty) <= sh.splash + ENEMIES[n.key].r * 0.5) strike(ctx, sh, n);
  if (sh.zone) addZone(ctx.s, { kind: 'fire', x: sh.tx, y: sh.ty, r: sh.splash, t: sh.zone, burn: sh.burn, from: sh.from });
}
function strike(ctx, sh, e) {
  if (e.invT > 0) return;
  let dmg = sh.dmg;
  if (sh.exec) {
    if (e.boss) dmg *= sh.exec;
    else { ctx.out.push({ e: 'execute', x: e.x, y: e.y }); dmg = 2 * e.hp / Math.max(0.01, damageMult(e, sh.type, sh.pierce)); }
  }
  if (sh.flyX && e.fly) dmg *= sh.flyX;
  hurt(ctx, e, dmg, sh.type, sh.pierce, sh.from, sh.kind, true, sh.crit);
  if (e.hp <= 0 || e.invT > 0) return;                                    // dead, or suddenly bats
  if (sh.slow) applySlow(e, sh.slow, sh.slowT);
  if (sh.weep) applyWeep(e, sh.weep, sh.weepT);
  if (sh.stun) applyStun(e, sh.stun);
  if (sh.burn) applyBurn(e, sh.burn, sh.burnT, sh.from);
}

function addZone(s, z) {
  // Two fires on the same spot are one fire, freshly stoked.
  if (z.kind === 'fire') for (const o of s.zones) if (o.kind === 'fire' && o.from === z.from && Math.hypot(o.x - z.x, o.y - z.y) < 0.4) { o.t = z.t; o.burn = Math.max(o.burn, z.burn); return o; }
  const full = { id: s.nextId++, max: z.t, ...z };
  s.zones.push(full);
  return full;
}
function stepZone(ctx, z) {
  const { s, dt } = ctx;
  z.t = Math.max(0, z.t - dt);
  for (const e of s.enemies) {
    if (e.hp <= 0 || Math.hypot(e.x - z.x, e.y - z.y) > z.r + ENEMIES[e.key].r * 0.4) continue;
    if (z.kind === 'fire') applyBurn(e, z.burn, 0.6, z.from);
    else if (z.kind === 'smile') {
      if (e.boss) applySlow(e, 0.4, 0.3, true);
      else if (!z.seen.includes(e.id)) { z.seen.push(e.id); e.charmT = Math.max(e.charmT, z.t + dt); e.chargeT = 0; e.lockT = 0; e.lockId = null; }
    } else {
      if (z.kind === 'light') reveal(ctx, e);
      if (z.slow) applySlow(e, z.slow, 0.25);
      if (z.weep) applyWeep(e, z.weep, 0.5);
      hurt(ctx, e, z.dps * dt, z.type, 0, null, z.kind);
    }
  }
  return z.t > 0;
}

function stepCar(ctx, c) {
  const { s, dt, out } = ctx, path = ctx.map.paths[c.path];
  c.px = c.x; c.py = c.y;
  c.d = Math.max(c.end, c.d - c.spd * dt);
  const at = pathAt(path, c.d);
  c.x = at.x; c.y = at.y; c.dir = Math.atan2(-at.dx, -at.dy);
  const reach = COMBAT.carHit + c.spd * dt * 0.5;
  for (const e of s.enemies) {
    if (e.fly || e.hp <= 0 || e.invT > 0 || Math.hypot(e.x - c.x, e.y - c.y) > reach || c.hit.includes(e.id)) continue;
    c.hit.push(e.id);
    hurt(ctx, e, c.dmg * (e.boss ? 0.5 : 1), 'physical', c.pierce, c.from, 'garage', true);
    if (c.coins) { s.cash += c.coins; s.ledger.bounty += c.coins; s.stats.earned += c.coins; out.push({ e: 'cash', n: c.coins, x: e.x, y: e.y, why: 'coins' }); }
    if (c.knock && e.hp > 0 && !(e.invT > 0)) {
      // Without this, five Death Cars and a band hold a mending guest on the same yard of road until the end of the world.
      e.knocks = (e.knocks || 0) + 1;
      e.d = Math.max(0, e.d - c.knock * soft(e) * Math.pow(COMBAT.knockFade, Math.max(0, e.knocks - COMBAT.knockFull)));
      place(ctx.map, e, 1);
    }
  }
  return c.d > c.end;
}

// ───────────────────────────── Gatsby ─────────────────────────────

/** Just outside his own front door, or the nearest dry spot to it. (East Egg's front door opens on the Sound.) */
export function heroHome(map) {
  const h = map.hq, x = h.x + h.w / 2 - 0.5, y = h.y + h.h + 0.2;
  let best = { x, y }, bd = 1e9;
  if (TILE_COST[map.tiles[Math.round(y)][Math.round(x)]] === 1) return best;
  for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
    const d = (tx - x) ** 2 + (ty - y) ** 2;
    if (TILE_COST[map.tiles[ty][tx]] === 1 && d < bd) { bd = d; best = { x: tx, y: ty }; }
  }
  return best;
}
function goHome(s) {
  const h = s.hero, at = heroHome(getMap(s.chapter));
  h.x = h.px = at.x; h.y = h.py = at.y; h.tx = h.ty = null; h.moving = false; h.way = []; h.gx = h.gy = null;
}

// He walks round water, walls and trees, and prefers not to walk through a distillery. Costs, not walls, so he can never be shut in.
const TILE_COST = { lawn: 1, path: 1, ash: 1, pool: 1, tree: 14, block: 30, water: 30, hq: 30 };
function footing(s, map) {
  const g = map.tiles.map(r => r.map(t => TILE_COST[t] || 1));
  for (const st of s.structs) if (st.kind !== 'hq') for (let y = 0; y < st.size; y++) for (let x = 0; x < st.size; x++) if (g[st.y + y]) g[st.y + y][st.x + x] = 9;
  return g;
}
function clearWalk(g, x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 5);
  for (let i = 0; i <= n; i++) { const k = n ? i / n : 0; if (g[Math.round(y0 + (y1 - y0) * k)][Math.round(x0 + (x1 - x0) * k)] > 1) return false; }
  return true;
}
/** Waypoints [[x,y]..] from the hero to (tx,ty), or to the nearest dry ground. */
function route(s, map, tx, ty) {
  const g = footing(s, map), W = map.w, H = map.h, h = s.hero;
  const cx = v => Math.max(0, Math.min(W - 1, Math.round(v))), cy = v => Math.max(0, Math.min(H - 1, Math.round(v)));
  let gx = cx(tx), gy = cy(ty);
  tx = Math.max(0, Math.min(W - 1, tx)); ty = Math.max(0, Math.min(H - 1, ty));
  if (g[gy][gx] > 1) {
    let bd = 1e9, bx = gx, by = gy;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === 1) { const d = (x - tx) ** 2 + (y - ty) ** 2; if (d < bd) { bd = d; bx = x; by = y; } }
    gx = bx; gy = by; tx = bx; ty = by;
  }
  if (clearWalk(g, h.x, h.y, tx, ty)) return [[tx, ty]];
  // Dijkstra on a 28 by 18 lawn. A plain scan is quick enough for something that happens once per click.
  const N = W * H, dist = new Array(N).fill(1e9), prev = new Array(N).fill(-1), shut = new Array(N).fill(false);
  const start = cy(h.y) * W + cx(h.x), goal = gy * W + gx, open = [start];
  dist[start] = 0;
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (dist[open[i]] < dist[open[bi]]) bi = i;
    const u = open[bi]; open[bi] = open[open.length - 1]; open.pop();
    if (shut[u]) continue;
    shut[u] = true;
    if (u === goal) break;
    const ux = u % W, uy = (u - ux) / W;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = ux + dx, y = uy + dy;
      if ((!dx && !dy) || x < 0 || y < 0 || x >= W || y >= H) continue;
      let c = g[y][x];
      if (dx && dy) c = Math.max(c, g[uy][x], g[y][ux]) * 1.414;           // no cutting corners through a wall
      const v = y * W + x, nd = dist[u] + c;
      if (nd < dist[v]) { dist[v] = nd; prev[v] = u; open.push(v); }
    }
  }
  const tiles = [];
  for (let u = goal; u !== start && u >= 0; u = prev[u]) tiles.push([u % W, Math.floor(u / W)]);
  tiles.reverse();
  if (tiles.length) tiles[tiles.length - 1] = [tx, ty];
  // Pull the string taut.
  const way = []; let ax = h.x, ay = h.y;
  for (let i = 0; i < tiles.length;) {
    let j = i;
    for (let k = tiles.length - 1; k > i; k--) if (clearWalk(g, ax, ay, tiles[k][0], tiles[k][1])) { j = k; break; }
    way.push(tiles[j]); [ax, ay] = tiles[j]; i = j + 1;
  }
  return way;
}

/** Walking only: safe to call in the daytime, when nothing else moves. */
export function stepHero(s, map, dt) {
  const h = s.hero;
  h.px = h.x; h.py = h.y;
  if (h.tx === null || h.tx === undefined || h.rest > 0) { h.moving = false; h.gx = h.gy = null; return; }
  if (h.tx !== h.gx || h.ty !== h.gy || !h.way) {
    h.way = route(s, map, h.tx, h.ty);
    const end = h.way[h.way.length - 1] || [h.x, h.y];
    h.tx = h.gx = end[0]; h.ty = h.gy = end[1];
  }
  let go = HERO.speed * dt;
  h.moving = h.way.length > 0;
  while (go > 0 && h.way.length) {
    const [wx, wy] = h.way[0], dx = wx - h.x, dy = wy - h.y, d = Math.hypot(dx, dy);
    if (d > 1e-6) h.dir = Math.atan2(dx, dy);
    if (d <= go) { h.x = wx; h.y = wy; go -= d; h.way.shift(); } else { h.x += dx / d * go; h.y += dy / d * go; go = 0; }
  }
  if (!h.way.length) { h.tx = h.ty = h.gx = h.gy = null; h.moving = false; }
}

function fightHero(ctx) {
  const { s, dt, out } = ctx, h = s.hero;
  if (h.rest > 0) {
    h.rest -= dt; h.target = null;
    if (h.rest <= 0) { h.rest = 0; h.hp = HERO.hp; goHome(s); out.push({ e: 'heroup', x: h.x, y: h.y }); }
    return;
  }
  let near = 0, target = null, bd = HERO.range * HERO.range;
  for (const e of s.enemies) {
    if (e.hp <= 0) continue;
    const d2 = (e.x - h.x) ** 2 + (e.y - h.y) ** 2;
    if (d2 <= HERO.reveal * HERO.reveal) reveal(ctx, e);
    if (d2 <= 0.64 && !e.fly && e.stunT <= 0 && e.danceT <= 0 && e.charmT <= 0 && e.invT <= 0) near += e.boss ? 3 : 1;
    if (d2 <= bd && targetable(s, e)) { bd = d2; target = e; }
  }
  if (near) h.hp -= HERO.touch * near * dt; else h.hp = Math.min(HERO.hp, h.hp + HERO.regen * dt);
  if (h.hp <= 0) {
    h.hp = 0; h.rest = HERO.rest; h.target = null; h.tx = h.ty = h.gx = h.gy = null; h.way = []; h.moving = false;
    out.push({ e: 'herodown', x: h.x, y: h.y });
    return;
  }
  h.cd = Math.max(-dt, h.cd - dt);
  h.target = target ? target.id : null;
  if (!target) return;
  if (!h.moving) h.dir = Math.atan2(target.x - h.x, target.y - h.y);
  if (h.cd > 0) return;
  h.cd += 1 / HERO.rate;
  shoot(ctx, { id: null, cx: h.x, cy: h.y }, HERO_KIND, null, target, HERO.dmg * heroPower(s), HERO.type, 0.3, 20);
}

const REFUSALS = {
  day: 'Save it for the evening, old sport.',
  cd: 'Not again so soon. One mustn’t seem eager.',
  charm: 'Not enough charm for that just yet.',
  key: 'There is no such trick up this particular sleeve.',
};
/** smile, shirts and light. (Repeat the Past belongs to game.js, being a matter of record-keeping.) */
export function useAbility(s, map, key, x, y, out = []) {
  const a = ABILITIES[key], st = s.abil[key];
  if (!a || a.target !== 'point' || !Number.isFinite(x) || !Number.isFinite(y)) return { ok: false, why: REFUSALS.key };
  if (s.phase !== 'night') return { ok: false, why: REFUSALS.day };
  if (st.cd > 0) return { ok: false, why: REFUSALS.cd };
  if (s.charm < a.cost) return { ok: false, why: REFUSALS.charm };
  s.charm -= a.cost; st.cd = a.cd; st.uses++;
  const z = { kind: key, x, y, r: a.radius, t: a.t };
  if (key === 'smile') z.seen = [];
  if (a.dps) { z.dps = a.dps * heroPower(s); z.type = a.type || 'physical'; }
  if (a.slow) z.slow = a.slow;
  if (a.weep) z.weep = a.weep;
  addZone(s, z);
  out.push({ e: 'ability', key, x, y, r: a.radius });
  return { ok: true };
}

// ───────────────────────────── The step ─────────────────────────────

const keep = (list, fn) => { let n = 0; for (let i = 0; i < list.length; i++) if (fn(list[i])) list[n++] = list[i]; list.length = n; };

export function stepCombat(s, map, dt = DT, out = []) {
  if (s.phase !== 'night') { stepHero(s, map, dt); return; }
  const ctx = { s, map, dt, out, born: [], byId: new Map(), structs: new Map(), seen: null, climate: null };
  for (const st of s.structs) ctx.structs.set(st.id, st);

  // The clock, and what it owes you.
  s.charm = Math.min(CHARM.max, s.charm + CHARM.regen * (1 + perk(s, 'charm')) * dt);
  for (const k of Object.keys(s.abil)) if (s.abil[k].cd > 0) s.abil[k].cd = Math.max(0, s.abil[k].cd - dt);

  // Arrivals.
  while (s.spawnI < s.spawns.length && s.spawns[s.spawnI].t <= s.nightT) {
    const g = s.spawns[s.spawnI++];
    ctx.born.push(makeEnemy(s, map, g.key, g.path, 0));
  }
  join(ctx);

  for (const e of s.enemies) stepEnemy(ctx, e);
  // Arrivals of the other kind.
  keep(s.enemies, e => {
    if (e.hp <= 0 || e.d < e.len) return true;
    if (s.phase === 'night') leak(ctx, e);
    return false;
  });
  if (s.phase !== 'night') return;                                        // the Dream is over; hold the tableau

  for (const e of s.enemies) { ctx.byId.set(e.id, e); e.ward = 0; }
  // Chaperones: the strongest protection counts, and nobody chaperones herself.
  for (const w of s.enemies) {
    const def = ENEMIES[w.key].ward;
    if (!def || w.hp <= 0) continue;
    const heal = def.heal * w.max0 / ENEMIES[w.key].hp * dt;
    for (const e of s.enemies) {
      if (e === w || e.hp <= 0 || (e.x - w.x) ** 2 + (e.y - w.y) ** 2 > def.range * def.range) continue;
      if (!e.ward && e.hp < e.max) e.hp = Math.min(e.max, e.hp + heal);
      e.ward = Math.max(e.ward, def.cut);
    }
  }

  stepHero(s, map, dt);
  fightHero(ctx);

  ctx.climate = climate(s);
  for (const st of s.structs) {
    if (st.key !== 'eyes' || st.silence > 0 || st.on === false) continue;
    const r = statRow(st).range * ctx.climate.range;
    for (const e of s.enemies) if (ENEMIES[e.key].hidden && e.hp > 0 && inRange(st, e, r)) reveal(ctx, e);
  }
  ctx.seen = s.enemies.filter(e => isVisible(s, e));

  for (const st of s.structs) if (st.kind === 'tower') stepTower(ctx, st);
  keep(s.shots, sh => stepShot(ctx, sh));
  keep(s.cars, c => stepCar(ctx, c));
  keep(s.zones, z => stepZone(ctx, z));

  // Departures.
  const dead = s.enemies.filter(e => e.hp <= 0);
  if (dead.length) { keep(s.enemies, e => e.hp > 0); for (const e of dead) die(ctx, e); }
  join(ctx);
}

function join(ctx) {
  for (const e of ctx.born) {
    ctx.s.enemies.push(e);
    ctx.out.push({ e: 'spawn', id: e.id, key: e.key, x: e.x, y: e.y });
    if (e.boss) ctx.out.push({ e: 'boss', key: e.key, id: e.id });
  }
  ctx.born.length = 0;
}
