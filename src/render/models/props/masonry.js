// Architectural parts shared by the houses: roofs, dormers, turrets, balustrades, stairs, ivy, strings of lamps, facades of windows.
import { C, THREE, PI } from './set.js';

export const SLATE = 0x2c4f8c, SLATE_HI = 0x6d93d6;

/** Which channel lights a window: a mix of always-on and party-dependent. */
export const partyLit = r => { const k = r(); return k < 0.5 ? 'glow' : k < 0.7 ? 'glow1' : k < 0.87 ? 'glow2' : 'glow3'; };
export const warm = r => { const k = r(); return k < 0.55 ? 0xffa53a : k < 0.85 ? 0xffb84a : 0xff8a30; };

/** Concave two-stage mansard on a w*d block, standing on y. Lit dormers per side: {s,e,n,w}. */
export function mansard(b, w, d, h, r, { x = 0, y = 0, z = 0, c = SLATE, hi = SLATE_HI, crest = true, dorm = {}, inset = 0.2, lit = partyLit, trim = C.ivory } = {}) {
  const mid = new THREE.Color(c).lerp(new THREE.Color(hi), 0.45).getHex();
  b.cornice('paint', w, d, trim, { x, y, z, out: 0.05, h: 0.07 }); y += 0.07;
  const w1 = w - inset * 1.35, d1 = d - inset * 1.35, w2 = w - inset * 2.1, d2 = d - inset * 2.1;
  b.frus('paint', w + 0.04, d + 0.04, w1, d1, h * 0.55, c, { x, y, z, top: mid }); b.frus('paint', w1, d1, w2, d2, h * 0.45, mid, { x, y: y + h * 0.55, z, top: hi });
  b.block('metal', w2 + 0.03, 0.025, d2 + 0.03, C.brass, { x, y: y + h, z }); b.mat('paint', w2 - 0.05, d2 - 0.05, mid, { x, y: y + h + 0.029, z });
  if (crest) {
    const nx = Math.max(1, Math.round(w2 / 0.13)), nz = Math.max(1, Math.round(d2 / 0.13));
    for (const s of [-1, 1]) { for (let i = 0; i <= nx; i++) b.cone('metal', 0.016, 0.075, C.gold, { x: x + (i / nx - 0.5) * w2, y: y + h + 0.05, z: z + s * d2 / 2, seg: 4 }); for (let i = 1; i < nz; i++) b.cone('metal', 0.016, 0.075, C.gold, { x: x + s * w2 / 2, y: y + h + 0.05, z: z + (i / nz - 0.5) * d2, seg: 4 }); }
  }
  b.faces(w, d, (fw, i) => {
    const n = [dorm.s, dorm.e, dorm.n, dorm.w][i] || 0;
    for (let k = 0; k < n; k++) dormer(b, (n === 1 ? 0 : (k / (n - 1) - 0.5) * (fw - 0.5)), h * 0.1, -inset * 0.25, Math.min(0.3, h * 0.52), r, lit, trim, c, hi);
  }, { x, y, z });
  return y + h;
}
/** Little gabled window standing out of a roof; the wall plane is z = 0 of the current frame. */
export function dormer(b, x, y, z, h, r, lit = partyLit, trim = C.ivory, c = SLATE, hi = SLATE_HI) {
  const w = h * 0.62;
  b.block('paint', w + 0.05, h, 0.24, trim, { x, y, z: z - 0.1 });
  b.at(x, y + h, z - 0.08, () => { b.extrude('paint', [[-w * 0.72, 0], [w * 0.72, 0], [0, h * 0.42]], 0.27, c, { top: hi }); b.ball('metal', 0.016, C.gold, { y: h * 0.45, z: 0.12, seg: 5 }); });
  b.win(w * 0.62, h * 0.66, x, y + h * 0.45, { lit: lit(r), color: warm(r), frame: null, z: z + 0.021 });
}
/** Round tower with a witch's-hat roof. */
export function turret(b, x, z, rad, h, roof, r, { y = 0, wall = C.ivory, wallTop = 0xfffaf0, lit = partyLit, c = SLATE, hi = SLATE_HI, floors = 2, n = 5, a0 = -PI / 2 } = {}) {
  b.cyl('paint', rad, rad * 1.04, h, 0xe6d5c4, { x, y: y + h / 2, z, seg: 14, top: wallTop }); b.cyl('paint', rad * 1.16, rad * 1.02, 0.07, wall, { x, y: y + h + 0.02, z, seg: 14 });
  b.lathe('paint', [[rad * 1.22, 0], [rad * 0.72, roof * 0.36], [rad * 0.3, roof * 0.74], [0.012, roof]], c, { x, y: y + h + 0.05, z, seg: 14, top: hi });
  b.ball('metal', 0.028, C.gold, { x, y: y + h + roof + 0.06, z, seg: 6 }); b.cone('metal', 0.012, 0.13, C.gold, { x, y: y + h + roof + 0.14, z, seg: 5 }); b.cyl('metal', rad * 1.05, rad * 1.05, 0.02, C.brass, { x, y: y + h * 0.52, z, seg: 14, open: true });
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) { const a = a0 + i * PI / (n - 1); b.at(x + Math.sin(a) * rad * 1.025, y, z + Math.cos(a) * rad * 1.025, a, () => b.win(rad * 0.3, h / floors * 0.5, 0, h / floors * (f + 0.54), { lit: lit(r), color: warm(r), frame: null })); }
}
export function stack(b, x, y, z, h, c = 0xe9d5c2) {
  b.block('paint', 0.13, h, 0.17, c, { x, y, z, top: C.ivory }); b.cornice('paint', 0.13, 0.17, C.ivory, { x, y: y + h - 0.03, z, out: 0.015, h: 0.04 });
  for (const s of [-1, 1]) b.cyl('paint', 0.022, 0.028, 0.07, C.copper, { x, y: y + h + 0.05, z: z + s * 0.045, seg: 6 });
}
/** Balusters and rail along x, length L, from the current frame's origin. */
export function balustrade(b, L, { x = 0, y = 0, z = 0, h = 0.11, c = C.ivory, ends = true } = {}) {
  const n = Math.max(2, Math.round(L / 0.085));
  for (let i = 0; i < n; i++) b.cyl('paint', 0.012, 0.017, h, c, { x: x + (i + 0.5) / n * L - L / 2, y: y + h / 2, z, seg: 4 });
  b.block('paint', L, 0.022, 0.05, c, { x, y: y + h, z });
  if (ends) for (const s of [-1, 1]) { b.block('paint', 0.06, h + 0.05, 0.06, c, { x: x + s * L / 2, y, z }); b.ball('paint', 0.03, c, { x: x + s * L / 2, y: y + h + 0.075, z, seg: 6 }); }
}
/** n steps descending along +z, from height H at z = 0. */
export function steps(b, w, H, run, n, { flare = 0, c = C.stone, hi = C.ivory, ch = 'paint' } = {}) {
  for (let i = 0; i < n; i++) { const k = (i + 1) / n; b.block(ch, w + flare * k, H * (1 - i / n), run / n + 0.002, c, { z: (i + 0.5) * run / n, lidColor: hi, top: hi }); }
}
/** "A thin beard of raw ivy": leaves on the plane z = 0, thick at the foot, thinning as they climb. */
export function ivy(b, r, w, h, n, { x = 0, y = 0, reach = 1 } = {}) {
  const stems = Math.max(2, Math.round(w / 0.16));
  for (let i = 0; i < n; i++) {
    const s = Math.floor(r() * stems), top = h * (0.45 + ((s * 37) % 10) / 18) * reach, k = Math.pow(r(), 1.35), py = k * top, px = ((s + 0.5) / stems - 0.5) * w + Math.sin(py * 6 + s * 2) * 0.05 + (r() - 0.5) * 0.1 * (1 - k * 0.5);
    const q = 0.03 + r() * 0.026; b.add('paint', new THREE.OctahedronGeometry(q), [0x2c7a55, 0x3c9365, 0x24664b, 0x58ad6c][Math.floor(r() * 4)], { x: x + px, y: y + py, z: 0.012, sz: 0.45, rz: r() * 3 });
  }
}
/** A drooping string of coloured bulbs between two points. */
export function string(b, p, q, { sag = 0.16, cols = [0xffc23a, 0xff6a4a, 0xffd99a, 0x9a78ff, 0xff9a3a], gap = 0.15, boost = 1.6, r = 0.026 } = {}) {
  const L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(3, Math.round(L / gap)), P = k => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k - Math.sin(k * PI) * sag, p[2] + (q[2] - p[2]) * k];
  b.pipe('paint', [0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map(P), 0.004, C.lacquer, { seg: 7, rseg: 3 });
  for (let i = 1; i < n; i++) { const [x, y, z] = P(i / n); b.bulb(x, y - 0.022, z, r, cols[i % cols.length], boost); }
}
/** Rows and columns of windows on the current wall plane, origin at the foot of the wall. */
export function windows(b, r, w, { y0 = 0.1, rows = 2, dy = 0.6, cols = 3, ww = 0.14, wh = 0.3, arch, frame = C.ivory, lit = partyLit, tone = warm, boost = 1.55, sill = false, bars = false, shutters } = {}) {
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = ((i + 0.5) / cols - 0.5) * w, y = y0 + wh / 2 + j * dy;
    b.win(ww, wh, x, y, { lit: lit(r, j, i), color: tone(r), arch: arch === true || arch === j, frame, boost, bars });
    if (sill) b.block('paint', ww + 0.05, 0.018, 0.035, frame ?? C.ivory, { x, y: y - wh / 2 - 0.03, z: 0.012 });
    if (shutters) for (const s of [-1, 1]) b.pane('paint', ww * 0.42, wh, shutters, { x: x + s * (ww * 0.75), y, z: 0.014 });
  }
}
/** Classical column. */
export function column(b, x, z, y, h, rad = 0.04, c = C.ivory) {
  b.cyl('paint', rad * 0.85, rad, h, c, { x, y: y + h / 2, z, seg: 9, top: 0xffffff }); b.block('paint', rad * 2.7, 0.03, rad * 2.7, c, { x, y, z }); b.block('paint', rad * 2.8, 0.035, rad * 2.8, c, { x, y: y + h - 0.035, z });
}
/** Triangular pediment with a little gold sunburst, facing +z, sitting on y. */
export function pediment(b, w, h, d, { x = 0, y = 0, z = 0, c = C.ivory, burst = true } = {}) {
  b.extrude('paint', [[-w / 2, 0], [w / 2, 0], [0, h]], d, c, { x, y, z, top: 0xffffff });
  if (burst) b.fan('metal', h * 0.52, 7, C.gold, C.brass, 0.012, { x, y: y + h * 0.12, z: z + d / 2 + 0.006 });
}
