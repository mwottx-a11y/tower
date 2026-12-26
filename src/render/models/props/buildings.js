// Houses in quantity: Manhattan blocks, East Egg palaces, the Buchanans' Georgian, Nick's eyesore, and the gates the guests come in by.
import { C, THREE, PI } from './set.js';
import { PROPS } from './small.js';
import { mansard, windows, column, pediment, balustrade, stack, ivy } from './masonry.js';

const pick = (r, a) => a[Math.floor(r() * a.length)];
const BRICKS = [[0x7a3440, 0xb0584e], [0x5a3f6a, 0x8a6a9a], [0x3a4a78, 0x6a80b4], [0x94663e, 0xd0a068], [0x2f5a5e, 0x5a9490], [0x6a3a52, 0x9e6272]];
const NIGHTW = r => (r() < 0.62 ? 'glow' : null), CITYTONE = r => { const k = r(); return k < 0.7 ? 0xffa83e : k < 0.88 ? 0xffc45a : k < 0.95 ? 0xff7f66 : 0x9fc8ff; };

/** Rooftop clutter for a flat w*d roof at height y. */
function roofBits(b, r, w, d, y, o = {}) {
  for (let i = 0; i < (o.clutter || (w > 1.1 ? 1 : 0)); i++) b.at((r() - 0.5) * (w - 0.7), y, (r() - 0.5) * (d - 0.7), r() < 0.5 ? 0 : PI / 2, () => { // a skylight with somebody up late beneath it
    b.gable('paint', 0.36, 0.26, 0.11, 0x4a5678, { top: 0x6a7698 }); for (const s of [0, PI]) b.at(0, 0, 0, s, () => { for (const x of [-0.09, 0.09]) b.quad('glow', [x - 0.065, 0.024, 0.107], [x + 0.065, 0.024, 0.107], [x + 0.065, 0.094, 0.024], [x - 0.065, 0.094, 0.024], 0xffb050, undefined, 1.2); }); });
  if (o.clutter) { const L = w * 0.55, z = -d * 0.2; for (const s of [-1, 1]) b.cyl('paint', 0.01, 0.01, 0.3, C.ivory, { x: s * L / 2, y: y + 0.15, z, seg: 4 }); for (let i = 0; i < 5; i++) b.quad('paint', [(-0.4 + i * 0.17) * L, y + 0.13, z], [(-0.28 + i * 0.17) * L, y + 0.13, z], [(-0.28 + i * 0.17) * L, y + 0.28, z], [(-0.4 + i * 0.17) * L, y + 0.28, z], pick(r, [C.ivory, C.coral, C.lavender, C.shine])); }
  if (w > 0.8 && r() < 0.6) b.at((r() - 0.5) * (w - 0.6), y, (r() - 0.5) * (d - 0.55), r(), 0.7 + r() * 0.25, () => PROPS.watertower(b, r, {}));
  else b.block('paint', 0.22, 0.16, 0.2, 0x4e4866, { x: (r() - 0.5) * (w - 0.5), y, z: (r() - 0.5) * (d - 0.5), top: 0x6e688a });
  if (r() < 0.6) stack(b, (r() - 0.5) * (w - 0.4), y - 0.05, -d * 0.3, 0.24, 0x8a5448);
  if (o.sign && r() < 0.5) b.at(0, y, d * 0.22, () => { const s = pick(r, ['hotel', 'rialto', 'palace', 'dance', 'bijou']), sw = Math.min(w * 0.85, 1.4); for (const x of [-0.35, 0.35]) b.box('metal', 0.02, 0.5, 0.02, 0x39415c, { x: x * sw, y: 0.22, rx: -0.2 }); b.sign(s, sw, { y: 0.34, z: 0.02, rx: -0.22 }); });
}
/**
 * One city building on a w*d plot, h tall. style: 'deco' setbacks, 'loft' brick, 'theatre' with a marquee.
 * faces: which walls get windows (0 S, 1 E, 2 N, 3 W).
 */
