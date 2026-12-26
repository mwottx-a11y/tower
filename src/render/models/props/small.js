// The prop cupboard. Each entry draws itself into a SetBuilder at the current frame, standing on y = 0, facing +z.
// (b, r, o): b SetBuilder, r seeded random, o options. Scale is the diorama's: a guest stands a quarter of a tile high.
import { C, THREE, PI, hullGeo } from './set.js';

const pick = (r, a) => a[Math.floor(r() * a.length)];
const LEAF = [0x1b5a48, 0x236b52, 0x174c40], LEAF_TOP = [0x3f9a6e, 0x4aa877, 0x35896a];

export const PROPS = {
  topiary(b, r, o) {
    const i = Math.floor(r() * 3), a = LEAF[i], c = LEAF_TOP[i], form = o.form || pick(r, ['cone', 'balls', 'spiral', 'box']);
    b.frus('paint', 0.2, 0.2, 0.26, 0.26, 0.16, C.ivory, { top: C.cream }); b.cornice('metal', 0.24, 0.24, C.brass, { y: 0.15, out: 0.012, h: 0.03 });
    b.cyl('paint', 0.02, 0.025, 0.14, C.wood, { y: 0.24, seg: 5 });
    if (form === 'cone') { b.cone('paint', 0.17, 0.5, a, { y: 0.5, seg: 9, top: c }); b.ball('paint', 0.05, c, { y: 0.77, seg: 7 }); }
    else if (form === 'balls') { b.ball('paint', 0.16, a, { y: 0.4, seg: 9, top: c }); b.ball('paint', 0.12, a, { y: 0.62, seg: 8, top: c }); b.ball('paint', 0.075, a, { y: 0.79, seg: 7, top: c }); }
    else if (form === 'box') { b.box('paint', 0.28, 0.28, 0.28, a, { y: 0.44, top: c }); b.ball('paint', 0.11, a, { y: 0.67, seg: 8, top: c }); }
    else for (let k = 0; k < 5; k++) b.cyl('paint', 0.15 - k * 0.028, 0.17 - k * 0.028, 0.1, k % 2 ? c : a, { y: 0.34 + k * 0.105, x: Math.cos(k * 2.2) * 0.018, z: Math.sin(k * 2.2) * 0.018, seg: 9 });
  },
  urn(b, r, o) {
    b.frus('paint', 0.2, 0.2, 0.17, 0.17, 0.12, C.stone, { top: C.ivory });
    b.lathe('paint', [[0.03, 0.12], [0.05, 0.14], [0.03, 0.18], [0.09, 0.24], [0.12, 0.33], [0.1, 0.35], [0.13, 0.37], [0.11, 0.37], [0, 0.35]], C.ivory, { seg: 10 });
    const f = o.color || pick(r, [C.coral, C.lavender, C.pink, C.gold]);
    b.ball('paint', 0.1, 0x236b52, { y: 0.38, seg: 7 });
    for (let i = 0; i < 7; i++) b.add('paint', new THREE.OctahedronGeometry(0.032), i % 3 ? f : C.ivory, { x: Math.cos(i * 2.4) * 0.07, y: 0.44 + r() * 0.04, z: Math.sin(i * 2.4) * 0.07 });
  },
  fountain(b, r, o) {
    const w = 0x2f9fc4;
    b.cyl('paint', 0.62, 0.68, 0.1, C.stone, { y: 0.05, seg: 16, top: C.ivory }); b.cyl('paint', 0.56, 0.56, 0.1, C.ivory, { y: 0.13, seg: 16 }); b.cyl('glow', 0.49, 0.49, 0.02, w, { y: 0.178, seg: 16, boost: 0.55 });
    b.torus('paint', 0.53, 0.035, C.ivory, { y: 0.18, rx: PI / 2, seg: 16, tseg: 5 });
    b.lathe('paint', [[0.12, 0.15], [0.07, 0.24], [0.06, 0.36], [0.12, 0.44], [0.3, 0.5], [0.31, 0.53], [0.05, 0.5]], C.ivory, { seg: 12 }); b.cyl('glow', 0.27, 0.27, 0.01, w, { y: 0.51, seg: 12, boost: 0.7 });
    b.lathe('paint', [[0.05, 0.5], [0.035, 0.66], [0.13, 0.72], [0.14, 0.74], [0.02, 0.72]], C.ivory, { seg: 10 });
    b.cone('metal', 0.05, 0.16, C.gold, { y: 0.8, seg: 6 });
    // standing jets: glassy arcs
    for (let i = 0; i < 8; i++) { const a = i * PI / 4, x = Math.cos(a), z = Math.sin(a); b.pipe('glass', [[x * 0.05, 0.76, z * 0.05], [x * 0.16, 0.9, z * 0.16], [x * 0.27, 0.74, z * 0.27], [x * 0.33, 0.52, z * 0.33]], 0.013, 0xdff6ff, { seg: 7, rseg: 4 }); b.bulb(x * 0.42, 0.2, z * 0.42, 0.018, C.shine, 1.8); }
    b.light(0, 0, 1.1, C.shine, 0.35);
  },
  streetlamp(b, r, o) {
    const c = o.color || C.lamp, h = o.h || 0.95;
    b.cyl('metal', 0.05, 0.075, 0.08, 0x31505a, { y: 0.04, seg: 8 }); b.cyl('metal', 0.018, 0.028, h, 0x31505a, { y: h / 2, seg: 6 }); b.torus('metal', 0.035, 0.01, C.brass, { y: h * 0.72, rx: PI / 2, seg: 8, tseg: 4 });
    if (o.twin) for (const s of [-1, 1]) { b.pipe('metal', [[0, h - 0.06, 0], [s * 0.09, h + 0.01, 0], [s * 0.15, h - 0.04, 0]], 0.01, 0x31505a, { seg: 4, rseg: 4 }); b.ball('glow', 0.05, c, { x: s * 0.15, y: h - 0.08, seg: 8, boost: 1.7 }); }
    else { b.cyl('metal', 0.045, 0.03, 0.03, C.brass, { y: h, seg: 8 }); b.ball('glow', 0.062, c, { y: h + 0.065, seg: 8, boost: 1.7 }); b.cone('metal', 0.05, 0.05, C.brass, { y: h + 0.145, seg: 8 }); }
    b.light(0, 0, o.pool || 0.85, c, 0.42);
  },
  // two poles and a drooping row of coloured bulbs, `len` long on x
  stringlights(b, r, o) {
    const L = o.len || 2, h = o.h || 0.75;
    if (!o.nopoles) for (const s of [-1, 1]) { b.cyl('paint', 0.014, 0.02, h, C.ivory, { x: s * L / 2, y: h / 2, seg: 5 }); b.ball('metal', 0.028, C.gold, { x: s * L / 2, y: h, seg: 6 }); }
    const n = Math.round(L / 0.15), cols = o.cols || [C.gold, C.coral, C.lamp, C.lavender, C.shine], y = k => h - 0.02 - Math.sin(k * PI) * (o.sag || 0.16), pts = [];
    for (let i = 0; i <= 8; i++) pts.push([(i / 8 - 0.5) * L, y(i / 8), 0]);
    b.pipe('paint', pts, 0.005, C.lacquer, { seg: 8, rseg: 3 });
    for (let i = 1; i < n; i++) b.bulb((i / n - 0.5) * L, y(i / n) - 0.025, 0, 0.022, cols[i % cols.length], 2);
  },
  statue(b, r, o) {
    b.frus('paint', 0.3, 0.3, 0.26, 0.26, 0.08, C.stone, { top: C.ivory }); b.block('paint', 0.2, 0.2, 0.2, C.ivory, { y: 0.08 }); b.cornice('paint', 0.2, 0.2, C.ivory, { y: 0.28, out: 0.02, h: 0.04 });
    const m = o.gold ? 'metal' : 'paint', c = o.gold ? C.gold : 0xf4eee4;
    b.lathe(m, [[0.075, 0.32], [0.06, 0.4], [0.04, 0.52], [0.055, 0.62], [0.02, 0.67]], c, { seg: 8 }); b.ball(m, 0.036, c, { y: 0.71, seg: 8 });
    b.pipe(m, [[0.05, 0.62, 0], [0.12, 0.7, 0.02], [0.1, 0.84, 0.02]], 0.014, c, { seg: 5, rseg: 5 }); b.pipe(m, [[-0.05, 0.62, 0], [-0.1, 0.55, 0.03], [-0.05, 0.5, 0.06]], 0.013, c, { seg: 5, rseg: 5 });
    if (o.gold) b.fan('metal', 0.09, 5, C.gold, C.brass, 0.01, { x: 0.1, y: 0.86, z: 0.02 }); else b.ball('glow', 0.03, C.moon, { x: 0.1, y: 0.87, z: 0.02, seg: 6, boost: 1.2 });
  },
  rowboat(b, r, o) {
    const { hull, deck } = hullGeo(0.95, 0.36, 0.17, { stern: 0.6 }), c = o.color || pick(r, [C.ivory, 0x2f6fa8, C.coral, 0x2c7a63]);
    b.add('paint', hull, c, { y: -0.06 }); b.add('paint', deck, C.wood, { y: -0.09 });
    for (const z of [-0.2, 0.08]) b.box('paint', 0.32, 0.02, 0.08, 0xa9744c, { y: 0.09, z });
    for (const s of [-1, 1]) b.cyl('paint', 0.009, 0.009, 0.7, 0xd9b184, { x: s * 0.2, y: 0.13, z: 0.05, rz: PI / 2 - s * 0.12, ry: 0.35 * s, seg: 4 });
  },
  sailboat(b, r, o) {
    const { hull, deck } = hullGeo(1.1, 0.36, 0.2, { stern: 0.5 });
    b.add('lacquer', hull, o.color || C.ivory, { y: -0.07 }); b.add('paint', deck, 0xb98357, { y: -0.08 }); b.block('paint', 0.18, 0.07, 0.3, C.ivory, { y: 0.09, z: -0.1 });
    b.cyl('paint', 0.01, 0.014, 1.25, 0xb98357, { y: 0.7, z: 0.1, seg: 5 });
    b.extrude('paint', [[0, 0.24], [0.52, 0.24], [0.03, 1.25]], 0.012, 0xf4ead2, { ry: PI / 2, z: 0.07 }); b.extrude('paint', [[0, 0.2], [-0.42, 0.24], [0, 1.12]], 0.012, 0xffffff, { ry: PI / 2, z: 0.13 });
    b.bulb(0, 1.35, 0.1, 0.028, C.lamp, 2); b.light(0, 0.1, 0.5, C.lamp, 0.2);
  },
  launch(b, r, o) {
    const { hull, deck } = hullGeo(1.5, 0.42, 0.22, { stern: 0.8 });
    b.add('paint', hull, 0x7a2a18, { y: -0.08, top: 0xb0502a }); b.add('paint', deck, 0xc98a52, { y: -0.055 });
    b.block('paint', 0.3, 0.02, 0.42, C.wood, { y: 0.115, z: -0.22 }); for (const z of [-0.36, -0.12]) { b.box('lacquer', 0.28, 0.06, 0.09, C.burgundy, { y: 0.155, z }); b.box('lacquer', 0.28, 0.09, 0.03, C.burgundy, { y: 0.19, z: z - 0.045 }); }
    b.pane('glass', 0.32, 0.12, 0xcfeaff, { y: 0.21, z: 0.03 }); b.box('metal', 0.33, 0.012, 0.012, C.brass, { y: 0.27, z: 0.03 }); b.box('metal', 0.02, 0.02, 0.6, C.brass, { y: 0.145, z: 0.42 });
    b.cyl('paint', 0.007, 0.007, 0.28, C.ivory, { y: 0.27, z: -0.68, rx: -0.25, seg: 4 }); b.box('paint', 0.005, 0.09, 0.15, C.coral, { y: 0.35, z: -0.77 });
    b.bulb(0, 0.2, 0.62, 0.022, C.lamp, 2.4); b.bulb(-0.17, 0.17, 0.35, 0.014, 0xff4a4a, 2); b.bulb(0.17, 0.17, 0.35, 0.014, C.green, 2);
  },
  buoy(b, r, o) {
    b.cyl('paint', 0.1, 0.13, 0.14, 0xc23a3a, { y: 0.02, seg: 9 }); b.cyl('paint', 0.1, 0.1, 0.03, C.ivory, { y: 0.1, seg: 9 });
    for (let i = 0; i < 3; i++) b.cyl('metal', 0.008, 0.008, 0.26, 0x8a8f9c, { x: Math.cos(i * 2.09) * 0.045, z: Math.sin(i * 2.09) * 0.045, y: 0.22, seg: 4 });
    b.bulb(0, 0.38, 0, 0.032, o.color || 0xff5a4a, 2.2); b.light(0, 0, 0.45, o.color || 0xff5a4a, 0.35);
  },
  billboard(b, r, o) {
    const w = o.w || 2.4, art = o.art || pick(r, ['soap', 'bonds', 'derby', 'coffins']), h = o.h || w * 0.3125, y = o.y || 0.55;
    for (const x of [-0.4, 0, 0.4]) { b.box('paint', 0.05, y + h * 0.9, 0.05, 0x4e3a34, { x: x * w, y: (y + h * 0.9) / 2, z: -0.07 }); b.box('paint', 0.035, y + 0.35, 0.035, 0x4e3a34, { x: x * w, y: (y + h * 0.4) / 2, z: -0.28, rx: 0.42 }); }
    b.box('paint', w + 0.1, h + 0.1, 0.05, 0x3a2f33, { y: y + h / 2, z: -0.03 }); b.box('paint', w + 0.14, 0.045, 0.16, 0x5a463e, { y: y - 0.05, z: 0.04 });
    b.sign(art, w, { y: y + h / 2, z: 0.005, h, kind: 'signPaint' });
    for (const x of [-0.33, 0, 0.33]) { b.pipe('metal', [[x * w, y - 0.04, 0.05], [x * w, y - 0.08, 0.24], [x * w, y + 0.02, 0.28]], 0.01, C.brass, { seg: 4, rseg: 4 }); b.bulb(x * w, y + 0.03, 0.27, 0.03, C.lamp, 1.8); }
  },
  ashheap(b, r, o) {
    const n = o.n || 4, S = o.s || 0.5;
    for (let i = 0; i < n; i++) { const s = S * (1 - i * 0.16) * (0.75 + r() * 0.4); b.add('paint', lump(r, s, s * (0.6 + r() * 0.35)), 0x4c4854, { x: (r() - 0.5) * S * (i ? 1.7 : 0), z: (r() - 0.5) * S * (i ? 1.2 : 0), top: 0xc4bcb8 }); }
    if (o.embers !== false) for (let i = 0; i < 3; i++) b.bulb((r() - 0.5) * S * 1.3, S * 0.2, S * (0.45 + r() * 0.35), 0.016, 0xff7a3a, 2);
  },
  chimney(b, r, o) {
    const h = o.h || 2, w = o.w || 0.2;
    b.block('paint', w * 2.6, 0.18, w * 2.6, 0x5c3a38, { top: 0x7c4a40 }); b.cyl('paint', w * 0.62, w, h, 0x4a3036, { y: 0.18 + h / 2, seg: 10, top: 0x9a5a48 });
    for (const k of [0.55, 0.8]) b.cyl('paint', w * (1 - 0.38 * k) + 0.012, w * (1 - 0.38 * k) + 0.015, 0.05, C.ivory, { y: 0.18 + h * k, seg: 10 });
    b.cyl('paint', w * 0.78, w * 0.62, 0.1, 0x6e423c, { y: 0.2 + h, seg: 10 }); b.cyl('glow', w * 0.5, w * 0.5, 0.02, 0xff7a3a, { y: 0.255 + h, seg: 10, boost: 1.6 }); b.bulb(0, h * 0.97, w * 0.72, 0.022, 0xff4a4a, 1.8);
  },
  telegraph(b, r, o) {
    b.cyl('paint', 0.022, 0.034, 1.45, 0x4a352c, { y: 0.72, seg: 6 });
    for (const [y, w] of [[1.32, 0.52], [1.16, 0.4]]) { b.box('paint', w, 0.035, 0.035, 0x5a4236, { y }); for (const s of [-1, -0.4, 0.4, 1]) b.cyl('lacquer', 0.012, 0.016, 0.045, 0x7fe0c8, { x: s * w * 0.46, y: y + 0.035, seg: 5 }); }
  },
  railcar(b, r, o) {
    const L = o.len || 2.1, c = o.color || 0x2c4a3c, eng = o.engine;
    if (eng) {
      b.cyl('lacquer', 0.19, 0.19, 1.1, 0x18202e, { y: 0.42, z: 0.35, rx: PI / 2, seg: 12 }); for (const z of [0, 0.3, 0.6]) b.torus('metal', 0.193, 0.012, C.brass, { y: 0.42, z, seg: 12, tseg: 4 });
      b.cyl('lacquer', 0.21, 0.21, 0.06, 0x2a3448, { y: 0.42, z: 0.92, rx: PI / 2, seg: 12 }); b.cyl('glow', 0.06, 0.06, 0.04, C.lamp, { y: 0.6, z: 0.95, rx: PI / 2, seg: 8, boost: 2.4 });
      b.lathe('lacquer', [[0.06, 0.58], [0.05, 0.78], [0.1, 0.88], [0.09, 0.9]], 0x18202e, { z: 0.72, seg: 9 }); b.ball('metal', 0.08, C.brass, { y: 0.6, z: 0.3, seg: 9 });
      b.block('lacquer', 0.46, 0.5, 0.44, 0x233a34, { y: 0.24, z: -0.42 }); b.block('lacquer', 0.52, 0.04, 0.52, 0x18202e, { y: 0.74, z: -0.42 }); b.block('lacquer', 0.44, 0.3, 0.5, 0x233a34, { y: 0.24, z: -0.95 }); b.block('paint', 0.36, 0.06, 0.42, C.black, { y: 0.52, z: -0.95 });
      for (const s of [-1, 1]) b.at(s * 0.23, 0, -0.42, s * PI / 2, () => b.win(0.2, 0.17, 0, 0.58, { frame: C.brass, boost: 1.5, color: 0xffa45a }));
      b.extrude('metal', [[-0.2, 0], [0.2, 0], [0, 0.16]], 0.05, C.brass, { y: 0.06, z: 0.98, rx: -0.3 }); b.block('paint', 0.4, 0.08, 2.1, C.lacquer, { y: 0.16, z: -0.1 });
      for (const z of [-0.95, -0.55, -0.1, 0.25, 0.6]) for (const s of [-1, 1]) b.cyl('metal', z > -0.2 ? 0.12 : 0.08, z > -0.2 ? 0.12 : 0.08, 0.03, 0x7c2b2b, { x: s * 0.2, y: z > -0.2 ? 0.12 : 0.08, z, rz: PI / 2, seg: 10 });
      return;
    }
    b.block('paint', 0.4, 0.08, L, C.lacquer, { y: 0.12 }); b.block('lacquer', 0.5, 0.42, L, c, { y: 0.18 }); b.block('metal', 0.51, 0.025, L + 0.01, C.brass, { y: 0.3 });
    b.frus('paint', 0.52, L + 0.04, 0.34, L - 0.1, 0.08, 0x3d3440, { y: 0.6, top: 0x5a5062 }); b.block('paint', 0.22, 0.06, L - 0.3, 0x5a5062, { y: 0.67 });
    const n = Math.round(L / 0.26);
    for (const s of [-1, 1]) b.at(s * 0.25, 0, 0, s * PI / 2, () => { for (let i = 0; i < n; i++) if (r() < 0.93) b.win(0.15, 0.16, (i - (n - 1) / 2) * 0.24, 0.45, { frame: null, boost: 1.35, color: r() < 0.8 ? 0xffce86 : 0xffa45a }); });
    for (const z of [-0.34, -0.25, 0.25, 0.34]) for (const s of [-1, 1]) b.cyl('metal', 0.075, 0.075, 0.03, 0x4a4f5e, { x: s * 0.19, y: 0.075, z: z * L * 1.15, rz: PI / 2, seg: 8 });
  },
  hedge(b, r, o) {
    const L = o.len || 1, h = o.h || 0.3, w = o.w || 0.22, k = Math.floor(r() * 3);
    b.frus('paint', L, w, L - 0.04, w - 0.04, h, LEAF[k], { top: LEAF_TOP[k] });
    if (o.crenel !== false) for (let i = 0, n = Math.max(1, Math.round(L / 0.5)); i < n; i++) b.frus('paint', 0.16, w * 0.8, 0.12, w * 0.55, 0.08, LEAF_TOP[k], { x: (i + 0.5) / n * L - L / 2, y: h });
  },
  rosebed(b, r, o) {
    const w = o.w || 0.9, d = o.d || 0.45, c = o.color || pick(r, [C.coral, C.blood, C.pink, C.lavender]);
    b.block('paint', w, 0.05, d, C.stone, { lidColor: 0x3a2a30 }); b.frus('paint', w - 0.08, d - 0.08, w - 0.16, d - 0.16, 0.09, 0x1b5a48, { y: 0.05, top: 0x2f7d5c });
    const n = Math.round(w * d * 46); for (let i = 0; i < n; i++) b.add('paint', new THREE.OctahedronGeometry(0.026 + r() * 0.014), r() < 0.85 ? c : C.ivory, { x: (r() - 0.5) * (w - 0.16), y: 0.155 + r() * 0.03, z: (r() - 0.5) * (d - 0.14), ry: r() * 3 });
  },
  // champagne tower on a clothed table
  table(b, r, o) {
    b.cyl('paint', 0.19, 0.24, 0.17, 0xe8dcc8, { y: 0.085, seg: 12, top: C.white }); b.cyl('metal', 0.195, 0.195, 0.012, C.gold, { y: 0.176, seg: 12 });
    for (let l = 0; l < 4; l++) { const n = [9, 6, 3, 1][l], rr = [0.115, 0.075, 0.036, 0][l]; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + l; b.add('glow', new THREE.ConeGeometry(0.021, 0.042, 5), l % 2 ? 0xffb03a : 0xffcf70, { x: Math.cos(a) * rr, y: 0.215 + l * 0.05, z: Math.sin(a) * rr, rx: PI, boost: 1.1 }); } b.cyl('glass', rr + 0.03, rr + 0.03, 0.006, 0xffffff, { y: 0.24 + l * 0.05, seg: 8 }); }
    b.cyl('lacquer', 0.016, 0.02, 0.08, 0x1f6b52, { x: 0.15, y: 0.21, seg: 6 }); b.light(0, 0, 0.45, C.gold, 0.35);
  },
  car(b, r, o) {
    const c = o.color || pick(r, [0x21468f, C.burgundy, C.cream, 0x1f6b52, 0x3a4566]), dead = o.wreck;
    b.block('lacquer', 0.3, 0.06, 0.78, C.lacquer, { y: 0.07 });
    b.frus('lacquer', 0.24, 0.34, 0.2, 0.32, 0.13, c, { y: 0.13, z: 0.2 }); b.block('metal', 0.2, 0.13, 0.025, C.silver, { y: 0.12, z: 0.385 });
    b.frus('lacquer', 0.32, 0.42, 0.31, 0.4, 0.12, c, { y: 0.12, z: -0.16 });
    if (o.open) { b.block('paint', 0.24, 0.02, 0.3, C.burgundy, { y: 0.235, z: -0.13 }); b.box('lacquer', 0.24, 0.09, 0.04, C.burgundy, { y: 0.27, z: -0.27, rx: -0.2 }); b.box('glass', 0.26, 0.1, 0.01, 0xcfeaff, { y: 0.29, z: 0.04, rx: -0.25 }); }
    else { b.frus('lacquer', 0.3, 0.36, 0.25, 0.28, 0.14, dead ? 0x3a3438 : 0x1a2238, { y: 0.24, z: -0.17 }); b.block('lacquer', 0.27, 0.025, 0.31, c, { y: 0.38, z: -0.17 }); }
    for (const s of [-1, 1]) {
      for (const z of [0.23, -0.25]) { if (dead && r() < 0.4) continue; b.cyl('paint', 0.085, 0.085, 0.045, C.black, { x: s * 0.17, y: 0.085, z, rz: PI / 2, seg: 10 }); b.cyl('metal', 0.045, 0.045, 0.05, C.silver, { x: s * 0.172, y: 0.085, z, rz: PI / 2, seg: 8 }); b.torus('lacquer', 0.105, 0.026, c, { x: s * 0.17, y: 0.085, z, ry: PI / 2, arc: PI, seg: 7, tseg: 4 }); }
      if (!dead) { b.ball('glow', 0.032, C.lamp, { x: s * 0.1, y: 0.2, z: 0.4, seg: 6, boost: 2 }); b.bulb(s * 0.12, 0.17, -0.385, 0.014, 0xff3a3a, 1.8); }
    }
    b.cyl('paint', 0.075, 0.075, 0.035, C.black, { y: 0.21, z: -0.4, rx: PI / 2, seg: 9 }); if (!dead && o.beam !== false) b.light(0, 0.75, 0.32, C.lamp, 0.4, { rz: 0.5 });
  },
  bench(b, r, o) {
    for (const s of [-1, 1]) b.box('metal', 0.025, 0.15, 0.13, 0x31505a, { x: s * 0.2, y: 0.075 });
    for (let i = 0; i < 3; i++) b.box('paint', 0.46, 0.014, 0.034, 0xa9744c, { y: 0.15, z: -0.045 + i * 0.045 }); for (let i = 0; i < 2; i++) b.box('paint', 0.46, 0.036, 0.012, 0xa9744c, { y: 0.21 + i * 0.05, z: -0.075, rx: -0.15 });
  },
  tombstone(b, r, o) {
    const c = pick(r, [0x9aa3b8, 0xb4b0bd, 0x8a90a6]), f = o.form || pick(r, ['slab', 'slab', 'cross', 'obelisk']), t = (r() - 0.5) * 0.22;
    b.block('paint', 0.3, 0.05, 0.16, 0x6d7388);
    if (f === 'cross') { b.box('paint', 0.06, 0.42, 0.055, c, { y: 0.25, rz: t }); b.box('paint', 0.24, 0.06, 0.055, c, { y: 0.32, rz: t }); }
    else if (f === 'obelisk') { b.frus('paint', 0.18, 0.14, 0.1, 0.08, 0.46, c, { y: 0.05, top: 0xc8c6d6 }); b.cone('paint', 0.07, 0.09, c, { y: 0.55, seg: 4, ry: PI / 4 }); }
    else { const p = [[-0.12, 0], [0.12, 0], [0.12, 0.22]]; for (let i = 0; i <= 6; i++) p.push([Math.cos(i / 6 * PI) * 0.12, 0.22 + Math.sin(i / 6 * PI) * 0.11]); b.extrude('paint', p, 0.06, c, { y: 0.03, rz: t, top: 0xc8c6d6 }); }
    b.frus('paint', 0.24, 0.4, 0.16, 0.32, 0.06, 0x35454a, { z: 0.27 });
  },
  crates(b, r, o) {
    const n = o.n || 5; const put = (x, y, z, s) => b.at(x, y, z, (r() - 0.5) * 0.4, () => { b.block('paint', s, s, s, 0x8a5a3a, { top: 0xb98357 }); for (const k of [0.12, 0.88]) b.block('paint', s + 0.012, 0.022, s + 0.012, 0x5e3c28, { y: s * k - 0.011 }); if (r() < 0.6) b.cyl('lacquer', 0.012, 0.018, 0.07, 0x1f6b52, { y: s + 0.03, seg: 5, x: s * 0.2 }); });
    [[0, 0, 0], [0.28, 0, 0.05], [-0.05, 0, 0.27], [0.12, 0.23, 0.08], [0.3, 0, -0.24]].slice(0, n).forEach(p => put(p[0], p[1], p[2], 0.21 + r() * 0.04));
  },
  barrels(b, r, o) { for (const [x, z, y] of [[0, 0, 0], [0.24, 0.05, 0], [0.1, 0.22, 0], [0.12, 0.09, 0.27]].slice(0, o.n || 4)) { b.lathe('paint', [[0.09, y], [0.115, y + 0.13], [0.09, y + 0.26], [0, y + 0.255]], 0x8a5a3a, { x, z, seg: 9 }); for (const k of [0.06, 0.2]) b.cyl('metal', 0.111, 0.111, 0.018, 0x6d7388, { x, z, y: y + k, seg: 9, open: true }); } },
  flagpole(b, r, o) {
    const h = o.h || 1.3, c = o.color || pick(r, [C.coral, C.gold, C.lavender, C.green]);
    b.cyl('paint', 0.012, 0.02, h, C.ivory, { y: h / 2, seg: 5 }); b.ball('metal', 0.03, C.gold, { y: h + 0.02, seg: 6 });
    for (let i = 0; i < 4; i++) { const x = 0.05 + i * 0.09, z0 = Math.sin(i * 1.4) * 0.03, z1 = Math.sin(i * 1.4 + 1.4) * 0.03, t = 0.24 - i * 0.03; for (const s of [0, 1]) { const q = [[x, h - t, z0], [x + 0.09, h - t + 0.02, z1], [x + 0.09, h - 0.03, z1], [x, h - 0.02, z0]]; if (s) q.reverse(); b.quad('paint', ...q, i % 2 ? c : C.ivory); } }
  },
  parasol(b, r, o) {
    const c = o.color || pick(r, [C.coral, C.lavender, 0x7fe0d0]);
    b.cyl('paint', 0.01, 0.01, 0.42, C.ivory, { y: 0.21, seg: 4 }); for (let i = 0; i < 8; i++) { const a = i * PI / 4, d = a + PI / 4; b.quad('paint', [Math.sin(a) * 0.26, 0.34, Math.cos(a) * 0.26], [Math.sin(d) * 0.26, 0.34, Math.cos(d) * 0.26], [0, 0.46, 0], [0, 0.46, 0], i % 2 ? c : C.ivory); }
    b.cyl('paint', 0.11, 0.11, 0.015, C.ivory, { y: 0.15, seg: 9 });
  },
  sundial(b, r) { b.cyl('paint', 0.18, 0.22, 0.06, C.stone, { y: 0.03, seg: 8 }); b.cyl('paint', 0.05, 0.08, 0.24, C.ivory, { y: 0.18, seg: 8 }); b.cyl('metal', 0.13, 0.13, 0.03, C.brass, { y: 0.31, seg: 12 }); b.extrude('metal', [[-0.07, 0], [0.07, 0], [0.05, 0.1]], 0.012, C.gold, { y: 0.32 }); },
  hydrant(b) { b.cyl('paint', 0.035, 0.045, 0.14, 0xc23a3a, { y: 0.07, seg: 7 }); b.ball('paint', 0.04, 0xc23a3a, { y: 0.15, seg: 7 }); b.box('paint', 0.12, 0.03, 0.03, C.gold, { y: 0.1 }); },
  petrol(b, r, o) {
    b.cyl('paint', 0.09, 0.11, 0.05, C.stone, { y: 0.025, seg: 10 }); b.frus('lacquer', 0.13, 0.1, 0.11, 0.09, 0.34, o.color || 0xc23a3a, { y: 0.05 }); b.cyl('paint', 0.045, 0.045, 0.045, C.ivory, { y: 0.28, z: 0.045, rx: PI / 2, seg: 10 });
    b.cyl('metal', 0.03, 0.05, 0.05, C.brass, { y: 0.41, seg: 8 }); b.cyl('glass', 0.05, 0.05, 0.16, 0xffb46b, { y: 0.51, seg: 8 }); b.cyl('metal', 0.055, 0.055, 0.025, C.brass, { y: 0.6, seg: 8 }); b.ball('glow', 0.062, 0xffe0a8, { y: 0.67, seg: 8, boost: 1.5 });
    b.pipe('paint', [[0.065, 0.3, 0], [0.14, 0.2, 0.03], [0.12, 0.1, 0.05], [0.07, 0.24, 0.05]], 0.01, C.black, { seg: 7, rseg: 4 }); b.light(0, 0.05, 0.5, C.orange, 0.4);
  },
  tyres(b, r) { for (let i = 0; i < 4; i++) b.torus('paint', 0.075, 0.032, 0x1c1a20, { x: (r() - 0.5) * 0.03, y: 0.035 + i * 0.06, z: (r() - 0.5) * 0.03, rx: PI / 2, seg: 10, tseg: 5 }); b.torus('paint', 0.075, 0.032, 0x1c1a20, { x: 0.17, y: 0.1, z: 0.03, ry: 1.2, rx: 0.2, seg: 10, tseg: 5 }); },
  watertower(b, r, o) {
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl('paint', 0.014, 0.018, 0.34, 0x3a3040, { x: x * 0.1, z: z * 0.1, y: 0.17, rz: x * 0.1, rx: -z * 0.1, seg: 4 });
    b.box('paint', 0.28, 0.02, 0.28, 0x3a3040, { y: 0.32 }); b.cyl('paint', 0.15, 0.165, 0.3, 0x7a4a34, { y: 0.48, seg: 10, top: 0xa9744c }); for (const y of [0.4, 0.55]) b.cyl('metal', 0.163, 0.166, 0.014, 0x4a4f5e, { y, seg: 10, open: true }); b.cone('paint', 0.19, 0.15, 0x4a3a48, { y: 0.7, seg: 10, top: 0x6d5a70 });
  },
  carriage(b, r) {
    b.block('lacquer', 0.26, 0.16, 0.3, 0x141a2e, { y: 0.16, z: -0.1 }); b.frus('lacquer', 0.28, 0.24, 0.24, 0.16, 0.15, C.burgundy, { y: 0.32, z: -0.16 }); b.block('paint', 0.22, 0.03, 0.12, C.coral, { y: 0.32, z: 0.02 });
    for (const [z, q] of [[-0.18, 0.13], [0.13, 0.09]]) for (const s of [-1, 1]) b.torus('metal', q, 0.012, C.brass, { x: s * 0.16, y: q, z, ry: PI / 2, seg: 12, tseg: 4 });
    for (const s of [-1, 1]) { b.bulb(s * 0.15, 0.32, 0.05, 0.022, C.lamp, 2); b.cyl('paint', 0.008, 0.008, 0.4, C.wood, { x: s * 0.06, y: 0.17, z: 0.34, rx: PI / 2, seg: 4 }); }
    const h = 0xe9e2d8; b.box('paint', 0.09, 0.11, 0.26, h, { y: 0.24, z: 0.42 }); b.box('paint', 0.05, 0.16, 0.07, h, { y: 0.35, z: 0.57, rx: 0.5 }); b.box('paint', 0.05, 0.06, 0.13, h, { y: 0.42, z: 0.64, rx: 0.3 }); for (const z of [0.32, 0.52]) for (const s of [-1, 1]) b.box('paint', 0.02, 0.2, 0.02, h, { x: s * 0.03, y: 0.1, z }); b.cone('paint', 0.015, 0.09, C.coral, { y: 0.5, z: 0.6, seg: 5 }); b.light(0, 0, 0.55, C.lamp, 0.35);
  },
  swan(b) { b.ball('paint', 0.1, C.white, { y: 0.04, sx: 0.75, sy: 0.7, sz: 1.3, seg: 8 }); b.pipe('paint', [[0, 0.07, 0.09], [0, 0.17, 0.14], [0, 0.22, 0.1], [0, 0.21, 0.16]], 0.018, C.white, { seg: 7, rseg: 5 }); b.cone('paint', 0.014, 0.04, C.orange, { y: 0.2, z: 0.19, rx: PI / 2, seg: 4 }); b.cone('paint', 0.06, 0.12, 0xe8ecf6, { y: 0.09, z: -0.12, rx: -1, seg: 5 }); },
  // a small grave house for the better sort of dead
  mausoleum(b, r, o) {
    b.block('paint', 1.1, 0.08, 1, 0x7d84a0); b.block('paint', 1, 0.06, 0.9, 0x9aa3b8, { y: 0.08 }); b.block('paint', 0.8, 0.62, 0.66, 0x8d95ae, { y: 0.14, top: 0xc3c5d8 });
    for (const x of [-0.36, -0.14, 0.14, 0.36]) b.cyl('paint', 0.036, 0.042, 0.6, 0xc9c8d8, { x, y: 0.44, z: 0.4, seg: 8 }); b.block('paint', 0.92, 0.07, 0.94, 0xb4b4c8, { y: 0.74 });
    b.gable('paint', 0.96, 0.98, 0.0001, 0x9aa3b8, { y: 0.81 }); b.extrude('paint', [[-0.48, 0], [0.48, 0], [0, 0.24]], 0.94, 0x6d7590, { y: 0.81, top: 0xa9adc4 });
    b.pane('glow', 0.2, 0.42, o.glow || 0x9a2f6a, { y: 0.36, z: 0.337, boost: 0.9, top: C.black }); b.ball('metal', 0.05, C.brass, { y: 1.08, seg: 7 }); b.light(0, 0.7, 0.6, o.glow || 0xb0407a, 0.35);
  },
};
/** Friendlier spellings. */
const ALIAS = { telegraphpole: 'telegraph', parkedcar: 'car', champagnetower: 'table', tablewithchampagnetower: 'table', champagnetable: 'table', cratestack: 'crates', crate: 'crates', stringlight: 'stringlights', lamp: 'streetlamp', grave: 'tombstone', train: 'railcar', motorlaunch: 'launch', petrolpump: 'petrol', ashheaps: 'ashheap', roses: 'rosebed', boat: 'rowboat' };
export function propKey(kind) { const k = String(kind).toLowerCase().replace(/[^a-z]/g, ''); return PROPS[k] ? k : ALIAS[k] || 'urn'; }
export const PROP_KINDS = Object.keys(PROPS);

