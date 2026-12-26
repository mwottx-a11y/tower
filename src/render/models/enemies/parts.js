// Limbs, heads and haberdashery shared by the whole guest list. Everything assumes the standard biped in poses.js.
import { C } from '../../kit.js';

/** Two stout legs with real shoes. o: {thigh, r, w} */
export function legs(f, trouser, shoe, o = {}) {
  const r = o.r || 0.052, sr = o.shin || r * 0.8;
  for (const [s, L, S] of [[1, 'legL', 'shinL'], [-1, 'legR', 'shinR']]) {
    const x = s * 0.075;
    f.on(L).rod('cloth', [x, 0.33, 0], [x, 0.16, 0], r * 1.12, r, trouser, { seg: 7, open: true });
    f.on(S).rod('cloth', [x, 0.18, 0], [x, 0.045, 0], r, sr, o.sock || trouser, { seg: 7, open: true });
    f.orb('lacquer', 0.055, shoe, { x, y: 0.036, z: 0.03, sx: 0.9, sy: 0.7, sz: 1.55, seg: 7, rings: 4 });
    if (o.spat) f.rod('cloth', [x, 0.03, 0.005], [x, 0.09, 0], r * 1.18, r * 0.95, o.spat, { seg: 7, open: true });
  }
}
/** Sleeves, cuffs and hands. o: {r, hand, cuff, claws} */
export function arms(f, sleeve, skin, o = {}) {
  const r = o.r || 0.042, h = o.hand || 0.043;
  for (const [s, A, B] of [[1, 'armL', 'foreL'], [-1, 'armR', 'foreR']]) {
    f.on(A).rod(o.bare ? 'skin' : 'cloth', [s * 0.13, 0.54, 0], [s * 0.155, 0.405, 0], r * 1.2, r, sleeve, { seg: 6 });
    f.on(B).rod(o.bare ? 'skin' : 'cloth', [s * 0.155, 0.425, 0], [s * 0.158, 0.325, 0], r, r * 1.05, sleeve, { seg: 6 });
    if (o.cuff) f.rod('cloth', [s * 0.158, 0.338, 0], [s * 0.158, 0.313, 0], r * 1.12, r * 1.12, o.cuff, { seg: 6, open: true });
    f.orb('skin', h, skin, { x: s * 0.158, y: 0.29, z: 0.004, sy: 1.15, seg: 6, rings: 4 });
    if (o.claws) for (let i = -1; i < 2; i++) f.cone('paint', 0.012, 0.05, C.bone, { x: s * 0.158 + i * 0.022, y: 0.24, z: 0.012, rx: Math.PI, seg: 3 });
  }
}
/** Head at (0, 0.72) with eyes that carry across a lawn. o: {r, eye, boost, fangs, mouth, brow, nose, er} */
export function head(f, skin, o = {}) {
  const r = o.r || 0.16, y = o.y || 0.71, z = o.z || 0, er = o.er || 0.034;
  f.on(o.on || 'head').orb('skin', r, skin, { y, z, sy: 1.06, sx: 0.98, seg: o.seg || 10, rings: 7, top: o.top });
  for (const s of [1, -1]) {
    f.dome('paint', er * 1.55, o.socket === undefined ? 0x4a4560 : o.socket, { x: s * r * 0.42, y: y + r * 0.1, z: z + r * 0.8, ry: s * 0.3, sz: 0.55 });
    f.dome('glow', er, o.eye || C.orange, { x: s * r * 0.43, y: y + r * 0.1, z: z + r * 0.9, ry: s * 0.25, sz: 0.6, boost: o.boost || 2 });
    if (o.ears !== false) f.orb('skin', r * 0.24, skin, { x: s * r * 0.98, y: y, z: z - r * 0.05, sx: 0.5, seg: 5, rings: 3 });
    if (o.brow) f.box('cloth', r * 0.5, r * (o.browH || 0.13), 0.02, o.brow, { x: s * r * 0.42, y: y + r * 0.46, z: z + r * 0.88, rz: s * (o.browTilt === undefined ? 0.3 : o.browTilt) });
  }
  if (o.nose) f.orb('skin', r * 0.2, o.nose, { y: y - r * 0.12, z: z + r * 1.02, seg: 5, rings: 4 });
  if (o.mouth) f.box('paint', r * (o.mouthW || 0.6), r * (o.mouthH || 0.2), 0.02, o.mouth, { y: y - r * 0.46, z: z + r * 0.86, rx: 0.35 });
  if (o.fangs) for (const s of [1, -1]) f.cone('paint', r * 0.08, r * 0.3, C.white, { x: s * r * 0.2, y: y - r * 0.52, z: z + r * 0.92, rx: Math.PI, seg: 4 });
}
/** White shirt front, lapels and a bow tie, for people who dress for dinner. */
export function shirtfront(f, o = {}) {
  const z = o.z || 0.1;
  f.on('body').dome('cloth', 0.1, o.shirt || C.ivory, { y: 0.455, z: z - 0.04, sx: o.w || 0.72, sy: 1.2, sz: 0.72, seg: 8, rings: 3 });
  if (o.lapel) for (const s of [1, -1]) f.box('lacquer', 0.034, 0.17, 0.016, o.lapel, { x: s * 0.066, y: 0.465, z: z + 0.004, rz: s * 0.32, ry: s * 0.45, rx: -0.12 });
  if (o.tie) {
    const tx = o.askew ? 0.012 : 0, rz = o.askew ? 0.55 : 0, y = 0.555;
    for (const s of [1, -1]) f.cone('cloth', 0.032, 0.062, o.tie, { x: tx + s * 0.036 * Math.cos(rz), y: y + s * 0.036 * Math.sin(rz), z: z + 0.025, rz: rz + s * Math.PI / 2, sz: 0.6, seg: 5 });
    f.orb('cloth', 0.015, o.tie, { x: tx, y, z: z + 0.034, seg: 5, rings: 3 });
  }
}
/** Brimmed hats. kind: top | bowler | fedora | boater | cap */
export function hat(f, kind, c, band, o = {}) {
  const at = { y: o.y || 0.8, x: o.x || 0, z: o.z || 0, rx: o.rx || 0, rz: o.rz || 0, s: o.s || 1, seg: o.seg || 11 }, ch = o.ch || 'cloth';
  const P = {
    top: [[0, 0], [0.205, 0.012], [0.21, 0.03], [0.128, 0.022], [0.12, 0.13], [0.138, 0.235], [0, 0.24]],
    bowler: [[0, 0], [0.185, 0.02], [0.195, 0.045], [0.135, 0.025], [0.142, 0.09], [0.105, 0.15], [0, 0.172]],
    fedora: [[0, 0.01], [0.215, -0.012], [0.225, 0.008], [0.136, 0.03], [0.125, 0.11], [0.085, 0.14], [0, 0.112]],
    boater: [[0, 0], [0.215, 0.004], [0.215, 0.026], [0.132, 0.03], [0.128, 0.105], [0, 0.11]],
  }[kind];
  f.lathe(ch, P, c, at);
  if (band !== undefined) {
    const y = { top: [0.026, 0.066, 0.131, 0.127], bowler: [0.028, 0.06, 0.143, 0.146], fedora: [0.032, 0.062, 0.14, 0.137], boater: [0.034, 0.075, 0.136, 0.134] }[kind];
    f.lathe(o.bandCh || 'cloth', [[y[2], y[0]], [y[3], y[1]]], band, at);
  }
}
/** Pointed deco star / badge outline. */
export function star(n, r0, r1) { const p = []; for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n + Math.PI / 2, r = i % 2 ? r1 : r0; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; }
/** Six-sided coffin outline standing on its foot, height h, shoulder width w. */
export function coffinShape(w, h) { return [[-w * 0.32, 0], [w * 0.32, 0], [w * 0.5, h * 0.68], [w * 0.3, h], [-w * 0.3, h], [-w * 0.5, h * 0.68]]; }
