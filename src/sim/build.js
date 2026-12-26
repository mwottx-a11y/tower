// Putting things on the lawn, improving them, and taking them away again.
import { STRUCTS, nextCost, structName, SELL_BACK } from '../data/structures.js';
import { unlocked } from '../data/chapters.js';
import { mod } from './state.js';
import { relink, stored, takeStored, salvage, abandonBatch, linkAt, spend, earn, tally } from './economy.js';

const no = why => ({ ok: false, why });
const planning = s => s.phase === 'day' || s.phase === 'night';
const GROUND = { path: 'The road must stay open. They are expected.', water: 'Nothing stands on the Sound, though several things stand under it.', tree: 'The gardener is attached to that tree.', block: 'That address is taken.', hq: 'The house is already there.' };

function scaled(s, c) { return { cash: Math.max(1, Math.round(c.cash * Math.max(0.2, 1 + mod(s, 'cost')))), silver: c.silver || 0 }; }
/** What a new one costs today: {cash, silver}. */
export const costOf = (s, key) => scaled(s, STRUCTS[key].lv[0].cost);
/** What the next level costs today: {cash, silver}, or null at the top. */
export function upgradeCost(s, id, branch) {
  const st = s.structs.find(q => q.id === id), c = st && STRUCTS[st.key] && nextCost(st, branch);
  return c ? scaled(s, c) : null;
}
function afford(s, c) {
  if (s.cash < c.cash) return no(`That is $${c.cash}, and you have $${Math.floor(s.cash)}, old sport.`);
  if (c.silver && stored(s, 'silver') < c.silver) return no(`It wants ${c.silver} silver from the cellar. There ${Math.floor(stored(s, 'silver')) === 1 ? 'is' : 'are'} ${Math.floor(stored(s, 'silver'))}.`);
  return { ok: true };
}
function pay(s, st, c) {
  spend(s, c.cash, 'built');
  if (c.silver) tally(s, 'used', 'silver', takeStored(s, 'silver', c.silver));
  st.spent.cash += c.cash; st.spent.silver += c.silver;
  // money spent while planning may be taken back in full until the sun goes down
  if (s.phase === 'day') {
    if (!st.today || st.today.night !== s.night) st.today = { night: s.night, cash: 0, silver: 0 };
    st.today.cash += c.cash; st.today.silver += c.silver;
  }
}

/** {ok, why, link}: link is the id of the relay it would hang from, or null if the tubes would not reach it. */
export function canBuild(s, map, key, x, y) {
  const d = STRUCTS[key];
  if (!d) return no('Nobody has invented that yet.');
  if (!planning(s)) return no('It is too late for improvements.');
  if (!unlocked(s.chapter, s.night).includes(key)) return no(`${d.name}: not yet. Word has not reached Long Island.`);
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x + d.size > map.w || y + d.size > map.h) return no('That is somebody else’s lawn.');
  for (let j = y; j < y + d.size; j++) for (let i = x; i < x + d.size; i++) {
    const t = map.tiles[j][i];
    if (GROUND[t]) return no(GROUND[t]);
    if (d.on && t !== d.on) return no('It must stand on an ash heap. There is no digging a lawn for the dead; they come up by themselves.');
  }
  for (const st of s.structs) {
    if (st.kind === 'hq') continue;                                // already stamped on the map
    if (x < st.x + st.size && x + d.size > st.x && y < st.y + st.size && y + d.size > st.y) return no(`${structName(st)} is standing there.`);
  }
  const can = afford(s, costOf(s, key));
  can.link = linkAt(s, key, x, y);
  return can;
}

export function build(s, map, key, x, y) {
  const can = canBuild(s, map, key, x, y);
  if (!can.ok) return can;
  const d = STRUCTS[key], half = (d.size - 1) / 2;
  const st = {
    id: s.nextId++, key, kind: d.kind, x, y, size: d.size, cx: x + half, cy: y + half, lvl: 1, branch: null,
    spent: { cash: 0, silver: 0 }, night: s.night, stock: {}, inc: {}, resv: {}, parent: null, comp: 0, depth: 0, out: 0, lock: 0, on: true,
  };
  if (d.kind === 'industry') Object.assign(st, { prog: 0, busy: false, idle: null, tire: 0 });
  else Object.assign(st, { cd: 0, target: null, ang: 0, mode: 'first', dry: false, serve: false, servT: 0, ramp: 0, silence: 0, shots: 0, ammo: 0, kills: 0, dmg: 0, buff: 0 });
  pay(s, st, costOf(s, key));
  s.structs.push(st); s.stats.built++;
  relink(s);
  return { ok: true, id: st.id };
}

export function upgrade(s, map, id, branch) {
  const st = s.structs.find(q => q.id === id), d = st && STRUCTS[st.key];
  if (!d) return no('The house is quite large enough.');
  if (!planning(s)) return no('It is too late for improvements.');
  const fork = st.lvl === 2 && d.branch;
  if (fork && branch !== 'a' && branch !== 'b') return no('It could become one of two things. Choose.');
  const c = upgradeCost(s, id, branch);
  if (!c) return no('It cannot be improved upon. Few things can say so.');
  const can = afford(s, c);
  if (!can.ok) return can;
  pay(s, st, c);
  st.lvl++; if (fork) st.branch = branch;
  relink(s);
  return { ok: true, id };
}

/** What demolition returns: {cash, silver}. Everything spent today comes back in full; older money at seventy cents. */
export function sellValue(s, id) {
  const st = s.structs.find(q => q.id === id);
  if (!st || !st.spent) return { cash: 0, silver: 0 };
  const f = s.phase === 'day' && st.today && st.today.night === s.night ? st.today : { cash: 0, silver: 0 };
  return { cash: Math.floor(f.cash + (st.spent.cash - f.cash) * SELL_BACK + 1e-6), silver: Math.floor(f.silver + (st.spent.silver - f.silver) * SELL_BACK + 1e-6) };
}
export function sell(s, map, id) {
  const st = s.structs.find(q => q.id === id);
  if (!st || st.kind === 'hq') return no('One does not sell the house. One loses it.');
  if (!planning(s)) return no('It is too late to sell.');
  const v = sellValue(s, id);
  abandonBatch(s, st);
  s.structs = s.structs.filter(q => q !== st);
  relink(s);                                                       // capsules bound for it turn round first
  let lost = 0;
  for (const g in st.stock) if (st.stock[g] > 0) lost += salvage(s, g, st.stock[g]);
  if (v.silver) { tally(s, 'used', 'silver', -v.silver); lost += salvage(s, 'silver', v.silver); }
  if (s.phase === 'day' && st.night === s.night) s.stats.built--;
  // a refund is money returned, not money earned
  const before = s.stats.earned; earn(s, v.cash, 'refunds'); s.stats.earned = before;
  return { ok: true, cash: v.cash, silver: v.silver, lost, x: st.cx, y: st.cy, size: st.size };
}