export function block(b, r, w, d, h, { style, faces = [0, 1, 3], detail = true, sign = true, clutter } = {}) {
  const st = style || pick(r, h > 1.7 ? ['deco', 'deco', 'loft'] : ['loft', 'loft', 'theatre']), [lo, hi] = pick(r, BRICKS), trim = pick(r, [0xe8cf9c, 0xd9b67c, 0xc9b8c8]);
  const cols = f => Math.max(2, Math.round(f / 0.27));
  if (st === 'deco') {
    let y = 0, cw = w, cd = d; const hs = h > 2.6 ? [0.5, 0.25, 0.15, 0.1] : [0.62, 0.38];
    hs.forEach((k, i) => {
      const q = h * k; b.block('paint', cw, q, cd, i ? hi : lo, { y, top: hi }); b.block('paint', cw + 0.03, 0.04, cd + 0.03, trim, { y: y + q - 0.03 });
      b.faces(cw, cd, f => { const n = cols(f); for (let j = 0; j <= n; j += 1) b.pane('paint', 0.035, q - 0.04, trim, { x: (j / n - 0.5) * (f - 0.05), y: q / 2, z: 0.014 }); windows(b, r, f - 0.05, { y0: i ? 0.08 : 0.3, rows: Math.max(1, Math.floor((q - (i ? 0.1 : 0.34)) / 0.27)), dy: 0.27, cols: n, ww: 0.13, wh: 0.17, frame: null, lit: NIGHTW, tone: CITYTONE, boost: 1.3 }); }, { y, only: faces });
      y += q; if (i < hs.length - 1) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (detail) b.cone('metal', 0.03, 0.12, C.brass, { x: sx * cw * 0.45, z: sz * cd * 0.45, y: y + 0.05, seg: 4 }); cw *= 0.74; cd *= 0.74; }
    });
    if (h > 2.6) { b.frus('metal', cw, cd, cw * 0.3, cd * 0.3, 0.3, C.brass, { y }); b.cone('metal', 0.03, 0.55, C.gold, { y: y + 0.55, seg: 5 }); b.bulb(0, y + 0.84, 0, 0.035, pick(r, [0xff5a4a, C.lamp, C.lavender]), 2); } else roofBits(b, r, cw, cd, y);
  } else {
    b.block('paint', w, h, d, lo, { top: hi, lidColor: 0x3e3850 }); b.cornice('paint', w, d, trim, { y: h - 0.05, out: 0.035, h: 0.09 }); b.block('paint', w - 0.06, 0.01, d - 0.06, 0x3e3850, { y: h + 0.042 }); for (const s of [-1, 1]) { b.block('paint', w + 0.04, 0.07, 0.05, trim, { y: h + 0.04, z: s * d / 2 }); b.block('paint', 0.05, 0.07, d, trim, { x: s * w / 2, y: h + 0.04 }); } b.block('lacquer', w + 0.02, 0.3, d + 0.02, 0x232c4c, { top: 0x33407a });
    b.faces(w, d, (f, i) => {
      const rows = Math.max(0, Math.floor((h - 0.42) / 0.33)); if (rows) windows(b, r, f - 0.06, { y0: 0.38, rows, dy: 0.33, cols: Math.max(2, Math.round(f / 0.3)), ww: 0.13, wh: 0.21, frame: trim, lit: NIGHTW, tone: CITYTONE, sill: detail, boost: 1.35 });
      if (i === 0 || i === 1 || i === 3) for (let k = 0, n = Math.max(1, Math.round(f / 0.5)); k < n; k++) b.win(0.3, 0.17, ((k + 0.5) / n - 0.5) * f, 0.14, { frame: null, color: pick(r, [0xffb85a, 0xffa040, 0xff8a66]), boost: 1.2, z: 0.012 });
    }, { only: faces });
    if (st === 'theatre' || (w > 0.8 && r() < 0.45)) b.at(0, 0, d / 2, () => { const sw = Math.min(w * 0.92, 1.35); b.block('lacquer', sw + 0.06, 0.05, 0.32, 0x7a1f3d, { y: 0.32, z: 0.15 }); b.sign(pick(r, ['marquee', 'marquee2']), sw, { y: 0.47, z: 0.27, rx: -0.3 }); for (let i = 0; i < 9; i++) b.bulb((i / 8 - 0.5) * sw, 0.31, 0.31, 0.015, C.gold, 1.8); b.light(0, 0.25, sw * 0.7, 0xffb050, 0.45); });
    else if (r() < 0.6) b.at(0, 0, d / 2, () => { const c = pick(r, [C.coral, 0x2c7a63, C.lavender]), n = Math.round(w / 0.12); for (let k = 0; k < n; k++) { const x0 = (k / n - 0.5) * w; b.quad('paint', [x0, 0.24, 0.17], [x0 + w / n, 0.24, 0.17], [x0 + w / n, 0.34, 0.01], [x0, 0.34, 0.01], k % 2 ? c : C.ivory); } b.light(0, 0.15, w * 0.5, 0xffa040, 0.3); });
    roofBits(b, r, w, d, h + 0.045, { sign: detail && sign, clutter });
  }
}

