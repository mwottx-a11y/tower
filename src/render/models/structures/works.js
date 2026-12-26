// The estate's industries. Everything that is made, moved, stored or sold under the counter.
// Rule of thumb: while u.work is 1 something obvious moves; when it is 0 the lamps behind the glass go down and the machine stands still.
import { STRUCTS } from '../../../data/structures.js';
import { Rig, THREE, C, LAMP, OPAL, TAU, PI, HALF, INK, INK2, SKIN, yard, port, bottle, awning, inlay, clamp01, ease, damp, flick, show } from './tin.js';

const gild = lvl => (lvl >= 3 ? C.gold : C.brass);

/** n smoke or steam puffs as bones p0..pn, driven by puff() below. */
function puffs(R, name, n, c, r) { for (let i = 0; i < n; i++) { const p = R.part(name + i, { s: 0.0001 }); p.ball('cloth', r, c, { seg: 7, hseg: 4 }); p.ball('cloth', r * 0.7, c, { x: r * 0.75, y: r * 0.3, seg: 5, hseg: 3 }); } }
function puff(bone, x, y, z, k, rise, drift, size) {      // k 0..1 along its life
  bone.position.set(x + drift * k * k, y + rise * k, z - drift * 0.4 * k); show(bone, size * Math.sin(Math.min(1, k * 1.05) * PI) * (0.5 + k)); bone.rotation.y = k * 3;
}

// ───────────────────────────── Moon Dish ─────────────────────────────
export function moondish(lvl) {
  const R = new Rig(), b = R.still, y = yard(b, lvl, 0x5f86d8, 0.94, 0x23397a), pt = port(b, -0.36, -0.36, 0.36), r = [0.36, 0.43, 0.47][lvl - 1], hub = y + [0.42, 0.48, 0.56][lvl - 1], trim = gild(lvl);
  inlay(b, y + 0.002, 0.12, 0.6, 8, C.silver, { half: 0.37, w: 0.13 });
  // tripod, winch box and a pail for the overflow
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + PI / 6; b.rod('metal', [Math.sin(a) * 0.3, y, Math.cos(a) * 0.3], [0, hub - 0.12, 0], 0.03, trim); b.ball('metal', 0.045, trim, { x: Math.sin(a) * 0.3, y: y + 0.02, z: Math.cos(a) * 0.3, seg: 7 }); }
  b.lathe('lacquer', [[0.1, hub - 0.26], [0.12, hub - 0.2], [0.08, hub - 0.12], [0, hub - 0.1]], 0x35549c, { seg: 10 });
  for (let i = 0; i < Math.min(2, lvl); i++) b.at({ x: i ? -0.34 : 0.34, y, z: 0.32 }, q => { q.lathe('metal', [[0.055, 0], [0.075, 0.12], [0.08, 0.125], [0.05, 0.1]], C.silver, { seg: 9 }); q.cyl('glow', 0.066, 0.066, 0.012, C.moon, { y: 0.1, seg: 9, boost: 1.5 }); q.torus('metal', 0.07, 0.007, C.silver, { y: 0.11, arc: PI, seg: 7, tseg: 3 }); });
  const yaw = R.part('yaw', { y: hub }); yaw.box('metal', 0.09, 0.12, 0.09, trim, { y: -0.03 });
  const dish = R.part('dish', { y: 0.05, rx: 0.62 }, yaw);
  const bowl = (q, rr, o, petal) => q.at(o, k => {
    k.lathe('metal', [[0.05, -0.05], [rr * 0.5, 0.0], [rr * 0.82, 0.07 + rr * 0.1], [rr, 0.12 + rr * 0.24], [rr * 1.03, 0.13 + rr * 0.24], [rr * 0.97, 0.13 + rr * 0.24], [rr * 0.79, 0.085 + rr * 0.1], [rr * 0.5, 0.03], [0, 0.015]], 0xe9f0fb, { seg: 20 });
    k.torus('metal', rr * 1.015, 0.018, trim, { y: 0.13 + rr * 0.24, rx: HALF, seg: 22, tseg: 5 });
    if (petal) for (let i = 0; i < 10; i++) k.at({ ry: i * TAU / 10 }, f => f.extrude('metal', [[-0.065, 0], [0.065, 0], [0.045, 0.1], [0, 0.15], [-0.045, 0.1]], 0.016, i % 2 ? C.gold : 0xf2f6ff, { y: 0.12 + rr * 0.24, z: rr * 1.0, rx: 0.95 }));
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3; k.rod('metal', [Math.sin(a) * rr * 0.9, 0.12 + rr * 0.18, Math.cos(a) * rr * 0.9], [0, 0.17 + rr * 0.75, 0], 0.011, trim, { seg: 4 }); }
    k.lathe('metal', [[0, 0.1], [0.05, 0.14], [0.04, 0.19], [0, 0.24]], trim, { y: rr * 0.75 - 0.03, seg: 8 });
  });
  bowl(dish, r, {}, lvl === 3);
  if (lvl >= 2) { const s = R.part('small', { x: 0.33, y: y + 0.34, z: -0.28, rx: 0.5 }); b.rod('metal', [0.33, y, -0.28], [0.33, y + 0.34, -0.28], 0.022, trim); bowl(s, 0.15, {}, false); s.cyl('glow', 0.12, 0.12, 0.01, C.moon, { y: 0.075, seg: 12, boost: 1.3 }); }
  const pool = R.part('pool', { y: 0.03 }, dish);          // the pool of moonlight in the bowl
  pool.lathe('glow', [[r * 0.93, 0.095 + r * 0.17], [r * 0.7, 0.065 + r * 0.07], [r * 0.3, 0.045], [0, 0.04]], 0x5f8fe8, { seg: 18, boost: 1.0 }); pool.lathe('glow', [[r * 0.6, 0.085], [r * 0.25, 0.06], [0, 0.055]], 0xcfe2ff, { seg: 14, boost: 1.35 });
  const bead = R.part('bead', { y: 0.06 + r * 0.75 }, dish); bead.ball('glow', 0.045, 0x7fb2ff, { seg: 8, boost: 1.9 });      // moonlight condenses on the horn and drips into the bowl
  const rip = R.part('ripple', { y: 0.09 }, dish); rip.torus('glow', 0.12, 0.012, 0x7fb2ff, { rx: HALF, seg: 14, tseg: 3, boost: 1.7 });
  return { rig: R, port: pt, muzzle: [0, hub + 0.3, 0], height: hub + 0.55, pool: [C.moon, 0.65, 0.3, 0.001, 0.12],
    animate: (P, u) => (st, dt, t, s) => {
      // crosses the sky with the moon: one slow sweep per minute and a half of night
      const nt = s && s.phase === 'night' ? s.nightT : t * 0.6 + u.ph * 3, sweep = Math.sin(nt * 0.035 - 0.9);
      P.yaw.rotation.y = damp(P.yaw.rotation.y, sweep * 0.75, 2, dt); P.dish.rotation.x = 0.62 + 0.12 * Math.cos(nt * 0.05) + 0.05 * u.done;
      const k = 0.62 + 0.38 * u.work; P.pool.scale.set(k, 1, k); P.pool.position.y = 0.03 + (Math.sin(t * 2.2 + u.ph) * 0.006 + 0.03 * (k - 1)) * u.work; P.pool.rotation.y = t * 0.4;
      const d = st ? u.prog : (t * 0.7) % 1, fall = clamp01((d - 0.72) / 0.28), wake = clamp01(d / 0.45); show(P.bead, u.work * (0.25 + 1.1 * Math.min(1, d * 1.5))); P.bead.position.y = P.bead.o.y - fall * fall * (P.bead.o.y - 0.07); show(P.ripple, u.work * wake * (1 - wake) * 6); 
      if (P.small) { P.small.rotation.y = P.yaw.rotation.y * 1.2; P.small.rotation.x = 0.5; }
    } };
}

