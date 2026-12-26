// The industrial and financial heart of the house: tubes, production, speakeasies, parties, the exchange, and the accounts.
//
// Conventions other modules may rely on:
//   ledger.bounty tips sales speakeasy trades bonds events stipend refunds  are income (sales, trades and events may go negative)
//   ledger.built bribes interest stolen                                     are costs, kept as positive numbers
//   ledger.sales is net of purchases; ledger.trades is realised profit net of brokerage.
//   ledger.made / used / sold / bought / lost                               count goods, so that for every good
//       start + made + bought = used + sold + lost + (everything now in stocks and capsules)
//   Proceeds of a short sale stay with the broker, not in s.cash: s.cash is always money you may spend.
import { STRUCTS, statRow, HQ_LINK, SELL_BACK } from '../data/structures.js';
import { GOODS, GOOD_KEYS, STOCKS, STOCK_KEYS, ECON, PARTIES, MOON_YIELD } from '../data/goods.js';
import { ENEMIES } from '../data/enemies.js';
import { CHARM } from '../data/abilities.js';
import { EVENTS } from '../data/dayevents.js';
import { perk, mod, hqCap, zeroGoods, newLedger } from './state.js';
import { rnd, pick } from './rng.js';

export const TUBE_SPEED = 5;        // tiles per second
export const CAPSULE_SIZE = 5;      // units
export const LAUNCH_EVERY = 0.35;   // seconds between capsules from one building
export const AMMO_WANT = 6, AMMO_ORDER = 4;
export const SERVE_T = 15;          // seconds of high spirits per gin rickey
export const PARTY_T = 50;          // seconds over which the guests drink, at most
const DISPATCH_TICKS = 3;           // the dispatcher thinks ten times a second
const MAX_FALL = 0.55;              // a night's kills never push a stock down by more than this (log price), before what was priced in
const THIN_MARKET = 4;              // on a small night each death is worth this many times ECON.killPush; a crowded one is spread thinner
const RALLY = 0.5;                  // share of what is priced in that shows as fear on arrival rather than relief at the end
const MAX_LEAK = 0.5;               // nor leaks up by more than this
const MARGIN = 0.4;                 // a broker wants this much money behind every dollar sold short

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const cents = v => Math.round(v * 100) / 100;

// ───────────────────────────── Accounts ─────────────────────────────
/** Add income (or a negative adjustment) to cash and tonight's books. */
export function earn(s, n, why) {
  if (!n) return 0;
  s.cash += n; s.ledger[why] = (s.ledger[why] || 0) + n;
  if (n > 0) s.stats.earned += n;
  return n;
}
/** Take cash and book it as a cost. Callers check that it can be afforded. */
export function spend(s, n, why) { s.cash -= n; s.ledger[why] = (s.ledger[why] || 0) + n; }
/** Count goods in tonight's books: tally(s, 'lost', 'shine', 3). */
export function tally(s, field, good, n) {
  if (!n) return;
  (s.ledger[field] || (s.ledger[field] = zeroGoods()))[good] += n;
}
/** A fresh ledger with every goods column present, so the books can always be audited. */
export const openLedger = () => ({ ...newLedger(), sold: zeroGoods(), bought: zeroGoods(), lost: zeroGoods() });

export const creditLimit = s => ECON.loanMaxBase + ECON.loanMaxPerNight * s.night;
export const bribeCost = s => Math.round((ECON.bribeBase + ECON.bribePerHeat * s.heat) * (1 - perk(s, 'bribe')));
/** What a position is worth to you now: market value for a long, paper profit for a short. */
export const equity = q => (q.pos >= 0 ? q.pos * q.p : q.pos * q.p - q.cost);

/** Everything you own at today's prices, less everything you owe. */
export function netWorth(s) {
  let v = s.cash - s.debt + s.bonds * ECON.bondResale;
  for (const k of STOCK_KEYS) v += equity(s.stock[k]);
  for (const st of s.structs) {
    if (st.spent) v += st.spent.cash * SELL_BACK + (st.spent.silver || 0) * SELL_BACK * s.price.silver;
    for (const g in st.stock) v += st.stock[g] * s.price[g];
  }
  for (const c of s.capsules) v += c.n * s.price[c.good];
  return v;
}

// ───────────────────────────── Tube topology ─────────────────────────────
const relayRadius = st => {
  if (st.kind === 'hq') return HQ_LINK;
  const d = STRUCTS[st.key];
  return d && d.kind === 'industry' ? (statRow(st).link || d.link || 0) : 0;
};
/** Centre to centre, except that the house is measured from the edge of its footprint. */
function linkDist(a, b) {
  if (b.kind === 'hq') { const t = a; a = b; b = t; }
  if (a.kind === 'hq') {
    const dx = Math.max(a.x - 0.5 - b.cx, 0, b.cx - (a.x + a.w - 0.5)), dy = Math.max(a.y - 0.5 - b.cy, 0, b.cy - (a.y + a.h - 0.5));
    return Math.hypot(dx, dy);
  }
  return Math.hypot(a.cx - b.cx, a.cy - b.cy);
}
const EPS = 1e-6;

/** Which relay a new structure at this spot would hang from: a struct id, or null if the tubes do not reach. For ghosts and canBuild. */
export function linkAt(s, key, x, y) {
  const d = STRUCTS[key]; if (!d) return null;
  const half = (d.size - 1) / 2, me = { key, kind: d.kind, lvl: 1, branch: null, cx: x + half, cy: y + half }, r = relayRadius(me);
  let best = null, bd = 1e9;
  for (const st of s.structs) {
    const q = relayRadius(st); if (!q) continue;
    const l = linkDist(st, me);
    if (l > Math.max(q, r) + EPS) continue;
    // anything on the house's own network is preferred to an island
    const score = l + (st.pathD || 0) + (st.comp === 0 ? 0 : 1e4);
    if (score < bd) { bd = score; best = st.id; }
  }
  return best;
}

