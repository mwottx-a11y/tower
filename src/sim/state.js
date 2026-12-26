// The whole game is one plain-JSON object. No classes, no functions, no Maps, no references between entities (use ids).
// That is what makes Repeat the Past, saving, and headless playtesting all work.
import { CHAPTERS } from '../data/chapters.js';
import { GOOD_KEYS, GOODS, STOCK_KEYS, STOCKS, DIFFICULTY } from '../data/goods.js';
import { PERKS } from '../data/perks.js';
import { ABILITY_KEYS, CHARM, HERO } from '../data/abilities.js';
import { HQ_STORE } from '../data/structures.js';

export const DT = 1 / 30;
export const zeroGoods = () => Object.fromEntries(GOOD_KEYS.map(k => [k, 0]));

/** Sum of a perk effect across owned perks, e.g. perk(s,'dmg') -> 0.08 */
export function perk(s, fx) {
  let v = 0;
  for (const k of s.perks) v += (PERKS[k] && PERKS[k].fx[fx]) || 0;
  return v;
}
/** Sum of an active temporary modifier, e.g. mod(s,'dmg') -> 0.1. See docs/CONTRACT.md "Modifiers". */
export function mod(s, stat) {
  let v = 0;
  for (const m of s.mods) if (m.stat === stat) v += m.v;
  return v;
}

export function newLedger() {
  return { bounty: 0, tips: 0, sales: 0, speakeasy: 0, trades: 0, bonds: 0, interest: 0, built: 0, bribes: 0, stolen: 0, events: 0, stipend: 0, refunds: 0, kills: 0, leaks: 0, dreamLost: 0, made: zeroGoods(), used: zeroGoods() };
}

export function createState({ chapter = 'westegg', difficulty = 'normal', seed = 1922, perks = [], endless = false } = {}) {
  const c = CHAPTERS[chapter], d = DIFFICULTY[difficulty];
  const s = {
    v: 1, seed, rng: seed | 0,
    chapter, difficulty, endless, perks: perks.slice(),
    t: 0,                    // seconds of simulated time, ever
    phase: 'day',            // 'day' | 'night' | 'won' | 'lost'
    night: 1,                // during the day: the night about to be fought
    nights: endless ? 9999 : c.nights.length,
    nightT: 0,               // seconds since dusk
    moon: c.moon0,           // 0..7, index into MOON_NAMES; the moon for `night`
    dream: 0, dreamMax: 0,   // lives
    cash: 0,
    heat: 0,                 // 0..100
    party: 0,                // party level for tonight, 0..3
    drinks: 0,               // drinks served tonight so far (toward PARTIES[party].drinks)
    charm: CHARM.start,
    nextId: 1,
    structs: [],             // see docs/CONTRACT.md for entity shapes; structs[0] is always the HQ, id 0
    enemies: [], shots: [], zones: [], cars: [], capsules: [],
    spawns: [], spawnI: 0,   // tonight's parsed guest list and how far through it we are
    hero: { x: c.hq.x + c.hq.w / 2 - 0.5, y: c.hq.y + c.hq.h + 0.2, px: 0, py: 0, tx: null, ty: null, dir: 0, hp: HERO.hp, rest: 0, cd: 0, target: null, moving: false },
    abil: Object.fromEntries(ABILITY_KEYS.map(k => [k, { cd: 0, uses: 0 }])),
    price: Object.fromEntries(GOOD_KEYS.map(k => [k, GOODS[k].base])),     // goods spot
    trend: Object.fromEntries(GOOD_KEYS.map(k => [k, 1])),                 // goods trend multiplier (events move this; decays to 1)
    stock: Object.fromEntries(STOCK_KEYS.map(k => [k, { p: STOCKS[k].base, open: STOCKS[k].base, pos: 0, cost: 0, hist: [STOCKS[k].base] }])),  // pos shares (negative = short); cost = cash paid (negative: received) for the open position
    bonds: 0, debt: 0,
    reserve: { moonlight: 0, ash: 0, shine: 10, cocktail: 0, silver: 5 },  // speakeasies never sell below this much in storage
    autosell: { shine: true, cocktail: true },                             // what speakeasies may sell
    mods: [],                // [{stat, v, nights, name}]
    event: null,             // today's event key awaiting a choice, or null
    seen: [],                // event keys already used
    collection: 0,           // wolves owed by unpaid debt tonight
    ledger: newLedger(), books: [],   // tonight's accounts; past nights' accounts {night, ...ledger, cash, worth, dream}
    stats: { kills: 0, leaks: 0, built: 0, earned: 0, byEnemy: {}, dmgBy: {}, thumb: 0, rewinds: 0, retries: 0, bossKills: 0 },
    flags: {},
  };
  s.hero.px = s.hero.x; s.hero.py = s.hero.y;
  s.dreamMax = s.dream = d.dream + perk(s, 'dream');
  s.cash = Math.round(c.cash * d.cash) + perk(s, 'cash');
  s.structs.push({ id: 0, key: 'hq', kind: 'hq', x: c.hq.x, y: c.hq.y, w: c.hq.w, h: c.hq.h, cx: c.hq.x + (c.hq.w - 1) / 2, cy: c.hq.y + (c.hq.h - 1) / 2, lvl: 1, stock: zeroGoods(), inc: {}, resv: {}, parent: null, comp: 0, depth: 0, lock: 0, out: 0 });
  s.structs[0].stock.shine = 10;
  return s;
}
export const hqCap = s => HQ_STORE + perk(s, 'store');
