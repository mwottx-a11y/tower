// Turns a chapter's ascii + waypoints into a tile grid and measured paths. Static: never stored in the state.
import { CHAPTERS, MAP_W, MAP_H } from '../data/chapters.js';

const cache = {};
/**
 * getMap(chapterKey) -> {
 *   key, w, h, hq, theme, rules,
 *   tiles[y][x]: 'lawn'|'path'|'water'|'tree'|'block'|'ash'|'pool'|'hq',
 *   under[y][x]: what the ascii said beneath a path or HQ tile (e.g. 'water' where the road leaves the bay),
 *   paths: [{ pts:[[x,y]..], seg:[{x,y,dx,dy,len,at}], len }],
 *   fly:   [{x0,y0,x1,y1,len}]  straight line per path, for things with wings
 * }
 */
export function getMap(key) {
  if (cache[key]) return cache[key];
  const c = CHAPTERS[key];
  const names = { '.': 'lawn', '~': 'water', T: 'tree', b: 'block', a: 'ash', m: 'pool' };
  const tiles = [], under = [];
  for (let y = 0; y < MAP_H; y++) {
    tiles.push([]); under.push([]);
    const row = (c.map[y] || '').padEnd(MAP_W, '.').slice(0, MAP_W);
    for (let x = 0; x < MAP_W; x++) { const t = names[row[x]] || 'lawn'; tiles[y].push(t); under[y].push(t); }
  }
  const hq = c.hq;
  for (let y = hq.y; y < hq.y + hq.h; y++) for (let x = hq.x; x < hq.x + hq.w; x++) tiles[y][x] = 'hq';
  const paths = c.paths.map(pts => {
    const seg = []; let at = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      const len = Math.abs(x1 - x0) + Math.abs(y1 - y0), dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
      if (dx && dy) throw new Error('diagonal path in ' + key);
      seg.push({ x: x0, y: y0, dx, dy, len, at }); at += len;
      for (let k = 0; k <= len; k++) { const x = x0 + dx * k, y = y0 + dy * k; if (tiles[y][x] !== 'hq') tiles[y][x] = 'path'; }
    }
    return { pts, seg, len: at };
  });
  const fly = paths.map(p => {
    const [x0, y0] = p.pts[0], [x1, y1] = p.pts[p.pts.length - 1];
    return { x0, y0, x1, y1, len: Math.hypot(x1 - x0, y1 - y0) };
  });
  return (cache[key] = { key, w: MAP_W, h: MAP_H, hq, theme: c.theme, rules: c.rules || {}, tiles, under, paths, fly });
}

/** Position and heading at distance d along a path. {x,y,dx,dy} */
export function pathAt(path, d) {
  if (d <= 0) { const s = path.seg[0]; return { x: s.x + s.dx * d, y: s.y + s.dy * d, dx: s.dx, dy: s.dy }; }
  for (const s of path.seg) if (d <= s.at + s.len) return { x: s.x + s.dx * (d - s.at), y: s.y + s.dy * (d - s.at), dx: s.dx, dy: s.dy };
  const p = path.pts[path.pts.length - 1], s = path.seg[path.seg.length - 1];
  return { x: p[0], y: p[1], dx: s.dx, dy: s.dy };
}
/** Distance along the path of the point nearest (x,y), and how far away it is. {d, dist} */
export function nearestOnPath(path, x, y) {
  let best = { d: 0, dist: 1e9 };
  for (const s of path.seg) {
    const k = Math.max(0, Math.min(s.len, (x - s.x) * s.dx + (y - s.y) * s.dy));
    const dist = Math.hypot(s.x + s.dx * k - x, s.y + s.dy * k - y);
    if (dist < best.dist) best = { d: s.at + k, dist };
  }
  return best;
}
/** Parse a night string into a sorted spawn list [{t, key, path}]. */
export function parseNight(str) {
  const out = [];
  for (const g of str.split(';')) {
    const f = g.trim().split(/\s+/); if (!f[0]) continue;
    const at = +(f.find(z => z[0] === '@') || '@0').slice(1), path = +(f.find(z => /^p\d/.test(z)) || 'p0').slice(1);
    for (let i = 0; i < +f[1]; i++) out.push({ t: at + i * +f[2], key: f[0], path });
  }
  return out.sort((a, b) => a.t - b.t);
}