// ───────────────────────────── Copper Still ─────────────────────────────
export function still(lvl) {
  const R = new Rig(), b = R.still, y = yard(b, lvl, 0x3f8f86, 1.92, 0x1f5358, 0x2e6c6c), pt = port(b, -0.84, -0.84, 0.5), COP = 0xe08a52, trim = gild(lvl);
  const pot = (x, z, k, n = 15) => b.at({ x, y, z, s: k }, q => {
    // brick firebox with an ember mouth, then the onion and its swan neck
    q.lathe('paint', [[0.42, 0], [0.42, 0.2], [0.38, 0.23], [0, 0.23]], 0x9c4b3c, { seg: 12 }); q.torus('metal', 0.41, 0.025, trim, { y: 0.21, rx: HALF, seg: n, tseg: 3 });
    if (n > 12) q.arch('lacquer', 0, 0.15, 0.08, INK2, { y: 0.02, z: 0.39, seg: 7 }); q.arch('glow', 0, 0.115, 0.09, 0xff8a3c, { y: 0.025, z: 0.395, seg: 7, boost: 1.5 });
    q.lathe('metal', [[0.33, 0.22], [0.4, 0.32], [0.42, 0.42], [0.38, 0.54], [0.24, 0.66], [0.14, 0.76], [0.17, 0.84], [0.17, 0.9], [0.09, 0.98], [0.07, 1.04]], COP, { seg: n });
    q.torus('metal', 0.425, 0.018, trim, { y: 0.42, rx: HALF, seg: n, tseg: 3 }); if (n < 12) return; q.torus('metal', 0.15, 0.02, trim, { y: 0.76, rx: HALF, seg: 12, tseg: 4 });
    q.at({ y: 0.5, z: 0.375, rx: -0.35 }, g => { g.cyl('metal', 0.075, 0.075, 0.03, trim, { rx: HALF, seg: 10 }); g.cyl('paint', 0.06, 0.06, 0.034, C.ivory, { rx: HALF, seg: 10 }); });
  });
  pot(-0.38, 0.12, lvl === 1 ? 1 : 1.06);
  const top = lvl === 1 ? 1.04 : 1.1;
  b.pipe('metal', [[-0.38, y + top - 0.04, 0.12], [-0.36, y + top + 0.16, 0.12], [-0.1, y + top + 0.2, 0.06], [0.3, y + top - 0.02, 0.0], [0.48, y + 0.92, 0.0]], 0.055, COP, { seg: 11, rseg: 7 });
  // the worm: a coil in a glass column standing over the collecting bowl
  const cx = 0.48, cz = 0.0, coil = []; const turns = 4.5; for (let i = 0; i <= 32; i++) { const k = i / 32, a = k * turns * TAU; coil.push([cx + Math.cos(a) * 0.15, y + 0.9 - k * 0.5, cz + Math.sin(a) * 0.15]); }
  b.pipe('metal', coil, 0.022, COP, { seg: 36, rseg: 4 });
  b.cyl('glass', 0.225, 0.225, 0.56, 0xcdf5ff, { x: cx, y: y + 0.66, z: cz, seg: 14, open: true }); for (const h of [0.37, 0.95]) b.torus('metal', 0.23, 0.028, trim, { x: cx, y: y + h, z: cz, rx: HALF, seg: 14, tseg: 4 });
  b.lathe('glass', [[0.1, 0.0], [0.27, 0.05], [0.31, 0.16], [0.28, 0.28], [0.2, 0.36]], 0xdffff8, { x: cx, y, z: cz, seg: 14 }); b.lathe('metal', [[0.3, 0], [0.3, 0.03], [0.2, 0.05], [0.12, 0.05]], trim, { x: cx, y, z: cz, seg: 14 });
  const pool = R.part('pool', { x: cx, y: y + 0.04, z: cz }); pool.lathe('glow', [[0.12, 0.0], [0.245, 0.05], [0.275, 0.12], [0.265, 0.18], [0, 0.185]], OPAL, { seg: 14, boost: 1.0, top: 0x9dfff0 });
  for (let i = 0; i < 4; i++) R.part('bub' + i, { x: cx, y: y + 0.25, z: cz }).add('glow', new THREE.IcosahedronGeometry(0.036, 0), 0xe6fffa, { boost: 1.6 });
  R.part('drip', { x: cx, y: y + 0.38, z: cz }).add('glow', new THREE.OctahedronGeometry(0.036, 0), C.shine, { boost: 2, sy: 1.6 });
  // jugs marked for the druggist
  const jug = (x, z, s = 1) => b.at({ x, y, z, s }, q => { q.lathe('paint', [[0.08, 0], [0.085, 0.1], [0.03, 0.15], [0.025, 0.19]], 0xe7d3a6, { seg: 7 }); q.box('paint', 0.035, 0.035, 0.035, C.wood, { y: 0.195 }); q.cyl('glow', 0.087, 0.087, 0.028, OPAL, { y: 0.06, seg: 7, open: true, boost: 0.9 }); });
  jug(0.2, 0.68); jug(0.42, 0.74, 0.9); if (lvl > 1) jug(-0.72, 0.68, 0.9); if (lvl === 2) jug(0.62, 0.66);
  if (lvl >= 2) {                                          // a doubler: second, smaller pot at the back
    pot(-0.12, -0.6, 0.62, 10); b.pipe('metal', [[-0.12, y + 0.62, -0.6], [0.04, y + 0.78, -0.6], [0.3, y + 0.72, -0.55], [0.46, y + 0.36, -0.42], [0.48, y + 0.2, -0.25]], 0.035, COP, { seg: 9, rseg: 5 });
  }
  if (lvl >= 3) {                                          // and a glass fractionating tower crowned like the Chrysler
    b.at({ x: 0.68, y, z: -0.62 }, q => { q.lathe('metal', [[0.24, 0], [0.2, 0.1], [0.1, 0.12]], trim, { seg: 10 }); for (let i = 0; i < 4; i++) { q.cyl('glow', 0.125, 0.125, 0.1, i % 2 ? 0x9a7bff : OPAL, { y: 0.2 + i * 0.27, seg: 8, open: true, boost: 1.1 }); q.cyl('metal', 0.18, 0.18, 0.045, i % 2 ? COP : trim, { y: 0.33 + i * 0.27, seg: 10 }); } q.cyl('glass', 0.16, 0.16, 1.05, 0xd8fff6, { y: 0.62, seg: 10, open: true }); q.lathe('metal', [[0.2, 1.16], [0.17, 1.25], [0.12, 1.27], [0.11, 1.34], [0.06, 1.36], [0.05, 1.43], [0, 1.7]], trim, { seg: 9 }); });
  }
  const g = R.part('needle', { x: -0.38, y: y + 0.5 * top / 1.04, z: 0.12 + 0.41, rx: -0.35 }); g.box('paint', 0.01, 0.055, 0.008, C.blood, { y: 0.02 });
  puffs(R, 's', 2, 0xe6f4f6, 0.06);
  return { rig: R, port: pt, muzzle: [cx, y + 0.5, cz], height: y + 1.4, pool: [C.shine, 0.85, 0.34, 0.45, 0.25],
    animate: (P, u) => (st, dt, t) => {
      const w = u.work, B = [P.bub0, P.bub1, P.bub2, P.bub3], sw = 0.84 + 0.16 * u.prog; P.pool.scale.set(1, sw * (1 + 0.05 * Math.sin(t * 5) * w), 1); P.pool.rotation.y = t * 0.5;
      for (let i = 0; i < 4; i++) { const k = (u.run * 0.9 + i * 0.27) % 1, a = i * 2.4 + u.ph; B[i].position.set(cx + Math.sin(a) * 0.13 * (1 - k * 0.3), y + 0.16 + k * 0.17, cz + Math.cos(a) * 0.13 * (1 - k * 0.3)); show(B[i], w * (0.5 + 0.8 * k) * (k > 0.93 ? 0.2 : 1)); }
      const d = (u.run * 1.6) % 1; P.drip.position.y = y + 0.42 - d * d * 0.2; show(P.drip, w * clamp01(d * 6) * (d > 0.9 ? 0.3 : 1) + u.done * 0.8);
      P.needle.rotation.z = 1.2 - 2.0 * w * (0.8 + 0.2 * Math.sin(t * 7 + u.ph)); 
      for (let i = 0; i < 2; i++) puff(i ? P.s1 : P.s0, -0.38, y + top + 0.05, 0.12, (u.run * 0.45 + i * 0.5) % 1, 0.55, 0.3, w * 1.1);
    } };
}