/** Recompute the tube forest. Runs only when the buildings change. */
export function relink(s) {
  const S = s.structs, n = S.length, rad = S.map(relayRadius), D = new Float64Array(n).fill(Infinity), done = new Uint8Array(n);
  const grow = root => {
    D[root] = 0; S[root].parent = null; S[root].depth = 0; S[root].comp = S[root].id;
    for (;;) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!done[i] && rad[i] && D[i] < Infinity && (u < 0 || D[i] < D[u])) u = i;
      if (u < 0) return;
      done[u] = 1;
      for (let v = 0; v < n; v++) {
        if (done[v] || v === u) continue;
        const l = linkDist(S[u], S[v]);
        if (l > Math.max(rad[u], rad[v]) + EPS || D[u] + l >= D[v] - EPS) continue;
        D[v] = D[u] + l; S[v].parent = S[u].id; S[v].comp = S[u].comp; S[v].depth = S[u].depth + 1;
      }
    }
  };
  grow(0);
  // Whatever the house cannot reach forms islands, each rooted at its cellar if it has one.
  for (const wantCellar of [true, false])
    for (let i = 1; i < n; i++) if (rad[i] && D[i] === Infinity && (!wantCellar || S[i].key === 'cellar')) grow(i);
  for (let i = 0; i < n; i++) {
    if (D[i] === Infinity) { S[i].parent = null; S[i].comp = S[i].id; S[i].depth = 0; D[i] = 0; }
    S[i].pathD = D[i];
  }
  topoCache.delete(s);
  rerouteAll(s);
}

// Everything derivable from the topology is cached beside the state, never in it, so that states stay plain JSON.
const topoCache = new WeakMap();
function topo(s) {
  let T = topoCache.get(s);
  if (T && T.structs === s.structs && T.n === s.structs.length) return T;
  T = { structs: s.structs, n: s.structs.length, byId: new Map(), nodes: [], comps: [], routes: new Map() };
  const comps = new Map();
  for (const st of s.structs) {
    const def = STRUCTS[st.key] || null, row = def ? statRow(st) : null;
    const nd = { st, def, row, i: T.nodes.length, make: row && row.make, sell: row && row.sell, store: st.kind === 'hq' || (row && row.store) ? 1 : 0, comp: null, lead: null };
    T.nodes.push(nd); T.byId.set(st.id, nd);
    let c = comps.get(st.comp);
    if (!c) { c = { stores: [], makers: [], procs: [], bars: [], towers: [], src: {} }; comps.set(st.comp, c); T.comps.push(c); }
    nd.comp = c;
    if (nd.store) { c.stores.push(nd); for (const g of GOOD_KEYS) (c.src[g] || (c.src[g] = [])).push(nd); }
    if (nd.make) {
      c.makers.push(nd);
      for (const g in nd.make.out) (c.src[g] || (c.src[g] = [])).push(nd);
      nd.inputs = Object.keys(nd.make.in); nd.outputs = Object.keys(nd.make.out);
      if (nd.inputs.length) c.procs.push(nd);
    }
    if (nd.sell) c.bars.push(nd);
    if (st.kind === 'tower') c.towers.push(nd);
  }
  topoCache.set(s, T);
  return T;
}
/** The way through the tubes from a to b (same network): up to the common ancestor and down again. {ids, d} */
function routeOf(T, a, b) {
  const key = a.i * 65536 + b.i;
  let r = T.routes.get(key);
  if (r) return r;
  const up = [], down = [];
  let p = a, q = b;
  while (p !== q) {
    if (p.st.depth >= q.st.depth) { up.push(p); p = T.byId.get(p.st.parent); }
    else { down.push(q); q = T.byId.get(q.st.parent); }
  }
  const ns = [...up, p, ...down.reverse()];
  let d = 0;
  for (let i = 1; i < ns.length; i++) d += legLen(ns[i - 1].st, ns[i].st);
  r = { ids: ns.map(x => x.st.id), d };
  T.routes.set(key, r);
  return r;
}
const legLen = (a, b) => Math.max(0.2, Math.hypot(a.cx - b.cx, a.cy - b.cy));

// ───────────────────────────── Storage ─────────────────────────────
const roomIn = (s, nd, good) => (nd.st.kind === 'hq' ? hqCap(s) : nd.row.store) - (nd.st.stock[good] || 0) - (nd.st.inc[good] || 0);
export function capacity(s, good) {
  let v = 0;
  for (const nd of topo(s).nodes) if (nd.store) v += nd.st.kind === 'hq' ? hqCap(s) : nd.row.store;
  return v;
}
export function stored(s, good) {
  let v = 0;
  for (const nd of topo(s).nodes) if (nd.store) v += nd.st.stock[good] || 0;
  return v;
}
/** Free space, not counting what is already on its way there. */
export function room(s, good) {
  let v = 0;
  for (const nd of topo(s).nodes) if (nd.store) v += Math.max(0, roomIn(s, nd, good));
  return v;
}
/** Remove up to n from storage; returns how many came out. */
export function takeStored(s, good, n) {
  let got = 0;
  for (const nd of topo(s).nodes) {
    if (!nd.store || got >= n) continue;
    const k = Math.min(n - got, nd.st.stock[good] || 0);
    if (k > 0) { nd.st.stock[good] -= k; got += k; }
  }
  return got;
}
/** Something new found its way into storage (ash off a dead man's cuffs): counted as made. Returns how many fitted; the rest never existed. */
export function putStored(s, good, n) {
  const put = shelve(s, good, n);
  tally(s, 'made', good, put);
  return put;
}
/** Put up to n into storage, the house first; returns how many fitted. The caller owns the rest. */
export function shelve(s, good, n) {
  let put = 0;
  for (const nd of topo(s).nodes) {
    if (!nd.store || put >= n) continue;
    const k = Math.min(n - put, roomIn(s, nd, good));
    if (k > 0) { nd.st.stock[good] = (nd.st.stock[good] || 0) + k; put += k; }
  }
  return put;
}
/** Return goods to storage; what does not fit is lost and written off. Returns the number lost. */
export function salvage(s, good, n) {
  const lost = n - shelve(s, good, n);
  tally(s, 'lost', good, lost);
  return lost;
}

