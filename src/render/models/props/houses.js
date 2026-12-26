// The other four addresses: Wilson's garage, the Forty-Second Street cellar, the Plaza, and the dock with the green light.
import { SetBuilder, C, THREE, PI, seeded, crowd, beamMesh, smoke, WATER_Y } from './set.js';
import { PROPS } from './small.js';
import { houseLevel, guestLevel } from './mansion.js';
import { mansard, turret, stack, balustrade, string, windows, column } from './masonry.js';

const put = (b, r) => (k, x, y, z, ry = 0, s = 1, o = {}) => b.at(x, y, z, ry, s, () => PROPS[k](b, r, o));
const named = (g, n) => g.children.find(c => c.name === n);
/** Switch the party window channels and the guests. */
function common(g, ppl, extra) {
  const lit = [1, 2, 3].map(i => named(g, 'glow' + i));
  g.userData.anim = (dt, t, s) => { const lv = houseLevel(s); lit.forEach((m, i) => { if (m) m.visible = i < lv; }); if (ppl) ppl.anim(dt, t, guestLevel(s)); if (extra) extra(dt, t, s, lv); };
  return g;
}

// ───────────────────────── Wilson's garage: "Repairs. Cars bought and sold", 4 x 4, road from the west ─────────────────────────
export function garage(door) {
  const b = new SetBuilder(), r = seeded(1919), P = put(b, r), zd = door.z, BR = 0xc99a4e, BH = 0xe9c67c, S = 0xffa04a;
  b.block('paint', 3.96, 0.08, 3.96, 0x4d444e, { lidColor: 0x6b5f68 });
  b.mat('paint', 1.5, 1.5, 0x574b56, { x: -1.2, y: 0.084, z: zd }); for (let i = 0; i < 7; i++) b.mat('lacquer', 0.12 + r() * 0.25, 0.1 + r() * 0.2, 0x201c2a, { x: -1.7 + r() * 1.6, y: 0.087, z: zd - 0.7 + r() * 2.2 });
  // the block of yellow brick
  const gx = 0.35, gz = -0.35, gw = 2.0, gd = 1.9, gh = 1.12;
  b.block('paint', gw, gh, gd, BR, { x: gx, y: 0.08, z: gz, top: BH }); b.block('paint', gw + 0.05, 0.12, gd + 0.05, 0x7c5a4a, { x: gx, y: 0.08, z: gz });
  // stepped deco parapets west and south
  for (const [w, h] of [[1.94, 0.12], [1.35, 0.24], [0.74, 0.36]]) { b.block('paint', 0.12, h, w, BH, { x: gx - gw / 2 + 0.04, y: 0.08 + gh, z: gz, lidColor: C.ivory }); b.block('paint', w * 1.03, h, 0.12, BH, { x: gx, y: 0.08 + gh, z: gz + gd / 2 - 0.04, lidColor: C.ivory }); }
  b.block('paint', gw - 0.1, 0.05, gd - 0.1, 0x4a3f4c, { x: gx, y: 0.08 + gh, z: gz });
  // saw-tooth skylights, lit from the pit
  for (let i = 0; i < 3; i++) b.at(gx - 0.52 + i * 0.52, 0.13 + gh, gz - 0.25, () => { b.extrude('paint', [[-0.2, 0], [0.2, 0], [-0.2, 0.26]], 1.05, 0x5c5068, { top: 0x7d7090 }); b.at(0.002, 0.13, 0, () => { for (let k = 0; k < 4; k++) { const z = 0.39 - k * 0.26; b.quad('glow', [0.17, -0.1, z + 0.1], [0.17, -0.1, z - 0.1], [-0.16, 0.115, z - 0.1], [-0.16, 0.115, z + 0.1], k % 2 ? 0xffb55a : 0xff9a44, undefined, 1.25); } }); });
  // west front: the open repair bay and the office
  b.at(gx - gw / 2, 0.08, gz, -PI / 2, () => {
    b.pane('paint', 0.86, 0.8, C.black, { x: 0.15, y: 0.4, z: 0.008 }); b.pane('glow', 0.78, 0.74, 0x7a3a12, { x: 0.15, y: 0.38, z: 0.014, top: 0xffa850, boost: 1.05 });
    b.block('paint', 0.92, 0.06, 0.05, C.ivory, { x: 0.15, y: 0.78, z: 0.02 }); for (let i = 0; i < 4; i++) b.box('metal', 0.86, 0.02, 0.03, 0x7a8296, { x: 0.15, y: 0.72 - i * 0.045, z: 0.03 + i * 0.014 });
    b.win(0.22, 0.32, -0.55, 0.36, { boost: 1.4, color: 0xffc266, bars: true, frame: C.ivory }); b.win(0.18, 0.5, 0.79, 0.26, { boost: 1.1, color: 0xffb050, frame: 0x1f6b52 });
    b.sign('wilson', 1.5, { y: 1.16, z: 0.1, rx: -0.2, kind: 'signPaint' }); b.box('metal', 1.54, 0.025, 0.03, C.brass, { y: 0.925, z: 0.08 }); b.box('metal', 1.54, 0.025, 0.03, C.brass, { y: 1.4, z: 0.02 });
    for (const x of [-0.5, 0, 0.5]) { b.pipe('metal', [[x, 1.42, 0], [x, 1.52, 0.12], [x, 1.5, 0.24]], 0.01, C.brass, { seg: 4, rseg: 4 }); b.bulb(x, 1.475, 0.24, 0.034, S, 2); }
  });
  P('car', gx - gw / 2 - 0.12, 0.085, gz + 0.15, -PI / 2, 0.85, { color: 0x3d7ab8 });
  // south wall: the same promise again, larger, for the camera and the train
  b.at(gx, 0.08, gz + gd / 2, () => { b.sign('wilson', 1.36, { y: 1.13, z: 0.08, rx: -0.3, kind: 'signPaint' }); for (const x of [-0.72, -0.24, 0.24, 0.72]) b.win(0.24, 0.34, x, 0.42, { boost: 1.35, color: x < 0 ? 0xffb55a : 0xffcf80, bars: true, frame: C.ivory, lit: x === 0.72 ? 'glow1' : 'glow' }); ivySoot(b, r); b.wash(1.9, 1.1, 0xffa040, 0.4); });
  // living quarters over the shop, where Mrs. Wilson keeps the curtains drawn
  const ux = gx + 0.52, uz = gz - 0.42; b.block('paint', 0.9, 0.62, 0.94, 0xb98a5a, { x: ux, y: 0.1 + gh, z: uz, top: 0xe9c08a });
  b.gable('paint', 1.04, 1.08, 0.36, 0x7a3040, { x: ux, y: 0.72 + gh, z: uz, top: 0xa84e58, wall: 0xc99a6a }); stack(b, ux + 0.3, gh + 0.85, uz - 0.2, 0.42, 0xa86a4a);
  b.at(ux, 0.1 + gh, uz + 0.47, () => { for (const x of [-0.22, 0.22]) b.win(0.16, 0.26, x, 0.34, { color: 0xff8a8a, boost: 1.3 }); }); b.at(ux - 0.45, 0.1 + gh, uz, -PI / 2, () => b.win(0.18, 0.26, 0, 0.34, { color: 0xff8a8a, boost: 1.3 }));
  // the foundry behind, with its chimney
  b.block('paint', 0.62, 0.92, 1.0, 0x6d4a4c, { x: 1.6, y: 0.08, z: -1.2, top: 0x9a6a5c }); b.extrude('paint', [[-0.36, 0], [0.36, 0], [0, 0.24]], 1.08, 0x3c4a6a, { x: 1.6, y: 1.0, z: -1.2, top: 0x6a7ea8 });
  P('chimney', 1.52, 0.08, -1.62, 0, 1, { h: 2.5, w: 0.2 });
  b.at(1.6, 0.08, -0.7, () => { b.half('paint', 0.24, 0x3a2f3a, 0, 0.32, 0.008); b.pane('glow', 0.4, 0.32, 0xff5a1a, { y: 0.16, z: 0.012, top: 0xffb04a, boost: 1.5 }); b.half('glow', 0.2, 0xffc060, 0, 0.32, 0.012, 1.5); b.light(0, 0.35, 0.6, 0xff7a2a, 0.6, { y: 0.02 }); });
  // silver: a crucible on its gantry and the ingots stacked like bread
  b.at(1.55, 0.08, 0.02, () => { for (const x of [-0.26, 0.26]) b.box('metal', 0.035, 0.6, 0.05, 0x5a6478, { x, y: 0.3 }); b.box('metal', 0.62, 0.045, 0.06, 0x5a6478, { y: 0.6 }); b.lathe('metal', [[0.02, 0.2], [0.12, 0.22], [0.15, 0.4], [0.17, 0.42]], 0x4a4f5e, { seg: 12 }); b.cyl('glow', 0.145, 0.145, 0.02, 0xeaf4ff, { y: 0.4, seg: 12, boost: 1.6 }); b.cyl('metal', 0.008, 0.008, 0.2, C.silver, { y: 0.51, seg: 4 }); });
  for (let l = 0; l < 3; l++) for (let i = 0; i < 4 - l; i++) b.frus('metal', 0.1, 0.2, 0.075, 0.17, 0.05, C.silver, { x: 1.42 + i * 0.115 + l * 0.057, y: 0.08 + l * 0.052, z: 0.5 });
  // the forecourt: pumps under a little deco canopy
  b.at(-1.15, 0.08, 1.12, () => { b.block('paint', 1.25, 0.05, 0.5, C.stone, { lidColor: C.ivory }); for (const x of [-0.5, 0.5]) b.cyl('metal', 0.022, 0.028, 0.95, C.brass, { x, y: 0.5, seg: 7 }); b.block('lacquer', 1.42, 0.07, 0.66, 0xa8283a, { y: 0.96, lidColor: 0x8a2234 }); b.block('metal', 1.45, 0.02, 0.69, C.brass, { y: 0.97 }); b.block('lacquer', 1.0, 0.05, 0.42, 0xa8283a, { y: 1.03, lidColor: 0xb04a4a }); b.pane('glow', 1.3, 0.025, 0xffd99a, { y: 0.945, z: 0.334, boost: 1.6 }); for (const x of [-0.4, 0, 0.4]) b.light(x, 0.1, 0.55, S, 0.4, { y: 0.06 }); b.cyl('lacquer', 0.15, 0.15, 0.04, C.ivory, { y: 1.25, rx: PI / 2 - 0.3, seg: 16 }); b.sign('gas', 0.27, { y: 1.256, z: 0.026, rx: -0.3 }); });
  P('petrol', -1.42, 0.13, 1.12, 0, 1, { color: 0xc23a3a }); P('petrol', -0.88, 0.13, 1.12, 0, 1, { color: 0x21468f });
  P('tyres', -0.42, 0.08, 0.98, 0.4, 1); P('tyres', -1.75, 0.08, -1.55, 2, 1); P('barrels', 0.2, 0.08, 1.05, 0, 0.8, { n: 4 }); P('crates', 1.35, 0.08, 1.0, 0.3, 0.8);
  P('car', 0.55, 0.08, 1.55, PI / 2 - 0.2, 0.95, { wreck: true, color: 0x6a4a40 }); P('car', -0.42, 0.08, 1.62, 1.3, 0.95, { color: 0xf0cf62, open: true }); P('car', -1.35, 0.08, -1.5, 0.5, 0.9, { wreck: true, color: 0x4a5a6a });
  P('ashheap', 1.55, 0.08, 1.62, 0, 0.62); P('telegraph', -1.68, 0.08, 1.82, 0.2, 1.1);
  // sodium light on a tall post at the corner
  for (const [x, z] of [[-1.82, -0.95], [1.82, 1.0]]) { b.cyl('metal', 0.02, 0.03, 1.5, 0x4a5468, { x, y: 0.82, z, seg: 6 }); b.pipe('metal', [[x, 1.55, z], [x + (x < 0 ? 0.12 : -0.12), 1.65, z], [x + (x < 0 ? 0.28 : -0.28), 1.6, z]], 0.014, 0x4a5468, { seg: 5, rseg: 5 }); b.bulb(x + (x < 0 ? 0.28 : -0.28), 1.56, z, 0.06, S, 2.2); b.light(x + (x < 0 ? 0.28 : -0.28), z, 1.25, S, 0.6, { y: 0.095 }); }
  const spots = [{ who: 'man', x: -1.62, y: 0.09, z: zd + 0.42, ry: -1.4, lvl: 0, dance: 0.15 }, { who: 'lady', x: ux - 0.72, y: 0.14 + gh, z: uz + 0.3, ry: -0.8, lvl: 0, dance: 0.2 }, { who: 'man', x: -1.15, y: 0.13, z: 1.3, ry: 0.4, lvl: 1, dance: 0.2 }, { who: 'lady', x: -0.2, y: 0.09, z: 1.3, ry: 0.6, lvl: 1 }, { who: 'man', x: 0.05, y: 0.09, z: 1.45, ry: 3, lvl: 2 }, { who: 'lady', x: -1.7, y: 0.09, z: 0.55, ry: -1, lvl: 2 }, { who: 'man', x: 1.2, y: 0.09, z: 0.3, ry: 1, lvl: 0, dance: 0.3 }];
  const g = b.build(), ppl = crowd(spots, 5), sm = smoke({ x: 1.52, y: 2.8, z: -1.62, rise: 1.7, drift: 0.9, size: 0.2, color: 0x6a5a70 }); g.add(...ppl.meshes, sm);
  return common(g, ppl, sm.userData.anim);
}
function ivySoot(b, r) { for (let i = 0; i < 8; i++) { const w = 0.03 + r() * 0.05, h = 0.1 + r() * 0.2; b.pane('paint', w, h, 0x8d6a40, { x: (r() - 0.5) * 1.8, y: 0.95 - h / 2, z: 0.004 }); } }