// ───────────────────────────── Citrus Press ─────────────────────────────
const fruit = (q, r, c, o, leaf) => q.at(o, k => { k.ball('paint', r, c, { seg: 5, hseg: 4 }); if (leaf) k.box('paint', r * 0.7, r * 0.12, r * 0.4, C.apple, { y: r, rz: 0.4 }); });
export function press(lvl) {
  const R = new Rig(), b = R.still, y = yard(b, lvl, 0xf08a3c, 1.92, 0x3f7d68, 0xeedcae), pt = port(b, -0.84, -0.84, 0.5), trim = gild(lvl), ORG = 0xff9a2e, LEM = 0xffe04a;
  const px = -0.3, pz = -0.18, H = [1.18, 1.3, 1.42][lvl - 1];
  // frame: two fluted columns, a stepped crosshead with a sunburst
  for (const s of [-1, 1]) { b.loft('lacquer', 0.17, 0.26, 0.04, [[0, 0], [0, 0.08], [0.03, 0.1], [0.03, H - 0.08], [0, H - 0.04], [0, H]], 0x2f8a6c, { x: px + s * 0.5, y, z: pz }); b.box('metal', 0.03, H - 0.24, 0.02, trim, { x: px + s * 0.5, y: y + H / 2, z: pz + 0.105 }); }
  b.loft('lacquer', 1.24, 0.34, 0.06, [[0, 0], [0, 0.12], [0.03, 0.14]], 0x2f8a6c, { x: px, y: y + H, z: pz }); b.loft('metal', 1.28, 0.38, 0.06, [[0, 0], [0, 0.03]], trim, { x: px, y: y + H - 0.01, z: pz }); b.loft('lacquer', 0.76, 0.28, 0.06, [[0, 0], [0, 0.09], [0.03, 0.11]], C.ivory, { x: px, y: y + H + 0.14, z: pz });
  b.at({ x: px, y: y + H + 0.03, z: pz + 0.2, rx: -0.15 }, q => { q.fan('metal', 0.25, 7, ORG, C.gold, 0.04); });
  // bed with a fluted reamer; the giant orange sits on it
  b.lathe('metal', [[0.42, 0], [0.42, 0.06], [0.3, 0.1], [0.3, 0.2], [0.42, 0.3], [0.44, 0.34], [0.4, 0.34], [0.3, 0.27]], C.silver, { x: px, y, z: pz, seg: 15 }); b.torus('metal', 0.43, 0.02, trim, { x: px, y: y + 0.34, z: pz, rx: HALF, seg: 15, tseg: 3 }); b.disc('glow', 0.31, 0xff8a1c, { x: px, y: y + 0.275, z: pz, seg: 12, boost: 0.9 });
  const or = R.part('orange', { x: px, y: y + 0.29, z: pz }); or.ball('paint', 0.34, ORG, { y: 0.31, seg: 13, hseg: 9 }); or.cyl('paint', 0.045, 0.06, 0.03, 0x5d8a3a, { y: 0.645, seg: 6 });
  const pl = R.part('plunger', { x: px, y: y + H - 0.12, z: pz }); pl.cyl('metal', 0.06, 0.06, 0.62, C.silver, { y: 0.3, seg: 9 }); pl.lathe('metal', [[0.28, -0.12], [0.33, -0.06], [0.3, 0.0], [0.12, 0.05], [0.06, 0.06]], trim, { seg: 16 }); pl.lathe('metal', [[0, -0.03], [0.28, -0.12]], C.copper, { seg: 12 });
  pl.torus('metal', 0.13, 0.022, C.gold, { y: 0.62, rx: HALF, seg: 11, tseg: 3 }); pl.rod('metal', [-0.13, 0.62, 0], [0.13, 0.62, 0], 0.014, C.gold); pl.rod('metal', [0, 0.62, -0.13], [0, 0.62, 0.13], 0.014, C.gold);
  // juice: spout into a glass churn
  b.pipe('metal', [[px + 0.36, y + 0.17, pz + 0.1], [px + 0.55, y + 0.19, pz + 0.28], [px + 0.64, y + 0.3, pz + 0.36], [px + 0.72, y + 0.28, pz + 0.4]], 0.035, C.silver, { seg: 8, rseg: 5 });
  const jx = 0.42, jz = -0.42, th = [0.42, 0.52, 0.62][lvl - 1];
  b.cyl('glass', 0.19, 0.19, th, 0xfff2d8, { x: jx, y: y + 0.08 + th / 2, z: jz, seg: 12, open: true }); b.lathe('metal', [[0.22, 0], [0.21, 0.08], [0.17, 0.09]], trim, { x: jx, y, z: jz, seg: 11 }); b.lathe('metal', [[0.21, 0], [0.21, 0.04], [0.12, 0.09], [0.04, 0.12], [0, 0.17]], trim, { x: jx, y: y + 0.08 + th, z: jz, seg: 14 });
  const j = R.part('juice', { x: jx, y: y + 0.09, z: jz }); j.cyl('glow', 0.16, 0.16, th - 0.04, 0xff8a1c, { y: (th - 0.04) / 2, seg: 12, boost: 1.1 });
  b.pipe('metal', [[jx - 0.14, y + 0.1 + th, jz], [0.05, y + 0.72, -0.5], [px + 0.1, y + 0.4, pz - 0.36]], 0.03, C.copper, { seg: 7, rseg: 5 });
  // a tray of finished gin rickeys
  b.at({ x: 0.72, y, z: -0.02 }, q => { q.cyl('metal', 0.03, 0.09, 0.22, trim, { y: 0.11, seg: 7, open: true }); q.lathe('metal', [[0.17, 0.215], [0.205, 0.24], [0.19, 0.24], [0, 0.238]], C.silver, { seg: 13 }); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; q.at({ x: Math.sin(a) * 0.1, y: 0.245, z: Math.cos(a) * 0.1 }, k => { k.cyl('glow', 0.036, 0.03, 0.085, i % 2 ? 0xc6ff9a : 0xff9a7a, { y: 0.045, seg: 7, boost: 1.15 }); k.add('paint', new THREE.OctahedronGeometry(0.028, 0), C.apple, { x: 0.03, y: 0.1 }); }); } });
  // crates
  const crate = (x, z, ry, c, n) => b.at({ x, y, z, ry }, q => { q.box('paint', 0.36, 0.03, 0.26, C.wood, { y: 0.02 }); for (const s of [-1, 1]) { q.box('paint', 0.38, 0.14, 0.024, 0xc08a52, { y: 0.09, z: s * 0.13 }); q.box('paint', 0.024, 0.14, 0.26, 0xa87443, { x: s * 0.18, y: 0.09 }); } for (let i = 0; i < n; i++) fruit(q, 0.066, c, { x: ((i % 3) - 1) * 0.105, y: 0.15 + (i > 5 ? 0.075 : 0), z: i > 5 ? 0 : (Math.floor(i / 3) - 0.5) * 0.115 }, i % 4 === 0); });
  crate(-0.68, 0.62, 0.15, ORG, 6); if (lvl > 1) crate(-0.24, 0.7, -0.12, LEM, lvl > 2 ? 4 : 6); else fruit(b, 0.07, LEM, { x: -0.38, y: y + 0.07, z: 0.72 }, true);
  if (lvl > 2) b.at({ x: 0.72, y: y + 0.0, z: -0.72 }, q => { q.lathe('metal', [[0.16, 0], [0.05, 0.08], [0.05, 0.5], [0.21, 0.72], [0, 0.68]], C.gold, { seg: 11 }); for (let i = 0; i < 4; i++) fruit(q, 0.08, i % 2 ? LEM : ORG, { x: Math.sin(i * 2.09) * (i ? 0.1 : 0), y: i ? 0.77 : 0.87, z: Math.cos(i * 2.09) * (i ? 0.1 : 0) }, !i); });
  // THE BUTTON, on its own little stage, and the thumb that was hired for it
  const bx = 0.42, bz = 0.52; b.loft('lacquer', 0.56, 0.56, 0.12, [[0, 0], [0, 0.09], [0.03, 0.12]], INK, { x: bx, y, z: bz }); b.loft('metal', 0.5, 0.5, 0.12, [[0, 0.12], [0, 0.145], [0.02, 0.155]], C.gold, { x: bx, y, z: bz }); b.cyl('metal', 0.185, 0.2, 0.06, C.silver, { x: bx, y: y + 0.18, z: bz, seg: 16 });
  const btn = R.part('btn', { x: bx, y: y + 0.21, z: bz }); btn.lathe('lacquer', [[0.15, -0.06], [0.15, 0.05], [0.12, 0.09], [0, 0.105]], 0xff2436, { seg: 14 }); btn.torus('glow', 0.152, 0.013, 0xff7a6a, { y: 0.02, rx: HALF, seg: 14, tseg: 3, boost: 1.3 });
  const arm = R.part('arm', { x: bx + 0.44, y: y + 0.4, z: bz - 0.05 });   // hinged at the elbow, out to the right
  arm.at({ x: -0.44 }, q => {
    q.rod('metal', [0.44, -0.4, 0.05], [0.44, 0.0, 0.0], 0.05, trim, { seg: 8 });
    q.rod('cloth', [0.46, 0.03, 0], [0.23, 0.17, 0], 0.085, 0x1c2036, { seg: 9 }); q.rod('cloth', [0.25, 0.16, 0], [0.19, 0.195, 0], 0.092, C.white, { seg: 9 }); q.ball('metal', 0.018, C.gold, { x: 0.215, y: 0.165, z: 0.09, seg: 5 });
    q.ball('cloth', 0.115, C.white, { x: 0.1, y: 0.2, seg: 9, sx: 1.1, sy: 0.85 });                             // gloved fist
    for (let i = 0; i < 4; i++) q.ball('cloth', 0.045, i % 2 ? 0xeef0fa : C.white, { x: 0.03, y: 0.21, z: (i - 1.5) * 0.058, seg: 5, hseg: 4, sx: 1.5 });
    q.rod('cloth', [0.06, 0.16, 0.05], [0.0, 0.03, 0.01], 0.05, C.white, { seg: 8 }); q.ball('cloth', 0.052, C.white, { x: 0, y: 0.03, z: 0.01, seg: 8, hseg: 5 });   // the thumb
  });
  return { rig: R, port: pt, muzzle: [bx, y + 0.35, bz], height: y + H + 0.3, pool: [C.orange, 0.8, 0.26, 0.4, 0.3],
    animate: (P, u) => (st, dt, t) => {
      const w = u.work, c = u.prog, down = ease(c < 0.75 ? c / 0.75 : 1 - (c - 0.75) / 0.25) * (st ? Math.max(w, c > 0.02 ? 0.8 : 0) : 1), squash = clamp01((down - 0.45) / 0.55), J = u.jab;
      P.plunger.position.y = P.plunger.o.y - (H - 1.02 + 0.19) * down - 0.03 * J; P.plunger.rotation.y = down * 5;
      P.orange.scale.set(1 + squash * 0.16 + J * 0.06, 1 - squash * 0.3 - J * 0.08, 1 + squash * 0.16 + J * 0.06); P.orange.rotation.y = c * 0.4;
      P.juice.scale.set(1, 0.45 + 0.5 * c + 0.03 * Math.sin(t * 6) * w, 1);
      // the butler's own rhythm, unless somebody more important is pressing
      const own = Math.max(0, Math.sin(u.run * 7.5)), hit = Math.max(own * own * own * w, J); P.arm.rotation.z = -0.1 + 0.32 * (1 - hit) * (0.35 + 0.65 * w + J); P.arm.rotation.y = 0.02 * Math.sin(t * 1.1); P.btn.position.y = P.btn.o.y - 0.055 * clamp01(hit * 1.6 - 0.5);
    } };
}