// ───────────────────────────── Capsules ─────────────────────────────
function launch(s, T, src, dst, good, n, use, out) {
  const a = src.st, b = dst.st;
  a.stock[good] -= n; a.out = LAUNCH_EVERY;
  b.inc[good] = (b.inc[good] || 0) + n;
  const ids = routeOf(T, src, dst).ids;
  s.capsules.push({ id: s.nextId++, good, n, route: ids.slice(), leg: 0, k: 0, x: a.cx, y: a.cy, px: a.cx, py: a.cy, to: b.id, use });
  out.push({ e: 'sent', good });
}
function land(c, st) {
  st.inc[c.good] = Math.max(0, (st.inc[c.good] || 0) - c.n);
  st.stock[c.good] = (st.stock[c.good] || 0) + c.n;
}
/** Advance everything in the tubes. Also runs by day, so that the last capsules of the night arrive. */
export function stepCapsules(s, dt) {
  const L = s.capsules; if (!L.length) return;
  const T = topo(s), v = TUBE_SPEED * (1 + perk(s, 'tube'));
  let w = 0;
  for (let i = 0; i < L.length; i++) {
    const c = L[i]; let go = v * dt, home = false;
    c.px = c.x; c.py = c.y;
    for (;;) {
      if (c.leg >= c.route.length - 1) { land(c, T.byId.get(c.to).st); home = true; break; }
      const a = T.byId.get(c.route[c.leg]).st, b = T.byId.get(c.route[c.leg + 1]).st, len = legLen(a, b), left = (1 - c.k) * len;
      if (go >= left) { go -= left; c.leg++; c.k = 0; continue; }
      c.k += go / len; c.x = a.cx + (b.cx - a.cx) * c.k; c.y = a.cy + (b.cy - a.cy) * c.k;
      break;
    }
    if (!home) L[w++] = c;
  }
  L.length = w;
}
/** After the network changes: every capsule finds a new way, turns back to storage, or (if there is truly nowhere) is lost. */
function rerouteAll(s) {
  if (!s.capsules.length) return;
  const T = topo(s), keep = [];
  for (const c of s.capsules) {
    const A = T.byId.get(c.route[c.leg]), B = T.byId.get(c.route[Math.min(c.leg + 1, c.route.length - 1)]), here = B || A;
    let dst = T.byId.get(c.to);
    if (dst && (!here || dst.comp !== here.comp)) { dst.st.inc[c.good] = Math.max(0, (dst.st.inc[c.good] || 0) - c.n); dst = null; }
    if (!dst && here) {
      let bd = 1e9;
      for (const nd of here.comp.stores) if (roomIn(s, nd, c.good) >= c.n) { const d = routeOf(T, here, nd).d; if (d < bd) { bd = d; dst = nd; } }
      if (dst) { c.to = dst.st.id; c.use = 'store'; dst.st.inc[c.good] = (dst.st.inc[c.good] || 0) + c.n; }
    }
    if (!dst) { salvage(s, c.good, c.n); continue; }
    const ids = routeOf(T, here, dst).ids;
    if (A && B && A !== B) c.route = [A.st.id, ...ids];         // finish the leg it is on, then the new way
    else { c.route = ids.slice(); c.k = 0; }
    c.leg = 0;
    keep.push(c);
  }
  s.capsules = keep;
}

// ───────────────────────────── Dispatch ─────────────────────────────
/** Nearest building in the network able to launch at least one of `good` this instant. */
function nearestSource(T, dst, good, makersOnly) {
  const L = dst.comp.src[good]; if (!L) return null;
  let best = null, bd = 1e9;
  for (const nd of L) {
    if (nd === dst || nd.st.out > 0 || nd.st.lock > 0 || !(nd.st.stock[good] >= 1) || (makersOnly && nd.store)) continue;
    const d = routeOf(T, nd, dst).d;
    if (d < bd) { bd = d; best = nd; }
  }
  return best;
}
/** Seconds a capsule needs from the nearest place this good could come from. Fixed until the network changes. */
function leadTime(s, T, nd, good) {
  const m = nd.lead || (nd.lead = {});
  if (m[good] !== undefined) return m[good];
  let d = 1e9;
  for (const o of nd.comp.src[good] || []) if (o !== nd) d = Math.min(d, routeOf(T, o, nd).d);
  return (m[good] = d > 1e8 ? 0 : LAUNCH_EVERY + d / (TUBE_SPEED * (1 + perk(s, 'tube'))));
}
const have = (st, good) => (st.stock[good] || 0) + (st.inc[good] || 0);
const byNeed = (a, b) => a.need - b.need || a.st.id - b.st.id;
const queue = [];

