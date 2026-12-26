// What the HUD knows how to say about things: structures, guests, stocks. Words and sums only; no DOM.
import { STRUCTS, statRow, structName } from '../../data/structures.js';
import { ENEMIES } from '../../data/enemies.js';
import { GOODS, GOOD_KEYS, STOCKS, STOCK_KEYS, ECON, MOON_YIELD } from '../../data/goods.js';
import { CHAPTERS, unlocked } from '../../data/chapters.js';
import { perk, mod } from '../../sim/state.js';
import { pathAt } from '../../sim/map.js';
import * as combat from '../../sim/combat.js';
import * as economy from '../../sim/economy.js';
import * as buildSim from '../../sim/build.js';
import { trim, num, pct, list, word, plural, cap, fin, money } from './dom.js';

// ───────────────────────── safe doors into the sim ─────────────────────────
// The HUD must never bring the house down: a throw in here is caught, reported once, and replaced by a plain answer.
const told = new Set();
export function safe(name, fn, fallback) {
  try { const v = fn(); return v === undefined || (typeof v === 'number' && !Number.isFinite(v)) ? fallback : v; }
  catch (e) { if (!told.has(name)) { told.add(name); console.warn('hud:', name, e); } return fallback; }
}
export const stored = (s, g) => safe('stored', () => economy.stored(s, g), s.structs[0].stock[g] || 0);
export const capacity = (s, g) => safe('capacity', () => economy.capacity(s, g), 60);
export const quote = (s, g, n) => safe('quote', () => economy.quote(s, g, n), 0);
export const buyQuote = (s, g, n) => safe('buyQuote', () => economy.buyQuote(s, g, n), 0);
export const netWorth = s => safe('netWorth', () => economy.netWorth(s), s.cash);
export const creditLimit = s => safe('creditLimit', () => economy.creditLimit(s), ECON.loanMaxBase + ECON.loanMaxPerNight * s.night);
export const bribeCost = s => safe('bribeCost', () => economy.bribeCost(s), ECON.bribeBase + ECON.bribePerHeat * s.heat);
export const costOf = (s, key) => safe('costOf', () => { const c = buildSim.costOf(s, key); return typeof c === 'number' ? { cash: c } : c; }, STRUCTS[key].lv[0].cost);
/** {cash, silver} returned on demolition. */
export const sellValue = (s, id) => safe('sellValue', () => buildSim.sellValue(s, id), { cash: 0, silver: 0 });
export const barPrice = (s, st, g) => safe('barPrice', () => economy.barPrice(s, st, g), s.price[g]);
export const equity = q => safe('equity', () => economy.equity(q), 0);
/** Price of a data cost row tonight, with any temporary building discount. */
export const priced = (s, cost) => ({ cash: Math.max(1, Math.round(cost.cash * Math.max(0.2, 1 + mod(s, 'cost')))), silver: cost.silver || 0 });
export const affordable = (s, c) => s.cash >= c.cash && (!c.silver || stored(s, 'silver') >= c.silver);

let fcKey = '', fcVal = [];
/** Tonight's forecast, remembered until something that changes it changes. */
export function forecast(s) {
  const k = [s.chapter, s.night, s.phase, s.party, Math.floor(s.heat / ECON.heatAgents), s.collection, s.event, s.difficulty, s.endless, s.mods.length, s.seen.length, s.guests, s.spawns.length].join('|');
  if (k !== fcKey) { fcKey = k; fcVal = safe('forecast', () => combat.forecast(s, s.night), []); }
  return fcVal;
}
export function towerStats(s, st) { return safe('towerStats', () => combat.towerStats(s, st), null) || statRow(st); }
/** A pretend structure, for quoting figures before anything is built. */
export const phantom = (key, lvl = 1, branch = null) => ({
  id: -1, key, kind: STRUCTS[key].kind, x: -99, y: -99, size: STRUCTS[key].size, cx: -99, cy: -99, lvl, branch, spent: { cash: 0, silver: 0 }, night: 0,
  stock: Object.fromEntries(GOOD_KEYS.map(g => [g, 99])), inc: {}, resv: {}, parent: null, comp: -1, depth: 0, out: 0, lock: 0, on: true,
  prog: 0, busy: false, idle: null, cd: 0, target: null, ang: 0, mode: 'first', dry: false, serve: false, servT: 0, ramp: 0, silence: 0, shots: 0, ammo: 1, kills: 0, dmg: 0, buff: 0,
});