/** One of the white palaces of fashionable East Egg, facing +z. v picks the plan. */
export function palace(b, r, v = 0, W = 2.6) {
  const wall = 0xc9b8c4, hi = 0xffeed8, H = 1.05, D = 1.05, lit = q => (q() < 0.8 ? 'glow' : null);
  b.block('paint', W + 0.5, 0.1, D + 0.8, 0xb9a9b8, { z: 0.1, lidColor: 0xd8c8cc });
  const face = (w, cols, rows = 2) => windows(b, r, w - 0.08, { y0: 0.14, rows, dy: 0.48, cols, ww: 0.14, wh: 0.29, lit, arch: 0, frame: null, boost: 1.5 });
  const body = (x, w, d, h, cols, rf) => { b.block('paint', w, h, d, wall, { x, y: 0.1, top: hi }); b.faces(w, d, (f, i) => face(f, i % 2 ? 3 : cols), { x, y: 0.1, only: [0, 1, 3] }); if (rf) mansard(b, w, d, rf, r, { x, y: 0.1 + h, dorm: { s: Math.max(1, cols - 2) }, lit, inset: 0.22 }); else { b.cornice('paint', w, d, hi, { x, y: 0.1 + h - 0.04, out: 0.05 }); for (const z of [d / 2]) balustrade(b, w, { x, y: 0.14 + h, z, h: 0.08 }); } };
  if (v % 3 === 0) { // Palladian with a dome
    body(0, W * 0.44, D, H * 1.12, 4); body(-W * 0.38, W * 0.34, D * 0.8, H * 0.8, 3); body(W * 0.38, W * 0.34, D * 0.8, H * 0.8, 3);
    b.at(0, 0.1, D / 2, () => { for (const x of [-0.42, -0.21, 0, 0.21, 0.42]) column(b, x, 0.2, 0, H * 0.98, 0.036); pediment(b, 1.08, 0.26, 0.3, { y: H * 0.98, z: 0.12 }); });
    b.cyl('paint', 0.3, 0.32, 0.2, hi, { y: 0.22 + H * 1.12, seg: 14 }); for (let i = 0; i < 8; i++) b.at(Math.sin(i * PI / 4) * 0.31, 0.2 + H * 1.12, Math.cos(i * PI / 4) * 0.31, i * PI / 4, () => b.pane('glow', 0.08, 0.13, 0xffb84a, { y: 0.02, z: 0.006, boost: 1.4 })); b.ball('paint', 0.31, 0x4fa394, { y: 0.31 + H * 1.12, seg: 14, arc: PI / 2, top: 0x9fe0c8 }); b.cone('metal', 0.03, 0.26, C.gold, { y: 0.74 + H * 1.12, seg: 6 });
  } else if (v % 3 === 1) { // chateau
    body(0, W * 0.6, D, H, 5, 0.5); body(-W * 0.38, W * 0.24, D * 1.2, H * 1.15, 2, 0.75); body(W * 0.38, W * 0.24, D * 1.2, H * 1.15, 2, 0.75); for (const x of [-0.4, 0.4]) stack(b, x, 0.1 + H + 0.35, -0.15, 0.5);
  } else { // long colonnade
    body(0, W * 0.9, D * 0.8, H * 0.95, 8); b.at(0, 0.1, D * 0.4, () => { for (let i = 0; i < 8; i++) column(b, (i / 7 - 0.5) * W * 0.8, 0.22, 0, H * 0.7, 0.034); b.block('paint', W * 0.86, 0.06, 0.32, hi, { y: H * 0.7, z: 0.12 }); balustrade(b, W * 0.84, { y: H * 0.7 + 0.06, z: 0.24, h: 0.08 }); });
    b.block('paint', 0.5, 0.34, 0.5, wall, { y: 0.1 + H * 0.95, top: hi }); b.frus('paint', 0.6, 0.6, 0.06, 0.06, 0.32, 0x2c4f8c, { y: 0.44 + H * 0.95, top: 0x7ea2e0 }); b.at(0, 0.27 + H * 0.95, 0.25, () => b.win(0.24, 0.2, 0, 0, { color: 0xffc45a, boost: 1.5, frame: null }));
  }
  b.at(0, 0.1, D * 0.62, () => b.wash(W, 1.2, 0xffa050, 0.4));
  b.light(0, D * 0.9, W * 0.5, 0xffb060, 0.45, { y: 0.115, rz: 0.55 });
}