function dispatch(s, T, craft, out) {
  const cap = Math.floor(CAPSULE_SIZE * (1 + perk(s, 'capsule')) + EPS);
  for (const c of T.comps) {
    if (!c.stores.length && !c.makers.length) continue;
    // 1. Ammunition, emptiest first.
    queue.length = 0;
    for (const nd of c.towers) if (nd.row.ammo) { nd.need = have(nd.st, nd.row.ammo.good); if (nd.need < AMMO_ORDER) queue.push(nd); }
    if (queue.length > 1) queue.sort(byNeed);
    for (const nd of queue) {
      const g = nd.row.ammo.good, src = nearestSource(T, nd, g);
      if (src) launch(s, T, src, nd, g, Math.min(cap, Math.ceil(AMMO_WANT - nd.need), Math.floor(src.st.stock[g])), 'ammo', out);
    }
    // 2. Ingredients: two batches in hand, plus whatever will be used while the capsule travels.
    queue.length = 0;
    for (const nd of c.procs) if (nd.st.on && !(nd.st.lock > 0)) {
      nd.need = 1e9;
      for (const g of nd.inputs) nd.need = Math.min(nd.need, have(nd.st, g) / nd.make.in[g]);
      queue.push(nd);
    }
    if (queue.length > 1) queue.sort(byNeed);
    for (const nd of queue) for (const g of nd.inputs) {
      const per = nd.make.in[g], want = 2 * per + Math.ceil(per * craft / nd.make.time * leadTime(s, T, nd, g)), lack = want - have(nd.st, g);
      if (lack < Math.min(cap, per)) continue;
      const src = nearestSource(T, nd, g);
      if (src) launch(s, T, src, nd, g, Math.min(cap, lack, Math.floor(src.st.stock[g])), 'input', out);
    }
    // 3. The open bar.
    for (const nd of c.towers) if (nd.st.serve && have(nd.st, 'cocktail') < 1) {
      const src = nearestSource(T, nd, 'cocktail');
      if (src) launch(s, T, src, nd, 'cocktail', Math.min(2, Math.floor(src.st.stock.cocktail)), 'serve', out);
    }
    // 4. Speakeasies: the better drink first, and only what neither the cellar's reserve nor tonight's party is owed.
    if (c.bars.length) {
      const spare = barStock(s, c);
      for (const nd of c.bars) {
        if (!nd.st.on || nd.st.lock > 0) continue;
        let lack = 4 + Math.ceil(leadTime(s, T, nd, 'shine') / nd.sell.time) - have(nd.st, 'cocktail') - have(nd.st, 'shine');
        for (const g of BAR_GOODS) {
          if (lack < 1 || !s.autosell[g]) continue;
          const src = nearestSource(T, nd, g, spare[g] < 1);
          if (!src || (!src.store && spare[g] < 0 && c.stores.some(q => roomIn(s, q, g) >= 1))) continue;
          const n = Math.min(cap, lack, Math.floor(src.st.stock[g]), src.store ? Math.floor(spare[g]) : 1e9);
          launch(s, T, src, nd, g, n, 'input', out); lack -= n;
          if (src.store) spare[g] -= n;
        }
      }
    }
    // 5. Whatever is left over goes to the nearest shelf with room.
    for (const nd of c.makers) {
      if (nd.st.out > 0 || nd.st.lock > 0) continue;
      for (const g of nd.outputs) {
        const n0 = Math.floor(nd.st.stock[g] || 0);
        if (n0 < 1) continue;
        let best = null, bd = 1e9;
        for (const q of c.stores) if (roomIn(s, q, g) >= 1) { const d = routeOf(T, nd, q).d; if (d < bd) { bd = d; best = q; } }
        if (best) { launch(s, T, nd, best, g, Math.min(cap, n0, roomIn(s, best, g)), 'store', out); break; }
      }
    }
  }
}
const BAR_GOODS = ['cocktail', 'shine'];
/** How many of each drink the speakeasies may draw from this network's storage. Negative: the reserve is not yet met. */
function barStock(s, c) {
  const r = { cocktail: 0, shine: 0 };
  for (const nd of c.stores) for (const g of BAR_GOODS) r[g] += nd.st.stock[g] || 0;
  const owed = c.stores.length ? Math.max(0, PARTIES[s.party].drinks - s.drinks) : 0;
  const short = Math.max(0, owed - Math.max(0, r.cocktail - s.reserve.cocktail));
  r.cocktail -= s.reserve.cocktail + owed; r.shine -= s.reserve.shine + 2 * short;
  if (!c.stores.length) r.cocktail = r.shine = 0;
  return r;
}

// ───────────────────────────── The night shift ─────────────────────────────
/** Work speed of a producer relative to the time printed in the data. For the UI and the sim alike. */
export function workRate(s, map, st) {
  if (st.key === 'moondish') return MOON_YIELD[s.moon] * (map.tiles[st.y][st.x] === 'pool' ? 1.5 : 1) * gatherRate(s);
  if (st.key === 'dredge') return gatherRate(s);
  return craftRate(s);
}
const gatherRate = s => Math.max(0.1, 1 + perk(s, 'gather') + mod(s, 'gather'));
const craftRate = s => Math.max(0.1, 1 + perk(s, 'craft') + mod(s, 'craft'));

/** Begin a batch if there are ingredients and room for the result. */
function startBatch(s, nd) {
  const st = nd.st, { in: need, out: gives } = nd.make;
  for (const g of nd.outputs) if ((st.stock[g] || 0) + gives[g] > 4 * gives[g]) { st.idle = 'full'; return false; }
  for (const g of nd.inputs) if (!((st.stock[g] || 0) >= need[g])) { st.idle = 'input'; return false; }
  for (const g of nd.inputs) { st.stock[g] -= need[g]; tally(s, 'used', g, need[g]); }
  st.busy = true; st.idle = null;
  return true;
}
/** Hand back the ingredients of an unfinished batch (the building is being sold). */
export function abandonBatch(s, st) {
  const mk = st.busy && STRUCTS[st.key] && statRow(st).make;
  if (!mk) return;
  for (const g in mk.in) { st.stock[g] = (st.stock[g] || 0) + mk.in[g]; tally(s, 'used', g, -mk.in[g]); }
  st.busy = false; st.prog = 0;
}
function produce(s, nd, rate, dt, out) {
  const st = nd.st;
  if (!st.on) { st.idle = 'off'; return; }
  if (st.lock > 0) { st.idle = 'lock'; return; }
  if (!st.busy && !startBatch(s, nd)) return;
  st.idle = null;
  st.prog += dt * rate / nd.make.time;
  while (st.prog >= 1) {
    for (const g of nd.outputs) {
      const n = nd.make.out[g];
      st.stock[g] = (st.stock[g] || 0) + n; tally(s, 'made', g, n);
      out.push({ e: 'made', id: st.id, good: g, n });
    }
    st.busy = false; st.prog -= 1;
    if (!startBatch(s, nd)) { st.prog = 0; return; }
  }
}
/** What one drink fetches over the counter. Cornering the market does not impress a druggist: he pays no more than the fair price. */
export function barPrice(s, st, good) {
  return Math.min(s.price[good], GOODS[good].base * s.trend[good]) * statRow(st).sell.premium * sellMul(s);
}
function serveBar(s, nd, dt, out) {
  const st = nd.st;
  if (!st.on) { st.idle = 'off'; st.busy = false; return; }
  if (st.lock > 0) { st.idle = 'lock'; st.busy = false; return; }
  const good = st.stock.cocktail >= 1 ? 'cocktail' : st.stock.shine >= 1 ? 'shine' : null;
  st.busy = !!good; st.idle = good ? null : 'input';
  if (!good) { st.prog = 0; return; }
  st.prog += dt / nd.sell.time;
  if (st.prog < 1) return;
  st.prog -= 1; st.stock[good]--;
  const cash = barPrice(s, st, good);
  tally(s, 'sold', good, 1); earn(s, cash, 'speakeasy');
  s.price[good] *= 1 - GOODS[good].slip / 2;
  s.heat = clamp(s.heat + nd.row.heat * Math.max(0, 1 - perk(s, 'heat') + mod(s, 'heatgain')), 0, 100);
  out.push({ e: 'sale', id: st.id, good, cash, x: st.cx, y: st.cy });
}
/** How long the drinking lasts: until the last of the uninvited has arrived, if that is sooner, so that nobody is out of pocket for a brisk evening. */
const drinkingTime = s => (s.spawns.length ? clamp(s.spawns[s.spawns.length - 1].t, 10, PARTY_T) : PARTY_T);
/** Tonight's guests drink steadily for the first fifty seconds or so; if the cellar runs dry they wait, and are served when they can be. */
function pourParty(s, out) {
  const need = PARTIES[s.party].drinks; if (!need || s.drinks >= need) return;
  const due = Math.min(need, need * s.nightT / drinkingTime(s));
  if (s.drinks + 0.5 > due) return;
  const good = stored(s, 'cocktail') > s.reserve.cocktail ? 'cocktail' : stored(s, 'shine') > s.reserve.shine ? 'shine' : null;
  if (!good) return;
  takeStored(s, good, 1); tally(s, 'used', good, 1);
  const n = good === 'cocktail' ? 1 : 0.5;
  s.drinks = Math.min(need, s.drinks + n);
  out.push({ e: 'drink', n });
}

