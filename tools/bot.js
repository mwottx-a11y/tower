// A headless player, for balance. Not clever: it plays like a sensible person on a second attempt.
//   node tools/bot.js [chapter|all] [difficulty] [style|all] [seeds]
import { Game } from '../src/sim/game.js';
import { CHAPTERS, CHAPTER_KEYS, unlocked, MAP_W, MAP_H } from '../src/data/chapters.js';
import { STRUCTS, statRow, nextCost } from '../src/data/structures.js';
import { GOOD_KEYS, PARTIES } from '../src/data/goods.js';
import { canBuild } from '../src/sim/build.js';
import { stored, capacity, netWorth } from '../src/sim/economy.js';
import { forecast } from '../src/sim/combat.js';
import { pathAt } from '../src/sim/map.js';

export const STYLES = {
  naive: { industry: 0, abilities: false, party: 0, trade: false, bonds: 0, only: ['champagne'] },   // spams the first tower, ignores everything else
  guns: { industry: 0, abilities: true, party: 0, trade: false, bonds: 0 },                          // towers only, no factory
  steady: { industry: 0.4, abilities: true, party: 1, trade: false, bonds: 0 },
  magnate: { industry: 0.5, abilities: true, party: 2, trade: true, bonds: 3 },
};
const COMBOS = ['champagne', 'moonbeam', 'orchestra', 'champagne', 'typewriter', 'fireworks', 'haberdasher', 'chandelier', 'jordan', 'eyes', 'typewriter', 'moonbeam', 'garage', 'fireworks', 'chandelier', 'jordan', 'moonbeam', 'typewriter'];

// what a two-star player has usually bought by the time they get there
export const EARNED = { westegg: [], ashes: ['tilt', 'cork'], speakeasy: ['tilt', 'cork', 'seed'], plaza: ['tilt', 'cork', 'seed', 'wick'], eastegg: ['tilt', 'cork', 'seed', 'wick', 'tubes'] };
export function play({ chapter, difficulty = 'normal', style = 'steady', seed = 1, perks = EARNED[chapter], log = false }) {
  const st = typeof style === 'string' ? STYLES[style] : style, g = new Game({ chapter, difficulty, seed, perks });
  const cover = coverage(g.map);
  const rows = [];
  let guard = 0;
  while (g.s.phase !== 'won' && g.s.phase !== 'lost' && guard++ < 40) {
    if (g.s.event) g.act({ type: 'choice', i: 0 });
    day(g, st, cover);
    const before = { cash: g.s.cash, dream: g.s.dream, n: g.s.night };
    const p = Math.min(st.party, drinksOk(g.s));
    g.act({ type: 'party', level: p });
    if (st.trade) { const f = forecast(g.s); const vam = f.filter(e => ['oldmoney', 'flapper', 'bat', 'polo', 'dowager'].includes(e.key)).reduce((a, e) => a + e.n, 0); if (vam > 15 && g.s.cash > 300) g.act({ type: 'trade', sym: 'EGG', n: -5 }); }
    g.act({ type: 'night' });
    let t = 0;
    while (g.s.phase === 'night' && t < 400 * 30) { g.step(); t++; if (t % 15 === 0) nightThink(g, st, cover); g.events.length = 0; }
    const b = g.s.books[g.s.books.length - 1] || {};
    rows.push({ night: before.n, secs: Math.round(t / 30), dream: g.s.dream, cash0: Math.round(before.cash), cash1: Math.round(g.s.cash), bounty: Math.round(b.bounty || 0), speak: Math.round(b.speakeasy || 0), sales: Math.round(b.sales || 0), tips: Math.round(b.tips || 0), towers: g.s.structs.filter(x => x.kind === 'tower').length, ind: g.s.structs.filter(x => x.kind === 'industry').length, leaks: b.leaks });
    if (st.trade) g.act({ type: 'close', sym: 'EGG' });
  }
  if (log) console.table(rows);
  return { won: g.s.phase === 'won', night: g.s.night, dream: g.s.dream, max: g.s.dreamMax, worth: Math.round(netWorth(g.s)), rows, s: g.s };
}