// ───────────────────────────── Ash Dredge ─────────────────────────────
export function dredge(lvl) {
  const R = new Rig(), b = R.still, y = yard(b, lvl, 0xd9a03a, 0.94, 0x4b4658), pt = port(b, -0.38, -0.38, 0.4), RUST = lvl >= 3 ? 0xb8433a : 0xc4623a, trim = lvl >= 3 ? C.gold : 0xb9a06a;
  // the heap at the front, the house at the back, the ladder between
  b.at({ x: -0.06, y, z: 0.27 }, q => { q.lathe('cloth', [[0.26, 0], [0.2, 0.07], [0.12, 0.13], [0, 0.17]], 0x9a948c, { seg: 9, sz: 0.72 }); q.lathe('cloth', [[0.15, 0], [0.09, 0.07], [0, 0.1]], 0xb4aea6, { x: 0.24, z: 0.04, seg: 7 }); for (let i = 0; i < 4; i++) q.add('cloth', new THREE.DodecahedronGeometry(0.03, 0), 0x77716c, { x: Math.sin(i * 2.4) * 0.24, y: 0.02, z: Math.cos(i * 2.4) * 0.15 }); });
  b.loft('paint', 0.44, 0.36, 0.05, [[0, 0], [0, 0.26], [0.03, 0.28]], RUST, { x: 0.2, y, z: -0.22 }); b.loft('metal', 0.5, 0.42, 0.05, [[0, 0.28], [0, 0.3], [0.08, 0.35]], trim, { x: 0.2, y, z: -0.22 }); b.loft('lacquer', 0.43, 0.35, 0.05, [[0, 0.3], [0.09, 0.37], [0.1, 0.38]], lvl >= 3 ? 0x2b5fa0 : 0x2f7f78, { x: 0.2, y: y + 0.005, z: -0.22 });
  b.box('glow', 0.14, 0.12, 0.02, C.lamp, { x: 0.29, y: y + 0.16, z: -0.035, boost: 1.1 }); for (let i = 0; i < 4; i++) b.box('paint', 0.055, 0.05, 0.012, i % 2 ? INK2 : C.gold, { x: 0.025 + i * 0.055, y: y + 0.05, z: -0.035 });
  const f0 = [0.1, 0.32], f1 = [lvl === 1 ? 0.62 : lvl === 2 ? 0.74 : 0.86, -0.2], bx = -0.16;     // [y, z] of the lower and upper sprockets
  for (const s of [-1, 1]) { b.rod('paint', [bx + s * 0.1, y + f0[0], f0[1]], [bx + s * 0.1, y + f1[0], f1[1]], 0.024, lvl >= 3 ? C.gold : 0x5d6b92, { seg: 5 }); b.rod('metal', [bx + s * 0.13, y, -0.38], [bx + s * 0.1, y + f1[0], f1[1]], 0.024, trim, { seg: 5 }); b.rod('metal', [bx + s * 0.13, y, 0.0], [bx + s * 0.1, y + f1[0], f1[1]], 0.02, trim, { seg: 5 }); }
  const sprocket = (n, p, r) => { const w = R.part(n, { x: bx, y: y + p[0], z: p[1] }); w.tube('metal', r, r, -0.07, 0.07, 0x7a8296, { ry: HALF, seg: 10 }); for (let i = 0; i < 6; i++) w.box('metal', 0.17, r * 2.4, 0.03, trim, { rx: i * PI / 6 }); };
  sprocket('w0', f0, 0.06); sprocket('w1', f1, 0.075);
  const N = 7, bucket = 0xffb52e; for (let i = 0; i < N; i++) { const k = R.part('b' + i, { x: bx }); k.loft('lacquer', 0.19, 0.12, 0.02, [[0.05, -0.055], [0.025, -0.05], [0, 0.05]], bucket, { open: true }); k.loft('cloth', 0.17, 0.1, 0.02, [[0, 0.03], [0.03, 0.06]], 0xcfc8bd); }
  // chute and hopper
  b.at({ x: bx + 0.22, y: y + f1[0] - 0.13, z: -0.2 }, q => q.box('metal', 0.24, 0.02, 0.14, trim, { rz: -0.6 })); if (lvl >= 2) { b.cyl('metal', 0.035, 0.045, 0.34, 0x5a627a, { x: 0.33, y: y + 0.48, z: -0.3, seg: 8 }); b.torus('metal', 0.045, 0.014, C.gold, { x: 0.33, y: y + 0.65, z: -0.3, rx: HALF, seg: 9, tseg: 4 }); }
  if (lvl >= 3) { b.lathe('metal', [[0.03, 0], [0.12, 0.12], [0.15, 0.2], [0.16, 0.22], [0.1, 0.18]], C.gold, { x: 0.14, y: y + 0.36, z: -0.2, seg: 10 }); b.fan('metal', 0.12, 5, C.gold, RUST, 0.03, { x: 0.29, y: y + 0.24, z: -0.02 }); }
  const lamp = R.part('lamp', { x: bx, y: y + f1[0] + 0.12, z: f1[1] + 0.02 }); lamp.tube('metal', 0.04, 0.06, -0.04, 0.06, trim, { seg: 8 }); lamp.tube('glow', 0.05, 0.05, 0.05, 0.065, C.lamp, { seg: 8, boost: 2.2 });
  puffs(R, 's', 2, 0xa8a29a, 0.045);
  const dy = f1[0] - f0[0], dz = f1[1] - f0[1], len = Math.hypot(dy, dz), uy = dy / len, uz = dz / len, rr = 0.1, arc = PI * rr, loop = 2 * (len + arc), lean = Math.atan2(-uz, uy);
  return { rig: R, port: pt, muzzle: [bx, y + f1[0], f1[1]], height: y + f1[0] + 0.25,
    animate: (P, u) => { const bk = []; for (let i = 0; i < N; i++) bk.push(P['b' + i]); return (st, dt, t) => {
      const w = u.work, clank = Math.sin(u.run * 21) * 0.004 * w;
      for (let i = 0; i < N; i++) {                          // round the racetrack: up the front face, over the top, down the back
        let d = (u.run * 0.42 + loop * i / N + clank) % loop, a, py, pz; const q = bk[i];
        // normal pointing up-forward from the ladder
        const ny = -uz, nz = uy;
        if (d < len) { py = f0[0] + uy * d + ny * rr; pz = f0[1] + uz * d + nz * rr; a = 0; }
        else if (d < len + arc) { const g = (d - len) / rr; py = f1[0] + (ny * Math.cos(g) + uy * Math.sin(g)) * rr; pz = f1[1] + (nz * Math.cos(g) + uz * Math.sin(g)) * rr; a = g; }
        else if (d < 2 * len + arc) { const e = d - len - arc; py = f1[0] - uy * e - ny * rr; pz = f1[1] - uz * e - nz * rr; a = PI; }
        else { const g = (d - 2 * len - arc) / rr; py = f0[0] - (ny * Math.cos(g) + uy * Math.sin(g)) * rr; pz = f0[1] - (nz * Math.cos(g) + uz * Math.sin(g)) * rr; a = PI + g; }
        q.position.y = y + py; q.position.z = pz; q.rotation.x = -a - lean * 0.35;
      }
      P.w0.rotation.x = P.w1.rotation.x = -u.run * 4.2; P.lamp.rotation.y = Math.sin(t * 0.7 + u.ph) * 0.5; P.lamp.rotation.x = 0.35;
      for (let i = 0; i < 2; i++) puff(i ? P.s1 : P.s0, i ? bx : 0.33, y + (i ? 0.16 : 0.66), i ? 0.3 : -0.3, (u.run * (i ? 0.9 : 0.55) + i * 0.4) % 1, i ? 0.14 : 0.4, i ? 0.16 : 0.2, lvl === 1 && !i ? 0 : w);
    }; } };
}