/** One tick of night: production, tubes, bars, guests, prices, tickers. */
export function stepEconomy(s, map, dt, out) {
  const T = topo(s), craft = craftRate(s);
  stepCapsules(s, dt);
  for (const nd of T.nodes) {
    const st = nd.st;
    if (st.out > 0) st.out = Math.max(0, st.out - dt);
    if (st.lock > 0) st.lock = Math.max(0, st.lock - dt);
    if (st.tire > 0) st.tire = Math.max(0, st.tire - dt * THUMB_REST);
    if (nd.make) produce(s, nd, nd.inputs.length ? craft : workRate(s, map, st), dt, out);
    else if (nd.sell) serveBar(s, nd, dt, out);
    else if (st.serve || st.servT > 0) openBar(s, st, dt, out);
  }
  if (Math.round(s.nightT / dt) % DISPATCH_TICKS === 0) dispatch(s, T, craft, out);
  pourParty(s, out);
  for (const g of GOOD_KEYS) s.price[g] += (GOODS[g].base * s.trend[g] - s.price[g]) * Math.min(1, ECON.recover * dt);
  stepStocks(s, dt, out);
}
function openBar(s, st, dt, out) {
  st.servT = Math.max(0, (st.servT || 0) - dt);
  if (st.servT > 0 || !st.serve || !s.enemies.length || !(st.stock.cocktail >= 1)) return;   // nobody drinks alone
  st.stock.cocktail--; tally(s, 'used', 'cocktail', 1);
  st.servT = SERVE_T; out.push({ e: 'drink', n: 1 });
}

// The butler's thumb. Two or three presses are worth a great deal; two hundred are worth a sore thumb.
const THUMB_TIRE = 0.2, THUMB_REST = 0.1, THUMB_MIN = 0.05;
export function thumb(s, st, out) {
  const push = STRUCTS[st.key] && statRow(st).thumb;
  if (!push) return { ok: false, why: 'There is no little button on that.' };
  if (s.phase !== 'night') return { ok: false, why: 'The butler rests his thumb until dusk.' };
  if (st.lock > 0) return { ok: false, why: 'It is padlocked, sir. So is the button.' };
  if (!st.on) return { ok: false, why: 'The press is switched off.' };
  // six a second at most: anything faster is simply not felt
  if (st.thumbAt !== undefined && s.t - st.thumbAt < 1 / 6 - EPS && s.t >= st.thumbAt) return { ok: true, n: 0 };
  if (!st.busy) return { ok: false, why: 'Nothing to press. The press wants moonshine.' };
  st.thumbAt = s.t; s.stats.thumb++;
  const n = push * Math.max(THUMB_MIN, 1 - (st.tire || 0));
  st.prog += n; st.tire = Math.min(1, (st.tire || 0) + THUMB_TIRE);
  out.push({ e: 'press', id: st.id });
  return { ok: true, n };
}

// ───────────────────────────── The exchange: goods ─────────────────────────────
const sellMul = s => Math.max(0.1, 1 + perk(s, 'sell') + mod(s, 'sell'));
/** Total dollars for selling n units now, each sale nudging the price down. */
export function quote(s, good, n) {
  const q = GOODS[good].slip;
  return n > 0 ? s.price[good] * sellMul(s) * (1 - Math.pow(1 - q, n)) / q : 0;
}
/** Total dollars to buy n units now, each nudging the price up. Always dearer than the same units would sell for. */
export function buyQuote(s, good, n) {
  const q = GOODS[good].slip, mark = Math.max(1 + ECON.buyMarkup, sellMul(s) * 1.1);
  return n > 0 ? s.price[good] * mark * (Math.pow(1 - q, -n) - 1) / q : 0;
}
/** n>0 sells from storage, n<0 buys into it. Orders are trimmed to what is in the cellar, or what there is room and money for. */
export function tradeGoods(s, good, n) {
  if (!Object.hasOwn(GOODS, good)) return { ok: false, why: 'Nobody makes a market in that.' };
  n = Math.trunc(n) || 0;
  if (n > 0) {
    n = Math.min(n, Math.floor(stored(s, good)));
    if (n < 1) return { ok: false, why: `There is no ${GOODS[good].name.toLowerCase()} in the cellar to sell.` };
    const cash = cents(quote(s, good, n));
    takeStored(s, good, n); tally(s, 'sold', good, n); earn(s, cash, 'sales');
    s.price[good] *= Math.pow(1 - GOODS[good].slip, n);
    return { ok: true, n, cash };
  }
  if (n < 0) {
    let k = Math.min(-n, Math.floor(room(s, good)));
    if (k < 1) return { ok: false, why: 'There is nowhere left to put it. Consider a cellar.' };
    while (k > 0 && buyQuote(s, good, k) > s.cash) k--;
    if (k < 1) return { ok: false, why: 'The exchange does not take charm.' };
    const cash = cents(buyQuote(s, good, k));
    s.cash -= cash; s.ledger.sales -= cash; tally(s, 'bought', good, k); shelve(s, good, k);
    s.price[good] *= Math.pow(1 - GOODS[good].slip, -k);
    return { ok: true, n: -k, cash: -cash };
  }
  return { ok: false, why: 'An order for nothing was received, and filled.' };
}