/** A slumped cone of ash, soft-shouldered, wind-eaten: radius s, height h. Smooth normals, so it reads as powder and not as rock. */
export function lump(r, s, h, seg = 14) {
  const prof = [[1.2, -0.03], [0.88, 0.07], [0.6, 0.27], [0.36, 0.54], [0.17, 0.8], [0.05, 0.96]], P = [], I = [], p1 = r() * 6, p2 = r() * 6, lean = r() * 0.16, la = r() * 6;
  prof.forEach(([k, y], i) => { for (let j = 0; j < seg; j++) { const a = j / seg * PI * 2, q = s * k * (1 + 0.1 * Math.sin(a * 2 + p1) + 0.07 * Math.sin(a * 5 + p2 + i * 0.5) + 0.05 * Math.sin(a * 3 - i) + (seg > 14 ? 0.045 * Math.sin(a * 9 + p1 + i * 0.4) : 0)); P.push(Math.cos(a) * q + Math.cos(la) * lean * s * y, y * h, -Math.sin(a) * q + Math.sin(la) * lean * s * y); } });
  const top = P.length / 3; P.push(Math.cos(la) * lean * s, h, Math.sin(la) * lean * s);
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < seg; j++) { const n = (j + 1) % seg, A = i * seg + j, B = i * seg + n, D = A + seg, E = B + seg; I.push(A, B, E, A, E, D); }
  for (let j = 0; j < seg; j++) I.push(top - seg + j, top - seg + (j + 1) % seg, top);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
