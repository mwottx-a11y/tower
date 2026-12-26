// Gatsby's place. "A factual imitation of some Hôtel de Ville in Normandy, with a tower on one side, spanking new
// under a thin beard of raw ivy, and a marble swimming pool." Footprint 4 x 5, front door to the east, pool to the south.
import { SetBuilder, C, THREE, PI, seeded, crowd, beamMesh } from './set.js';
import { PROPS } from './small.js';
import { SLATE, mansard, turret, stack, balustrade, steps, ivy, string, windows, column, pediment, partyLit, warm } from './masonry.js';

export function mansion(door) {
  const b = new SetBuilder(), r = seeded(1922), IV = 0xe0b28c, HI = 0xffeac8, P = (k, x, y, z, ry, s, o) => b.at(x, y, z, ry, s, () => PROPS[k](b, r, o || {}));
  const zd = door.z, F = 0.26;   // z of the front door; height of the house floor

  // ── the ground it stands on ──
  b.block('paint', 3.96, 0.1, 4.96, 0x8f7f96, { lidColor: 0xa08ea6 });
  b.block('paint', 3.0, F - 0.1, 3.95, 0x9b8a9e, { x: -0.42, y: 0.1, z: -0.48, lidColor: 0xc9b3ae, top: C.stone });
  // checked marble along the south terrace
  for (let i = 0; i < 15; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) b.mat('lacquer', 0.18, 0.17, 0x5d4d74, { x: -1.72 + i * 0.187, y: F + 0.004, z: 0.93 + j * 0.18 });

  // ── main block ──
  const mx = -0.38, mz = -0.38, mw = 2.44, md = 1.96, mh = 1.42;
  b.block('paint', mw, mh, md, IV, { x: mx, y: F, z: mz, top: HI });
  b.block('paint', mw + 0.05, 0.1, md + 0.05, C.stone, { x: mx, y: F, z: mz }); b.block('metal', mw + 0.035, 0.022, md + 0.035, C.brass, { x: mx, y: F + 0.72, z: mz });
  b.faces(mw, md, (w, i) => {
    if (i === 0) for (const s of [-1, 1]) b.at(s * 0.79, 0, 0, () => { windows(b, r, 0.66, { y0: 0.1, rows: 1, cols: 2, ww: 0.17, wh: 0.4, arch: true, bars: true, lit: () => 'glow' }); windows(b, r, 0.66, { y0: 0.86, rows: 1, cols: 2, ww: 0.15, wh: 0.34, sill: true, bars: true }); });
    if (i === 1) b.at(0.58, 0, 0, () => { windows(b, r, 0.66, { y0: 0.14, rows: 1, cols: 2, ww: 0.16, wh: 0.36, arch: true, bars: true }); windows(b, r, 0.66, { y0: 0.86, rows: 1, cols: 2, ww: 0.15, wh: 0.34, sill: true }); });
    if (i === 3) b.at(0.25, 0, 0, () => windows(b, r, 1.35, { y0: 0.14, rows: 2, dy: 0.72, cols: 4, ww: 0.14, wh: 0.34, sill: true }));
  }, { x: mx, y: F, z: mz });
  const roof = mansard(b, mw, md, 0.6, r, { x: mx, y: F + mh, z: mz, dorm: { e: 0, w: 3 }, inset: 0.3 });
  b.frus('paint', mw - 0.7, md - 0.7, 1.0, 0.3, 0.16, 0x3f67ab, { x: mx, y: roof + 0.02, z: mz, top: 0x86a8e4 });
  b.at(mx, F + mh + 0.07, mz + md / 2, () => { for (const x of [-0.95, -0.62, 0.62, 0.95]) b.at(x, 0, 0, () => dorm(b, r)); });
  b.at(mx + mw / 2, F + mh + 0.07, mz, PI / 2, () => { for (const x of [0.42, 0.75]) b.at(x, 0, 0, () => dorm(b, r)); });
  for (const [x, z] of [[-1.25, -0.02], [0.42, -1.05], [-0.38, -1.08]]) stack(b, x, F + mh + 0.4, z, 0.62);

  // ── south pavilion, over the terrace ──
  const sz = mz + md / 2 + 0.12;
  b.block('paint', 0.86, 1.62, 0.36, IV, { x: mx, y: F, z: sz, top: 0xfff0cf });
  b.at(mx, F, sz + 0.18, () => {
    for (const x of [-0.26, 0, 0.26]) b.win(0.17, 0.46, x, 0.33, { arch: true, bars: true, boost: 1.45, frame: C.gold });
    for (const x of [-0.26, 0, 0.26]) b.win(0.15, 0.36, x, 1.08, { lit: x ? 'glow1' : 'glow', color: C.gold, bars: true });
    for (const x of [-0.4, -0.13, 0.13, 0.4]) column(b, x, 0.03, 0.02, 0.74, 0.028);
    b.block('paint', 0.98, 0.05, 0.24, C.ivory, { y: 0.76, z: 0.1 }); balustrade(b, 0.92, { y: 0.81, z: 0.19, h: 0.09 });
    b.block('metal', 0.9, 0.02, 0.012, C.brass, { y: 1.38, z: 0.006 });
  });
  roofPavilion(b, mx, F + 1.62, sz - 0.12, 0.86, 0.6, 0.72);
  b.at(mx, F + 1.69, sz + 0.18, () => { b.cyl('paint', 0.13, 0.13, 0.05, C.ivory, { y: 0.3, z: -0.05, rx: PI / 2 - 0.32, seg: 16 }); b.cyl('glow', 0.1, 0.1, 0.02, C.lamp, { y: 0.31, z: -0.022, rx: PI / 2 - 0.32, seg: 16, boost: 1.3 }); b.torus('metal', 0.115, 0.014, C.gold, { y: 0.312, z: -0.012, rx: -0.32, seg: 16, tseg: 5 }); for (const [w, a] of [[0.075, 0.5], [0.055, -1.2]]) b.box('paint', 0.012, w, 0.012, C.lacquer, { x: Math.sin(a) * w / 2, y: 0.316 + Math.cos(a) * w / 2, z: -0.006, rz: -a, rx: -0.32 }); });

  // ── entrance pavilion, to the east, square with the road ──
  const ex = mx + mw / 2 + 0.1;
  b.block('paint', 0.42, 1.72, 0.92, IV, { x: ex, y: F, z: zd, top: 0xfff0cf });
  b.at(ex + 0.21, F, zd, PI / 2, () => {
    b.win(0.3, 0.52, 0, 0.42, { arch: true, boost: 1.7, color: C.gold, frame: C.gold, fw: 0.035 }); b.fan('metal', 0.26, 9, C.gold, C.ivory, 0.02, { y: 0.71, z: 0.02 }); b.half('glow', 0.13, C.lamp, 0, 0.71, 0.034, 1.6, 8);
    for (const s of [-1, 1]) { b.box('lacquer', 0.075, 0.5, 0.02, 0x1f6b52, { x: s * 0.19, y: 0.42, z: 0.04, ry: s * 0.9 }); b.win(0.12, 0.36, s * 0.33, 0.36, { arch: true, boost: 1.4 }); }
    for (const x of [-0.42, -0.23, 0.23, 0.42]) column(b, x, 0.14, 0.16, 0.86, 0.036);
    b.block('paint', 1.02, 0.07, 0.3, C.ivory, { y: 1.02, z: 0.09 }); pediment(b, 1.02, 0.24, 0.26, { y: 1.09, z: 0.08 });
    for (const x of [-0.28, 0, 0.28]) b.win(0.13, 0.24, x, 1.47, { color: C.gold, lit: x ? 'glow' : 'glow1', frame: null });
  });
  roofPavilion(b, ex - 0.12, F + 1.72, zd, 0.66, 0.92, 0.8);
  // cupola with a lantern room, the ballroom's hat
  b.at(ex - 0.12, F + 1.72 + 0.93, zd, () => { b.cyl('paint', 0.15, 0.17, 0.05, C.ivory, { y: 0.02, seg: 8 }); b.cyl('glow', 0.1, 0.1, 0.16, C.gold, { y: 0.12, seg: 8, boost: 1.4 }); for (let i = 0; i < 8; i++) b.cyl('paint', 0.012, 0.012, 0.18, C.ivory, { x: Math.sin(i * PI / 4) * 0.12, z: Math.cos(i * PI / 4) * 0.12, y: 0.12, seg: 4 }); b.lathe('metal', [[0.16, 0.21], [0.13, 0.28], [0.05, 0.34], [0.03, 0.42], [0.008, 0.58]], C.gold, { seg: 10 }); });
  // the grand stair
  b.at(ex + 0.21, 0.1, zd, PI / 2, () => {
    b.block('paint', 1.06, F + 0.06, 0.26, C.stone, { z: 0.13, lidColor: C.ivory }); b.at(0, 0, 0.26, () => steps(b, 0.72, F + 0.06, 0.44, 5, { flare: 0.3 }));
    b.quad('lacquer', [-0.17, 0.0, 0.705], [0.17, 0.0, 0.705], [0.15, F + 0.075, 0.25], [-0.15, F + 0.075, 0.25], C.burgundy); b.mat('lacquer', 0.3, 0.27, C.burgundy, { y: F + 0.066, z: 0.13 });
    for (const s of [-1, 1]) { b.quad('paint', ...(s > 0 ? [[0.55, 0, 0.72], [0.45, 0, 0.26], [0.45, F + 0.14, 0.26], [0.55, 0.12, 0.72]] : [[-0.45, 0, 0.26], [-0.55, 0, 0.72], [-0.55, 0.12, 0.72], [-0.45, F + 0.14, 0.26]]), C.ivory); b.at(s * 0.56, 0, 0.68, 0, 0.62, () => PROPS.urn(b, r, { color: C.coral })); b.at(s * 0.5, F + 0.06, 0.2, 0, 0.42, () => PROPS.streetlamp(b, r, { pool: 0.9 })); }
  });
  b.light(ex + 0.75, zd, 0.95, C.lamp, 0.55, { y: 0.115 });

  // floodlights at the foot of every wall worth looking at
  b.at(mx, F + 0.02, mz + md / 2, () => { for (const x of [-0.82, 0.82]) b.wash(0.8, 1.5, 0xff9a40, 0.5, { x }); }); b.at(mx, F + 0.8, sz + 0.18, () => b.wash(0.95, 0.95, 0xffa850, 0.42, { z: 0.21 })); b.at(mx, F, sz + 0.18, () => b.wash(1.0, 1.0, 0xffa040, 0.45));
  b.at(ex + 0.21, F, zd, PI / 2, () => { b.wash(1.1, 1.5, 0xffa850, 0.5, { z: 0.05 }); b.wash(1.0, 0.7, 0xffb868, 0.4, { y: 1.05, z: 0.23 }); }); b.at(mx + mw / 2, F, mz - 0.62, PI / 2, () => b.wash(0.75, 1.4, 0xff9a40, 0.45)); b.at(0.87, F, -1.75, PI / 2, () => b.wash(0.8, 1.0, 0xff9a40, 0.4)); b.at(mx - mw / 2, F, mz, -PI / 2, () => b.wash(1.8, 1.4, 0xff9a40, 0.4));
  for (const [x, a] of [[mx + mw / 2 - 0.02, 0.35], [mx - mw / 2 + 0.02, -0.35]]) b.at(x + Math.sin(a) * 0.27, F, mz + md / 2 - 0.02 + Math.cos(a) * 0.27, a, () => b.wash(0.42, 1.6, 0xffa050, 0.42));

  // ── corner turrets ──
  turret(b, mx + mw / 2 - 0.02, mz + md / 2 - 0.02, 0.25, 1.5, 0.92, r, { y: F, n: 4, a0: -0.3 });
  turret(b, mx - mw / 2 + 0.02, mz + md / 2 - 0.02, 0.25, 1.5, 0.92, r, { y: F, n: 4, a0: -PI * 0.7 });

  // ── north wing, for the plumbing and the boarder ──
  b.block('paint', 1.7, 1.02, 0.86, IV, { x: 0.02, y: F, z: -1.75, top: HI }); b.block('metal', 1.72, 0.02, 0.88, C.brass, { x: 0.02, y: F + 0.55, z: -1.75 });
  b.faces(1.7, 0.86, (w, i) => windows(b, r, w, { y0: 0.12, rows: 2, dy: 0.5, cols: i % 2 ? 2 : 5, ww: 0.12, wh: 0.28, sill: true }), { x: 0.02, y: F, z: -1.75, only: [1, 2] });
  mansard(b, 1.7, 0.86, 0.42, r, { x: 0.02, y: F + 1.02, z: -1.75, dorm: { n: 3, e: 1 }, inset: 0.22 });

  // ── the tower ──
  const tx = -1.36, tz = -1.68; let ty = F;
  const tier = (w, h, n, wh) => {
    b.block('paint', w, h, w, ty === F ? 0xcf9f80 : IV, { x: tx, y: ty, z: tz, top: 0xfff0cf });
    b.faces(w, w, fw => { for (let k = 0; k <= n; k++) { const x = (k / n - 0.5) * (fw - 0.05); b.block('paint', 0.045, h + 0.05, 0.04, 0xfffaf0, { x, z: 0.012 }); if (k < n) { const cx = x + (fw - 0.05) / n / 2; if (wh) b.win((fw - 0.05) / n - 0.1, wh, cx, h - wh / 2 - 0.08, { frame: null, color: k % 2 ? C.gold : C.lamp, boost: 1.35, lit: 'glow' }); } } }, { x: tx, y: ty, z: tz });
    b.block('metal', w + 0.05, 0.035, w + 0.05, C.brass, { x: tx, y: ty + h, z: tz }); ty += h + 0.035;
  };
  tier(1.0, 1.95, 3, 0); b.faces(1.0, 1.0, () => { for (let j = 0; j < 3; j++) for (const x of [-0.315, 0, 0.315]) b.win(0.12, 0.3, x, 0.42 + j * 0.56, { lit: j === 2 ? 'glow' : partyLit(r), color: warm(r), frame: null }); }, { x: tx, y: F, z: tz });
  tier(0.8, 0.62, 3, 0.4); tier(0.6, 0.46, 3, 0.3); tier(0.42, 0.24, 2, 0);
  for (const sx of [-1, 1]) for (const s of [-1, 1]) { b.cone('metal', 0.04, 0.2, C.gold, { x: tx + sx * 0.44, y: F + 1.95 + 0.13, z: tz + s * 0.44, seg: 4 }); b.cone('metal', 0.032, 0.16, C.gold, { x: tx + sx * 0.34, y: F + 1.95 + 0.62 + 0.15, z: tz + s * 0.34, seg: 4 }); }
  b.at(tx, ty, tz, () => { b.cyl('metal', 0.17, 0.19, 0.04, C.brass, { y: 0.02, seg: 10 }); b.cyl('glow', 0.085, 0.085, 0.2, 0xfff0c0, { y: 0.14, seg: 10, boost: 2.6 }); for (let i = 0; i < 6; i++) b.cyl('metal', 0.01, 0.01, 0.22, C.brass, { x: Math.sin(i * PI / 3) * 0.13, z: Math.cos(i * PI / 3) * 0.13, y: 0.14, seg: 4 }); b.lathe('metal', [[0.18, 0.25], [0.15, 0.3], [0.06, 0.37], [0.035, 0.46], [0.006, 0.8]], C.gold, { seg: 10 }); });
  const beaconY = ty + 0.14;
  { let y = F; for (const [w, h] of [[1.0, 1.95], [0.8, 0.62], [0.6, 0.46]]) { b.faces(w, w, fw => b.wash(fw, h * 1.05, y === F ? 0xff9a48 : 0xffb060, 0.5, { z: 0.045 }), { x: tx, y: y + 0.02, z: tz }); y += h + 0.035; } }
  b.at(tx, F, tz + 0.5, () => ivy(b, r, 0.95, 1.9, 120)); b.at(tx - 0.5, F, tz, -PI / 2, () => ivy(b, r, 0.95, 1.7, 60)); b.at(mx - 0.88, F, mz + md / 2, () => ivy(b, r, 0.45, 0.8, 26)); b.at(mx + 0.95, F, mz + md / 2, () => ivy(b, r, 0.4, 0.9, 26)); b.at(mx - mw / 2, F, mz, -PI / 2, () => ivy(b, r, 1.8, 1.1, 70)); b.at(mx + mw / 2, F, mz - 0.62, PI / 2, () => ivy(b, r, 0.7, 1.1, 34)); b.at(0.87, F, -1.75, PI / 2, () => ivy(b, r, 0.8, 0.9, 34));

  // ── south terrace: rail and steps to the pool court ──
  const tzE = 1.5; for (const [x, L] of [[-1.35, 0.98], [0.62, 0.86]]) balustrade(b, L, { x, y: F, z: tzE - 0.04, h: 0.1 });
  b.at(-0.36, 0.1, tzE - 0.005, () => steps(b, 0.86, F - 0.1, 0.17, 2, { flare: 0.1 }));

  // ── the marble swimming pool ──
  const px = -0.78, pz = 2.02, pw = 1.9, pd = 0.62;
  const ring = (w, d, y, ch, c, o = {}) => { b.block(ch, w - d, o.h || 0.04, d, c, { x: px, y, z: pz, boost: o.boost }); for (const s of [-1, 1]) b.cyl(ch, d / 2, d / 2, o.h || 0.04, c, { x: px + s * (w - d) / 2, y: y + (o.h || 0.04) / 2, z: pz, seg: 18, boost: o.boost }); };
  ring(pw + 0.24, pd + 0.24, 0.08, 'paint', 0xfffaf2, { h: 0.055 }); ring(pw + 0.05, pd + 0.05, 0.1, 'metal', C.brass, { h: 0.043 }); ring(pw, pd, 0.12, 'glow', 0x1fa6c8, { h: 0.03, boost: 0.62 });
  for (let i = 0; i < 26; i++) { const w = 0.1 + r() * 0.2; b.mat('glow', w, 0.012, 0x8ff6ff, { x: px + (r() - 0.5) * (pw - 0.5), y: 0.1535, z: pz + (r() - 0.5) * (pd - 0.1), boost: 0.75 }); }   // caustics
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.bulb(px + (i / 5 - 0.5) * (pw - pd), 0.152, pz + s * (pd / 2 - 0.02), 0.014, 0xdffcff, 1.8);
  b.light(px, pz, 1.4, 0x49d8ff, 0.42, { y: 0.112, rz: 0.75 });
  // the pneumatic mattress, unoccupied
  b.at(px + 0.36, 0.165, pz + 0.05, 0.5, () => { for (let i = 0; i < 5; i++) b.cyl('paint', 0.022, 0.022, 0.4, i % 2 ? C.ivory : C.coral, { z: (i - 2) * 0.04, rz: PI / 2, seg: 6 }); b.cyl('paint', 0.026, 0.026, 0.19, C.coral, { x: -0.19, y: 0.02, rx: PI / 2, seg: 6 }); });
  b.at(px - pw / 2 - 0.02, 0.13, pz, () => { b.block('paint', 0.12, 0.09, 0.14, C.ivory); b.box('paint', 0.36, 0.014, 0.1, C.coral, { x: 0.13, y: 0.1 }); });
  for (const [x, z, ry] of [[-1.66, 1.6, 0.5], [0.02, 1.62, -0.4]]) P('parasol', x, 0.1, z, ry, 0.8);

  // ── the garden corner: a dance floor, champagne, clipped privet ──
  b.at(1.32, 0.1, 1.62, () => {
    b.block('metal', 1.08, 0.022, 1.08, C.brass); b.block('lacquer', 1.02, 0.03, 1.02, 0xf4e6d2);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) b.mat('lacquer', 0.17, 0.17, 0x1c2850, { x: (i - 2.5) * 0.17, y: 0.034, z: (j - 2.5) * 0.17 });
    b.cyl('metal', 0.16, 0.16, 0.004, C.gold, { y: 0.036, seg: 12 }); b.light(-0.05, 0, 0.8, C.coral, 0.3, { y: 0.05 }); b.light(0.15, -0.1, 0.6, C.lavender, 0.3, { y: 0.052 });
  });
  P('table', 0.52, 0.1, 1.72, 0, 0.9); P('table', 0.52, 0.1, 2.28, 0, 0.8);
  P('table', -1.6, F, 1.12, 0, 0.7); P('table', 0.75, F, 1.12, 0, 0.7);
  for (const [x, z] of [[1.84, 0.86], [0.98, 0.98], [1.84, 2.32], [-1.86, 2.36]]) P('topiary', x, 0.1, z, 0, 0.85, { form: x > 0 && z > 2 ? 'spiral' : 'balls' });
  for (const z of [-0.78, 0.74]) P('topiary', 1.78, 0.1, zd + z, 0, 1, { form: 'cone' });
  P('hedge', 1.86, 0.1, -1.55, PI / 2, 1, { len: 1.2, h: 0.22, w: 0.16 }); P('rosebed', 1.5, 0.1, -1.5, PI / 2, 1, { w: 1.1, d: 0.3, color: C.coral }); P('fountain', 1.42, 0.1, -2.12, 0, 0.42);
  P('car', 1.55, 0.1, -0.98, PI / 2 + 0.25, 0.72, { color: 0xf6d87a, open: true, beam: false });

  // ── lights strung wherever a light could be strung ──
  const pole = (x, z, h = 0.95) => { b.cyl('paint', 0.014, 0.02, h, C.ivory, { x, y: 0.1 + h / 2, z, seg: 5 }); b.ball('metal', 0.03, C.gold, { x, y: 0.12 + h, z, seg: 6 }); return [x, 0.1 + h, z]; };
  const A = pole(-1.9, 1.62), B = pole(-0.72, 2.42, 0.85), D = pole(0.72, 2.42, 0.85), E = pole(1.9, 2.42, 0.9), G = pole(1.9, 1.02, 0.95), S1 = [mx - 0.43, F + 1.3, sz + 0.2], S2 = [mx + 0.43, F + 1.3, sz + 0.2];
  string(b, S1, A); string(b, S1, B, { sag: 0.24 }); string(b, S2, B, { sag: 0.24 }); string(b, S2, D, { sag: 0.24 }); string(b, S2, G, { sag: 0.26 }); string(b, D, G); string(b, D, E); string(b, G, E); string(b, B, D); string(b, A, B);
  for (const [x, z, c] of [[-1.2, 1.2, C.coral], [0.2, 1.25, C.orange], [-0.4, 1.35, C.gold]]) b.light(x, z, 0.8, c, 0.32, { y: F + 0.012 });
  for (const [x, z] of [[1.0, -1.0], [1.0, 0.75], [0.9, -1.9]]) b.light(x, z, 0.75, C.orange, 0.32, { y: 0.112 });

  // ── guests ──
  const spots = [], put = (who, x, y, z, lvl, dance = 0.4, ry = r() * 6.28) => spots.push({ who, x, y, z, ry, lvl, dance }), pair = (x, y, z, lvl, d, ry = r() * 6) => { put('man', x - Math.sin(ry) * 0.045, y, z - Math.cos(ry) * 0.045, lvl, d, ry); put('lady', x + Math.sin(ry) * 0.045, y, z + Math.cos(ry) * 0.045, lvl, d, ry + PI); };
  [[1.1, 1.45, 0], [1.5, 1.8, 0], [1.6, 1.38, 1], [1.05, 1.88, 1], [1.32, 1.62, 2], [1.72, 1.62, 3], [1.35, 2.02, 3]].forEach(([x, z, l]) => pair(x, 0.135, z, l, 1));
  [[-1.3, 1.2, 0], [0.55, 1.24, 0], [-0.75, 1.3, 1], [0.15, 1.05, 1], [-1.0, 1.02, 2], [0.95, 1.22, 2], [-0.05, 1.32, 3], [-1.62, 1.33, 3]].forEach(([x, z, l]) => pair(x, F, z, l, 0.35));
  [['man', 0.66, 1.9, 0], ['lady', 0.36, 1.98, 0], ['lady', 0.4, 2.4, 1], ['man', -0.1, 2.44, 2], ['lady', -1.3, 2.42, 1], ['man', -1.68, 1.86, 2], ['lady', 0.3, 1.6, 3], ['man', -1.0, 1.62, 3]].forEach(([w, x, z, l]) => put(w, x, 0.1, z, l));
  pair(ex + 0.38, F + 0.16, zd + 0.3, 0, 0.3); put('man', ex + 0.4, F + 0.16, zd - 0.32, 1); put('lady', 1.72, 0.1, zd + 0.34, 2); put('man', 1.8, 0.1, zd - 0.42, 2); pair(1.4, 0.1, zd - 0.72, 3, 0.3);
  put('lady', mx - 0.2, F + 0.81, sz + 0.3, 0, 0.3, 0); put('man', mx + 0.12, F + 0.81, sz + 0.3, 1, 0.3, 0); put('lady', mx + 0.3, F + 0.81, sz + 0.3, 3, 0.6, 0);
  put('man', px + 0.36, 0.17, pz + 0.02, 3, 0.2, 0.4);

  const g = b.build(), ppl = crowd(spots, 3); g.add(...ppl.meshes);
  const beam = beamMesh([0, PI].map(a => ({ ang: a, len: 5.5, r0: 0.06, r: 0.75, color: 0xffe9b8, k: 0.34, tilt: 0.2 }))); beam.position.set(tx, beaconY, tz); g.add(beam);
  const lit = [1, 2, 3].map(i => g.children.find(c => c.name === 'glow' + i));
  g.userData.anim = (dt, t, s) => {
    const lv = houseLevel(s), low = s && s.dreamMax ? s.dream / s.dreamMax : 1;
    lit.forEach((m, i) => { if (m) m.visible = i < lv || (i === lv && low < 0.4 && Math.sin(t * 9 + i) + Math.sin(t * 23) > 1.1); });
    ppl.anim(dt, t, guestLevel(s));
    beam.rotation.y = t * (low < 0.3 ? 1.6 : 0.45); beam.visible = low > 0.3 || Math.sin(t * 11) > -0.4;
  };
  g.userData.beacon = [tx, beaconY, tz];
  return g;
}
/** 0..3: how much of the house is lit. The title screen (no state) gets the full Spectacle; a fading Dream puts lamps out. */
export function houseLevel(s) {
  if (!s) return 3;
  const low = s.dreamMax ? s.dream / s.dreamMax : 1;
  return Math.max(0, Math.min(3, 1 + (s.party || 0) - (low < 0.6 ? 1 : 0) - (low < 0.3 ? 2 : 0)));
}
/** Which guests are here. A quiet evening leaves only those who never went home; when the Dream is nearly gone even they thin out. */
export function guestLevel(s) {
  if (!s) return 3;
  return s.dreamMax && s.dream / s.dreamMax < 0.3 ? 0 : Math.max(0, Math.min(3, s.party || 0));
}
function dorm(b, r) {
  const h = 0.3, w = 0.19; b.block('paint', w + 0.05, h, 0.26, C.ivory, { y: 0.05, z: -0.17 });
  b.at(0, h + 0.05, -0.14, () => { b.extrude('paint', [[-w * 0.74, 0], [w * 0.74, 0], [0, 0.13]], 0.29, SLATE, { top: 0x7ea2e0 }); b.ball('metal', 0.018, C.gold, { y: 0.14, z: 0.14, seg: 5 }); });
  b.win(w * 0.62, h * 0.66, 0, 0.2, { lit: partyLit(r), color: warm(r), frame: null, z: -0.038 });
}
/** Steep pavilion roof with a gold-railed walk on top. */
function roofPavilion(b, x, y, z, w, d, h) {
  b.cornice('paint', w, d, C.ivory, { x, y, z, out: 0.05, h: 0.07 });
  b.frus('paint', w + 0.03, d + 0.03, w * 0.74, d * 0.74, h * 0.45, SLATE, { x, y: y + 0.07, z, top: 0x3f67ab }); b.frus('paint', w * 0.74, d * 0.74, w * 0.56, d * 0.56, h * 0.55, 0x3f67ab, { x, y: y + 0.07 + h * 0.45, z, top: 0x7ea2e0 });
  b.block('metal', w * 0.6, 0.03, d * 0.6, C.gold, { x, y: y + 0.07 + h, z }); b.mat('paint', w * 0.52, d * 0.52, SLATE, { x, y: y + 0.104 + h, z });
  for (const sx of [-1, 1]) for (const s of [-1, 1]) b.cone('metal', 0.02, 0.13, C.gold, { x: x + sx * w * 0.28, y: y + h + 0.16, z: z + s * d * 0.28, seg: 4 });
  return y + h + 0.1;
}