// ───────────────────────── tray ─────────────────────────
export const SHORT = {
  champagne: 'Champagne', typewriter: 'Typewriter', orchestra: 'Orchestra', jordan: 'Jordan', moonbeam: 'Moonbeam', haberdasher: 'Haberdasher', fireworks: 'Fireworks', chandelier: 'Chandelier', eyes: 'Eckleburg', garage: 'Yellow Car',
  moondish: 'Moon Dish', still: 'Still', press: 'Press', dredge: 'Dredge', foundry: 'Foundry', speakeasy: 'Speakeasy', cellar: 'Cellar', junction: 'Junction',
};
/** Everything this chapter will ever offer: { key: nightItArrives } (0 = already yours). */
export function arrivals(chapter) {
  const out = {};
  for (const k of unlocked(chapter, 0)) out[k] = 0;
  const g = CHAPTERS[chapter].gives;
  for (const n of Object.keys(g)) for (const k of g[n]) if (!(k in out)) out[k] = +n;
  return out;
}

// ───────────────────────── figures ─────────────────────────
export const TYPE_NAME = { physical: 'blunt', silver: 'silver', moon: 'moonlight', fire: 'fire', electric: 'electric', jazz: 'jazz' };
export const typeIcon = t => 'type.' + t;

/** The headline figures of a tower as [icon, label, value, rawNumber, higherIsBetter]. Order is stable, so two lists can be compared. */
export function towerFigures(st, row) {
  const r = st, out = [], atk = row.atk;
  const push = (k, icon, label, v, text, up = true) => out.push({ k, icon, label, v, text, up });
  if (atk === 'aura') {
    push('slow', 'status.slow', 'Slows by', r.slow, pct(r.slow));
    push('dance', 'status.dance', 'Dance', r.dance, trim(r.dance) + 's');
    push('rate', 'stat.rate', 'Downbeat every', r.rate ? 1 / r.rate : 0, trim(r.rate ? 1 / r.rate : 0) + 's', false);
    if (r.buff && row.buff) push('buff', 'stat.rate', 'Towers fire', row.buff, '+' + pct(row.buff));
  } else if (atk === 'beam' || atk === 'gaze') {
    const first = r.dmg * (r.rate || 1);
    push('dmg', 'stat.dmg', row.ramp ? 'A second, at first' : 'Damage a second', first, trim(first, first < 20 ? 1 : 0));
    if (row.ramp) push('ramp', 'stat.dps', 'After three seconds', first * row.ramp, trim(first * row.ramp, 0));
    if (row.mark) push('mark', 'status.mark', 'Marked prey take', row.mark, '+' + pct(row.mark));
    if (row.targets) push('targets', 'stat.targets', 'Targets', row.targets, row.targets > 20 ? 'everyone' : num(row.targets));
  } else {
    push('dmg', 'stat.dmg', atk === 'car' ? 'Damage per guest' : 'Damage', r.dmg, trim(r.dmg));
    if (atk === 'car') push('every', 'stat.rate', 'Sets out every', r.rate ? 1 / r.rate : 0, trim(r.rate ? 1 / r.rate : 0) + 's', false);
    else push('rate', 'stat.rate', 'Shots a second', r.rate, trim(r.rate, 2));
    if (row.targets) push('targets', 'stat.targets', 'Targets', row.targets, num(row.targets));
    if (row.chain) push('chain', 'stat.chain', 'Leaps', row.chain, num(row.chain));
    if (row.splash) push('splash', 'stat.splash', 'Blast', row.splash, trim(row.splash) + ' tiles');
  }
  if (atk === 'car') push('reach', 'ui.route', 'Drives', row.reach, row.reach > 90 ? 'the whole road' : num(row.reach) + ' tiles');
  else push('range', 'stat.range', 'Range', r.range, trim(r.range) + ' tiles');
  if (row.slow && atk !== 'aura') push('slow', 'status.slow', 'Slows by', row.slow, pct(row.slow));
  if (row.weep) push('weep', 'status.weep', 'Weepers take', row.weep, '+' + pct(row.weep));
  if (row.stun) push('stun', 'status.stun', 'Roots for', row.stun, trim(row.stun, 2) + 's');
  if (row.pierce) push('pierce', 'stat.pierce', 'Ignores armour', row.pierce, pct(row.pierce));
  if (row.crit) push('crit', 'stat.crit', row.execute ? 'Kills outright' : `Critical ×${row.critX}`, row.crit, pct(row.crit));
  return out;
}
/** Special clauses that are not figures. */
export function towerNotes(row) {
  const n = [];
  if (row.min) n.push(`Cannot hit anything within ${trim(row.min)} tiles.`);
  if (row.flyX) n.push('Half again as cruel to anything that flies.');
  if (row.finale) n.push(`Every fifth volley is ${row.finale} shells.`);
  if (row.zone) n.push(`Leaves the ground burning for ${row.zone} seconds.`);
  if (row.again) n.push(`${pct(row.again)} of shots are taken twice.`);
  if (row.smite) n.push(`Every ${row.smite.every} seconds, smites one guest for ${row.smite.dmg}.`);
  if (row.cars) n.push(`${cap(word(row.cars))} cars at a time.`);
  if (row.coins) n.push(`Shakes $${row.coins} out of everyone it meets.`);
  if (row.knock) n.push('Knocks survivors back down the road.');
  return n;
}
/** Seconds one unit of ammunition lasts at the present rate. */
export function ammoLife(row, stats) {
  if (!row.ammo) return 0;
  return row.atk === 'beam' ? row.ammo.per : row.ammo.per / Math.max(0.01, stats.rate || row.rate);
}
export const ammoLine = row => {
  if (!row.ammo) return null;
  const u = GOODS[row.ammo.good], per = row.ammo.per;
  const what = row.atk === 'beam' ? `${trim(per)} seconds of beam` : per < 1 ? 'a third of a journey' : plural(Math.round(per), 'shot');
  return `One ${u.unit} of ${u.name.toLowerCase()} buys ${what}. Dry, it does ${pct(row.dry)} damage.`;
};