/** The Buchanans': "a cheerful red-and-white Georgian Colonial mansion". Faces +z; W along x. French windows, glowing with reflected gold. */
export function georgian(b, r) {
  const R0 = 0x8a2c34, R1 = 0xc8524a, W = 3.7, D = 1.9, H = 1.7, WH = 0xfff0dc, blood = 0xff5a4a;
  b.block('paint', 6.3, 0.14, 2.9, 0x9c8a94, { z: 0.1, lidColor: 0xcdbcbc });
  const house = (x, w, d, h, cols, roof, z = 0) => {
    b.block('paint', w, h, d, R0, { x, y: 0.14, z, top: R1 }); b.block('paint', w + 0.04, 0.1, d + 0.04, WH, { x, y: 0.14, z }); b.cornice('paint', w, d, WH, { x, y: 0.14 + h - 0.03, z, out: 0.07, h: 0.11 }); b.block('paint', w + 0.02, 0.035, d + 0.02, WH, { x, y: 0.14 + h * 0.5, z });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 6; i++) b.block('paint', 0.1 - (i % 2) * 0.035, 0.1, 0.1 - (i % 2) * 0.035, WH, { x: x + sx * (w / 2 - 0.03), y: 0.24 + i * (h - 0.2) / 6, z: z + sz * (d / 2 - 0.03) });
    b.frus('paint', w + 0.12, d + 0.12, w * 0.6, 0.12, roof, 0x3b3f62, { x, y: 0.22 + h, z, top: 0x7880b0 });
    b.faces(w, d, (f, i) => {
      const n = i % 2 ? Math.max(2, Math.round(d / 0.5)) : cols;
      windows(b, r, f - 0.14, { y0: 0.12, rows: 1, cols: n, ww: 0.21, wh: 0.52, lit: () => 'glow', tone: q => (q() < 0.85 ? 0xffb23a : blood), frame: WH, bars: true, boost: 1.55 }); windows(b, r, f - 0.14, { y0: h * 0.5 + 0.18, rows: 1, cols: n, ww: 0.17, wh: 0.38, lit: q => (q() < 0.7 ? 'glow' : null), tone: q => (q() < 0.7 ? 0xffa53a : blood), frame: WH, bars: true, shutters: 0x24443e, sill: true });
    }, { x, y: 0.14, z });
  };
  b.at(0, 0.16, D / 2, () => { for (const x of [-1.35, 0, 1.35]) b.wash(1.3, 1.5, 0xff8a40, 0.5, { x }); }); for (const s of [-1, 1]) { b.at(s * 2.4, 0.16, 0.85, () => b.wash(1.0, 1.0, 0xff8a40, 0.45)); b.at(s * 2.925, 0.16, 0.1, s * PI / 2, () => b.wash(1.4, 1.0, 0xff8a40, 0.45)); }
  house(0, W, D, H, 7, 0.75); house(-2.4, 1.05, 1.5, 1.05, 2, 0.45, 0.1); house(2.4, 1.05, 1.5, 1.05, 2, 0.45, 0.1);
  for (const x of [-1.6, -0.75, 0.75, 1.6]) { b.block('paint', 0.24, 1.0, 0.32, R0, { x, y: H + 0.3, z: -0.25, top: R1 }); b.cornice('paint', 0.24, 0.32, WH, { x, y: H + 1.28, z: -0.25, out: 0.03, h: 0.06 }); for (const s of [-1, 1]) b.cyl('paint', 0.035, 0.045, 0.1, C.copper, { x, y: H + 1.4, z: -0.25 + s * 0.08, seg: 6 }); }
  for (const x of [-1.05, -0.35, 0.35, 1.05]) b.at(x, 0.14 + H + 0.12, D / 2 - 0.12, () => { b.block('paint', 0.26, 0.32, 0.36, WH, { z: -0.12 }); b.extrude('paint', [[-0.19, 0], [0.19, 0], [0, 0.15]], 0.42, 0x3b3f62, { y: 0.32, z: -0.1, top: 0x7880b0 }); b.win(0.15, 0.22, 0, 0.17, { z: 0.062, color: 0xff8a3a, frame: null, boost: 1.5 }); });
  // the porch, where he stands with his legs apart
  b.at(0, 0.14, D / 2, () => { b.block('paint', 1.7, 0.08, 0.6, 0xcdbcbc, { z: 0.3, lidColor: WH }); for (const x of [-0.7, -0.27, 0.27, 0.7]) column(b, x, 0.46, 0.08, 1.42, 0.06, WH); b.block('paint', 1.72, 0.1, 0.64, WH, { y: 1.5, z: 0.3 }); pediment(b, 1.76, 0.42, 0.62, { y: 1.6, z: 0.3, c: WH }); b.win(0.36, 0.8, 0, 0.5, { z: 0.02, color: 0xff7a3a, boost: 1.5, frame: WH, arch: true, fw: 0.05 }); b.fan('metal', 0.24, 7, C.gold, C.brass, 0.02, { y: 0.9, z: 0.045 }); b.pipe('metal', [[0, 1.48, 0.3], [0, 1.25, 0.3]], 0.008, C.brass, { seg: 2, rseg: 4 }); b.bulb(0, 1.2, 0.3, 0.07, 0xffc060, 1.9); for (let i = 0; i < 3; i++) b.block('paint', 1.2 + i * 0.14, 0.14 + 0.08 - i * 0.07, 0.12, 0xcdbcbc, { y: -0.14, z: 0.65 + i * 0.12, lidColor: WH }); b.light(0, 0.9, 1.2, 0xff9a4a, 0.5, { y: 0.02 }); });
  b.at(-1.5, 0.14, D / 2 + 0.01, () => ivy(b, r, 0.8, 1.5, 60)); b.at(1.55, 0.14, D / 2 + 0.01, () => ivy(b, r, 0.7, 1.2, 46));
}

