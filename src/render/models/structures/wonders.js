// The orchestra, Jordan, the moonbeam, the chandelier, the eyes. Things that are looked at.
import { Rig, THREE, C, LAMP, OPAL, TAU, PI, HALF, INK, SKIN, plinth, port, drink, pips, inlay, clamp01, damp, flick, show } from './tin.js';

const gem = (b, r, c, o = {}, ch = 'glow') => b.add(ch, new THREE.OctahedronGeometry(r, 0), c, { sy: 1.5, ...o });

// ───────────────────────────── Jazz Orchestra ─────────────────────────────
/** One musician, feet at y=0, facing +z, ~0.4 tall, instrument included. */
function player(q, kind, jacket) {
  const sit = kind === 'drums' || kind === 'piano' ? 0.04 : 0;
  q.lathe('cloth', [[0.075, 0], [0.085, 0.02], [0.07, 0.14], [0.088, 0.24], [0.045, 0.285]], jacket, { seg: 7, y: sit });
  q.box('paint', 0.05, 0.13, 0.02, C.ivory, { y: 0.2 + sit, z: 0.075, rx: -0.1 }); q.box('paint', 0.05, 0.025, 0.02, C.blood, { y: 0.255 + sit, z: 0.075 });
  q.ball('paint', 0.064, SKIN, { y: 0.335 + sit, seg: 7, hseg: 4 }); q.ball('lacquer', 0.069, 0x2c2030, { y: 0.345 + sit, z: -0.008, seg: 7, hseg: 2, arc: 1.5 });
  const arm = (x, y, z) => q.rod('cloth', [x > 0 ? 0.085 : -0.085, 0.23 + sit, 0], [x, y, z], 0.026, jacket, { seg: 4 });
  if (kind === 'trumpet') { q.at({ y: 0.32, z: 0.07, rx: -0.25 }, k => { k.lathe('metal', [[0.012, 0], [0.014, 0.18], [0.03, 0.24], [0.095, 0.31], [0.02, 0.27]], C.gold, { rx: HALF, seg: 8 }); k.box('metal', 0.016, 0.05, 0.08, C.gold, { y: -0.03, z: 0.1 }); }); arm(0.03, 0.31, 0.16); arm(-0.03, 0.31, 0.13); }
  if (kind === 'sax') { q.pipe('metal', [[0, 0.32, 0.07], [0.02, 0.33, 0.11], [0.05, 0.22, 0.12], [0.07, 0.09, 0.13], [0.09, 0.05, 0.18], [0.1, 0.12, 0.22]], 0.02, C.gold, { seg: 7, rseg: 4 }); q.lathe('metal', [[0.02, 0], [0.035, 0.05], [0.075, 0.1], [0.02, 0.07]], C.gold, { x: 0.1, y: 0.11, z: 0.22, rx: 0.35, seg: 8 }); arm(0.06, 0.17, 0.12); arm(-0.01, 0.22, 0.12); }
  if (kind === 'tuba') { q.torus('metal', 0.13, 0.032, C.gold, { y: 0.21, z: 0.03, rx: 0.15, ry: 0.35, seg: 9, tseg: 4 }); q.lathe('metal', [[0.03, 0], [0.04, 0.1], [0.07, 0.17], [0.185, 0.24], [0.05, 0.19]], C.gold, { x: 0.09, y: 0.34, z: 0, rx: 0.9, seg: 9 }); arm(0.02, 0.2, 0.12); arm(-0.06, 0.2, 0.12); }
  if (kind === 'bass') { q.at({ x: 0.08, z: 0.13, rx: -0.12, rz: -0.12 }, k => { k.extrude('lacquer', [[-0.05, 0.02], [0.05, 0.02], [0.1, 0.07], [0.09, 0.14], [0.055, 0.18], [0.08, 0.24], [0.06, 0.3], [0, 0.32], [-0.06, 0.3], [-0.08, 0.24], [-0.055, 0.18], [-0.09, 0.14], [-0.1, 0.07]], 0.07, 0xb0572c); k.box('lacquer', 0.024, 0.32, 0.03, 0x2c2030, { y: 0.4, z: 0.03 }); k.ball('metal', 0.022, C.gold, { y: 0.57, z: 0.03, seg: 5 }); }); arm(0.09, 0.36, 0.15); arm(0.03, 0.16, 0.19); }
  if (kind === 'drums') { arm(0.08, 0.24, 0.15); arm(-0.08, 0.24, 0.15); for (const s of [-1, 1]) q.rod('paint', [s * 0.08, 0.24, 0.15], [s * 0.05, 0.27, 0.27], 0.009, C.cream, { seg: 4 }); }
  if (kind === 'piano') { arm(0.06, 0.2, 0.16); arm(-0.06, 0.2, 0.16); }
  if (kind === 'baton') { arm(-0.12, 0.2, 0.06); q.rod('cloth', [0.085, 0.23, 0], [0.17, 0.34, 0.07], 0.024, jacket, { seg: 5 }); q.rod('paint', [0.17, 0.34, 0.07], [0.22, 0.47, 0.12], 0.008, C.white, { seg: 4 }); }
}
export function orchestra(lvl, br) {
  const R = new Rig(), b = R.still, world = br === 'a', house = br === 'b';
  const acc = world ? 0x5a3fb0 : house ? 0x1f8a63 : 0xe86f5b, pale = world ? 0xffd98a : house ? 0xfff0c4 : C.ivory, alt = lvl === 1 ? acc : world ? 0x3a2a86 : house ? 0x17694f : C.lavender;
  // bandstand
  const y = 0.12 + lvl * 0.04;
  b.loft('lacquer', 1.92, 1.92, 0.55, [[0, 0], [0, 0.07], [0.02, 0.09]], INK, { round: 2 }); b.loft('metal', 1.86, 1.86, 0.53, [[0, 0.09], [0, 0.11]], C.brass, { round: 2 });
  b.loft('paint', 1.76, 1.76, 0.52, [[0, 0.11], [0, y - 0.015]], acc, { round: 2 }); b.loft('metal', 1.8, 1.8, 0.52, [[0, y - 0.015], [0, y], [0.02, y + 0.01]], C.gold, { round: 2 }); b.loft('paint', 1.68, 1.68, 0.5, [[0, y + 0.01], [0, y + 0.02]], world ? 0x2c2160 : house ? 0x1d5a48 : 0x9c5434, { round: 2 });
  pips(b, lvl, 0.963, 0.045, 0.055);
  for (let i = 0; i < 8; i++) b.box('metal', 0.03, y - 0.14, 0.02, C.gold, { x: (i - 3.5) * 0.15, y: (y + 0.105) / 2, z: 0.882 });
  const fl = y + 0.02, back = fl + 0.13;
  b.lathe('paint', [[0.69, 0], [0.66, 0.115]], pale, { y: fl, z: -0.3, seg: 18 }); b.lathe('metal', [[0.68, 0.11], [0.68, 0.13], [0.62, 0.132]], C.gold, { y: fl, z: -0.3, seg: 18 }); b.disc('lacquer', 0.63, 0xb9713f, { y: back + 0.004, z: -0.3, seg: 18 });
  inlay(b, fl + 0.003, 0.72, 1.2, 14, pale, { z: -0.3, half: 0.81, w: 0.07, front: true });                            // a sunburst parquet to dance on
  // the scallop shell: a quarter sphere of alternating flutes with bulbs along the lip
  const n = lvl === 1 ? 7 : 9, rx = world ? 0.93 : 0.88, ry = world ? 1.18 : lvl === 1 ? 0.92 : 1.05, z0 = -0.84, z1 = 0.02;
  const shell = (grow, col, flip) => { for (let i = 0; i < n; i++) b.sheet('paint', 2, 4, (u, v) => {
    const f = flip ? u : 1 - u, phi = PI * (i + f) / n, puff = Math.sin(PI * f), k = v * HALF, r = Math.sin(k) * (1 + 0.075 * puff * v) + grow * 0.6;
    return [Math.cos(phi) * rx * r, fl + Math.sin(phi) * ry * r, z0 + (z1 - z0) * (1 - Math.cos(k)) - grow + 0.035 * puff * v];
  }, col(i)); };
  shell(0, i => (i % 2 ? pale : alt), true); shell(0.05, i => (i % 2 ? alt : pale), false);
    for (let i = 0; i < n; i++) { const a = PI * (i + 0.5) / n; gem(b, 0.042, house ? 0x5cffb0 : LAMP, { x: Math.cos(a) * rx * 1.09, y: fl + Math.sin(a) * ry * 1.09, z: z1 + 0.04, sy: 1, boost: 1.6 }); }
  const sun = R.part('sun', { y: fl + 0.4, z: z0 + 0.13, rx: -0.12 });
  sun.arch('glow', 0, 0.16, 0.02, world ? C.gold : C.orange, { seg: 9, boost: 1.2 }); for (let i = 0; i < 7; i++) sun.box('metal', 0.022, 0.14, 0.02, C.gold, { x: Math.cos((i + 0.5) * PI / 7) * 0.24, y: Math.sin((i + 0.5) * PI / 7) * 0.24, rz: (i + 0.5) * PI / 7 - HALF });
  if (world) {                                             // organ pipes fanning up behind, and a globe for the History
    for (let i = 0; i < 11; i++) { const k = i - 5, h = 1.5 - Math.abs(k) * 0.12; b.at({ x: k * 0.15, y: fl, z: z0, rz: -k * 0.035 }, q => q.lathe('metal', [[0.056, 0.5], [0.056, h], [0, h + 0.12]], i % 2 ? C.gold : 0xc9b8ff, { seg: 6 })); }
    const g = R.part('globe', { y: fl + ry + 0.26, z: z1 - 0.12 }); g.ball('lacquer', 0.17, 0x2a6fc0, { seg: 10, hseg: 6 }); g.torus('metal', 0.215, 0.014, C.gold, { rx: HALF + 0.35, seg: 14, tseg: 3 }); for (let i = 0; i < 4; i++) g.ball('paint', 0.075, C.apple, { x: Math.sin(i * 1.7) * 0.115, z: Math.cos(i * 1.7) * 0.115, y: Math.sin(i * 2.6) * 0.07, seg: 5, hseg: 3 });
  }
  if (house) for (const [sx, sz, i] of [[-1, 1, 0], [1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {   // public address, aimed at the staff
    b.rod('metal', [sx * 0.82, fl - 0.1, sz * 0.74], [sx * 0.82, fl + (sz > 0 ? 0.5 : 1.05), sz * 0.74], 0.026, C.gold);
    const h = R.part('horn' + i, { x: sx * 0.82, y: fl + (sz > 0 ? 0.54 : 1.09), z: sz * 0.74, ry: Math.atan2(sx, sz), rx: 0 });
    h.lathe('metal', [[0.03, -0.12], [0.045, 0.05], [0.12, 0.17], [0.21, 0.22], [0.1, 0.17], [0, 0.12]], C.gold, { rx: HALF, seg: 9 }); h.ball('glow', 0.05, C.green, { z: 0.14, seg: 5, hseg: 3, boost: 1.4 });
  }
  // the players
  const J = world ? 0xf3ecff : house ? 0x2b7d5e : C.ivory, dark = 0x27305a;
  const cast = lvl === 1 ? [['sax', -0.42, 0.12, 0.35, J], ['trumpet', 0.42, 0.12, -0.35, J], ['drums', 0, -0.42, 0, dark]]
    : world ? [['piano', -0.53, 0.2, 1.25, J], ['sax', -0.12, 0.05, 0.15, J], ['trumpet', 0.2, 0.05, -0.1, J], ['bass', 0.55, 0.12, -0.5, J], ['drums', 0, -0.42, 0, dark], ['tuba', -0.36, -0.32, 0.3, dark], ['baton', 0.12, 0.62, PI, dark]]
      : [['piano', -0.53, 0.2, 1.25, J], ['sax', -0.06, 0.1, 0.1, J], ['trumpet', 0.26, 0.12, -0.15, J], ['bass', 0.56, 0.02, -0.5, J], ['drums', 0.14, -0.42, 0, dark], ['tuba', -0.3, -0.35, 0.3, dark]];
  cast.forEach(([kind, x, z, r, j], i) => { const q = R.part('p' + i, { x, y: z < 0 ? back + 0.01 : fl, z, ry: r, s: lvl === 1 ? 1.42 : 1.22 }); player(q, kind, j); });
  const drum = cast.find(c => c[0] === 'drums');
  b.at({ x: drum[1], y: back, z: drum[2] + 0.26, s: lvl === 1 ? 1.15 : 1 }, q => { q.tube('lacquer', 0.13, 0.13, -0.05, 0.05, world ? 0x5a3fb0 : C.burgundy, { y: 0.13, seg: 12 }); q.disc('paint', 0.112, C.ivory, { rx: 0, y: 0.13, z: 0.053, seg: 12 }); q.tube('metal', 0.136, 0.136, 0.03, 0.054, C.gold, { y: 0.13, seg: 12, open: true }); for (const s of [-1, 1]) { q.cyl('metal', 0.085, 0.085, 0.012, C.gold, { x: s * 0.19, y: 0.27, z: -0.05, rz: s * 0.25, seg: 9 }); q.rod('metal', [s * 0.19, 0, -0.05], [s * 0.19, 0.27, -0.05], 0.009, C.brass, { seg: 4 }); } });
  if (lvl > 1) b.at({ x: -0.36, y: fl, z: 0.24, ry: 1.25 - PI, s: 1.12 }, q => { q.extrude('lacquer', [[-0.16, 0], [0.16, 0], [0.16, 0.2], [0.02, 0.27], [-0.05, 0.4], [-0.16, 0.4]], 0.07, world ? 0x2a2050 : 0xfff6e4, { rx: -HALF, y: 0.17 }); q.box('paint', 0.3, 0.02, 0.07, C.white, { y: 0.17, z: 0.03 }); for (let i = 0; i < 5; i++) q.box('lacquer', 0.02, 0.012, 0.045, 0x20202c, { x: (i - 2) * 0.055, y: 0.182, z: 0.02 }); q.extrude('lacquer', [[-0.16, 0], [0.14, 0], [0.0, 0.22], [-0.16, 0.34]], 0.02, world ? 0x3a2a86 : 0xfff6e4, { x: 0.0, y: 0.24, z: -0.08, rx: -0.35, ry: 0 }); for (const s of [-1, 1]) q.rod('metal', [s * 0.12, 0, -0.08], [s * 0.12, 0.15, -0.08], 0.016, C.gold, { seg: 5 }); });
  return { rig: R, port: port(b, 0.84, -0.84, 0.5), muzzle: [0, fl + 0.5, 0.3], height: fl + ry + 0.15, pool: [world ? C.lavender : house ? C.green : C.coral, 1.25, 0.3, 0.001, 0.4],
    animate: (P, u) => { const who = cast.map((c, i) => P['p' + i]), horns = house ? [P.horn0, P.horn1, P.horn2, P.horn3] : null; let song = 1; return (st, dt, t) => {
      song = damp(song, u.live * (0.45 + 0.55 * u.eve), 4, dt);
      const beat = t * 5.2 + u.ph, hot = 1 + u.kick * 1.2;
      for (let i = 0; i < who.length; i++) {
        const p = who[i], w = beat + (i % 3) * 0.5, up = Math.abs(Math.sin(w));
        p.position.y = p.o.y + up * 0.045 * song * hot; p.rotation.z = Math.sin(w) * 0.12 * song; p.rotation.y = p.o.ry + Math.sin(w * 0.5) * 0.22 * song;
        p.rotation.x = -0.2 * up * song * hot + (1 - u.live) * 0.45;      // horns up on the beat; heads down when silenced
      }
      show(P.sun, 1 + 0.35 * u.kick + 0.04 * Math.sin(beat * 2) * song); P.sun.scale.z = 1;
      if (P.globe) { P.globe.rotation.y = t * 0.5; P.globe.position.y = P.globe.o.y + 0.06 * u.kick; }
      if (horns) for (let i = 0; i < 4; i++) { const h = horns[i]; show(h, 1 + 0.25 * u.kick + 0.05 * Math.max(0, Math.sin(beat * 2 + i * 0.4)) * song); h.rotation.y = h.o.ry + Math.sin(t * 0.8 + i) * 0.2 * song; }
    }; } };
}

// ───────────────────────────── Jordan's Tee ─────────────────────────────
export function jordan(lvl, br) {
  const R = new Rig(), b = R.still, y = plinth(b, lvl, 0x6fae4a), pt = port(b, -0.37, -0.37, 0.42 + lvl * 0.04), GRASS = 0x7cc455;
  let top;
  if (br === 'a') {                                        // The Mulligan: a pyramid of golf balls the size of ottomans
    const dimple = (x, yy, z, r, k) => { b.ball('lacquer', r, 0xf6f8ff, { x, y: yy, z, seg: 12, hseg: 8 }); for (let i = 0; i < 7; i++) { const a = i * 2.4 + k, e = 0.15 + (i % 3) * 0.38, cx = Math.cos(a) * Math.cos(e), cz = Math.sin(a) * Math.cos(e), cy = Math.sin(e); b.ball('paint', r * 0.15, 0xb8c4e6, { x: x + cx * r * 0.9, y: yy + cy * r * 0.9, z: z + cz * r * 0.9, seg: 5, hseg: 3 }); } };
    dimple(-0.19, y + 0.19, 0.12, 0.2, 0); dimple(0.19, y + 0.19, 0.12, 0.2, 1.3); dimple(0, y + 0.19, -0.2, 0.2, 2.1); dimple(0, y + 0.47, 0.0, 0.23, 0.7);
    top = y + 0.7;
    b.lathe('paint', [[0.02, 0], [0.03, 0.1], [0.1, 0.17], [0.1, 0.19], [0, 0.17]], C.coral, { x: 0.36, y, z: 0.32, seg: 8 }); b.ball('lacquer', 0.075, C.white, { x: 0.36, y: y + 0.24, z: 0.32, seg: 8 });
  } else if (br === 'b') {                                 // Hole in One: she plays off the championship cup
    b.loft('lacquer', 0.42, 0.42, 0.06, [[0, y], [0, y + 0.1], [0.05, y + 0.12]], 0x2a2036); b.box('metal', 0.2, 0.05, 0.01, C.gold, { y: y + 0.05, z: 0.213 });
    const g = y + 0.12; b.lathe('metal', [[0.16, 0], [0.16, 0.03], [0.05, 0.07], [0.045, 0.17], [0.07, 0.19], [0.16, 0.25], [0.29, 0.4], [0.33, 0.6], [0.36, 0.63], [0.36, 0.66], [0.31, 0.66], [0.29, 0.62], [0, 0.62]], C.gold, { y: g, seg: 20 });
    for (const s of [-1, 1]) b.at({ x: s * 0.33, y: g + 0.45, rz: s > 0 ? -HALF : HALF }, q => q.torus('metal', 0.13, 0.027, C.gold, { arc: PI, seg: 11, tseg: 6 }));
    b.at({ y: g + 0.46, z: 0.315, rx: -0.2 }, q => { q.cyl('lacquer', 0.1, 0.1, 0.02, C.burgundy, { rx: HALF, seg: 12 }); q.letters('glow', '1', C.gold, { z: 0.014, s: 0.13, weight: 0.26, boost: 1.4 }); });
    top = g + 0.63;
  } else {                                                 // a tee as tall as a cottage
    const h = lvl === 1 ? 0.5 : 0.68;
    b.lathe('paint', [[0.12, 0], [0.075, 0.05], [0.062, 0.12], [0.075, h * 0.55], [0.14, h * 0.78], [0.3, h * 0.94], [0.36, h], [0.36, h + 0.03]], C.ivory, { y, seg: 18 });
    b.torus('paint', 0.078, 0.02, C.coral, { y: y + h * 0.5, rx: HALF, seg: 12, tseg: 4 }); b.torus('metal', 0.36, 0.02, C.gold, { y: y + h + 0.02, rx: HALF, seg: 20, tseg: 5 });
    if (lvl > 1) { b.torus('paint', 0.1, 0.02, C.coral, { y: y + h * 0.66, rx: HALF, seg: 12, tseg: 4 }); for (let i = 0; i < 6; i++) b.at({ ry: i * TAU / 6 }, q => q.extrude('metal', [[0.08, 0], [0.24, 0], [0.085, 0.22]], 0.02, C.gold, { y })); }
    top = y + h + 0.03;
  }
  b.cyl('cloth', br === 'a' ? 0.3 : 0.335, br === 'a' ? 0.25 : 0.335, 0.035, GRASS, { y: top + 0.012, seg: 18 }); top += 0.03;
  if (br === 'a') b.torus('metal', 0.3, 0.018, C.gold, { y: top - 0.015, rx: HALF, seg: 18, tseg: 4 });
  const flagAt = (x, z, h) => { b.rod('metal', [x, top, z], [x, top + h, z], 0.013, C.ivory); b.ball('metal', 0.026, C.gold, { x, y: top + h, z, seg: 6 }); const f = R.part('flag', { x, y: top + h - 0.02, z }); f.extrude('cloth', [[0, 0], [0.27, -0.08], [0, -0.17]], 0.018, br === 'b' ? C.blood : C.coral); };
  if (br === 'b') flagAt(-0.22, -0.2, 0.92); else if (lvl > 1) flagAt(-0.25, -0.18, 0.72);
  // Miss Baker. The whole stance turns; she faces -x so that the target is over her left shoulder at +z.
  const tur = R.part('tur', { y: top }), S = 1.26, dress = br === 'a' ? 0xffc2d4 : br === 'b' ? 0xfff6e0 : lvl > 1 ? 0xd7c8ff : C.ivory, sash = br === 'a' ? C.lavender : br === 'b' ? C.gold : C.coral, hat = br === 'a' ? 0x9a6fe0 : br === 'b' ? C.blood : lvl > 1 ? 0x7a5be0 : 0x2c8a78;
  tur.at({ x: 0.13, z: -0.28, rz: -0.18, rx: -0.12 }, q => { q.cyl('lacquer', 0.055, 0.05, 0.24, br === 'b' ? C.burgundy : 0xb5653a, { y: 0.12, seg: 8 }); q.cyl('metal', 0.058, 0.058, 0.025, C.gold, { y: 0.23, seg: 8 }); q.cyl('metal', 0.056, 0.056, 0.025, C.gold, { y: 0.05, seg: 8 }); for (let i = 0; i < 3; i++) { const a = i * 2.1; q.rod('metal', [Math.sin(a) * 0.02, 0.2, Math.cos(a) * 0.02], [Math.sin(a) * 0.05, 0.36, Math.cos(a) * 0.05], 0.009, C.silver, { seg: 4 }); q.box('metal', 0.05, 0.03, 0.03, C.silver, { x: Math.sin(a) * 0.055, y: 0.365, z: Math.cos(a) * 0.05 }); } });
  const her = R.part('her', { x: 0.1, s: S }, tur);
  her.at({ ry: -HALF }, q => {
    for (const s of [-1, 1]) { q.rod('paint', [s * 0.075, 0.02, 0], [s * 0.045, 0.2, 0], 0.022, 0xffd9c0, { seg: 5, r1: 0.03 }); q.box('lacquer', 0.045, 0.035, 0.09, C.burgundy, { x: s * 0.075, y: 0.018, z: 0.02 }); }
    q.sheet('cloth', 16, 1, (i, j) => { const a = -i * TAU, r = (0.125 - 0.035 * j) * (1 + 0.09 * Math.sin(a * 8) * (1 - j)); return [Math.cos(a) * r, 0.13 + j * 0.1, Math.sin(a) * r]; }, dress, { both: true });
    q.cyl('cloth', 0.093, 0.094, 0.04, sash, { y: 0.24, seg: 10 }); q.lathe('cloth', [[0.088, 0.25], [0.076, 0.33], [0.086, 0.4], [0.05, 0.435], [0.03, 0.445]], dress, { seg: 10 }); q.box('cloth', 0.05, 0.1, 0.02, sash, { x: 0.08, y: 0.2, z: 0.05, rz: 0.2 });
    q.torus('glow', 0.05, 0.009, C.white, { y: 0.4, z: 0.045, rx: 0.5, seg: 8, tseg: 3 });
  });
  const head = R.part('head', { y: 0.455 }, her);
  head.at({ ry: -HALF }, q => {
    q.ball('paint', 0.068, SKIN, { y: 0.045, seg: 9 }); q.ball('lacquer', 0.077, 0x5b3320, { y: 0.045, z: -0.014, seg: 9, hseg: 5 }); q.box('paint', 0.028, 0.01, 0.01, C.blood, { y: 0.018, z: 0.067 });
    q.lathe('cloth', [[0.108, 0.03], [0.09, 0.055], [0.08, 0.1], [0.06, 0.14], [0.025, 0.158], [0, 0.16]], hat, { seg: 11, rx: 0.16, z: -0.008 }); q.cyl('cloth', 0.087, 0.09, 0.024, sash, { y: 0.07, z: -0.006, seg: 11, open: true, rx: 0.16 }); q.arch('metal', 0, 0.035, 0.012, C.gold, { x: 0.086, y: 0.08, ry: HALF, seg: 6 });
  });
  const lean = R.part('lean', { x: -0.02, y: 0.395, rz: -0.5 }, her), club = R.part('club', {}, lean);
  for (const s of [-1, 1]) club.rod('paint', [0, 0, s * 0.085], [0, -0.19, 0.0], 0.021, SKIN, { seg: 5 });
  club.ball('paint', 0.03, C.white, { y: -0.2, seg: 6 }); club.rod('metal', [0, -0.12, 0], [0, -0.43, 0], 0.011, C.silver, { seg: 5 }); club.box('lacquer', 0.075, 0.045, 0.045, br === 'b' ? C.gold : C.wood, { x: -0.02, y: -0.435 });
  const ball = R.part('ball', { x: -0.17, y: 0.03 }, tur); ball.ball('glow', 0.03, C.white, { seg: 7, boost: 1.5 });
  if (br === 'a') { const b2 = R.part('ball2', { x: -0.17, y: 0.03, z: 0.12 }, tur); b2.ball('glow', 0.03, C.pink, { seg: 7, boost: 1.4 }); }
  drink(R, y);
  return { rig: R, port: pt, muzzle: [-0.17, top + 0.1, 0.05], height: top + 0.85,
    animate: (P, u) => { let a = 0; return (st, dt, t) => {
      P.tur.rotation.y = u.ang;
      // swing: address 0, backswing +2.5, follow-through -2.7
      let s = u.since, want, rate = 9; if (!st) s = (t + u.ph) % 5;
      if (s < 0.45) { want = -2.7; rate = 24; if (u.fired) a = 1.2; } else if (s < 0.9) want = -2.7; else {
        const load = st ? (u.aim > 0.4 && st.cd < 0.55 ? 1 : 0) : s > 4.2 ? 1 : 0;
        want = load ? 2.5 : Math.sin(t * 1.4 + u.ph) * 0.1; rate = load ? 7 : 5;   // a waggle while she waits
        if (!st && s > 4.93) { want = -2.7; rate = 24; }
      }
      a = damp(a, want, rate, dt);
      P.club.rotation.x = a; P.her.rotation.y = a * 0.2; P.lean.rotation.z = -0.5 + 0.2 * Math.min(1, Math.abs(a) * 0.4);
      P.head.rotation.y = -a * 0.14 + (s < 1.2 && s > 0.1 ? 0.9 : 0) * clamp01(1.2 - s); P.her.position.y = Math.sin(t * 1.8 + u.ph) * 0.004;
      show(P.ball, s < 0.6 ? 0 : clamp01((s - 0.6) * 4)); if (P.ball2) show(P.ball2, s < 0.75 ? 0 : clamp01((s - 0.75) * 4));
      if (P.flag) { P.flag.rotation.y = -0.35 + Math.sin(t * 2.3 + u.ph) * 0.35; P.flag.rotation.z = Math.sin(t * 3.4) * 0.07; }
    }; } };
}

// ───────────────────────────── Moonbeam Projector ─────────────────────────────
/** A searchlight drum along z, mouth at +z, radius r. */
function drumLamp(q, r, len, paint, trim, lens, n = 18) {
  q.tube('lacquer', r * 0.8, r, -len * 0.5, len * 0.32, paint, { seg: n, open: true }); q.lathe('lacquer', [[0, -len * 0.72], [r * 0.45, -len * 0.68], [r * 0.8, -len * 0.5]], paint, { rx: HALF, seg: n });
  q.tube('metal', r * 1.08, r * 1.08, len * 0.3, len * 0.46, trim, { seg: n, open: true }); q.torus('metal', r * 1.0, r * 0.1, trim, { z: len * 0.46, seg: n, tseg: n > 14 ? 5 : 4 });
  q.torus('metal', r * 0.9, r * 0.05, trim, { z: -len * 0.15, seg: n, tseg: 4 });
  q.tube('glow', r * 0.84, r * 0.84, len * 0.4, len * 0.47, lens, { seg: n - 2, boost: 0.45 });
}
export function moonbeam(lvl, br) {
  const R = new Rig(), b = R.still, harvest = br === 'a', blue = br === 'b', y = plinth(b, lvl, harvest ? 0xe08a3c : blue ? 0x2b55d8 : 0x3fa796), pt = port(b, -0.37, -0.37, 0.42 + lvl * 0.04);
  const paint = harvest ? 0xc85a2e : blue ? 0x1d2f86 : lvl > 1 ? 0x2766a8 : 0x3a5a9a, lens = harvest ? 0xffd08a : blue ? 0x7fb0ff : 0xaef2ff, trim = lvl > 1 ? C.gold : C.brass;
  const tur = R.part('tur', { y }), ax = blue ? 0.5 : 0.44, r = blue ? 0.34 : lvl === 1 ? 0.26 : 0.29, half = harvest ? 0.4 : r + 0.07;
  tur.cyl('metal', 0.29, 0.35, 0.05, C.brass, { y: 0.025, seg: 18 }); tur.cyl('lacquer', 0.24, 0.26, 0.04, INK, { y: 0.065, seg: 18 });
  for (const s of [-1, 1]) { tur.rod('metal', [s * 0.2, 0.06, 0], [s * half, ax - 0.12, 0], 0.03, trim); tur.rod('metal', [s * half, ax - 0.13, 0], [s * half, ax + 0.03, 0], 0.03, trim); tur.tube('metal', 0.055, 0.055, -0.03, 0.03, C.gold, { x: s * half, y: ax, ry: HALF, seg: 9 }); }
  // the tank: a quart of opal riding pillion, high at the back where the player can see how blue it is
  const tank = (x, z, y0, h, tr = 0.09) => { tur.cyl('glow', tr * 0.72, tr * 0.72, h, OPAL, { x, y: y0 + h / 2, z, seg: 9, boost: 1.05 }); tur.cyl('glass', tr, tr, h + 0.02, 0xd8fff6, { x, y: y0 + h / 2, z, seg: 10, open: true }); tur.lathe('metal', [[0, -0.05], [tr * 0.7, -0.04], [tr * 1.12, 0], [tr * 1.12, 0.03]], trim, { x, y: y0, z, seg: 10 }); tur.lathe('metal', [[tr * 1.12, 0], [tr * 1.12, 0.03], [tr * 0.6, 0.075], [0.02, 0.1], [0, 0.14]], trim, { x, y: y0 + h, z, seg: 10 }); };
  const tanks = blue ? [[-0.2, -0.3, 0.56, 0.3], [0.2, -0.3, 0.56, 0.3]] : harvest ? [[-0.16, -0.33, 0.5, 0.26], [0.16, -0.33, 0.5, 0.26]] : lvl === 1 ? [[0, -0.31, 0.5, 0.24]] : [[-0.14, -0.33, 0.52, 0.27], [0.14, -0.33, 0.52, 0.27]];
  for (const [x, z, y0, h] of tanks) { tank(x, z, y0, h); tur.rod('metal', [x * 0.8, 0.06, z * 0.7], [x, y0 - 0.02, z], 0.028, C.copper); }
  const lamp = R.part('lamp', { y: ax, rx: 0.02 }, tur);
  if (harvest) { for (let i = -1; i <= 1; i++) lamp.at({ x: i * 0.245, y: i ? -0.04 : 0.13, ry: i * 0.12 }, q => drumLamp(q, i ? 0.165 : 0.21, 0.42, paint, C.gold, lens, 13)); lamp.rod('metal', [-0.4, 0, 0], [0.4, 0, 0], 0.03, C.gold);
    for (let i = 0; i < 7; i++) lamp.at({ y: 0.13, rz: (i - 3) * 0.42 }, q => q.extrude('metal', [[-0.02, 0.25], [0.02, 0.25], [0.045, 0.39], [0, 0.5], [-0.045, 0.39]], 0.018, i % 2 ? 0xe8903c : C.gold, { z: -0.08 })); }
  else drumLamp(lamp, r, blue ? 0.56 : 0.46, paint, trim, lens);
  if (lvl === 2) for (const s of [-1, 1]) lamp.at({ x: s * 0.3, z: 0.22, ry: -s * 0.9 }, q => q.loft('lacquer', 0.02, 0.2, 0.005, [[0, -0.17], [0, 0.17]], paint, { x: 0, z: 0.1 }));
  if (blue) {                                              // a crescent worn like a tiara, and two rings that wind up as the stare deepens
    lamp.at({ y: 0.56, z: 0.06, rz: -0.5, rx: -0.25 }, q => { q.extrude('glow', crescent(0.21, 0.16, 0.08), 0.035, 0xcfe0ff, { boost: 1.25 }); q.extrude('metal', crescent(0.235, 0.15, 0.08), 0.02, C.silver, { z: -0.02 }); }); lamp.rod('metal', [0, 0.3, 0.02], [0, 0.42, 0.04], 0.03, C.silver); gem(lamp, 0.045, C.white, { y: 0.6, z: 0.07, boost: 1.6 });
    for (let k = 0; k < 2; k++) { const g = R.part('ring' + k, { z: 0.36 + k * 0.13 }, lamp); g.torus('metal', 0.31 - k * 0.07, 0.016, C.silver, { seg: 20, tseg: 4 }); for (let i = 0; i < 4; i++) gem(g, 0.035, 0x9fc4ff, { x: Math.cos(i * HALF) * (0.31 - k * 0.07), y: Math.sin(i * HALF) * (0.31 - k * 0.07), boost: 1.8 }); }
  }
  // the lit lens is its own part so it can swell, flicker and go out
  const L = R.part('lens', { z: harvest ? 0.205 : blue ? 0.27 : 0.222 }, lamp);
  const lit = (q, rr) => { q.sheet('glow', 12, 2, (i, j) => { const a = i * TAU, k = 1 - j; return [Math.cos(a) * rr * k, Math.sin(a) * rr * k, 0.1 * rr * (1 - k * k) * 2.4]; }, lens, { boost: 2.1 }); };
  if (harvest) for (let i = -1; i <= 1; i++) L.at({ x: i * 0.245 + i * 0.024, y: i ? -0.04 : 0.13, ry: i * 0.12 }, q => lit(q, i ? 0.13 : 0.168)); else lit(L, r * 0.8);
  drink(R, y);
  return { rig: R, port: pt, muzzle: [0, y + ax + (harvest ? 0.04 : 0), 0.34], height: y + ax + (blue ? 0.62 : harvest ? 0.6 : 0.4), pool: [lens, 0.75, 0.32, 0.001, 0.25],
    animate: (P, u) => { let wind = 0, glow = 0.8; return (st, dt, t) => {
      const beam = u.aim * u.live, ramp = st && st.ramp > 0 ? st.ramp : 0;
      P.tur.rotation.y = u.ang; P.lamp.rotation.x = st ? 0.02 + 0.16 * beam + Math.sin(t * 0.8 + u.ph) * 0.05 * (1 - beam) : Math.sin(t * 0.8) * 0.04;
      P.lamp.position.z = -0.02 * beam * (0.5 + 0.5 * Math.sin(t * 40));
      glow = damp(glow, u.live * (u.wet > 0.5 ? 0.86 + 0.14 * beam + 0.1 * ramp : 0.35 + 0.35 * flick(Math.floor(t * 12))), 14, dt); show(P.lens, glow); P.lens.scale.z = 1 + ramp;
      if (P.ring0) { wind += dt * (0.4 + beam * 1.5 + ramp * 9); P.ring0.rotation.z = wind; P.ring1.rotation.z = -wind * 1.4; P.ring0.position.z = P.ring0.o.z - 0.05 * ramp; P.ring1.position.z = P.ring1.o.z + 0.06 * ramp; }
    }; } };
}
function crescent(R0, r1, off) {
  const p = [], a0 = 0.62, n = 12;
  for (let i = 0; i <= n; i++) { const a = a0 + (TAU - 2 * a0) * i / n + HALF; p.push([Math.cos(a) * R0, Math.sin(a) * R0]); }
  const e = p[p.length - 1], f = p[0], b0 = Math.atan2(f[1] - off, f[0]); let b1 = Math.atan2(e[1] - off, e[0]); const rr = Math.hypot(f[0], f[1] - off); while (b1 < b0) b1 += TAU;
  for (let i = n - 1; i > 0; i--) { const a = b0 + (b1 - b0) * i / n; p.push([Math.cos(a) * rr, off + Math.sin(a) * rr]); }
  return p;
}

// ───────────────────────────── Tesla Chandelier ─────────────────────────────
export function chandelier(lvl, br) {
  const R = new Rig(), b = R.still, palace = br === 'a', blitz = br === 'b', y = plinth(b, lvl, palace ? 0x7fb8e8 : blitz ? 0x8a3fc0 : 0x7d7be0), pt = port(b, -0.4, -0.4, 0.36 + lvl * 0.04);
  const H = palace ? 1.22 : blitz ? 1.12 : lvl === 1 ? 0.94 : 1.08, ice = palace ? 0x86dcff : blitz ? 0xc78aff : 0x8fc2ff, W = 0.4;
  // gantry
  const post = (x, z) => { b.loft('metal', 0.13, 0.13, 0.03, [[0, 0], [0, 0.05], [0.025, 0.09], [0.035, H - 0.12], [0.015, H - 0.07], [0.015, H]], C.brass, { x, y, z }); b.box('lacquer', 0.04, H - 0.32, 0.012, palace ? 0x3f86c8 : blitz ? 0x6a2a9c : INK, { x, y: y + H * 0.48, z: z + 0.032 }); };
  if (palace) { for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { post(sx * W, sz * W * 0.9); b.pipe('metal', [[sx * W, y + H, sz * W * 0.9], [sx * W * 0.75, y + H + 0.17, sz * W * 0.65], [sx * 0.05, y + H + 0.24, sz * 0.05]], 0.028, C.gold, { seg: 6, rseg: 5 }); gem(b, 0.06, ice, { x: sx * W, y: y + H + 0.09, z: sz * W * 0.9, boost: 1.5 }); }
    b.lathe('metal', [[0.1, 0], [0.12, 0.04], [0.05, 0.08], [0.03, 0.18], [0, 0.24]], C.gold, { y: y + H + 0.2, seg: 10 }); }
  else {
    for (const s of [-1, 1]) { post(s * W, 0); if (lvl > 1) { for (let i = 0; i < 3; i++) b.torus('metal', 0.075 - i * 0.012, 0.018, C.copper, { x: s * W, y: y + H + 0.03 + i * 0.035, rx: HALF, seg: 9, tseg: 4 }); b.ball('glow', 0.065, ice, { x: s * W, y: y + H + 0.17, seg: 9, boost: 1.4 }); } else b.ball('metal', 0.055, C.gold, { x: s * W, y: y + H + 0.04, seg: 8 }); }
    b.at({ y: y + H - 0.09 }, q => { q.arch('metal', W - 0.03, W + 0.035, 0.06, C.brass, { seg: 14, sy: 0.42 }); q.box('metal', W * 2, 0.045, 0.05, C.gold, { y: 0.0 }); q.fan('metal', 0.12, 5, C.gold, C.brass, 0.05, { y: 0.02 }); });
  }
  // the chandelier hangs from its hook and swings
  const hook = y + H + (palace ? 0.2 : -0.1), ch = R.part('ch', { y: hook }), drop = palace ? 0.2 : blitz ? 0.14 : 0.16;
  ch.rod('metal', [0, 0, 0], [0, -drop - 0.08, 0], 0.016, C.gold);
  const ring = (yy, r, n, lamps) => {
    ch.torus('metal', r, 0.023, C.gold, { y: yy, rx: HALF, seg: 16, tseg: 4 });
    for (let i = 0; i < n; i++) { const a = i * TAU / n; gem(ch, 0.042, i % 2 ? ice : 0xeaf4ff, { x: Math.cos(a) * r, y: yy - 0.08, z: Math.sin(a) * r, sy: 1.9, boost: i % 2 ? 1.35 : 0.9 }); }
    for (let i = 0; i < lamps; i++) { const a = (i + 0.5) * TAU / lamps; ch.cyl('paint', 0.014, 0.014, 0.06, C.ivory, { x: Math.cos(a) * r, y: yy + 0.05, z: Math.sin(a) * r, seg: 5 }); gem(ch, 0.03, 0xffb84d, { x: Math.cos(a) * r, y: yy + 0.11, z: Math.sin(a) * r, boost: 2 }); }
  };
  let core;
  if (blitz) {                                             // a mirror ball with ambitions
    core = -drop - 0.34; const rr = 0.27, tiles = [0xf2ecff, 0xa98be0, 0xff9ac8, 0x8fd6ff];
    for (let j = 0; j < 7; j++) for (let i = 0; i < 12; i++) { const p = (u, v) => { const t = PI * (j + 0.06 + v * 0.88) / 7, a = -TAU * (i + 0.05 + u * 0.9) / 12; return [Math.cos(a) * Math.sin(t) * rr, core + Math.cos(t) * rr, Math.sin(a) * Math.sin(t) * rr]; }; const k = (i * 7 + j * 5) % 11; ch.sheet(k < 2 ? 'glow' : 'metal', 1, 1, (u, v) => p(1 - u, v), tiles[(i * 3 + j * 5) % 4], { boost: k < 2 ? 1.6 : 1 }); }
    ch.ball('lacquer', rr * 0.96, 0x2a1a4a, { y: core, seg: 10 }); ch.torus('metal', 0.15, 0.05, C.silver, { y: core + rr + 0.04, rx: HALF, seg: 14, tseg: 6 });
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; b.at({ ry: a }, q => { q.rod('metal', [0, y, 0.16], [0, y + 0.13, 0.24], 0.017, C.gold, { seg: 5 }); q.ball('glow', 0.03, 0xe3a8ff, { y: y + 0.15, z: 0.245, seg: 6, boost: 1.8 }); }); }
  } else if (palace) { ring(-0.24, 0.13, 6, 0); ring(-0.36, 0.23, 10, 5); ring(-0.52, 0.34, 14, 7); ring(-0.7, 0.22, 10, 0); ring(-0.84, 0.12, 6, 0); gem(ch, 0.1, 0xffffff, { y: -0.98, boost: 1.4 }); ch.lathe('metal', [[0.03, -0.9], [0.05, -0.6], [0.09, -0.4], [0.03, -0.2], [0.02, 0]], C.gold, { seg: 8 }); core = -0.5; }
  else if (lvl === 1) { ring(-drop - 0.1, 0.15, 6, 0); ring(-drop - 0.27, 0.3, 12, 6); gem(ch, 0.085, 0xffffff, { y: -drop - 0.44, boost: 1.3 }); ch.lathe('metal', [[0.02, -0.36], [0.07, -0.26], [0.03, -0.12], [0.02, 0]], C.gold, { y: -drop + 0.02, seg: 8 }); core = -0.4; }
  else { ring(-drop - 0.1, 0.13, 6, 0); ring(-drop - 0.25, 0.315, 14, 7); ring(-drop - 0.45, 0.19, 8, 0); gem(ch, 0.09, 0xffffff, { y: -drop - 0.57, boost: 1.4 }); ch.lathe('metal', [[0.02, -0.48], [0.075, -0.3], [0.03, -0.12], [0.02, 0]], C.gold, { y: -drop + 0.02, seg: 8 }); core = -0.42; }
  // three loose arcs of current
  for (let k = 0; k < 3; k++) { const z = R.part('arc' + k, { y: hook + core }), p = [[0, 0.02], [0.1, 0.09], [0.16, -0.03], [0.27, 0.06], [0.33, -0.05], [0.44, 0.0]]; for (let i = 0; i < p.length - 1; i++) z.rod('glow', [p[i][0], p[i][1], (i % 2) * 0.05], [p[i + 1][0], p[i + 1][1], ((i + 1) % 2) * 0.05], 0.014 - i * 0.0015, blitz ? 0xe9b8ff : 0xbfe4ff, { seg: 4 }); }
  drink(R, y);
  return { rig: R, port: pt, muzzle: [0, hook + core, 0], height: y + H + 0.3, pool: [ice, 0.7, 0.28],
    animate: (P, u) => (st, dt, t) => {
      const sway = 0.05 + 0.3 * u.kick; P.ch.rotation.z = Math.sin(t * 1.9 + u.ph) * sway * 0.6; P.ch.rotation.x = Math.sin(t * 1.5 + u.ph) * sway * 0.5;
      P.ch.rotation.y = u.ph + t * (blitz ? 0.9 : 0.25);
      const hz = Math.floor(t * 24);
      for (let k = 0; k < 3; k++) { const a = k === 0 ? P.arc0 : k === 1 ? P.arc1 : P.arc2, f = flick(hz + k * 17.3 + u.ph), on = u.kick > 0.15 || f > (st ? 0.93 : 0.8); show(a, on && u.live > 0.5 && u.wet > 0.4 ? 0.75 + f * 0.6 : 0); a.rotation.y = flick(hz * 1.7 + k * 5.1) * TAU; a.rotation.z = (flick(hz * 0.9 + k * 9.7) - 0.5) * 1.6; }
    } };
}

// ───────────────────────────── Eyes of Dr. Eckleburg ─────────────────────────────
/** One pair of spectacled eyes on a bone: adds pupils, irises and lids as child parts named with suffix k. */
function gaze(R, head, k, s, frame) {
  const lens = 0.215 * s, dx = 0.245 * s;
  for (const e of [-1, 1]) {
    head.disc('paint', lens, 0xfafcff, { x: e * dx, rx: 0, z: 0.05, seg: 18 });
    head.torus('lacquer', lens, 0.038 * s, frame, { x: e * dx, z: 0.055, seg: k ? 14 : 20, tseg: k ? 4 : 6 });
    head.rod('lacquer', [e * (dx + lens), 0.04 * s, 0.05], [e * (dx + lens + 0.05 * s), 0.07 * s, -0.06], 0.02 * s, frame, { seg: 5 });
    const p = R.part((e < 0 ? 'pl' : 'pr') + k, { x: e * dx, z: 0.052 }, head);
    p.disc('glow', 0.122 * s, 0x1f62e0, { rx: 0, z: 0.006, seg: 16, boost: 1.15 }); p.disc('glow', 0.092 * s, 0x4fb0ff, { rx: 0, z: 0.01, seg: 14, boost: 1.25 });
    p.disc('lacquer', 0.054 * s, 0x060a18, { rx: 0, z: 0.014, seg: 12 }); p.disc('glow', 0.022 * s, C.white, { rx: 0, x: 0.03 * s, y: 0.04 * s, z: 0.018, seg: 7, boost: 1.4 });
    const l = R.part((e < 0 ? 'll' : 'lr') + k, { x: e * dx, y: lens * 0.98, z: 0.074 }, head);
    l.disc('paint', lens * 0.97, 0x3e6fc8, { rx: 0, y: -lens * 0.97, seg: 16 }); l.box('lacquer', lens * 1.2, 0.022 * s, 0.03, 0x1c2c5c, { y: -lens * 1.9 });
  }
  head.at({ y: 0.03 * s, z: 0.055 }, q => q.arch('lacquer', 0.035 * s, 0.075 * s, 0.05, frame, { seg: 6 }));
}
export function eyes(lvl, br) {
  const R = new Rig(), b = R.still, y = plinth(b, lvl, 0x3f7fd8), pt = port(b, -0.38, -0.38, 0.4 + lvl * 0.04), YEL = 0xffcf2e;
  const heads = [];
  if (br === 'b') {                                        // The Persistent Stare: an advertising column that looks everywhere at once
    b.lathe('paint', [[0.2, 0], [0.2, 0.06], [0.14, 0.1], [0.14, 1.08], [0.2, 1.11], [0.2, 1.14]], 0x31508f, { y, seg: 12 }); b.lathe('metal', [[0.22, 1.13], [0.24, 1.16], [0.16, 1.2], [0.08, 1.26], [0.03, 1.36], [0, 1.44]], C.gold, { y, seg: 12 }); b.ball('glow', 0.05, 0x6fc4ff, { y: y + 1.46, seg: 8, boost: 1.8 });
    [[0, 0.34, 0.2, 0, 0.96], [0.19, 0.83, 0.12, 0.8, 0.68], [-0.19, 0.83, 0.12, -0.8, 0.68]].forEach(([x, yy, z, ry, s], i) => {
      const h = R.part('head' + i, { x: x + Math.sin(ry) * z, y: y + yy, z: Math.cos(ry) * z, ry, rx: -0.42 }); h.loft('paint', 1.02 * s, 0.05, 0.02, [[0, -0.27 * s], [0, 0.27 * s]], 0xf0e6cc, { z: 0 }); h.loft('metal', 1.07 * s, 0.035, 0.015, [[0, -0.3 * s], [0, 0.3 * s]], C.gold, { z: -0.012 }); gaze(R, h, i, s, YEL); heads.push(i);
    });
  } else {
    const god = br === 'a', cy = y + (god ? 0.78 : lvl === 1 ? 0.58 : 0.7), s = god ? 0.98 : lvl === 1 ? 0.93 : 1;
    if (god) { b.lathe('metal', [[0.2, 0], [0.12, 0.06], [0.07, 0.2], [0.07, 0.6]], C.gold, { y, z: -0.08, seg: 10 }); for (const e of [-1, 1]) b.rod('metal', [e * 0.32, y, -0.12], [e * 0.1, cy - 0.1, -0.1], 0.03, C.gold); }
    else for (const e of [-1, 1]) { b.rod('paint', [e * 0.3, y, -0.05], [e * 0.3, cy - 0.1, -0.05], 0.035, 0x8a6a50); b.rod('paint', [e * 0.3, y, -0.36], [e * 0.3, cy, -0.09], 0.024, 0x6f523e); }
    const h = R.part('head0', { y: cy, z: 0.0, rx: -0.42 });
    if (god) {                                             // a gilt sunburst with opinions
      for (let i = 0; i < 18; i++) { const a = i * TAU / 18, L = i % 2 ? 0.66 : 0.54; h.at({ rz: a, z: -0.03 }, q => q.extrude(i % 2 ? 'metal' : 'paint', [[0.2, -0.075], [L, -0.012], [L, 0.012], [0.2, 0.075]], 0.03, i % 2 ? C.gold : 0xffe9ae)); }
      h.cyl('lacquer', 0.4, 0.4, 0.04, 0x24407f, { rx: HALF, seg: 24, sx: 1.18 }); h.torus('metal', 0.4, 0.024, C.gold, { z: 0.02, seg: 26, tseg: 5, sx: 1.18 });
      const bolt = R.part('bolt', { y: 0.38, z: 0.05 }, h); bolt.extrude('glow', [[-0.02, 0.28], [0.1, 0.28], [0.04, 0.14], [0.11, 0.14], [-0.05, -0.08], [-0.005, 0.08], [-0.08, 0.08]], 0.035, 0xfff2b0, { boost: 1.9 });
    } else {
      const w = 1.0 * s + 0.06, hh = 0.31 * s;
      h.loft('paint', w, 0.05, 0.02, [[0, -hh], [0, hh]], lvl === 1 ? 0xd9cdb0 : 0xf5ecd2); for (let i = 0; i < 4; i++) h.box('paint', w * 0.99, 0.012, 0.054, lvl === 1 ? 0xb8a888 : 0xe0d2ac, { y: -hh + hh * 0.4 * (i + 1) }); h.loft('metal', w + 0.05, 0.03, 0.02, [[0, -hh - 0.03], [0, hh + 0.03]], lvl === 1 ? C.copper : C.gold, { z: -0.018 });
      if (lvl > 1) { h.at({ y: hh + 0.02, z: -0.01 }, q => { q.fan('metal', 0.2, 7, C.gold, 0x3f7fd8, 0.03); }); for (let i = -1; i <= 1; i++) { h.rod('metal', [i * 0.36, -hh - 0.02, 0], [i * 0.36, -hh - 0.05, 0.16], 0.012, C.gold, { seg: 4 }); h.ball('glow', 0.032, C.lamp, { x: i * 0.36, y: -hh - 0.05, z: 0.17, seg: 6, boost: 1.8 }); } }
      else { h.box('paint', 0.2, 0.06, 0.056, 0xb8a888, { x: 0.36, y: hh * 0.86, rz: -0.12 }); }
    }
    gaze(R, h, 0, s, YEL); heads.push(0);
  }
  drink(R, y);
  return { rig: R, port: pt, muzzle: [0, y + (br === 'a' ? 0.82 : br ? 0.4 : 0.68), 0], height: y + (br === 'a' ? 1.45 : br ? 1.5 : lvl === 1 ? 0.95 : 1.15), pool: [0x6fc4ff, 0.7, 0.22, 0.001, 0.3],
    animate: (P, u) => {
      const set = heads.map(i => ({ h: P['head' + i], pl: P['pl' + i], pr: P['pr' + i], ll: P['ll' + i], lr: P['lr' + i], s: br === 'b' ? [0.96, 0.68, 0.68][i] : 1 })); let px = 0, py = 0, next = 2 + u.ph * 0.4, blink = 0;
      return (st, dt, t) => {
        // the board leans toward the quarry but never turns its back on the audience; the pupils do the rest
        const a = u.ang, look = st ? u.aim : 1, sx = Math.sin(a), cz = Math.cos(a), roam = st ? 1 - u.aim : 0;
        px = damp(px, (sx * look + Math.sin(t * 0.45 + u.ph) * 0.8 * roam) * 0.085, 7, dt); py = damp(py, (-cz * 0.055 * look + (st ? 0 : 0.03) + Math.sin(t * 0.31 + u.ph) * 0.03 * roam) - 0.006, 7, dt);
        next -= dt; if (next < 0) { next = 2.2 + flick(t) * 3.5; blink = 1; } if (u.fired && flick(u.n) > 0.8) blink = Math.max(blink, 0.6); blink = Math.max(0, blink - dt * 5.5);
        const shut = Math.max(Math.sin(Math.min(1, blink) * PI), (1 - u.live) * 0.75, u.live * 0.13 + 0.1 * u.aim);   // heavy-lidded, narrower when it has somebody
        for (let i = 0; i < set.length; i++) { const e = set[i], k = e.s, lag = i * 0.6; e.h.rotation.y = e.h.o.ry + sx * 0.32 * look + Math.sin(t * 0.4 + lag) * 0.05;
          const ex = px * k, ey = py * k; e.pl.position.x = e.pl.o.x + ex; e.pr.position.x = e.pr.o.x + ex; e.pl.position.y = ey; e.pr.position.y = ey; const w = 1 + 0.12 * u.aim; e.pl.scale.set(w, w, 1); e.pr.scale.set(w, w, 1);
          e.ll.scale.y = e.lr.scale.y = Math.max(0.02, shut); }
        if (P.bolt) { show(P.bolt, 1 + u.kick * 0.8 + Math.sin(t * 3) * 0.05); P.bolt.rotation.z = Math.sin(t * 1.4) * 0.06; }
      };
    } };
}