/** Units per minute at full tilt, tonight. { in:{}, out:{} } */
export function makeRates(s, key, lvl, pool) {
  const row = STRUCTS[key].lv[lvl - 1], m = row.make;
  if (!m) return null;
  const gather = key === 'moondish' || key === 'dredge';
  let mul = 1 + (gather ? perk(s, 'gather') + mod(s, 'gather') : perk(s, 'craft') + mod(s, 'craft'));
  if (key === 'moondish') mul *= MOON_YIELD[s.moon] * (pool ? 1.5 : 1);
  const per = (60 / m.time) * mul;
  const scale = o => Object.fromEntries(Object.entries(o).map(([g, n]) => [g, n * per]));
  return { in: scale(m.in), out: scale(m.out), time: m.time / Math.max(0.01, mul) };
}

/** Tiles of road within reach of (x, y), over every path. */
export function roadSeen(map, x, y, range, min = 0) {
  let n = 0; for (const p of map.paths) for (let q = 0.25; q < p.len; q += 0.5) { const a = pathAt(p, q), d = Math.hypot(a.x - x, a.y - y); if (d <= range && d >= min) n += 0.5; }
  return n;
}

// ───────────────────────── why it is idle ─────────────────────────
const MAKER = { moonlight: ['moondish', 'a Moon Dish'], ash: ['dredge', 'an Ash Dredge on an ash heap'], shine: ['still', 'a Copper Still'], cocktail: ['press', 'a Citrus Press'], silver: ['foundry', 'a Silver Foundry'] };
/** { state:'work'|'rest'|'warn'|'bad', head, text } — plain words, and what to do about it. */
export function industryStatus(s, st) {
  const d = STRUCTS[st.key], row = d.lv[st.lvl - 1], cut = st.comp !== 0;
  if (st.lock > 0) return { state: 'bad', head: `Padlocked, ${Math.ceil(st.lock)}s`, text: 'A Prohibition Agent has been by. The lock comes off by itself; lower your heat and fewer agents will come.' };
  if (st.on === false) return { state: 'rest', head: 'Shut for the evening', text: 'You switched it off. Its tubes still carry other people’s capsules.' };
  if (cut) return { state: 'warn', head: 'Not joined to the house', text: 'No tube reaches the house from here, so nothing it holds can be stored or sold. Put a Tube Junction in the gap.' };
  if (st.key === 'junction') return { state: 'work', head: 'Relaying', text: row.warm ? `Towers fed from here fire ${pct(row.warm)} faster.` : 'Passes capsules on to anything in reach. Towers and works connect by themselves.' };
  if (st.key === 'cellar') return { state: 'work', head: 'Keeping things cool', text: `Adds room for ${row.store} more of every good. It relays capsules, too.` };
  if (s.phase === 'day') return { state: 'rest', head: 'Resting until dusk', text: d.make || row.make ? 'Moonlight exists only at night, and so does work.' : 'The door opens at nightfall.' };
  if (st.key === 'speakeasy') {
    if (st.idle === 'input') {
      if (!s.autosell.shine && !s.autosell.cocktail) return { state: 'warn', head: 'Nothing on the menu', text: 'You have told the speakeasies to sell nothing. Change that under House rules in the Exchange.' };
      const held = ['shine', 'cocktail'].some(g => s.autosell[g] && stored(s, g) > 0);
      return { state: 'warn', head: 'The bar is dry', text: held ? 'Everything in storage is being kept back. Lower the reserves under House rules in the Exchange.' : 'There is no moonshine to sell. Add a still, and dishes to feed it.' };
    }
    return { state: 'work', head: 'Open for business', text: 'Sells one drink at a time above the market. Every sale draws a little heat.' };
  }
  if (st.idle === 'full') return { state: 'warn', head: 'Nowhere to put it', text: `Storage is full of ${list(Object.keys(row.make.out).map(g => GOODS[g].name.toLowerCase()))}. Build a Wine Cellar, or sell some on the Exchange.` };
  if (st.idle === 'input') {
    const need = Object.entries(row.make.in).filter(([g, n]) => (st.stock[g] || 0) < n - 1e-6).map(([g]) => g);
    const g = need[0] || Object.keys(row.make.in)[0], [mk, words] = MAKER[g];
    const makers = s.structs.filter(q => q.key === mk && q.comp === st.comp).length;
    const names = list(need.length ? need.map(x => GOODS[x].name.toLowerCase()) : [GOODS[g].name.toLowerCase()]);
    return { state: 'warn', head: `Waiting for ${names}`, text: makers ? `${cap(word(makers))} ${STRUCTS[mk].name.toLowerCase()}${makers > 1 ? (mk === 'moondish' ? 'es' : 's') : ''} cannot keep up. Add another, or improve ${makers > 1 ? 'them' : 'it'}.` : `Nothing on this line makes ${GOODS[g].name.toLowerCase()}. Build ${words} within reach of the tubes.` };
  }
  return { state: 'work', head: 'Working', text: '' };
}