// ───────────────────────────── Silver Foundry ─────────────────────────────
export function foundry(lvl) {
  const R = new Rig(), b = R.still, y = yard(b, lvl, 0x9a4a3a, 1.92, 0x3c3852, 0x4d4866), pt = port(b, -0.84, -0.84, 0.55), trim = gild(lvl), BR = lvl >= 3 ? 0x7d3040 : 0xa8503e, BR2 = lvl >= 3 ? 0x5a2234 : 0x8a4036;
  const fx = -0.22, fz = -0.3, h1 = 0.44 + lvl * 0.03;
  // stepped furnace, a ziggurat with a fire in it
  b.loft('paint', 1.2, 0.98, 0.14, [[0, 0], [0, h1]], BR, { x: fx, y, z: fz }); b.loft('metal', 1.24, 1.02, 0.14, [[0, h1], [0, h1 + 0.035], [0.02, h1 + 0.045]], trim, { x: fx, y, z: fz }); b.loft('lacquer', 1.14, 0.92, 0.12, [[0, h1 + 0.04], [0, h1 + 0.055]], 0x54263a, { x: fx, y, z: fz });
  b.loft('paint', 0.9, 0.72, 0.12, [[0, h1 + 0.04], [0, h1 + 0.24]], BR2, { x: fx, y, z: fz - 0.04 }); b.loft('metal', 0.93, 0.75, 0.12, [[0, h1 + 0.24], [0, h1 + 0.27], [0.02, h1 + 0.28]], trim, { x: fx, y, z: fz - 0.04 }); b.loft('lacquer', 0.84, 0.66, 0.1, [[0, h1 + 0.27], [0, h1 + 0.29]], 0x54263a, { x: fx, y, z: fz - 0.04 });
  b.loft('paint', 0.6, 0.46, 0.1, [[0, h1 + 0.28], [0, h1 + 0.42], [0.06, h1 + 0.46]], BR, { x: fx, y, z: fz - 0.08 });
  for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) b.box('paint', 0.06, h1 - 0.05, 0.03, BR2, { x: fx + (i - 2.5) * 0.19, y: y + h1 / 2, z: fz + 0.49 });
  b.at({ x: fx, y: y + 0.03, z: fz + 0.48 }, q => { q.arch('metal', 0.23, 0.3, 0.1, trim, { seg: 10 }); q.arch('lacquer', 0, 0.24, 0.05, 0x2a1016, { seg: 10 }); q.box('metal', 0.62, 0.05, 0.16, trim, { y: -0.01, z: 0.04 }); for (let i = 1; i < 6; i++) q.box('metal', 0.03, 0.08, 0.06, C.gold, { x: Math.cos(i * PI / 6) * 0.3, y: Math.sin(i * PI / 6) * 0.3, z: 0.04, rz: i * PI / 6 - HALF }); });
  const fire = R.part('fire', { x: fx, y: y + 0.04, z: fz + 0.51 }); fire.arch('glow', 0, 0.21, 0.02, 0xff7a2e, { seg: 9, boost: 1.5 }); fire.arch('glow', 0, 0.13, 0.03, 0xffd36b, { seg: 7, boost: 1.8 });
  for (let i = 0; i < 2; i++) b.box('glow', 0.16, 0.06, 0.02, 0xff8a3c, { x: fx + (i ? 0.2 : -0.2), y: y + h1 + 0.14, z: fz + 0.325, boost: 1.2 });
  // chimneys
  const tops = []; const chim = (x, z, h, r) => { b.lathe('paint', [[r * 1.35, 0], [r * 1.3, 0.08], [r, 0.12], [r * 0.82, h - 0.12]], BR2, { x, y, z, seg: 10 }); b.cyl('paint', r * 0.92, r * 0.95, 0.07, C.ivory, { x, y: y + h * 0.62, z, seg: 10, open: true }); b.lathe('metal', [[r * 0.85, h - 0.14], [r * 1.15, h - 0.08], [r * 1.2, h - 0.02], [r * 0.8, h], [r * 0.7, h - 0.06], [0, h - 0.06]], trim, { x, y, z, seg: 10 }); tops.push([x, y + h, z]); };
  chim(fx - 0.3, fz - 0.42, 1.36, 0.125); if (lvl >= 2) chim(fx + 0.3, fz - 0.42, 1.56, 0.125); if (lvl >= 3) chim(fx, fz - 0.44, 1.84, 0.14);
  // crucible on a jib, tilting into the moulds
  const cx = 0.62, cz = 0.0; b.rod('metal', [cx + 0.18, y, cz - 0.3], [cx + 0.18, y + 0.86, cz - 0.3], 0.045, trim, { seg: 8 }); b.rod('metal', [cx + 0.18, y + 0.84, cz - 0.3], [cx, y + 0.84, cz], 0.03, trim); b.rod('metal', [cx + 0.18, y + 0.5, cz - 0.3], [cx + 0.05, y + 0.82, cz - 0.08], 0.02, trim); for (const s of [-1, 1]) b.rod('metal', [cx, y + 0.84, cz], [cx + s * 0.17, y + 0.56, cz], 0.012, C.silver, { seg: 4 });
  const cr = R.part('cruc', { x: cx, y: y + 0.56, z: cz }); cr.lathe('metal', [[0, -0.2], [0.11, -0.19], [0.155, -0.08], [0.17, 0.05], [0.185, 0.06], [0.14, 0.05]], 0x6a7288, { seg: 13 }); cr.cyl('glow', 0.145, 0.14, 0.02, 0xffe9c0, { y: 0.035, seg: 12, boost: 1.7 }); cr.torus('metal', 0.172, 0.018, trim, { y: 0.0, rx: HALF, seg: 13, tseg: 4 });
  const pour = R.part('pour', { x: cx, y: y + 0.16, z: cz + 0.2 }); pour.cyl('glow', 0.02, 0.032, 0.36, 0xfff3d8, { y: 0.18, seg: 6, boost: 2 });
  b.loft('paint', 0.42, 0.3, 0.04, [[0, 0], [0, 0.1], [0.02, 0.12]], 0x4a4560, { x: cx, y, z: cz + 0.24 }); const hot = R.part('hot', { x: cx, y: y + 0.122, z: cz + 0.24 }); hot.box('glow', 0.3, 0.014, 0.07, 0xffc27a, { z: -0.06, boost: 1.5 }); hot.box('glow', 0.3, 0.014, 0.07, 0xffc27a, { z: 0.06, boost: 1.5 });
  // ingots: the reason anyone puts up with the smoke
  const ingot = (x, yy, z, ry) => b.loft('metal', 0.24, 0.12, 0.008, [[0, 0], [0.024, 0.065]], 0xf1f5fc, { x, y: y + yy, z, ry }); b.box('paint', 0.62, 0.035, 0.34, C.wood, { x: -0.42, y: y + 0.018, z: 0.68 });
  const stack = [3, 6, 9][lvl - 1]; let left = stack; for (let layer = 0; layer < 3 && left > 0; layer++) { const n = Math.min(left, layer === 0 ? 4 : 3 - (layer - 1)); for (let i = 0; i < n; i++) if (layer % 2) ingot(-0.42 + (i - (n - 1) / 2) * 0.15, 0.036 + layer * 0.066, 0.68, HALF); else ingot(-0.55 + (i % 2) * 0.27, 0.036 + layer * 0.066, 0.61 + Math.floor(i / 2) * 0.14, 0); left -= n; }
  // George Wilson, finding it soothing
  const g = R.part('george', { x: 0.24, y, z: 0.62, ry: 0.75, s: 1.12 });
  g.lathe('cloth', [[0.075, 0], [0.08, 0.03], [0.07, 0.14], [0.09, 0.25], [0.05, 0.29], [0, 0.3]], 0x4f77b8, { seg: 8 }); g.box('cloth', 0.1, 0.17, 0.02, 0x7a5a44, { y: 0.13, z: 0.078 }); g.ball('paint', 0.062, SKIN, { y: 0.345, seg: 8 }); g.ball('cloth', 0.068, 0xd8b56a, { y: 0.355, z: -0.006, seg: 8, hseg: 3, arc: 1.4 }); g.box('cloth', 0.08, 0.012, 0.05, 0x3a4a6e, { y: 0.385, z: 0.055 });
  const ham = R.part('ham', { x: 0.0, y: 0.25, z: 0.03 }, g); for (const s of [-1, 1]) ham.rod('cloth', [s * 0.085, 0, -0.02], [0.02 * s, 0.03, 0.12], 0.024, 0x4f77b8, { seg: 5 }); ham.rod('paint', [0, 0.02, 0.1], [0, 0.07, 0.32], 0.012, C.wood, { seg: 5 }); ham.box('metal', 0.06, 0.13, 0.065, C.silver, { y: 0.075, z: 0.32, rx: 0.2 });
  b.at({ x: 0.45, y, z: 0.76 }, q => { q.loft('paint', 0.16, 0.16, 0.03, [[0, 0], [0.02, 0.1]], C.wood); q.loft('metal', 0.22, 0.12, 0.03, [[0.05, 0.1], [0.05, 0.13], [0, 0.16], [0, 0.2]], 0x7a8296); q.box('glow', 0.11, 0.02, 0.05, 0xffa860, { y: 0.21, boost: 1.4 }); });
  puffs(R, 's', 2 + lvl, 0xb9b3c4, 0.1);
  return { rig: R, port: pt, muzzle: [cx, y + 0.5, cz], height: y + [1.4, 1.6, 1.88][lvl - 1], pool: [0xff8a3c, 0.95, 0.42, fx, fz + 0.95],
    animate: (P, u) => { const S = []; for (let i = 0; i < 2 + lvl; i++) S.push(P['s' + i]); return (st, dt, t) => {
      const w = u.work, f = 0.5 + 0.5 * w; P.fire.scale.set(f * (0.94 + 0.08 * Math.sin(t * 11 + u.ph)), f * (0.92 + 0.12 * Math.sin(t * 14.3) * w), 1);
      const p = u.prog, tilt = ease((p - 0.72) / 0.1) * (1 - ease((p - 0.95) / 0.05)) * clamp01(w * 2); P.cruc.rotation.x = 0.95 * tilt + Math.sin(t * 1.3) * 0.03 * w; P.pour.scale.set(Math.max(0.001, clamp01(tilt * 3 - 2)), Math.max(0.001, clamp01(tilt * 3 - 2)), Math.max(0.001, clamp01(tilt * 3 - 2)));
      show(P.hot, clamp01(Math.max(u.done * 1.4, clamp01((p - 0.8) * 8) * w)));
      const beat = (u.run * 1.25) % 1, up = beat < 0.7 ? ease(beat / 0.7) : 1 - ease((beat - 0.7) / 0.12); P.ham.rotation.x = 0.35 - 1.7 * up * w; P.george.rotation.x = 0.12 * (1 - up) * w; P.george.position.y = P.george.o.y;
      for (let i = 0; i < S.length; i++) { const c = tops[i % tops.length]; puff(S[i], c[0], c[1] - 0.03, c[2], (u.run * 0.36 + i / S.length) % 1, 0.75, 0.45, w); }
    }; } };
}