// ───────────────────────────── The exchange: securities ─────────────────────────────
//
// How a night is priced. The market expects most of tonight's guests to die, and `pricedIn` of what each death should cost is never
// charged: half of that allowance arrives as a small rally when the monster steps out of the dark, half softens the blow when it falls.
// A leak adds to the price instead. So a clean night closes a little below the open, a leaky one closes above it, and nobody gains
// by dealing one second after dusk rather than one second before.
// The further a stock has already fallen the more of the next night is priced in, so shorting the same family every night stops paying.
const FAMILY = Object.fromEntries(STOCK_KEYS.map(k => [STOCKS[k].family, k]));
const symOf = enemyKey => { const e = ENEMIES[enemyKey]; return (e && e.family && FAMILY[e.family]) || null; };
const blank = () => Object.fromEntries(STOCK_KEYS.map(k => [k, 0]));
export const market = s => s.mkt || (s.mkt = { rng: (s.seed ^ 0x51ed27) | 0, i: 0, due: blank(), push: blank(), leaked: blank(), hist: 0, noise: 0 });
/** Price noise has its own dice, reshuffled by a rewind: the past can be repeated, but not front-run. */
const tick = m => (rnd(m) + rnd(m) + rnd(m) + rnd(m) - 2) * 1.732;
export function reshuffle(s, salt) { const m = market(s); m.rng = (m.rng ^ Math.imul(salt + 1, 0x9e3779b1)) | 0; }

const floorPrice = (k, p) => clamp(p, 2, STOCKS[k].base * 8);
const pricedIn = (s, k) => clamp(ECON.pricedIn + 0.8 * Math.log(STOCKS[k].base / s.stock[k].p), 0.25, 1.4);
function move(s, k, logChange) { const q = s.stock[k]; q.p = floorPrice(k, q.p * Math.exp(logChange)); }

/** Set the market up for the night. Call after beginNight, when the guest list is known. */
export function openMarket(s) {
  const m = market(s), W = blank();
  for (const sp of s.spawns) { const k = symOf(sp.key); if (k) W[k] += ENEMIES[sp.key].weight; }
  m.i = 0; m.hist = 0; m.noise = 0;
  for (const k of STOCK_KEYS) {
    m.due[k] = 0; m.leaked[k] = 0;
    // the whole family, dead, moves the price by MAX_FALL at most, approached smoothly as the guest list grows
    m.push[k] = W[k] ? MAX_FALL * (1 - Math.exp(-THIN_MARKET * ECON.killPush * W[k] / MAX_FALL)) / W[k] : ECON.killPush;
    s.stock[k].open = s.stock[k].p;
  }
}
/** Tell the market that a monster has died or got through. */
export function marketShock(s, enemyKey, kind) {
  const k = symOf(enemyKey); if (!k) return;
  const m = market(s), e = ENEMIES[enemyKey], push = m.push[k] || ECON.killPush, allow = pricedIn(s, k);
  if (kind === 'leak') {
    const up = Math.min(ECON.leakPush * e.dream, MAX_LEAK - m.leaked[k]);
    if (up > 0) { m.leaked[k] += up; move(s, k, up + push * e.weight * allow * (1 - RALLY)); }
    m.due[k] = Math.max(0, m.due[k] - e.weight);
    return;
  }
  const seen = Math.min(e.weight, m.due[k]);                      // the rest was summoned mid-night and never rallied
  m.due[k] -= seen;
  move(s, k, -push * (seen * (1 - allow * (1 - RALLY)) + (e.weight - seen) * (1 - allow)));
}
function stepStocks(s, dt, out) {
  const m = market(s);
  for (; m.i < s.spawnI && m.i < s.spawns.length; m.i++) {
    const key = s.spawns[m.i].key, k = symOf(key); if (!k) continue;
    const w = ENEMIES[key].weight;
    m.due[k] += w; move(s, k, m.push[k] * w * pricedIn(s, k) * RALLY);
  }
  m.noise += dt;
  if (m.noise >= 0.2) {
    const wild = 1 + (1 - Math.cos(s.moon / 4 * Math.PI)) / 2;
    for (const k of STOCK_KEYS) { const sd = STOCKS[k].vol * (k === 'WLF' ? wild : 1) * Math.sqrt(m.noise / 10); move(s, k, sd * tick(m) - sd * sd / 2); }
    m.noise = 0;
  }
  m.hist += dt;
  if (m.hist >= 2) { m.hist -= 2; printTape(s); }
  marginCall(s, out);
}
function printTape(s) {
  for (const k of STOCK_KEYS) { const h = s.stock[k].hist; h.push(cents(s.stock[k].p)); if (h.length > 240) h.splice(0, h.length - 240); }
}
const fee = s => (perk(s, 'nofee') ? 0 : ECON.fee);