/** "An eyesore, but a small eyesore": Nick's cottage at eighty dollars a month. */
export function cottage(b, r) {
  b.block('paint', 1.15, 0.62, 0.85, 0x9a8478, { top: 0xdcc6a8 }); b.gable('paint', 1.35, 1.1, 0.42, 0x4c5a4e, { y: 0.62, top: 0x8a9a78, wall: 0xd8c2a4 }); stack(b, 0.36, 0.72, -0.12, 0.46, 0x9a5448);
  b.at(0, 0, 0.425, () => { b.win(0.17, 0.2, -0.33, 0.35, { boost: 1.5, color: 0xffa53a, bars: true }); b.win(0.17, 0.2, 0.34, 0.35, { lit: null }); b.win(0.18, 0.4, 0.02, 0.21, { lit: null, frame: 0x2c7a63 }); b.quad('paint', [-0.5, 0.5, 0.34], [0.5, 0.5, 0.34], [0.5, 0.62, 0], [-0.5, 0.62, 0], 0x4c5a4e, 0x8a9a78); for (const x of [-0.46, 0.46]) b.cyl('paint', 0.02, 0.02, 0.5, C.ivory, { x, y: 0.25, z: 0.31, seg: 5 }); b.block('paint', 1.05, 0.05, 0.36, 0x9a7a62, { z: 0.18 }); b.light(-0.2, 0.3, 0.6, C.orange, 0.4); });
  b.at(0.38, 0.05, 0.62, 0.3, 0.8, () => PROPS.bench(b, r, {})); b.at(-0.95, 0, 0.5, 0.4, () => PROPS.car(b, r, { color: 0x6a6a5a, beam: false }));
}
/** A striped party tent, r wide. */
export function marquee(b, r, R = 0.9, c = C.coral) {
  const n = 12; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, d = (i + 1) / n * 2 * PI, P = (q, k, y) => [Math.sin(q) * k, y, Math.cos(q) * k], cc = i % 2 ? c : C.ivory; b.quad('paint', P(a, R, 0.62), P(d, R, 0.62), P(d, R * 0.45, 0.88), P(a, R * 0.45, 0.88), cc); b.quad('paint', P(a, R * 0.45, 0.88), P(d, R * 0.45, 0.88), P(d, 0.03, 1.25), P(a, 0.03, 1.25), cc); b.quad('paint', P(a, R, 0.5), P(d, R, 0.5), P(d, R, 0.62), P(a, R, 0.62), i % 2 ? C.ivory : c); if (i % 2) b.cyl('paint', 0.014, 0.016, 0.6, C.gold, { x: Math.sin(a) * R * 0.97, z: Math.cos(a) * R * 0.97, y: 0.3, seg: 5 }); b.bulb(Math.sin(a) * R, 0.49, Math.cos(a) * R, 0.022, 0xffb84a, 1.8); }
  b.at(0, 1.15, 0, 0, 0.45, () => PROPS.flagpole(b, r, { color: c, h: 1 })); b.at(0, 0, 0, 0, () => PROPS.table(b, r, {})); b.light(0, 0, R * 1.3, C.orange, 0.5);
}