// ───────────────────────────── Speakeasy ─────────────────────────────
export function speakeasy(lvl) {
  const R = new Rig(), b = R.still, y = yard(b, lvl, 0xd76a86, 1.92, 0x3a3160, 0xcdbbe0), pt = port(b, -0.84, -0.84, 0.55), trim = gild(lvl), WALL = 0xffe6cf, TEAL = 0x2f9a94;
  const X = -0.14, W = 1.36, Z = -0.22, D = 1.2, F = Z + D / 2, h = 0.62;
  b.loft('paint', W, D, 0.2, [[0, 0], [0, 0.1]], TEAL, { x: X, y, z: Z, round: 2 }); b.loft('paint', W - 0.03, D - 0.03, 0.2, [[0, 0.1], [0, h]], WALL, { x: X, y, z: Z, round: 2 }); b.loft('metal', W + 0.05, D + 0.05, 0.22, [[0, h], [0, h + 0.03], [0.02, h + 0.045]], trim, { x: X, y, z: Z, round: 2 });
  let roof = h + 0.045;
  if (lvl >= 2) {                                          // rooms upstairs, for conversation
    const h2 = 0.46; b.loft('paint', W - 0.2, D - 0.24, 0.18, [[0, roof], [0, roof + h2]], lvl >= 3 ? 0xffd2d8 : WALL, { x: X, y, z: Z - 0.06, round: 2 }); b.loft('metal', W - 0.14, D - 0.18, 0.19, [[0, roof + h2], [0, roof + h2 + 0.03], [0.02, roof + h2 + 0.045]], trim, { x: X, y, z: Z - 0.06, round: 2 });
    b.loft('lacquer', W - 0.06, D - 0.06, 0.18, [[0, h + 0.04], [0, h + 0.056]], TEAL, { x: X, y, z: Z });
    for (let i = 0; i < 4; i++) b.at({ x: X + (i - 1.5) * 0.25, y: y + roof + 0.12, z: F - 0.185 }, q => { q.box('glow', 0.13, 0.18, 0.02, i === 2 ? C.lavender : C.lamp, { y: 0.09, boost: 1.05 }); q.arch('glow', 0, 0.065, 0.02, i === 2 ? C.lavender : C.lamp, { y: 0.18, seg: 5, boost: 1.05 }); q.box('metal', 0.17, 0.02, 0.04, trim, { y: -0.01 }); if (i === 1) q.box('lacquer', 0.045, 0.1, 0.022, 0x3a2550, { x: 0.02, y: 0.06 }); });
    roof += h2 + 0.045;
  }
  // front: two windows with apothecary jars, a door, a scalloped awning, and a sign that means what it says
  for (const s of [-1, 1]) { const x = X + s * 0.38; b.box('metal', 0.42, 0.36, 0.03, trim, { x, y: y + 0.31, z: F }); b.box('glow', 0.37, 0.31, 0.03, 0xffe2a8, { x, y: y + 0.31, z: F + 0.006, boost: 0.92 }); const J = s < 0 ? [C.coral, 0x59c2a8] : [C.lavender, C.orange]; for (let i = 0; i < 2; i++) b.lathe('lacquer', [[0.03, 0], [0.06, 0.05], [0.065, 0.11], [0.025, 0.15], [0.035, 0.18], [0, 0.22]], J[i], { x: x + (i - 0.5) * 0.17, y: y + 0.16, z: F + 0.04, seg: 6 }); }
  b.box('lacquer', 0.24, 0.42, 0.03, TEAL, { x: X, y: y + 0.21, z: F + 0.0 }); b.box('glow', 0.14, 0.2, 0.034, C.lamp, { x: X, y: y + 0.28, z: F, boost: 0.95 });
  awning(b, 1.26, 0.24, 0.1, 9, 0xe8566e, C.ivory, { x: X, y: y + h - 0.02, z: F - 0.02 });
  const sz = lvl === 1 ? F - 0.06 : F - 0.2; b.at({ x: X, y: y + (lvl === 1 ? h + 0.05 : h + 0.045 + 0.505), z: sz, rx: -0.3 }, q => { q.loft('lacquer', 1.02, 0.05, 0.02, [[0, 0], [0, 0.29], [0.02, 0.31]], INK); q.loft('metal', 1.07, 0.03, 0.02, [[0, -0.015], [0, 0.325]], trim, { z: -0.014 }); q.letters('glow', 'DRUGS', 0xff6f8f, { y: 0.15, z: 0.03, s: 0.2, boost: 1.9, weight: 0.2 }); });
  if (lvl === 1) { b.loft('lacquer', W - 0.08, D - 0.08, 0.18, [[0, h + 0.04], [0, h + 0.06]], TEAL, { x: X, y, z: Z }); roof += 0.015; } else b.loft('lacquer', W - 0.28, D - 0.32, 0.16, [[0, roof - 0.005], [0, roof + 0.015]], TEAL, { x: X, y, z: Z - 0.06 });
  inlay(b, y + roof + 0.017, 0.2, 0.9, 12, C.ivory, { x: X, z: Z - 0.06, half: lvl === 1 ? 0.48 : 0.36, w: 0.09 });
  // mortar and pestle, for the look of the thing
  b.at({ x: X - 0.36, y: y + roof, z: Z - 0.14, s: 1 }, q => { q.lathe('metal', [[0.1, 0], [0.1, 0.04], [0.06, 0.07], [0.13, 0.13], [0.17, 0.27], [0.18, 0.29], [0.14, 0.28], [0, 0.18]], C.gold, { seg: 12 }); }); const pes = R.part('pestle', { x: X - 0.36, y: y + roof + 0.2, z: Z - 0.14, rz: -0.45 }); pes.lathe('paint', [[0, 0], [0.045, 0.02], [0.03, 0.08], [0.025, 0.28], [0.045, 0.33], [0, 0.37]], C.ivory, { seg: 8 });
  // round the side: a lower door, a lavender light, and a pair of eyes that would like to know who sent you
  const sx = 0.72, sF = 0.3; b.loft('paint', 0.42, 0.86, 0.06, [[0, 0], [0, 0.5]], 0x4b2a5c, { x: sx, y, z: sF - 0.43 }); b.loft('metal', 0.46, 0.9, 0.06, [[0, 0.5], [0, 0.53], [0.02, 0.54]], trim, { x: sx, y, z: sF - 0.43 }); b.loft('lacquer', 0.36, 0.8, 0.05, [[0, 0.53], [0, 0.555]], 0x6b3a86, { x: sx, y, z: sF - 0.43 });
  b.at({ x: sx, y, z: sF + 0.0 }, q => { q.box('glow', 0.34, 0.3, 0.02, 0xc79cff, { y: 0.17, boost: 1.35 }); q.arch('glow', 0, 0.17, 0.02, 0xc79cff, { y: 0.32, seg: 9, boost: 1.35 }); q.arch('metal', 0.17, 0.205, 0.06, C.gold, { y: 0.32, seg: 9 }); q.box('metal', 0.36, 0.05, 0.16, C.gold, { y: 0.02, z: 0.07 }); });
  const door = R.part('door', { x: sx - 0.13, y: y + 0.04, z: sF + 0.02 }); door.box('lacquer', 0.26, 0.28, 0.035, 0x8f2348, { x: 0.13, y: 0.14 }); door.arch('lacquer', 0, 0.13, 0.035, 0x8f2348, { x: 0.13, y: 0.28, seg: 8 }); for (let i = 0; i < 3; i++) door.box('metal', 0.02, 0.1, 0.04, C.gold, { x: 0.06 + i * 0.07, y: 0.09 }); door.ball('metal', 0.018, C.gold, { x: 0.23, y: 0.14, z: 0.025, seg: 5 });
  door.box('metal', 0.18, 0.1, 0.042, C.gold, { x: 0.13, y: 0.28 }); door.box('glow', 0.14, 0.06, 0.05, 0xfff0c0, { x: 0.13, y: 0.28, boost: 1.4 }); for (const s of [-1, 1]) door.ball('lacquer', 0.02, 0x20142c, { x: 0.13 + s * 0.032, y: 0.28, z: 0.024, seg: 6, hseg: 4 });
  const slot = R.part('slot', { x: 0.13, y: 0.28, z: 0.03 }, door); slot.box('metal', 0.15, 0.07, 0.012, 0x8a5a2a); slot.box('metal', 0.03, 0.02, 0.02, C.gold, { x: 0.05 });
  const sign = R.part('sign', { x: sx, y: y + 0.55, z: sF - 0.06, rx: -0.25 }); sign.extrude('glow', [[-0.13, 0.26], [0.13, 0.26], [0.02, 0.11], [0.02, 0.03], [0.08, 0], [-0.08, 0], [-0.02, 0.03], [-0.02, 0.11]], 0.03, C.lavender, { boost: 1.6 }); sign.extrude('glow', [[-0.08, 0.235], [0.08, 0.235], [0.0, 0.135]], 0.04, 0xff9a7a, { boost: 1.8 }); sign.ball('glow', 0.028, C.apple, { x: 0.05, y: 0.26, z: 0.02, seg: 6, boost: 1.5 });
  // crates of "tonic", and on the third level a roof garden
  b.at({ x: 0.72, y, z: 0.72, ry: 0.2 }, q => { q.box('paint', 0.3, 0.15, 0.2, 0xc08a52, { y: 0.075 }); for (let i = 0; i < 3; i++) bottle(q, 0.17, 0.034, { x: (i - 1) * 0.085, y: 0.1, seg: 6 }, i === 1 ? C.lavender : 0x59c2a8, C.gold, C.ivory); });
  if (lvl >= 2) for (const s of [-1, 1]) b.at({ x: X + s * 0.62, y, z: F + 0.2 }, q => { q.loft('paint', 0.15, 0.15, 0.03, [[0.02, 0], [0, 0.12]], TEAL); q.ball('paint', 0.1, 0x3f9a5c, { y: 0.2, seg: 8 }); q.ball('paint', 0.07, 0x54b56e, { y: 0.31, seg: 7 }); });
  if (lvl >= 3) { const P0 = [[X - 0.56, F - 0.3], [X + 0.56, F - 0.3], [X + 0.56, Z - 0.5], [X - 0.56, Z - 0.5]]; P0.forEach(([px, pz], i) => { const q = P0[(i + 1) % 4]; b.rod('metal', [px, y + roof, pz], [px, y + roof + 0.34, pz], 0.014, C.gold, { seg: 5 }); for (let k = 0; k < 4; k++) { const u = (k + 0.5) / 4, sag = Math.sin(u * PI) * 0.1; b.add('glow', new THREE.OctahedronGeometry(0.034, 0), [C.coral, LAMP, C.lavender, OPAL][(k + i) % 4], { x: px + (q[0] - px) * u, y: y + roof + 0.33 - sag, z: pz + (q[1] - pz) * u, boost: 1.8 }); } });
    b.at({ x: X + 0.3, y: y + roof, z: Z - 0.2 }, q => { q.cyl('metal', 0.02, 0.02, 0.36, C.gold, { y: 0.18, seg: 5 }); for (let i = 0; i < 8; i++) q.sheet('cloth', 1, 1, (u, v) => { const a = -(i + u) * PI / 4; return [Math.cos(a) * 0.27 * (1 - v), 0.3 + v * 0.13, Math.sin(a) * 0.27 * (1 - v)]; }, i % 2 ? C.coral : C.ivory, { both: true }); q.cyl('paint', 0.13, 0.13, 0.02, C.ivory, { y: 0.14, seg: 10 }); }); }
  return { rig: R, port: pt, muzzle: [sx, y + 0.3, sF + 0.2], height: y + roof + 0.35, pool: [0xc79cff, 0.8, 0.45, sx, sF + 0.35],
    animate: (P, u) => { let peep = 0, wait = 1; return (st, dt, t) => {
      const w = u.work; wait -= dt * (0.3 + w); if (wait < 0) { peep = 1; wait = 2.4 + flick(t) * 2; } if (u.done > 0.95) peep = 1; peep = Math.max(0, peep - dt * 0.8);
      const o = clamp01(Math.sin(peep * PI) * 2) * u.live; P.slot.position.x = P.slot.o.x + 0.13 * o; P.slot.scale.x = 1 - 0.7 * o;
      P.door.rotation.y = -1.25 * ease(u.done * 1.5) - 0.12 * w * (0.5 + 0.5 * Math.sin(t * 1.7));
      const n = flick(Math.floor(t * 9) + u.ph) > 0.94 ? 0.86 : 1; show(P.sign, (0.6 + 0.4 * w) * n * (1 + 0.12 * u.done)); P.pestle.rotation.y = u.run * 3; P.pestle.rotation.z = -0.45;
    }; } };
}