// ───────────────────────── The Forty-Second Street cellar, 4 x 3, doors north and south ─────────────────────────
export function speakeasy(door, doors) {
  const b = new SetBuilder(), r = seeded(42), P = put(b, r), south = doors.find(d => d.z > 0) || door, north = doors.find(d => d.z < 0), BR = 0x7a3440, BH = 0xb4584e, TR = 0xf0d9b0;
  b.block('paint', 3.96, 0.09, 2.96, 0x4a4a68, { lidColor: 0x74708e }); for (let i = 0; i < 8; i++) b.mat('paint', 0.012, 2.9, 0x55516e, { x: -1.75 + i * 0.5, y: 0.093 }); for (const z of [1.0, -1.42]) b.mat('paint', 3.9, 0.012, 0x55516e, { y: 0.093, z });
  // ── three storeys to the south, chamfered at the corner; one storey behind, so the north door stays in view ──
  const y0 = 0.09, H = 1.62, zf = 0.86, zb = -0.42, xl = -1.78, xr = 1.78, ch = 0.42;
  const pts = [[xl, zb], [xl, zf], [xr - ch, zf], [xr, zf - ch], [xr, zb]];
  const wall = (y, h, k, c, top, ch_ = 'paint') => { const p = pts.map(([x, z]) => [x * (1 + k), 0.22 + (z - 0.22) * (1 + k * 1.6)]); for (let i = 0; i < 5; i++) { const a = p[i], q = p[(i + 1) % 5]; b.quad(ch_, [a[0], y, a[1]], [q[0], y, q[1]], [q[0], y + h, q[1]], [a[0], y + h, a[1]], c, top); } const lid = (i, j, l) => b.quad(ch_, [p[i][0], y + h, p[i][1]], [p[j][0], y + h, p[j][1]], [p[l][0], y + h, p[l][1]], [p[l][0], y + h, p[l][1]], top ?? c); lid(1, 2, 3); lid(1, 3, 4); lid(1, 4, 0); };
  wall(y0, H, 0, BR, BH); wall(y0, 0.58, 0.012, 0x28314f, 0x3c4a78, 'lacquer'); wall(y0 + 0.58, 0.05, 0.03, TR, TR); wall(y0 + 1.1, 0.03, 0.014, TR, TR); wall(y0 + H - 0.02, 0.07, 0.035, TR, TR); wall(y0 + H + 0.05, 0.05, 0.05, 0xd9b67c, 0xf0d9b0);
  b.block('paint', 3.4, 0.03, 1.1, 0x3e3850, { x: 0, y: y0 + H + 0.085, z: 0.2 });
  // south face: shop front (a drug store, for legal purposes) and the rooms above
  b.at(0, y0, zf, () => {
    for (const x of [-1.42, -0.86, -0.3]) b.win(0.42, 0.34, x, 0.27, { z: 0.02, color: 0xffc56a, boost: 1.35, frame: C.brass }); for (const x of [-1.42, -0.86, -0.3]) for (let i = 0; i < 4; i++) b.cyl('lacquer', 0.014, 0.02, 0.1 + r() * 0.06, [0x1f6b52, C.coral, 0x2f6fa8, C.gold][i], { x: x - 0.14 + i * 0.09, y: 0.17, z: 0.05, seg: 5 });
    b.sign('drugs', 1.0, { x: -0.86, y: 0.6, z: 0.06, rx: -0.15 });
    for (let k = 0; k < 9; k++) b.quad('paint', [-1.68 + k * 0.18, 0.44, 0.24], [-1.5 + k * 0.18, 0.44, 0.24], [-1.5 + k * 0.18, 0.55, 0.03], [-1.68 + k * 0.18, 0.55, 0.03], k % 2 ? C.coral : C.ivory);
    windows(b, r, 3.0, { y0: 0.72, rows: 2, dy: 0.48, cols: 7, ww: 0.17, wh: 0.29, frame: TR, sill: true });
  });
  b.at(xr - ch / 2, y0, zf - ch / 2, PI / 4, () => { b.win(0.24, 0.42, 0, 0.24, { z: 0.02, color: 0xffa050, frame: C.brass, boost: 1.4 }); b.fan('metal', 0.16, 7, C.gold, C.brass, 0.02, { y: 0.47, z: 0.035 }); for (const j of [0, 1]) b.win(0.24, 0.29, 0, 0.865 + j * 0.48, { frame: TR, lit: j ? 'glow1' : 'glow', boost: 1.4 }); });
  b.at(xr, y0, 0, PI / 2, () => windows(b, r, 0.8, { y0: 0.72, rows: 2, dy: 0.48, cols: 2, ww: 0.17, wh: 0.29, frame: TR, sill: true })); b.at(xl, y0, 0.22, -PI / 2, () => windows(b, r, 1.2, { y0: 0.72, rows: 2, dy: 0.48, cols: 3, ww: 0.17, wh: 0.29, frame: TR, sill: true }));
  // the stair to the cellar door
  const dx = south.x; b.at(dx, y0, zf, () => {
    b.block('lacquer', 0.86, 0.02, 0.5, 0x1a1428, { z: 0.27 }); for (let i = 0; i < 5; i++) b.mat('glow', 0.56, 0.055, 0xff9a4a, { y: 0.024 + i * 0.0006, z: 0.44 - i * 0.075, boost: 0.25 + i * 0.22 }); for (let i = 0; i < 5; i++) b.block('paint', 0.56, 0.012, 0.018, 0xb09aa8, { y: 0.02, z: 0.475 - i * 0.075 });
    b.win(0.36, 0.5, 0, 0.25, { z: 0.03, color: 0xffa04a, frame: C.brass, boost: 1.5, arch: true, fw: 0.03 }); b.box('lacquer', 0.2, 0.44, 0.03, 0x1f6b52, { x: -0.2, y: 0.24, z: 0.12, ry: -1.0 }); b.pane('glow', 0.08, 0.03, 0xffe0a0, { x: 0.02, y: 0.36, z: 0.055, boost: 2 });
    for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) b.cyl('metal', 0.008, 0.008, 0.2, C.brass, { x: s * 0.34, y: 0.1, z: 0.08 + i * 0.1, seg: 4 }); b.box('metal', 0.02, 0.02, 0.46, C.brass, { x: s * 0.34, y: 0.2, z: 0.28 }); b.bulb(s * 0.34, 0.27, 0.5, 0.04, 0xffb060, 1.9); }
    b.pipe('metal', [[-0.36, 0.72, 0.02], [-0.3, 0.78, 0.34], [0, 0.8, 0.44], [0.3, 0.78, 0.34], [0.36, 0.72, 0.02]], 0.016, C.brass, { seg: 9, rseg: 4 }); b.quad('lacquer', [-0.36, 0.7, 0.42], [0.36, 0.7, 0.42], [0.36, 0.84, 0.02], [-0.36, 0.84, 0.02], 0x7a1f3d); for (let i = 0; i < 6; i++) b.bulb(-0.32 + i * 0.128, 0.68, 0.43, 0.017, C.gold, 1.8);
    b.light(0, 0.45, 0.75, 0xff9a4a, 0.6, { y: 0.012 });
  });
  b.at(0, y0 + 0.62, zf, () => { for (const x of [-1.2, -0.2, 0.8]) b.wash(1.1, 0.95, 0xff8a48, 0.4, { x }); });
  // fire escape down the south face
  b.at(1.02, y0, zf + 0.09, () => { for (const y of [0.68, 1.16]) { b.block('metal', 0.5, 0.015, 0.17, 0x39415c, { x: 0.02, y }); b.box('metal', 0.5, 0.012, 0.012, 0x39415c, { x: 0.02, y: y + 0.13, z: 0.085 }); for (let i = 0; i < 6; i++) b.box('metal', 0.01, 0.13, 0.01, 0x39415c, { x: -0.23 + i * 0.1, y: y + 0.065, z: 0.085 }); } b.box('metal', 0.05, 0.62, 0.012, 0x4a5478, { x: 0.0, y: 0.93, z: 0.05, rz: 0.7 }); b.box('metal', 0.05, 0.4, 0.012, 0x4a5478, { x: 0.16, y: 0.5, z: 0.06 }); });
  // rear block: kitchen, skylight, alley door for the north road
  b.block('paint', 3.3, 0.72, 0.86, 0x66304a, { x: 0, y: y0, z: -0.84, top: 0x95505a, lidColor: 0x443c58 }); b.cornice('paint', 3.3, 0.86, TR, { x: 0, y: y0 + 0.7, z: -0.84, out: 0.03, h: 0.06 }); b.block('paint', 3.2, 0.02, 0.76, 0x443c58, { y: y0 + 0.75, z: -0.84 });
  b.at(-0.9, y0 + 0.77, -0.84, () => { b.frus('metal', 0.9, 0.44, 0.7, 0.12, 0.17, 0x4a5a78, { lid: true }); for (const s of [0, PI]) b.at(0, 0, 0, s, () => { for (let i = 0; i < 4; i++) { const x = -0.3 + i * 0.2; b.quad('glow', [x - 0.075, 0.025, 0.207], [x + 0.075, 0.025, 0.207], [x + 0.065, 0.15, 0.09], [x - 0.065, 0.15, 0.09], 0xffb866, undefined, 1.15); } }); });
  if (north) b.at(north.x, y0, -1.27, PI, () => { b.win(0.26, 0.42, 0, 0.23, { color: 0xff8a5a, frame: C.brass, boost: 1.4 }); b.quad('lacquer', [-0.3, 0.52, 0.22], [0.3, 0.52, 0.22], [0.3, 0.62, 0.01], [-0.3, 0.62, 0.01], 0x1f6b52); b.bulb(0.24, 0.5, 0.1, 0.035, C.coral, 1.9); b.light(0, 0.1, 0.6, C.coral, 0.5, { y: 0.012 }); windows(b, r, 3, { y0: 0.2, rows: 1, cols: 2, ww: 0.3, wh: 0.22, frame: TR }); });
  P('barrels', 1.2, y0 + 0.77, -0.95, 0, 0.75); P('crates', -1.55, y0, -1.1, 0.2, 0.6); P('barrels', 1.72, y0, -0.9, 0.4, 0.7, { n: 3 });
  // ── the roof: water tower and the neon martini ──
  const ry = y0 + H + 0.115; P('watertower', -1.22, ry, -0.02, 0.2, 1.05); for (const [x, z] of [[-0.45, -0.1], [1.45, -0.05]]) stack(b, x, ry - 0.05, z, 0.26, 0x9a5448); b.block('paint', 0.34, 0.2, 0.28, 0x6a5a78, { x: -0.72, y: ry, z: 0.1, top: 0x8a7a98 });
  for (const x of [0.12, 0.62, 1.12]) { b.box('metal', 0.025, 0.95, 0.025, 0x39415c, { x, y: ry + 0.42, z: 0.22, rx: -0.24 }); b.box('metal', 0.02, 0.6, 0.02, 0x39415c, { x, y: ry + 0.25, z: -0.04, rx: 0.45 }); } for (const y of [0.12, 0.45, 0.8]) b.box('metal', 1.2, 0.02, 0.02, 0x39415c, { x: 0.62, y: ry + y, z: 0.31 - y * 0.24 });
  const spots = []; const pr = (x, y, z, l, d = 0.3) => { const a = r() * 6; spots.push({ who: 'man', x: x - 0.05, y, z, ry: a, lvl: l, dance: d }, { who: 'lady', x: x + 0.05, y, z: z + 0.02, ry: a + 2.4, lvl: l, dance: d }); };
  [[dx - 0.55, 1.22, 0], [dx + 0.62, 1.2, 0], [dx + 1.0, 1.3, 1], [-0.75, 1.26, 1], [-1.35, 1.2, 2], [dx + 0.05, 1.42, 2], [1.72, 0.75, 3], [-1.7, 1.35, 3]].forEach(([x, z, l]) => pr(x, y0, z, l)); [[-0.2, 0.5, 1], [-0.95, 0.55, 2], [0.95, 0.62, 3]].forEach(([x, z, l]) => pr(x, ry, z, l, 1));
  P('streetlamp', 1.84, y0, 1.34, 0, 0.95); P('streetlamp', -1.84, y0, 1.34, 0, 0.95); P('hydrant', 1.35, y0, 1.38); 
  string(b, [-1.7, ry + 0.45, 0.62], [0.1, ry + 0.45, 0.62], { sag: 0.12 }); for (const x of [-1.7, 0.1]) b.cyl('paint', 0.01, 0.01, 0.46, C.ivory, { x, y: ry + 0.22, z: 0.62, seg: 4 });
  const g = b.build();
  // neon that buzzes: glass, olive, bubbles, on three little frames
  const N = (fn) => { const q = new SetBuilder(); fn(q); const m = q.build({ cast: false }); m.position.set(0.62, ry + 0.52, 0.27); m.rotation.x = -0.24; g.add(m); return m; };
  const G = C.green, neonGlass = N(q => { q.neon([[-0.38, 0.42, 0], [0, 0.0, 0]], G, { r: 0.024, seg: 3, boost: 1.9 }); q.neon([[0.38, 0.42, 0], [0, 0.0, 0]], G, { r: 0.024, seg: 3, boost: 1.9 }); q.neon([[-0.38, 0.42, 0], [0.38, 0.42, 0]], G, { r: 0.024, seg: 2, boost: 1.9 }); q.neon([[0, 0, 0], [0, -0.32, 0]], G, { r: 0.024, seg: 2, boost: 1.9 }); q.neon([[-0.18, -0.33, 0], [0, -0.31, 0], [0.18, -0.33, 0]], G, { r: 0.024, seg: 4, boost: 1.9 }); q.neon([[-0.27, 0.29, 0], [0.27, 0.29, 0]], C.shine, { r: 0.015, seg: 2, boost: 1.6 }); });
  const olive = N(q => { q.add('glow', new THREE.TorusGeometry(0.06, 0.02, 5, 12), 0xff6a4a, { x: 0.02, y: 0.2, z: 0.03, boost: 1.9 }); q.neon([[-0.16, 0.06, 0.03], [0.32, 0.56, 0.03]], C.coral, { r: 0.012, seg: 2, boost: 1.8 }); });
  const fizz = N(q => { for (const [x, y] of [[-0.12, 0.5], [0.06, 0.58], [0.18, 0.5], [-0.02, 0.68], [-0.2, 0.62]]) q.bulb(x, y, 0, 0.026, C.gold, 2); });
  const ppl = crowd(spots, 9); g.add(...ppl.meshes);
  return common(g, ppl, (dt, t) => { const buzz = Math.sin(t * 47) * Math.sin(t * 2.3) > 0.93 || (t % 9.5) < 0.12; neonGlass.visible = !buzz; olive.visible = t % 1.6 > 0.25; fizz.scale.setScalar(1); fizz.position.y = ry + 0.52 + (t * 0.5 % 1) * 0.09; fizz.visible = t * 0.5 % 1 < 0.85; });
}