function drinksOk(s) { const have = stored(s, 'cocktail') + stored(s, 'shine') * 0.5; let l = 0; PARTIES.forEach((p, i) => { if (p.drinks <= have * 1.3) l = i; }); return l; }
/** cover(x,y,r): tiles of road within r, later stretches weighted slightly more. */
function coverage(map) {
  const pts = []; for (const p of map.paths) for (let d = 2; d < p.len; d += 0.5) pts.push([pathAt(p, d), 0.7 + 0.5 * d / p.len]);
  return (x, y, r) => pts.reduce((a, [q, w]) => a + (Math.hypot(q.x - x, q.y - y) <= r ? w : 0), 0);
}
function bestTile(g, key, cover, prefer) {
  const d = STRUCTS[key], row = d.lv[0]; let best = null;
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    if (!canBuild(g.s, g.map, key, x, y).ok) continue;
    const cx = x + (d.size - 1) / 2, cy = y + (d.size - 1) / 2, v = prefer(cx, cy, row, x, y);
    if (!best || v > best.v) best = { x, y, v };
  }
  return best;
}
const hqDist = (s, x, y) => { const h = s.structs[0], dx = Math.max(h.x - x, 0, x - (h.x + h.w - 1)), dy = Math.max(h.y - y, 0, y - (h.y + h.h - 1)); return Math.hypot(dx, dy); };
function linked(s, x, y, link) { if (hqDist(s, x, y) <= 5) return true; return s.structs.some(o => o.kind === 'industry' && o.comp === 0 && Math.hypot(o.cx - x, o.cy - y) <= Math.max(link || 0, statRow(o).link || STRUCTS[o.key].link)); }
const has = (s, k) => s.structs.filter(o => o.key === k).length;