// ─────────────────────────────── gates: where the guests come from ───────────────────────────────
// Each is drawn round the origin with the road running along z; guests walk out toward +z. Opening 1.3 wide.
export const GATES = {
  /** Risen from the Sound: a drowned ballroom door, stepped like a jukebox, hung with weed. */
  westegg(b, r) {
    const A = 0x1f4a54, B = 0x5fa8a0, w0 = -0.7;
    for (const s of [-1, 1]) { [[0.34, 1.0, 0.5], [0.26, 1.45, 0.4], [0.17, 1.85, 0.3]].forEach(([w, h, d], i) => b.block('paint', w, h - w0, d, A, { x: s * (0.66 + 0.17 - i * 0.045 + (0.34 - w) * -0.2), y: w0, top: B })); b.block('metal', 0.38, 0.04, 0.54, 0x9a8a5a, { x: s * 0.83, y: 0.98 });
      for (let i = 0; i < 9; i++) b.ball('paint', 0.03 + r() * 0.035, pick(r, [0xc9b8a8, 0x9adac8, 0xd88a9a]), { x: s * (0.68 + r() * 0.32), y: -0.1 + r() * 0.7, z: 0.24 * (r() < 0.8 ? 1 : -1), seg: 5, sy: 0.7 });
      b.pipe('paint', [[s * 0.75, 1.5, 0.2], [s * 0.72, 1.0, 0.3], [s * 0.8, 0.5, 0.28], [s * 0.76, 0.05, 0.34]], 0.022, 0x2c8a5a, { seg: 8, rseg: 4 }); b.bulb(s * 0.83, 1.95, 0, 0.055, 0x8affea, 1.9); }
    b.block('paint', 1.7, 0.2, 0.32, A, { y: 1.52, top: B }); b.fan('paint', 0.62, 11, 0x3f8a86, 0x7fd0c0, 0.12, { y: 1.7 }); b.fan('metal', 0.3, 7, 0xb09a5a, 0x7a8a6a, 0.16, { y: 1.7 });
    for (let i = 0; i < 9; i++) { const x = (i / 8 - 0.5) * 1.25, l = 0.12 + r() * 0.3; b.pipe('paint', [[x, 1.54, 0.12], [x + 0.03, 1.54 - l * 0.5, 0.15], [x - 0.02, 1.54 - l, 0.12]], 0.014, pick(r, [0x2c8a5a, 0x1f6b52, 0x4aa86a]), { seg: 4, rseg: 4 }); }
    return { color: 0x4fe0d0, y: 0.75, h: 0.85, rises: 2.0 };
  },
  /** The cemetery gate, left open. */
  ashes(b, r) {
    for (const s of [-1, 1]) { b.block('paint', 0.36, 1.05, 0.36, 0x5a5462, { x: s * 0.86, top: 0x9a92a4 }); b.cornice('paint', 0.36, 0.36, 0xa9a0b0, { x: s * 0.86, y: 1.02, out: 0.04, h: 0.08 }); b.at(s * 0.86, 1.1, 0, 0, 0.7, () => { b.lathe('paint', [[0.05, 0], [0.11, 0.12], [0.08, 0.2], [0.02, 0.26]], 0x8a8296, { seg: 8 }); b.cone('glow', 0.05, 0.16, 0xff8a3a, { y: 0.32, seg: 6, boost: 1.8 }); });
      for (let i = 0; i < 9; i++) { const x = s * (1.16 + i * 0.17); b.cyl('metal', 0.011, 0.011, 0.62 + (i % 2) * 0.08, 0x2a2c3a, { x, y: 0.33, seg: 4 }); b.cone('metal', 0.022, 0.07, C.brass, { x, y: 0.68 + (i % 2) * 0.04, seg: 4 }); } for (const y of [0.14, 0.54]) b.box('metal', 1.5, 0.02, 0.02, 0x2a2c3a, { x: s * 1.8, y });
      b.at(s * 0.68, 0, 0.05, s * 1.15, () => { for (let i = 0; i < 5; i++) b.cyl('metal', 0.011, 0.011, 0.8 + i * 0.05, 0x2a2c3a, { x: -s * (0.06 + i * 0.12), y: 0.45 + i * 0.02, seg: 4 }); for (const y of [0.15, 0.75]) b.box('metal', 0.58, 0.02, 0.02, 0x2a2c3a, { x: -s * 0.3, y }); }); }
    b.pipe('metal', [[-0.86, 1.1, 0], [-0.6, 1.48, 0], [0, 1.68, 0], [0.6, 1.48, 0], [0.86, 1.1, 0]], 0.026, 0x2a2c3a, { seg: 14, rseg: 5 }); b.sign('derby', 1.2, { y: 1.36, z: 0.02, h: 0.3, kind: 'signPaint' }); b.fan('metal', 0.2, 5, C.brass, 0x7a6a4a, 0.03, { y: 1.64 });
    for (let i = 0; i < 12; i++) b.at((i % 2 ? 1 : -1) * (1.15 + r() * 1.5), 0, -0.55 - r() * 1.7, (r() - 0.5) * 0.5, 0.85 + r() * 0.5, () => PROPS.tombstone(b, r, {})); b.light(0, 0.1, 1.3, 0xb0406a, 0.4);
    return { color: 0xc8506a, y: 0.6, h: 0.75 };
  },
  /** An uptown kiosk, all glass and iron. The express does not stop here, but something gets off. */
  city(b, r) {
    const I = 0x1f4a44, G = 0x9adcc8;
    b.block('paint', 1.7, 0.16, 1.9, 0x4a4668, { z: -0.55, lidColor: 0x1a1430 }); for (const s of [-1, 1]) { b.block('lacquer', 0.12, 0.5, 1.9, I, { x: s * 0.82, z: -0.55, top: 0x2f6a5e }); for (let i = 0; i < 5; i++) { b.box('metal', 0.045, 0.72, 0.045, I, { x: s * 0.82, y: 0.82, z: 0.36 - i * 0.45 }); if (i < 4) b.box('glass', 0.02, 0.6, 0.38, G, { x: s * 0.82, y: 0.8, z: 0.13 - i * 0.45 }); } b.cyl('metal', 0.03, 0.04, 0.95, I, { x: s * 0.98, y: 0.47, z: 0.5, seg: 6 }); b.ball('glow', 0.1, 0x8affc0, { x: s * 0.98, y: 1.02, z: 0.5, seg: 8, boost: 1.3 }); }
    for (let i = 0; i < 5; i++) b.block('paint', 1.5, 0.02, 0.3, i % 2 ? 0x5a5478 : 0x3a3458, { y: 0.17 - i * 0.004, z: 0.25 - i * 0.36 }); b.at(0, 0, -1.5, () => { b.block('lacquer', 1.7, 1.2, 0.06, I, {}); b.pane('glow', 1.4, 0.95, 0x120a28, { y: 0.62, z: 0.035, top: 0x7a3a9a, boost: 1 }); });
    const n = 7; for (let i = 0; i < n; i++) { const a = PI * i / n, c = PI * (i + 1) / n, P = (q, z, k = 1) => [Math.cos(q) * 0.9 * k, 1.18 + Math.sin(q) * 0.36 * k, z]; b.quad(i % 2 ? 'lacquer' : 'glass', P(a, 0.45), P(a, -1.55), P(c, -1.55), P(c, 0.45), i % 2 ? 0x2f7a6a : G); b.quad('lacquer', P(c, -1.55), P(a, -1.55), [0, 1.18, -1.55], [0, 1.18, -1.55], I); }
    b.block('metal', 1.86, 0.06, 0.07, C.brass, { y: 1.15, z: 0.42 }); b.sign('subway', 1.25, { y: 1.33, z: 0.5, rx: -0.12 }); b.light(0, 0.7, 1.3, 0x6fe0b0, 0.45);
    return { color: 0xa070ff, y: 0.6, h: 0.65, z: -0.4 };
  },
  /** The Park after hours. */
  plaza(b, r) {
    for (const s of [-1, 1]) { b.block('paint', 0.3, 0.9, 0.3, 0x8a7a72, { x: s * 0.84, top: 0xe0cdb0 }); b.cornice('paint', 0.3, 0.3, C.ivory, { x: s * 0.84, y: 0.87, out: 0.04, h: 0.08 }); b.cyl('metal', 0.03, 0.05, 0.1, C.brass, { x: s * 0.84, y: 1.0, seg: 6 }); b.ball('glow', 0.08, 0xffc880, { x: s * 0.84, y: 1.1, seg: 8, boost: 1.6 });
      b.at(s * 1.72, 0, 0, () => PROPS.hedge(b, r, { len: 1.35, h: 0.34 })); b.at(s * 0.68, 0, 0.05, s * 1.1, () => { for (let i = 0; i < 5; i++) { b.cyl('metal', 0.011, 0.011, 0.6 + i * 0.05, 0x17604f, { x: -s * (0.06 + i * 0.12), y: 0.36 + i * 0.02, seg: 4 }); b.cone('metal', 0.02, 0.06, C.gold, { x: -s * (0.06 + i * 0.12), y: 0.69 + i * 0.05, seg: 4 }); } for (const y of [0.12, 0.56]) b.box('metal', 0.58, 0.022, 0.022, 0x17604f, { x: -s * 0.3, y }); }); }
    b.pipe('metal', [[-0.84, 0.95, 0], [-0.5, 1.22, 0], [0, 1.32, 0], [0.5, 1.22, 0], [0.84, 0.95, 0]], 0.024, 0x17604f, { seg: 12, rseg: 5 }); b.sign('parkgate', 1.1, { y: 1.12, z: 0.02, h: 0.19, kind: 'signPaint' }); b.light(0, 0.2, 1.2, 0xb070d0, 0.4);
    return { color: 0xc080ff, y: 0.5, h: 0.6 };
  },
  /** Tradesmen's entrance to eternity: the Buchanans' gates, brick and white balls and a red lamp left burning. */
  eastegg(b, r) {
    for (const s of [-1, 1]) { b.block('paint', 0.42, 1.2, 0.42, 0x8a2c34, { x: s * 0.88, top: 0xc8524a }); for (const y of [0, 0.56, 1.14]) b.block('paint', 0.47, 0.09, 0.47, 0xfff0dc, { x: s * 0.88, y }); b.ball('paint', 0.17, 0xfff0dc, { x: s * 0.88, y: 1.4, seg: 10 });
      b.at(s * 0.88, 0, 0.215, () => { b.box('metal', 0.09, 0.14, 0.07, C.brass, { y: 0.86, z: 0.04 }); b.bulb(0, 0.86, 0.06, 0.045, 0xff3a3a, 1.9); }); b.at(s * 1.35, 0, 0, () => { b.block('paint', 0.55, 0.55, 0.2, 0x8a2c34, { top: 0xc8524a }); b.block('paint', 0.6, 0.06, 0.26, 0xfff0dc, { y: 0.55 }); });
      b.at(s * 0.66, 0, 0.05, s * 1.15, () => { for (let i = 0; i < 5; i++) { b.cyl('metal', 0.012, 0.012, 1.0 - i * 0.05, 0x1a1c2c, { x: -s * (0.05 + i * 0.12), y: 0.52, seg: 4 }); b.cone('metal', 0.022, 0.07, C.gold, { x: -s * (0.05 + i * 0.12), y: 1.05 - i * 0.025, seg: 4 }); } for (const y of [0.12, 0.8]) b.box('metal', 0.56, 0.025, 0.025, 0x1a1c2c, { x: -s * 0.28, y }); }); }
    b.light(0, 0.2, 1.3, 0xd8304a, 0.45);
    return { color: 0xe0405a, y: 0.6, h: 0.7 };
  },
};
/** What shows on the water when the gate itself is down. */
export function ripples(b) {
    b.torus('glow', 1.25, 0.018, 0x9affea, { y: -0.115, rx: PI / 2, seg: 24, tseg: 4, boost: 0.8 }); b.torus('glow', 0.95, 0.012, 0x9affea, { y: -0.11, rx: PI / 2, seg: 22, tseg: 4, boost: 0.6 }); b.light(0, 0.3, 1.6, 0x3fd8c8, 0.5);
}