// ───────────────────────── The Plaza, 5 x 3, a slice of chateau with a copper hat; door to the south ─────────────────────────
export function plaza(door) {
  const b = new SetBuilder(), r = seeded(59), P = put(b, r), xd = door.x, IV = 0xe0b28c, HI = 0xffeac8, CU = 0x2c7f74, CH = 0x7fd6b8;
  b.block('paint', 4.96, 0.09, 2.96, 0x8a7a90, { lidColor: 0xb6a2ac }); const y0 = 0.09;
  for (let i = 0; i < 24; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) b.mat('lacquer', 0.19, 0.19, 0x75617f, { x: -2.3 + i * 0.2, y: y0 + 0.004, z: 0.98 + j * 0.2 });
  const cu = { c: CU, hi: CH };
  // body, wings, centre; four storeys and a very tall hat
  const body = (x, z, w, d, h, rows, cols, roof, dorm) => {
    b.block('paint', w, h, d, IV, { x, y: y0, z, top: HI }); b.block('paint', w + 0.04, 0.46, d + 0.04, 0xb89a8a, { x, y: y0, z, top: 0xe3c4a0 }); b.block('metal', w + 0.06, 0.025, d + 0.06, C.brass, { x, y: y0 + 0.46, z }); b.block('paint', w + 0.05, 0.03, d + 0.05, C.ivory, { x, y: y0 + h - 0.42, z });
    b.faces(w, d, (fw, i) => windows(b, r, fw - 0.08, { y0: 0.56, rows, dy: 0.39, cols: i % 2 ? Math.max(2, Math.round(d / 0.3)) : cols, ww: 0.13, wh: 0.25, sill: true }), { x, y: y0, z });
    b.faces(w, d, fw => { b.wash(fw, 1.5, 0xff9c48, 0.45); b.wash(fw, 0.7, 0xffb060, 0.3, { y: h - 0.5 }); }, { x, y: y0 + 0.4, z });
    return mansard(b, w, d, roof, r, { x, y: y0 + h, z, ...cu, dorm, inset: 0.24 });
  };
  body(0, -0.6, 3.5, 1.5, 2.1, 4, 11, 0.75, { s: 6, n: 6 }); body(-1.98, -0.3, 0.92, 1.95, 2.3, 4, 3, 0.95, { s: 2, w: 3 }); body(1.98, -0.3, 0.92, 1.95, 2.3, 4, 3, 0.95, { s: 2, e: 3 }); const top = body(xd, -0.2, 1.3, 1.5, 2.5, 5, 4, 1.05, { s: 3 });
  for (const x of [-1.52, 1.52]) turret(b, x, 0.36, 0.2, 2.45, 0.85, r, { y: y0, c: CU, hi: CH, floors: 5, n: 3, a0: -PI / 2 }); for (const x of [-2.26, 2.26]) turret(b, x, 0.66, 0.19, 2.4, 0.9, r, { y: y0, c: CU, hi: CH, floors: 5, n: 3 });
  for (const [x, z] of [[-1.0, -0.9], [1.0, -0.9], [-0.95, -0.35], [0.95, -0.35], [-2.0, -0.9], [2.0, -0.9]]) stack(b, x, y0 + 2.6, z, 0.75);
  // flags on the centre roof and over the door
  b.at(xd, top + 0.0, -0.2, () => { b.lathe('paint', [[0.18, 0], [0.15, 0.12], [0.06, 0.2], [0.03, 0.3]], CU, { seg: 10, top: CH }); });
  P('flagpole', xd, top + 0.25, -0.2, 0, 0.75, { color: C.gold }); P('flagpole', -1.98, y0 + 3.3, -0.3, 0, 0.55, { color: C.coral }); P('flagpole', 1.98, y0 + 3.3, -0.3, 0, 0.55, { color: C.lavender });
  // ground floor: palm-court arches, awnings
  b.at(0, y0, 0.15 + 0.02, () => { for (const x of [-1.16, -0.87, 0.87, 1.16]) b.win(0.17, 0.24, x, 0.17, { arch: true, boost: 1.6, color: 0xffc56a, frame: C.gold }); });
  for (const x of [-1.98, 1.98]) b.at(x, y0, 0.695, () => { for (const k of [-0.27, 0, 0.27]) { b.win(0.18, 0.28, k, 0.17, { boost: 1.6, color: 0xffc56a, frame: C.gold }); for (let i = 0; i < 4; i++) { const w = 0.06, X = k - 0.12 + i * w; b.quad('paint', [X, 0.29, 0.2], [X + w, 0.29, 0.2], [X + w, 0.41, 0.01], [X, 0.41, 0.01], i % 2 ? C.ivory : C.coral); } } });
  // porte-cochere
  b.at(xd, y0, 0.55, () => {
    b.block('paint', 1.1, 0.05, 0.42, C.stone, { z: 0.12, lidColor: C.ivory }); b.mat('lacquer', 0.4, 0.84, C.burgundy, { y: 0.055, z: 0.36 });
    b.win(0.38, 0.36, 0, 0.23, { boost: 1.8, color: C.gold, arch: true, frame: C.gold, fw: 0.035, z: 0.01 }); for (const x of [-0.4, 0.4]) b.win(0.2, 0.34, x, 0.23, { boost: 1.5, color: 0xffc56a, frame: C.gold, z: 0.01 });
    b.block('lacquer', 1.16, 0.07, 0.62, 0x17604f, { y: 0.56, z: 0.31, lidColor: 0x2c8f78 }); b.block('metal', 1.2, 0.022, 0.66, C.gold, { y: 0.565, z: 0.31 }); for (const x of [-0.5, 0.5]) b.cyl('metal', 0.022, 0.026, 0.55, C.gold, { x, y: 0.28, z: 0.55, seg: 7 });
    for (let i = 0; i < 11; i++) b.bulb(-0.52 + i * 0.104, 0.553, 0.63, 0.018, C.gold, 1.9); b.sign('plaza', 0.92, { y: 0.72, z: 0.6, rx: -0.35 }); b.light(0, 0.45, 0.85, C.gold, 0.6, { y: 0.012 });
  });
  for (const x of [-1.05, 1.05]) P('flagpole', x, y0, 0.62, 0.3 * x, 0.78, { color: x < 0 ? C.coral : C.gold });
  P('fountain', 1.35, y0, 1.08, 0, 0.55); P('statue', -1.35, y0 + 0.02, 1.08, 0, 0.72, { gold: true }); b.cyl('paint', 0.24, 0.27, 0.05, C.ivory, { x: -1.35, y: y0 + 0.02, z: 1.08, seg: 12 });
  for (const x of [-2.3, -0.75, 0.75, 2.3]) P('topiary', x, y0, 1.32, 0, 0.75, { form: 'balls' }); P('carriage', -1.98, y0, 1.22, PI / 2 + 0.1, 0.62); P('car', 2.0, y0, 1.18, -PI / 2, 0.7, { color: C.cream, open: true });
  for (const x of [-0.62, 0.62]) P('streetlamp', x, y0, 1.38, 0, 0.6, { twin: true });
  const spots = []; const pr = (x, z, l, y = y0) => { const a = r() * 6; spots.push({ who: 'man', x: x - 0.05, y, z, ry: a, lvl: l, dance: 0.3 }, { who: 'lady', x: x + 0.05, y, z: z + 0.02, ry: a + 2.6, lvl: l, dance: 0.3 }); };
  [[-0.35, 1.2, 0], [0.4, 1.05, 0], [-1.0, 1.25, 1], [1.8, 0.9, 1], [-1.65, 0.95, 2], [0.2, 1.38, 2], [1.05, 1.36, 3], [-2.2, 0.95, 3]].forEach(a => pr(...a));
  const g = b.build(), ppl = crowd(spots, 11); g.add(...ppl.meshes);
  const bm = beamMesh([{ ang: 0, len: 5, r0: 0.05, r: 0.55, color: 0xffe2b0, k: 0.4, tilt: 0.95 }, { ang: 2.4, len: 5, r0: 0.05, r: 0.55, color: 0xffb0a0, k: 0.34, tilt: 0.9 }]); bm.position.set(xd, top + 0.2, -0.2); g.add(bm);
  return common(g, ppl, (dt, t) => { bm.rotation.y = Math.sin(t * 0.22) * 1.6; });
}