function placeTower(g, key, cover) {
  const needs = !!STRUCTS[key].lv[0].ammo;
  const b = bestTile(g, key, cover, (cx, cy, row) => {
    const r = key === 'garage' ? 3 : Math.min(row.range, 6);
    const crowd = g.s.structs.filter(o => o.kind === 'tower' && Math.hypot(o.cx - cx, o.cy - cy) < 2).length;
    return cover(cx, cy, r) - crowd * 0.8 - (needs && !linked(g.s, cx, cy) ? 100 : 0) + (key === 'jordan' ? -cover(cx, cy, 1.2) * 2 : 0);
  });
  if (!b || (needs && b.v < -20)) return needs ? extend(g, cover) : false;
  return g.act({ type: 'build', key, x: b.x, y: b.y }).ok;
}
/** Push a junction toward uncovered road. */
function extend(g, cover) {
  const b = bestTile(g, 'junction', cover, (cx, cy) => (linked(g.s, cx, cy, 4.6) ? cover(cx, cy, 4) - 6 * g.s.structs.filter(o => o.key === 'junction' && Math.hypot(o.cx - cx, o.cy - cy) < 4).length : -1e3));
  return b && b.v > 0 ? g.act({ type: 'build', key: 'junction', x: b.x, y: b.y }).ok : false;
}
function placeIndustry(g, key, cover) {
  const b = bestTile(g, key, cover, (cx, cy, row, x, y) => {
    const t = g.map.tiles[y][x], pool = key === 'moondish' && t === 'pool' ? 6 : 0, waste = STRUCTS[key].on !== 'ash' && t === 'ash' ? -5 : 0;
    return (linked(g.s, cx, cy, STRUCTS[key].link) ? 0 : -60) - cover(cx, cy, 3) * 0.25 - hqDist(g.s, cx, cy) * 0.3 + pool + waste;
  });
  if (!b) return false;
  if (b.v < -50) return extend(g, cover);
  return g.act({ type: 'build', key, x: b.x, y: b.y }).ok;
}
/** What the factory lacks next. */
function wantIndustry(g) {
  const s = g.s, av = unlocked(s.chapter, s.night), n = k => has(s, k), can = k => av.includes(k);
  const L = [];
  if (n('moondish') < 2) L.push('moondish'); else if (!n('still')) L.push('still');
  else if (can('speakeasy') && !n('speakeasy')) L.push('speakeasy');
  else if (can('dredge') && n('dredge') < 2 && g.map.tiles.flat().includes('ash')) L.push('dredge');
  else if (can('foundry') && !n('foundry') && n('dredge')) L.push('foundry');
  else if (can('press') && !n('press')) L.push('press');
  else if (n('moondish') < 5) L.push('moondish');
  else if (n('still') < 2) L.push('still');
  else if (can('cellar') && n('cellar') < 1) L.push('cellar');
  else if (can('dredge') && n('dredge') < 4) L.push('dredge');
  else if (n('moondish') < 7) L.push('moondish');
  return L[0];
}
function day(g, st, cover) {
  const s0 = g.s;
  for (const k of ['moonlight', 'ash', 'shine', 'cocktail', 'silver']) {
    const keep = { moonlight: 25, ash: 20, shine: 22, cocktail: 22, silver: st.industry ? 16 : 0 }[k], over = Math.floor(stored(g.s, k) - keep);
    if (over > 4) g.act({ type: 'goods', good: k, n: over });
  }
  const av = unlocked(g.s.chapter, g.s.night).filter(k => STRUCTS[k].kind === 'tower' && (!st.only || st.only.includes(k)));
  const order = st.only ? st.only : COMBOS.filter(k => av.includes(k) && (st.industry || !STRUCTS[k].lv[0].ammo));
  if (st.bonds && g.s.night <= 3 && g.s.cash > 500) g.act({ type: 'bond', n: st.bonds });
  // keep the factory at a share of everything ever spent: heavy at first, tapering to nothing on the last nights
  const sunk = k => g.s.structs.reduce((a, o) => a + (o.kind === k ? o.spent.cash : 0), 0), late = (g.s.night - 1) / Math.max(1, g.s.nights - 1);
  const share = st.industry * (late < 0.5 ? 1.25 : late < 0.8 ? 1 : 0);
  let budgetI = Math.max(0, Math.min(g.s.cash * 0.75, share * (sunk('tower') + sunk('industry') + g.s.cash) - sunk('industry'))), stuck = 0;
  while (budgetI > 60 && stuck < 3) { const k = wantIndustry(g); if (!k) break; const c = STRUCTS[k].lv[0].cost.cash; if (c > budgetI || c > g.s.cash) break; const b4 = g.s.cash; if (!placeIndustry(g, k, cover)) stuck++; budgetI -= b4 - g.s.cash; }
  if (budgetI > 150) for (const o of g.s.structs.filter(o => o.kind === 'industry' && o.key !== 'junction' && o.lvl < 3)) { const c = nextCost(o); if (c && c.cash <= budgetI && !c.silver) { const r = g.act({ type: 'upgrade', id: o.id }); if (r.ok) budgetI -= c.cash; } }
  towers(g, order, cover, 0);
  void s0;
}
function towers(g, order, cover, keep) {
  let tries = 0;
  while (tries++ < 14) {
    const T = g.s.structs.filter(o => o.kind === 'tower'), n = T.length;
    const up = T.map(o => ({ o, c: nextCost(o, 'a') })).filter(q => q.c && q.c.cash <= g.s.cash - keep && (q.c.silver || 0) <= stored(g.s, 'silver')).sort((a, b) => b.o.dmg - a.o.dmg)[0];
    if (up && n >= 4 && n > 1.3 * T.filter(o => o.lvl > 1).length + 2) { if (!g.act({ type: 'upgrade', id: up.o.id, branch: up.o.id % 2 ? 'a' : 'b' }).ok) break; continue; }
    const k = order[n % order.length]; if (!k) break;
    if (STRUCTS[k].lv[0].cost.cash > g.s.cash - keep) { if (up && n > 6) { g.act({ type: 'upgrade', id: up.o.id, branch: 'a' }); continue; } break; }
    if (!placeTower(g, k, cover)) { order = order.filter(q => q !== k); if (!order.length) break; }
  }
}
function nightThink(g, st, cover) {
  const s = g.s;
  if (st.abilities && s.enemies.length) {
    const lead = s.enemies.filter(e => !e.hidden).map(e => ({ e, left: (e.fly ? g.map.fly : g.map.paths)[e.path].len - e.d })).sort((a, b) => a.left - b.left)[0];
    if (lead) {
      const n = s.enemies.filter(e => Math.hypot(e.x - lead.e.x, e.y - lead.e.y) < 2).length;
      if (lead.left < 12 && s.charm >= 60 && s.abil.light.cd <= 0 && (n >= 3 || lead.e.boss || lead.e.max > 400)) g.act({ type: 'ability', key: 'light', x: lead.e.x, y: lead.e.y });
      else if (lead.left < 6 && s.charm >= 30 && s.abil.smile.cd <= 0) g.act({ type: 'ability', key: 'smile', x: lead.e.x, y: lead.e.y });
      if (!s.hero.moving && s.nightT % 5 < 0.6) { const p = g.map.paths[lead.e.path]; const q = pathAt(p, p.len - 5); g.act({ type: 'hero', x: q.x + 1, y: q.y + 1 }); }
    }
  }
  for (const k of GOOD_KEYS) { const c = capacity(s, k), h = stored(s, k); if (st.industry && h > c * 0.85 && k !== 'silver') g.act({ type: 'goods', good: k, n: Math.floor(c * 0.25) }); }
  if (s.cash > 260) { const av = unlocked(s.chapter, s.night).filter(k => STRUCTS[k].kind === 'tower' && (!st.only || st.only.includes(k))); towers(g, st.only || COMBOS.filter(k => av.includes(k) && (st.industry || !STRUCTS[k].lv[0].ammo)), cover, 0); }
}