/** Buy (n>0) or sell (n<0) shares; selling what you do not own is a short. Trimmed to position limits and purse. */
export function tradeStock(s, sym, n) {
  const q = Object.hasOwn(STOCKS, sym) ? s.stock[sym] : null;
  if (!q) return { ok: false, why: 'No such security. That has not stopped other brokers.' };
  n = clamp((Math.trunc(n) || 0) + q.pos, -ECON.maxPosition, ECON.maxPosition) - q.pos;
  if (!n) return { ok: false, why: `Forty shares is the most the house may hold, either way.` };
  let done = 0, cash = 0, profit = 0;
  // First close whatever runs the other way.
  if (q.pos && Math.sign(n) !== Math.sign(q.pos)) {
    const r = unwind(s, sym, Math.min(Math.abs(n), Math.abs(q.pos)));
    done = Math.sign(n) * r.n; cash += r.cash; profit = r.profit; n -= done;
  }
  if (n > 0) {
    n = Math.min(n, Math.floor(s.cash / (q.p * (1 + fee(s))) + EPS));
    if (n > 0) { const v = n * q.p, f = v * fee(s); s.cash -= v + f; s.ledger.trades -= f; q.pos += n; q.cost += v; done += n; cash -= v + f; }
    else if (!done) return { ok: false, why: 'The broker regrets that he has met you before. Cash only.' };
  } else if (n < 0) {
    let shorted = 0, longs = 0;
    for (const k of STOCK_KEYS) { const o = s.stock[k]; if (o.pos < 0) shorted -= o.pos * o.p; longs += Math.max(0, o.pos * o.p) + (o.pos < 0 ? equity(o) : 0); }
    const most = netWorth(s) > 0 ? Math.floor(((s.cash + longs) / MARGIN - shorted) / (q.p * (1 + fee(s) / MARGIN)) + EPS) : 0;
    const k = Math.min(-n, Math.max(0, most), Math.floor(s.cash / (q.p * fee(s) || 1e-9)));
    if (k > 0) { const v = k * q.p, f = v * fee(s); s.cash -= f; s.ledger.trades -= f; q.pos -= k; q.cost -= v; done -= k; cash -= f; }
    else if (!done) return { ok: false, why: 'To sell what one does not own, one must first own something.' };
  }
  return { ok: true, n: done, cash, profit, price: q.p };
}
/** Close m shares of a position at the market. A loss beyond your purse becomes debt; the broker always gets paid. */
function unwind(s, sym, m) {
  const q = s.stock[sym], part = m / Math.abs(q.pos), v = m * q.p, f = v * fee(s), basis = q.cost * part;
  const long = q.pos > 0, profit = (long ? v - basis : -basis - v) - f, cash = long ? v - f : profit;
  s.cash += cash; s.ledger.trades += profit; if (profit > 0) s.stats.earned += profit;
  q.pos -= Math.sign(q.pos) * m; q.cost -= basis;
  if (!q.pos) q.cost = 0;
  if (s.cash < 0) { s.debt += -s.cash; s.cash = 0; }
  return { n: m, cash, profit };
}
export function closeStock(s, sym) {
  const q = Object.hasOwn(STOCKS, sym) ? s.stock[sym] : null;
  if (!q || !q.pos) return { ok: false, why: 'There is nothing there to close.' };
  return { ok: true, ...unwind(s, sym, Math.abs(q.pos)), price: q.p };
}
/** If the shorts have eaten everything, the broker closes them, politely, at the worst moment. */
export function marginCall(s, out) {
  let v = s.cash, short = false;
  for (const k of STOCK_KEYS) { const q = s.stock[k]; if (q.pos) { v += equity(q); if (q.pos < 0) short = true; } }
  if (!short || v >= 0) return;
  // Longs are sold first, so that they pay for what they can.
  for (const sign of [1, -1]) for (const k of STOCK_KEYS) if (Math.sign(s.stock[k].pos) === sign) {
    const r = closeStock(s, k); out.push({ e: 'margin', sym: k, cash: cents(r.profit) });
  }
}

// ───────────────────────────── Bonds, loans, the law ─────────────────────────────
export function tradeBonds(s, n) {
  n = Math.trunc(n) || 0;
  if (n > 0) {
    if (s.phase !== 'day') return { ok: false, why: 'The bond desk keeps bankers’ hours.' };
    n = Math.min(n, ECON.bondMax - s.bonds);
    if (n < 1) return { ok: false, why: 'Twelve bonds is patriotism. Thirteen is an investigation.' };
    n = Math.min(n, Math.floor(s.cash / ECON.bondCost));
    if (n < 1) return { ok: false, why: `A Liberty Bond is $${ECON.bondCost}. Liberty is extra.` };
    s.bonds += n; s.cash -= n * ECON.bondCost;
    return { ok: true, n, cash: -n * ECON.bondCost };
  }
  n = Math.min(-n, s.bonds);
  if (n < 1) return { ok: false, why: 'You have no bonds to sell.' };
  // the ten dollars a bond loses at resale is a trading loss
  s.bonds -= n; s.cash += n * ECON.bondResale; s.ledger.trades -= n * (ECON.bondCost - ECON.bondResale);
  return { ok: true, n: -n, cash: n * ECON.bondResale };
}
export function borrow(s, n) {
  n = Math.min(Math.trunc(n) || 0, Math.floor(creditLimit(s) - s.debt));
  if (n < 1) return { ok: false, why: 'Mr. Wolfsheim feels you have had enough. He is looking at your knees.' };
  s.debt += n; s.cash += n;
  return { ok: true, n };
}
export function repay(s, n) {
  if (s.debt <= 0) return { ok: false, why: 'You owe nobody anything. It is a curious feeling.' };
  n = Math.min(n > 0 ? n : 0, s.debt, s.cash);
  if (n <= 0) return { ok: false, why: 'He does not accept buttons.' };
  s.debt -= n; s.cash -= n;
  if (s.debt < 0.005) s.debt = 0;
  return { ok: true, n };
}
export function bribe(s) {
  if (s.heat < 1) return { ok: false, why: 'The Commissioner has nothing against you, and is sorry to hear it.' };
  const c = bribeCost(s);
  if (s.cash < c) return { ok: false, why: `The Commissioner’s Christmas card costs $${c} this year.` };
  spend(s, c, 'bribes'); s.heat = Math.max(0, s.heat - ECON.bribeCut);
  return { ok: true, cash: -c };
}