// ───────────────────────── The green light at the end of the dock, 3 x 3; road from the east ─────────────────────────
export function dock(door) {
  const b = new SetBuilder(), r = seeded(1917), P = put(b, r), zd = door.z, G = C.green, WD = 0x8a6a58, y0 = 0.16;
  // planking on posts
  for (let i = 0; i < 16; i++) b.block('paint', 0.176, 0.06, i > 12 ? 1.5 : 2.86, i % 3 === 0 ? 0x9c7a64 : i % 3 === 1 ? WD : 0x7d5e50, { x: -1.4 + i * 0.187, y: y0 - 0.06, z: i > 12 ? zd : 0 });
  for (const x of [-1.42, -0.5, 0.45, 1.0]) for (const z of [-1.36, 1.36]) { b.cyl('paint', 0.055, 0.065, 0.85, 0x5a4038, { x, y: 0.0, z, seg: 7 }); b.cyl('paint', 0.06, 0.06, 0.05, C.ivory, { x, y: 0.42, z, seg: 7 }); b.ball('paint', 0.05, C.ivory, { x, y: 0.46, z, seg: 7 }); }
  for (const z of [-1.36, 1.36]) for (const [a, c] of [[-1.42, -0.5], [-0.5, 0.45]]) b.pipe('paint', [[a, 0.38, z], [(a + c) / 2, 0.27, z], [c, 0.38, z]], 0.014, 0xe6d3a8, { seg: 6, rseg: 4 });
  for (const s of [-1, 1]) balustrade(b, 0.5, { x: 1.15, y: y0, z: zd + s * 0.72, h: 0.14, ends: true });
  b.mat('lacquer', 1.3, 0.36, 0x1f6b52, { x: 0.8, y: y0 + 0.006, z: zd }); for (const s of [-1, 1]) b.mat('metal', 1.3, 0.02, C.gold, { x: 0.8, y: y0 + 0.008, z: zd + s * 0.16 });
  for (const s of [-1, 1]) P('streetlamp', 1.28, y0, zd + s * 0.86, 0, 0.78, { color: 0xa8ffd0 });
  // ── the pavilion: white iron, copper roof, open on all sides ──
  const px = -0.28, pz = -0.18, n = 8, R = 0.78, ph = 0.86;
  b.cyl('paint', R + 0.1, R + 0.16, 0.08, C.ivory, { x: px, y: y0 + 0.04, z: pz, seg: 8, ry: PI / 8 }); b.cyl('lacquer', R + 0.05, R + 0.05, 0.02, 0xcdb7b0, { x: px, y: y0 + 0.085, z: pz, seg: 8, ry: PI / 8 });
  for (let i = 0; i < n; i++) { const a = (i + 0.5) * PI / 4, x = px + Math.sin(a) * R, z = pz + Math.cos(a) * R; column(b, x, z, y0 + 0.08, ph, 0.038); b.bulb(x, y0 + ph - 0.02, z, 0.03, i % 2 ? 0xffd99a : G, 1.7); const a2 = i * PI / 4; if (i !== 2 && i !== 0 && i !== 6) b.at(px + Math.sin(a2) * R * 0.92, y0 + 0.08, pz + Math.cos(a2) * R * 0.92, a2, () => balustrade(b, 0.5, { h: 0.16, ends: false })); }
  const oct = (rt, rb, h, y, c, top, chn = 'paint') => b.cyl(chn, rt, rb, h, c, { x: px, y: y + h / 2, z: pz, seg: 8, ry: PI / 8, top });
  let y = y0 + 0.08 + ph; oct(R + 0.16, R + 0.08, 0.08, y, C.ivory); y += 0.08; oct(R * 0.62, R + 0.17, 0.26, y, 0x1f6a60, 0x4fb79c); y += 0.26; oct(R * 0.62, R * 0.62, 0.035, y, C.brass, undefined, 'metal'); y += 0.035;
  for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.at(px + Math.sin(a) * 0.4, y, pz + Math.cos(a) * 0.4, a, () => b.wash(0.3, 0.5, 0xffa850, 0.4)); }
  // ── the lantern tower, stepped like a small cathedral, and in it: the green light ──
  oct(0.36, 0.42, 0.34, y, 0xd9c2ac, C.ivory); for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.at(px + Math.sin(a) * 0.365, y, pz + Math.cos(a) * 0.365, a, () => b.win(0.11, 0.18, 0, 0.17, { color: 0xffc56a, frame: C.brass, boost: 1.4 })); } y += 0.34;
  oct(0.42, 0.38, 0.05, y, C.gold, undefined, 'metal'); y += 0.05; for (let i = 0; i < 8; i++) { const a = (i + 0.5) * PI / 4; b.cyl('metal', 0.009, 0.009, 0.12, C.gold, { x: px + Math.sin(a) * 0.38, y: y + 0.06, z: pz + Math.cos(a) * 0.38, seg: 4 }); } b.torus('metal', 0.38, 0.011, C.gold, { x: px, y: y + 0.12, z: pz, rx: PI / 2, seg: 8, tseg: 4, rz: 0 });
  oct(0.2, 0.26, 0.12, y, C.ivory); y += 0.12; const Ly = y + 0.24;
  b.cyl('glass', 0.23, 0.23, 0.46, 0x3dffa2, { x: px, y: Ly, z: pz, seg: 8, ry: PI / 8, open: true }); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * PI / 4; b.cyl('metal', 0.013, 0.013, 0.48, C.gold, { x: px + Math.sin(a) * 0.235, y: Ly, z: pz + Math.cos(a) * 0.235, seg: 5 }); }
  b.lathe('glow', [[0, -0.18], [0.075, -0.15], [0.125, -0.05], [0.13, 0.05], [0.08, 0.15], [0, 0.19]], 0x18ff86, { x: px, y: Ly, z: pz, seg: 12, boost: 1.9 }); for (const k of [-0.1, 0, 0.1]) b.torus('glow', 0.14 - Math.abs(k) * 0.3, 0.008, 0x9affcc, { x: px, y: Ly + k, z: pz, rx: PI / 2, seg: 12, tseg: 4, boost: 2 });
  y = Ly + 0.24; oct(0.27, 0.27, 0.035, y, C.gold, undefined, 'metal'); b.lathe('paint', [[0.28, 0], [0.2, 0.08], [0.09, 0.2], [0.03, 0.34], [0.012, 0.42]], 0x1f6a60, { x: px, y: y + 0.03, z: pz, seg: 8, top: 0x7fe0c0 }); b.ball('metal', 0.035, C.gold, { x: px, y: y + 0.48, z: pz, seg: 8 }); b.cone('metal', 0.014, 0.26, C.gold, { x: px, y: y + 0.63, z: pz, seg: 5 });
  b.light(px, pz + 0.3, 2.1, G, 0.42, { y: y0 + 0.012 }); b.light(px, pz, 4.6, G, 0.22, { y: 0.05 }); b.light(-1.9, 0.9, 1.3, G, 0.3, { y: WATER_Y + 0.03, rz: 2.2 });
  // under the pavilion: a small orchestra of furniture; five years' waiting
  P('table', px - 0.02, y0 + 0.09, pz + 0.15, 0, 0.75); for (const [x, z, ry] of [[-0.95, 1.05, 0.4], [-0.55, 1.12, -0.3]]) { b.at(x, y0, z, ry, () => { for (let i = 0; i < 4; i++) b.box('paint', 0.2, 0.012, 0.045, C.ivory, { y: 0.09, z: -0.06 + i * 0.05 }); for (let i = 0; i < 4; i++) b.box('paint', 0.045, 0.2, 0.012, C.ivory, { x: -0.075 + i * 0.05, y: 0.18, z: -0.1, rx: -0.35 }); for (const s of [-1, 1]) b.box('paint', 0.03, 0.012, 0.2, C.ivory, { x: s * 0.115, y: 0.14 }); }); }
  b.torus('paint', 0.085, 0.026, C.coral, { x: 0.52, y: y0 + 0.23, z: 1.3, rx: 0.1, seg: 12, tseg: 5 }); P('urn', 0.72, y0, -1.18, 0, 0.8, { color: C.ivory }); P('urn', 0.72, y0, 1.18, 0, 0.8, { color: C.ivory }); P('crates', -1.15, y0, -1.05, 0.3, 0.7);
  string(b, [px - 0.72, y0 + ph + 0.05, pz + 0.3], [-1.42, y0 + 0.75, 1.3], { sag: 0.1, cols: [G, 0xffd99a, 0x8ff0e0] }); string(b, [px + 0.72, y0 + ph + 0.05, pz + 0.3], [0.9, y0 + 0.75, 1.3], { sag: 0.1, cols: [G, 0xffd99a, 0x8ff0e0] }); for (const x of [-1.42, 0.9]) b.cyl('paint', 0.014, 0.018, 0.8, C.ivory, { x, y: y0 + 0.38, z: 1.3, seg: 5 });
  const spots = [{ who: 'lady', x: -1.2, y: y0, z: 0.35, ry: -1.3, lvl: 0, dance: 0.15 }]; [[0.55, 0.6, 1], [-0.1, 0.75, 1], [-0.85, 0.7, 2], [0.95, -0.6, 2], [0.35, -1.1, 3], [-1.2, -0.45, 3]].forEach(([x, z, l]) => { const a = r() * 6; spots.push({ who: 'man', x: x - 0.05, y: y0, z, ry: a, lvl: l, dance: 0.7 }, { who: 'lady', x: x + 0.05, y: y0, z, ry: a + 3, lvl: l, dance: 0.7 }); });
  const g = b.build();
  // the moored launch, riding a little
  const lb = new SetBuilder(); lb.at(0, 0, 0, () => PROPS.launch(lb, r, {})); const boat = lb.build(); boat.position.set(-1.72, WATER_Y, 0.05); g.add(boat);
  const bm = beamMesh([0, PI].map(a => ({ ang: a, len: 7, r0: 0.1, r: 0.85, color: 0x18ff86, k: 0.55, tilt: 0.05 }))); bm.position.set(px, Ly, pz); g.add(bm);
  const ppl = crowd(spots, 13); g.add(...ppl.meshes); g.userData.beacon = [px, Ly, pz];
  return common(g, ppl, (dt, t, s) => {
    boat.position.y = WATER_Y + Math.sin(t * 1.1) * 0.015; boat.rotation.set(Math.sin(t * 0.9) * 0.02, Math.sin(t * 0.3) * 0.04, Math.sin(t * 1.3) * 0.04);
    const low = s && s.dreamMax ? s.dream / s.dreamMax : 1; bm.rotation.y = t * 0.38; bm.scale.set(1, 1, 0.55 + 0.45 * low); bm.visible = low > 0.3 || Math.sin(t * 9) > -0.2;
  });
}