// ───────────────────────── guests ─────────────────────────
export const enemyIcon = k => 'enemy.' + k;
/** Short trait chips: [icon, words]. */
export function traits(k) {
  const e = ENEMIES[k], t = [];
  if (e.boss) t.push(['status.boss', 'Guest of honour']);
  if (e.fly) t.push(['status.fly', 'Flies straight for the house']);
  if (e.hidden) t.push(['status.hidden', 'Unseen']);
  if (e.armor) t.push(['status.armor', `Armour ${pct(e.armor)}`]);
  if (e.interest) t.push(['status.interest', 'Compounds interest']);
  if (e.regen) t.push(['stat.hp', 'Heals']);
  if (e.charge) t.push(['stat.speed', 'Charges']);
  if (e.padlock) t.push(['ui.lock', 'Padlocks industry']);
  if (e.drain) t.push(['ui.cash', `Takes $${e.drain}/s`]);
  if (e.ward) t.push(['status.armor', 'Shields the others']);
  if (e.spawns) t.push(['stat.targets', `Carries ${e.spawns.n} more`]);
  if (e.moonrage) t.push(['ui.night', 'Worse at full moon']);
  if (e.noDance && !e.boss) t.push(['type.jazz', 'Will not dance']);
  return t;
}
/** { weak: [[type, mul]], strong: [[type, mul]] }, most telling first. */
export function affinities(k) {
  const r = Object.entries(ENEMIES[k].res || {});
  return { weak: r.filter(x => x[1] > 1.05).sort((a, b) => b[1] - a[1]), strong: r.filter(x => x[1] < 0.95).sort((a, b) => a[1] - b[1]) };
}
/** For each listed security: how many of its shareholders are expected, and their weight. */
export function tips(s, fc = forecast(s)) {
  const out = {};
  for (const sym of STOCK_KEYS) {
    const by = fc.filter(g => ENEMIES[g.key] && ENEMIES[g.key].family === STOCKS[sym].family);
    out[sym] = { n: by.reduce((a, g) => a + g.n, 0), weight: by.reduce((a, g) => a + g.n * ENEMIES[g.key].weight, 0) };
  }
  return out;
}
const FAMILY_WORD = { EGG: ['of East Egg’s shareholders', 'East Egg Trust'], ASH: ['of the restless dead', 'Valley Ash'], WLF: ['of Wolfsheim’s people', 'Wolfsheim'] };
export function tipLine(s, sym, t) {
  const [who, co] = FAMILY_WORD[sym];
  if (!t.n) return `None ${who} expected. ${co} will drift.`;
  return `${num(t.n)} ${who} expected: ${co} ${t.weight >= 14 ? 'is likely to fall' : 'may slip'} if they are staked.`;
}
/** The one line of advice most worth having before tonight. */
export function advice(s, fc = forecast(s)) {
  const has = k => fc.some(g => g.key === k), own = k => s.structs.some(q => q.key === k), any = f => fc.some(g => ENEMIES[g.key] && f(ENEMIES[g.key]));
  const towers = s.structs.filter(q => q.kind === 'tower');
  if (!towers.length) return 'You have no towers. The guests will notice.';
  if (has('drowned') && !own('eyes')) return 'Some of tonight’s guests cannot be seen. Build the Eyes of Eckleburg, or keep Gatsby near the road.';
  if (has('oldmoney') && !own('moonbeam')) return 'Old Money grows until moonlight touches it. One Moonbeam Projector would do.';
  if (any(e => e.fly) && !own('fireworks') && !own('jordan') && !own('champagne')) return 'Debutantes fly over the road. Keep something with reach near the house.';
  if (has('agent')) return 'Agents tonight. They padlock works within reach of the road.';
  if ((has('wolf') || has('wolfsheim')) && !own('typewriter')) return 'Wolves mind silver a great deal. Consider a Typewriter.';
  if (has('dowager')) return 'Chaperones shield the rest. Set a tower to Strongest.';
  const last = s.books[s.books.length - 1];
  if (last && last.leaks) return `${cap(word(last.leaks))} got in last night. More guns, or better ones, before more of anything else.`;
  return null;
}
export { structName, statRow, money };