// ───────────────────────────── Effects (contract §7) ─────────────────────────────
/** Can this effect be paid for? {ok, why} */
export function canAfford(s, fx) {
  if (fx.cash < 0 && s.cash + fx.cash < 0) return { ok: false, why: `That would take $${-fx.cash}, and you have not got it.` };
  for (const g in fx.goods || {}) if (fx.goods[g] < 0 && stored(s, g) < -fx.goods[g]) return { ok: false, why: `There is not enough ${GOODS[g].name.toLowerCase()} in the cellar for that.` };
  return { ok: true };
}
export function applyFx(s, fx, out) {
  if (!fx) return;
  if (fx.cash) { const n = Math.max(fx.cash, -s.cash); earn(s, n, 'events'); out.push({ e: 'cash', n, x: s.structs[0].cx, y: s.structs[0].cy, why: 'event' }); }
  if (fx.dream) s.dream = fx.dream > 0 ? Math.max(s.dream, Math.min(s.dreamMax, s.dream + fx.dream)) : Math.max(1, s.dream + fx.dream);
  if (fx.heat) s.heat = clamp(s.heat + fx.heat, 0, 100);
  if (fx.charm) s.charm = clamp(s.charm + fx.charm, 0, CHARM.max);
  if (fx.debt) s.debt = Math.max(0, s.debt + fx.debt);
  for (const g in fx.goods || {}) {
    const n = fx.goods[g];
    if (n > 0) {
      tally(s, 'bought', g, n);
      const lost = salvage(s, g, n);
      if (lost > 0) out.push({ e: 'toast', text: `The cellar is full of ${GOODS[g].name.toLowerCase()}. ${lost === n ? 'None of it' : `Only ${n - lost} of the ${n}`} would fit.`, tone: 'info' });
    }
    else tally(s, 'sold', g, takeStored(s, g, -n));
  }
  for (const g in fx.trend || {}) { s.trend[g] *= fx.trend[g]; s.price[g] *= fx.trend[g]; }
  for (const k in fx.stock || {}) { s.stock[k].p = floorPrice(k, s.stock[k].p * (1 + fx.stock[k])); s.stock[k].hist.push(cents(s.stock[k].p)); }
  if (fx.bonds) s.bonds = clamp(s.bonds + fx.bonds, 0, Math.max(s.bonds, ECON.bondMax));
  for (const m of fx.mod ? [].concat(fx.mod) : []) s.mods.push({ stat: m.stat, v: m.v, nights: m.nights || 1, name: m.name || '' });
  if (fx.wolves) s.collection += fx.wolves;
  if (fx.moon) s.moon = (((s.moon + fx.moon) % 8) + 8) % 8;
  if (fx.spawn) s.guests = s.guests ? s.guests + '; ' + fx.spawn : fx.spawn;    // seated by the next beginNight, and shown in the forecast
  marginCall(s, out);
}

// ───────────────────────────── Dawn ─────────────────────────────
/** Settle the night's accounts and close its book. The calendar itself turns in nextDay(). */
export function dawn(s, map, out) {
  const hq = s.structs[0], P = PARTIES[s.party], pay = (n, key, why) => { n = Math.round(n); if (n > 0) { earn(s, n, key); out.push({ e: 'cash', n, x: hq.cx, y: hq.cy, why }); } };
  if (P.drinks) pay(P.tips * Math.min(1, s.drinks / P.drinks) * (1 + 0.12 * (s.night - 1)) * Math.max(0, 1 + mod(s, 'tips')), 'tips', 'tips');
  pay(s.bonds * (ECON.bondCoupon + perk(s, 'coupon') + mod(s, 'coupon')), 'bonds', 'bonds');
  pay(40 + 10 * s.night, 'stipend', 'stipend');
  if (s.debt > 0) { const i = cents(s.debt * ECON.loanRate); s.debt += i; s.ledger.interest += i; }
  s.heat = Math.max(0, s.heat - ECON.heatDecay);

  for (const g of GOOD_KEYS) {
    s.trend[g] = 1 + (s.trend[g] - 1) * 0.6;
    const fair = GOODS[g].base * s.trend[g];
    s.price[g] = Math.max(0.1, (s.price[g] + (fair - s.price[g]) * ECON.dawnRecover) * Math.exp(0.035 * tick(market(s))));
  }
  for (const k of STOCK_KEYS) {
    const q = s.stock[k];
    // a gentle pull home, always smaller than the brokerage it would cost to trade on
    move(s, k, ECON.overnightDrift * tick(market(s)) + clamp(0.05 * Math.log(STOCKS[k].base / q.p), -0.02, 0.02));
  }
  printTape(s); marginCall(s, out);

  s.collection = 0;
  if (s.debt > creditLimit(s) * ECON.loanCallAt) {
    s.collection = 4 + s.night;
    out.push({ e: 'toast', text: 'Mr. Wolfsheim is calling in your loan. He is sending several of the boys.', tone: 'bad' });
  }
  s.mods = s.mods.filter(m => --m.nights > 0);

  const book = { night: s.night, ...s.ledger, cash: s.cash, worth: Math.round(netWorth(s)), dream: s.dream };
  s.books.push(book); s.ledger = openLedger();
  out.push({ e: 'dawn', night: s.night, book });
}
/** Somebody calls in the morning. Never the same caller twice, until everybody has been. */
export function pickEvent(s) {
  s.event = null;
  if (s.night < 2) return;
  const fits = k => { const w = EVENTS[k].when; try { return !w || !!w(s); } catch { return false; } };
  const all = Object.keys(EVENTS).filter(fits);
  let pool = all.filter(k => !s.seen.includes(k));
  if (!pool.length && s.endless) { s.seen = s.seen.slice(-3); pool = all.filter(k => !s.seen.includes(k)); }
  if (pool.length) { s.event = pick(s, pool); s.seen.push(s.event); }
}
export function choose(s, i, out) {
  const ev = s.event && EVENTS[s.event], c = ev && Number.isInteger(i) && ev.choices[i];
  if (!ev) return { ok: false, why: 'Nobody is waiting.' };
  if (!c) return { ok: false, why: 'That was not one of the choices.' };
  const can = canAfford(s, c.fx || {});
  if (!can.ok) return can;
  const key = s.event; s.event = null;
  applyFx(s, c.fx, out);
  return { ok: true, key, result: c.result };
}