// ───────────────────────────── Wine Cellar ─────────────────────────────
export function cellar(lvl) {
  const R = new Rig(), b = R.still, y = yard(b, lvl, 0x8c2f4e, 0.94, 0x4a3a5e, 0x64517a), pt = port(b, -0.38, -0.38, 0.5), trim = gild(lvl), BR = 0xa85a5e, W = lvl === 1 ? 0.33 : 0.36, up = [0.12, 0.17, 0.2][lvl - 1], z0 = -0.36, z1 = 0.14, D = z1 - z0, zc = (z0 + z1) / 2;
  // a barrel vault, banded in brass like the barrel it is
  b.box('paint', W * 2, up, D, BR, { y: y + up / 2, z: zc }); b.arch('paint', 0, W, D, BR, { y: y + up, z: zc, seg: 14 }); for (const z of [z0 + 0.05, zc, z1 - 0.03]) { b.arch('metal', W - 0.01, W + 0.025, 0.05, trim, { y: y + up, z, seg: 14 }); for (const s of [-1, 1]) b.box('metal', 0.03, up, 0.05, trim, { x: s * W, y: y + up / 2, z }); }
  b.arch('paint', 0, W - 0.03, 0.03, C.cream, { y: y + up, z: z1 + 0.005, seg: 14 }); b.box('paint', W * 2 - 0.06, up, 0.03, C.cream, { y: y + up / 2, z: z1 + 0.005 });
  // doors under an arch, with a grape-coloured glow behind
  const dw = 0.17, dh = up + 0.05; b.box('glow', dw * 2, dh, 0.02, 0xffb46b, { y: y + dh / 2, z: z1 + 0.015, boost: 0.9 }); b.arch('glow', 0, dw, 0.02, 0xffb46b, { y: y + dh, z: z1 + 0.015, seg: 8, boost: 0.9 }); b.arch('metal', dw, dw + 0.035, 0.06, trim, { y: y + dh, z: z1 + 0.03, seg: 9 });
  for (const s of [-1, 1]) { const d = R.part(s < 0 ? 'dl' : 'dr', { x: s * dw, y, z: z1 + 0.035 }); d.box('lacquer', dw - 0.005, dh, 0.03, 0x7d2440, { x: -s * dw / 2, y: dh / 2 }); d.extrude('lacquer', [0, 1, 2, 3, 4].map(i => [-s * dw + s * Math.cos(i * HALF / 4) * dw, dh + Math.sin(i * HALF / 4) * dw]).concat([[-s * dw, dh]]), 0.03, 0x7d2440); for (const hh of [0.05, dh - 0.01]) d.box('metal', dw - 0.02, 0.025, 0.036, trim, { x: -s * dw / 2, y: hh }); d.torus('metal', 0.022, 0.007, C.gold, { x: -s * (dw - 0.035), y: dh * 0.55, z: 0.022, seg: 8, tseg: 3 }); }
  b.at({ y: y + up + W * 0.78, z: z1 + 0.03 }, q => { for (let i = 0; i < 6; i++) q.ball('lacquer', 0.026, 0x8a4fc0, { x: [-0.045, 0, 0.045, -0.022, 0.022, 0][i], y: [0.02, 0.02, 0.02, -0.02, -0.02, -0.06][i], seg: 5, hseg: 4 }); q.box('paint', 0.06, 0.015, 0.02, C.apple, { y: 0.055, rz: 0.3 }); });
  // barrels out front fill as the cellar does (three of them count the stock)
  const keg = (q, r, L) => { q.at({ rx: HALF }, k => { k.lathe('paint', [[0, -L / 2], [r * 0.8, -L / 2], [r, -L * 0.15], [r, L * 0.15], [r * 0.8, L / 2], [0, L / 2]], 0xb5743c, { seg: 10 }); }); for (const z of [-0.3, 0.3]) q.tube('metal', r * 0.98, r * 0.98, L * z - 0.012, L * z + 0.012, trim, { seg: 10, open: true }); q.ball('metal', 0.016, C.gold, { z: L / 2, seg: 5, hseg: 3 }); };
  const kr = 0.085, spots = [[-0.33, kr, 0.34], [-0.15, kr, 0.36], [-0.24, kr * 2.75, 0.35]]; spots.forEach(([x, yy, z], i) => keg(R.part('keg' + i, { x, y: y + yy, z }), kr, 0.2));
  // the rack
  b.at({ x: 0.3, y, z: 0.33 }, q => { q.box('paint', 0.25, 0.03, 0.16, C.wood, { y: 0.02 }); for (const s of [-1, 1]) q.box('paint', 0.022, 0.26, 0.16, C.wood, { x: s * 0.12, y: 0.13 }); q.box('paint', 0.25, 0.018, 0.16, C.wood, { y: 0.135 }); for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) q.at({ x: (i - 1) * 0.073, y: 0.07 + r * 0.11, z: 0 }, k => { k.tube('lacquer', 0.03, 0.03, -0.08, 0.05, (i + r) % 2 ? 0x1c9159 : 0x7d2b4e, { seg: 6 }); k.tube('metal', 0.013, 0.015, 0.05, 0.12, C.gold, { seg: 5 }); }); });
  if (lvl >= 2) { b.loft('metal', 0.26, 0.24, 0.04, [[0, 0], [0, 0.05], [0.04, 0.07]], trim, { y: y + up + W, z: zc }); b.at({ y: y + up + W + 0.07, z: zc, rx: 0 }, q => bottle(q, lvl === 2 ? 0.42 : 0.56, lvl === 2 ? 0.085 : 0.1, { seg: 10 }, 0x7d2b4e, C.gold, C.cream)); }
  if (lvl >= 3) { for (const s of [-1, 1]) b.at({ x: s * 0.24, y: y + up + W * 0.72, z: zc, rz: -s * 0.7 }, q => { q.loft('metal', 0.2, 0.2, 0.04, [[0, 0], [0.05, 0.12], [0.09, 0.14]], C.gold); q.ball('glow', 0.045, 0xffb46b, { y: 0.17, seg: 7, boost: 1.6 }); }); b.at({ y: y + up, z: z1 + 0.03 }, q => { for (let i = 0; i < 7; i++) { const a = (i + 0.5) * PI / 7; q.box('metal', 0.03, 0.09, 0.02, C.gold, { x: Math.cos(a) * (W - 0.06), y: Math.sin(a) * (W - 0.06), rz: a - HALF }); } }); }
  const lan = R.part('lan', { x: 0, y: y + dh + dw + 0.09, z: z1 + 0.13 }); b.rod('metal', [0, y + dh + dw + 0.09, z1], [0, y + dh + dw + 0.09, z1 + 0.13], 0.012, trim, { seg: 4 }); lan.box('metal', 0.05, 0.012, 0.05, trim, { y: -0.03 }); lan.ball('glow', 0.032, C.lamp, { y: -0.065, seg: 6, boost: 1.8 });
  const cap = STRUCTS.cellar.lv[lvl - 1].store * 1.5;      // it holds that much of EACH good; a mixed cellar looks full well before the last shelf
  return { rig: R, port: pt, muzzle: [0, y + 0.5, 0.2], height: y + up + W + (lvl > 1 ? 0.6 : 0.15), pool: [0xffb46b, 0.55, 0.32, 0.001, 0.38],
    animate: (P, u) => { let last = -1, bump = 0, full = 0; return (st, dt, t) => {
      let n = 0; if (st && st.stock) { for (const g in st.stock) n += st.stock[g]; if (last >= 0 && n !== last) bump = 1; last = n; } else n = cap;
      full = damp(full, clamp01(n / cap), 4, dt); bump = Math.max(0, bump - dt * 1.6);
      show(P.keg0, ease((full - 0.02) * 20)); show(P.keg1, ease((full - 0.33) * 20)); show(P.keg2, ease((full - 0.7) * 20));
      const o = ease(bump * 1.6) * 0.9 + (st ? 0 : 0.35); P.dl.rotation.y = -o; P.dr.rotation.y = o; P.lan.rotation.z = Math.sin(t * 1.6 + u.ph) * 0.16; P.lan.rotation.x = Math.sin(t * 1.2 + u.ph) * 0.1;
    }; } };
}