/** Advance a live game to the eve of night n by playing it. For screenshots and tests. */
export function setup(g, style, n) {
  const st = STYLES[style], cover = coverage(g.map);
  while (g.s.night < n && g.s.phase === 'day') { if (g.s.event) g.act({ type: 'choice', i: 0 }); g.s.dream = g.s.dreamMax; day(g, st, cover); g.act({ type: 'night' }); let t = 0; while (g.s.phase === 'night' && t < 12000) { g.step(); if (++t % 15 === 0) nightThink(g, st, cover); g.s.dream = g.s.dreamMax; g.events.length = 0; } }
  if (g.s.event) g.act({ type: 'choice', i: 0 });
  day(g, st, cover); g.events.length = 0;
}

if (typeof process !== 'undefined' && process.argv[1] && process.argv[1].endsWith('bot.js')) {
  const [ch = 'all', diff = 'normal', style = 'all', seeds = '3'] = process.argv.slice(2);
  for (const c of ch === 'all' ? CHAPTER_KEYS : [ch]) for (const y of style === 'all' ? Object.keys(STYLES) : [style]) {
    const rs = []; for (let i = 1; i <= +seeds; i++) rs.push(play({ chapter: c, difficulty: diff, style: y, seed: i * 101, log: +seeds === 1 }));
    console.log(c.padEnd(10), diff, y.padEnd(8), rs.map(r => `${r.won ? 'WON ' : 'lost'} n${r.night}/${CHAPTERS[c].nights.length} dream ${Math.round(r.dream)}/${r.max} worth ${r.worth}`).join(' | '));
  }
}