// ───────────────────────────── Tube Junction ─────────────────────────────
export function junction(lvl) {
  const R = new Rig(), b = R.still, y = yard(b, lvl, 0xb98a3a, 0.94, 0x1d3a6b), trim = gild(lvl), CAP = [0x3fe0c4, 0x6f9dff, 0xff6a4a, 0xffb84d];
  inlay(b, y + 0.002, 0.28, 0.6, 12, C.brass, { half: 0.37, w: 0.07 });
  // a brass hub with four bell mouths
  b.lathe('metal', [[0.3, 0], [0.3, 0.05], [0.24, 0.08], [0.24, 0.16], [0.28, 0.2], [0.28, 0.25], [0.22, 0.28], [0, 0.28]], C.brass, { y, seg: 16 }); b.cyl('lacquer', 0.245, 0.245, 0.05, 0x2f6fa0, { y: y + 0.12, seg: 16, open: true });
  for (let i = 0; i < 4; i++) b.at({ ry: i * HALF + PI / 4, y: y + 0.13 }, q => { q.tube('metal', 0.07, 0.07, 0.2, 0.38, C.copper, { seg: 9 }); q.tube('metal', 0.075, 0.1, 0.36, 0.42, trim, { seg: 10 }); q.tube('lacquer', 0.07, 0.07, 0.4, 0.424, INK2, { seg: 9 }); });
  let yy = y + 0.28; const domes = lvl, spins = [];
  for (let k = 0; k < domes; k++) {
    const r = 0.21 - k * 0.035, h = 0.3 - k * 0.04;
    b.cyl('glass', r, r, h * 0.7, 0xd6f3ff, { y: yy + h * 0.35, seg: 14, open: true }); b.ball('glass', r, 0xd6f3ff, { y: yy + h * 0.7, seg: 14, arc: HALF, sy: k === domes - 1 ? 1 : 0.35 });
    b.torus('metal', r + 0.01, 0.022, trim, { y: yy + 0.01, rx: HALF, seg: 16, tseg: 5 }); for (let i = 0; i < 4; i++) b.at({ ry: i * HALF }, q => q.box('metal', 0.02, h * 0.72, 0.016, trim, { y: yy + h * 0.36, z: r + 0.004 }));
    const s = R.part('spin' + k, { y: yy }); s.cyl('metal', 0.025, 0.025, h * 0.95, C.gold, { y: h * 0.48, seg: 6 }); const n = 3; for (let i = 0; i < n; i++) s.at({ ry: i * TAU / n }, q => q.at({ x: r * 0.56, y: h * 0.42, rx: 0.5 }, c => { c.cyl('glow', 0.042, 0.042, 0.1, CAP[(i + k) % 4], { seg: 6, open: true, boost: 1.25 }); for (const e of [-1, 1]) c.cone('metal', 0.052, 0.045, C.gold, { y: e * 0.07, rx: e < 0 ? PI : 0, seg: 6 }); })); spins.push(k);
    yy += k === domes - 1 ? h * 0.7 + r : h * 0.7 + r * 0.35; if (k < domes - 1) { b.cyl('metal', r - 0.02, r + 0.012, 0.04, C.brass, { y: yy - 0.01, seg: 14 }); yy += 0.01; }
  }
  b.lathe('metal', [[0.06, -0.02], [0.065, 0.02], [0.02, 0.05], [0.03, 0.09], [0, 0.17]], C.gold, { y: yy, seg: 8 });
  if (lvl >= 3) for (let i = 0; i < 3; i++) b.torus('glow', 0.262 - i * 0.004, 0.014, 0xff9a4a, { y: y + 0.075 + i * 0.045, rx: HALF, seg: 18, tseg: 4, boost: 1.5 });   // warm: the coil that hurries its neighbours along
  const g = R.part('gauge', { x: 0.0, y: y + 0.14, z: 0.3, rx: -0.3 }); g.cyl('metal', 0.075, 0.075, 0.04, trim, { rx: HALF, seg: 11 }); g.cyl('paint', 0.06, 0.06, 0.044, C.ivory, { rx: HALF, seg: 11 }); const nd = R.part('needle', { z: 0.026 }, g); nd.box('paint', 0.012, 0.05, 0.006, C.blood, { y: 0.02 });
  puffs(R, 's', 1, 0xeaf2fa, 0.04);
  return { rig: R, port: [0, yy + 0.1, 0], muzzle: [0, yy, 0], height: yy + 0.2, pool: [C.shine, 0.55, 0.2],
    animate: (P, u) => { let a = 0, v = 0.3; return (st, dt, t) => {
      v = damp(v, (st ? 0.35 + 3.2 * u.eve : 2.2) * u.live, 2, dt); a += v * dt;
      P.spin0.rotation.y = a; if (P.spin1) P.spin1.rotation.y = -a * 1.3; if (P.spin2) P.spin2.rotation.y = a * 1.7;
      P.needle.rotation.z = 1.3 - v * 0.7 + Math.sin(t * 9 + u.ph) * 0.06 * v; const k = (t * 0.35 + u.ph) % 1; puff(P.s0, 0.2, y + 0.3, 0.12, k, 0.3, 0.15, k < 0.98 ? Math.min(1, v * 0.4) : 0);
    }; } };
}
