// Champagne, the typewriter, the haberdasher, fireworks, the garage. Things that throw things.
import { Rig, C, TAU, PI, HALF, INK, INK2, TAN, STEEL, plinth, port, drink, bottle, gent, awning, inlay, pips, clamp01, ease, damp, flick, show } from './tin.js';

const GLASS = 0x1c9159;

// ───────────────────────────── Champagne Battery ─────────────────────────────
// A silver ice bucket on its side with a gatling of bottles in it.
export function champagne(lvl, br) {
  const R = new Rig(), b = R.still, y = plinth(b, lvl, GLASS), pt = port(b, -0.36, -0.36, 0.34 + lvl * 0.04);
  const tur = R.part('tur', { y });
  tur.cyl('metal', 0.3, 0.34, 0.05, C.brass, { y: 0.025, seg: 16 });
  tur.cyl('lacquer', 0.26, 0.26, 0.03, INK, { y: 0.06, seg: 16 });
  let muzzle, height;
  if (br === 'a') {                                      // The Jeroboam: one colossal bottle on a field-gun carriage
    for (const s of [-1, 1]) {
      tur.at({ x: s * 0.31, y: 0.26, z: -0.02, ry: HALF }, q => {
        q.torus('metal', 0.2, 0.032, C.gold, { seg: 14, tseg: 5 });
        q.cyl('metal', 0.055, 0.055, 0.09, C.brass, { rx: HALF, seg: 8 });
        for (let i = 0; i < 4; i++) q.box('paint', 0.03, 0.38, 0.03, C.burgundy, { rz: i * PI / 4 });
      });
      tur.rod('lacquer', [s * 0.2, 0.3, 0], [s * 0.12, 0.07, -0.42], 0.035, C.burgundy);
    }
    const gun = R.part('gun', { y: 0.36, rx: -0.3 }, tur);
    gun.at({ z: -0.42, rx: HALF }, q => bottle(q, 1.12, 0.225, { seg: 14 }, GLASS, C.gold));
    // the wire cage, a gilt sun on the label, and a napkin round the neck
    gun.torus('metal', 0.108, 0.014, C.silver, { z: 0.6, seg: 10, tseg: 4 }); gun.torus('metal', 0.118, 0.014, C.silver, { z: 0.68, seg: 10, tseg: 4 });
    gun.at({ y: 0.234, z: -0.1, rx: -HALF }, q => { q.fan('metal', 0.1, 6, C.gold, C.copper, 0.012, { y: -0.05 }); q.box('paint', 0.22, 0.02, 0.012, C.burgundy, { y: -0.065 }); });
    gun.torus('cloth', 0.12, 0.035, C.white, { z: 0.29, seg: 10, tseg: 5 }); gun.box('cloth', 0.09, 0.02, 0.2, C.white, { x: 0.1, y: -0.09, z: 0.33, rz: -0.9 });
    muzzle = [0, y + 0.36 + 0.24, 0.72]; height = 1.25;
  } else if (br === 'b') {                               // Methuselah Fusillade: three magnums in a punch bowl, before a champagne tower
    tur.lathe('metal', [[0.1, 0.06], [0.14, 0.08], [0.33, 0.2], [0.37, 0.33], [0.4, 0.34], [0.4, 0.37], [0.34, 0.37], [0.3, 0.27], [0, 0.27]], C.silver, { seg: 18 });
    for (let i = 0; i < 8; i++) tur.box('metal', 0.03, 0.12, 0.02, C.gold, { x: Math.sin(i * PI / 4) * 0.352, z: Math.cos(i * PI / 4) * 0.352, y: 0.27, ry: i * PI / 4, rx: 0.3 });
    for (let i = 0; i < 9; i++) tur.box('lacquer', 0.09, 0.08, 0.09, 0xdff4ff, { x: Math.sin(i * 2.4) * 0.22, z: Math.cos(i * 2.4) * 0.2, y: 0.36, rx: i, ry: i * 2 });
    for (let i = -1; i <= 1; i++) {
      const g = R.part('gun' + (i + 1), { x: i * 0.17, y: 0.46 + (i ? 0 : 0.17), z: i ? 0 : -0.08, ry: i * 0.3, rx: -0.2 }, tur);
      g.at({ z: -0.16, rx: HALF }, q => bottle(q, 0.76, 0.115, { seg: 10 }, i ? GLASS : 0x7d2b4e, i ? C.gold : C.silver, i ? C.cream : C.pink));
      g.torus('metal', 0.125, 0.018, C.brass, { z: 0.02, seg: 12, tseg: 4 });
    }
    tur.rod('metal', [0, 0.3, -0.08], [0, 0.62, -0.08], 0.05, C.brass);
    const coupe = (x, yy, z) => { tur.lathe('metal', [[0.012, yy], [0.012, yy + 0.07], [0.075, yy + 0.11], [0.08, yy + 0.13]], C.silver, { x, z, seg: 7 }); tur.cyl('glow', 0.07, 0.05, 0.02, C.gold, { x, y: yy + 0.115, z, seg: 7, boost: 1.2 }); };
    for (let i = -1; i <= 1; i++) coupe(i * 0.15, 0.36, -0.29);
    coupe(-0.08, 0.49, -0.29); coupe(0.08, 0.49, -0.29); coupe(0, 0.62, -0.29);
    muzzle = [0, y + 0.72, 0.52]; height = 1.3;
  } else {
    for (const s of [-1, 1]) { tur.box('metal', 0.05, 0.32, 0.17, C.brass, { x: s * 0.33, y: 0.2 }); tur.cyl('metal', 0.075, 0.075, 0.07, C.gold, { x: s * 0.33, y: 0.36, rz: HALF, seg: 9 }); }
    const gun = R.part('gun', { y: 0.36, rx: -0.32 }, tur);
    gun.at({ rx: HALF }, q => q.lathe('metal', [[0, -0.3], [0.17, -0.3], [0.2, -0.26], [0.235, -0.02], [0.262, 0.05], [0.295, 0.06], [0.295, 0.1], [0.245, 0.1], [0.215, -0.04], [0, -0.04]], C.silver, { seg: 18 }));
    for (const s of [-1, 1]) gun.torus('metal', 0.055, 0.016, C.gold, { x: s * 0.29, y: 0, z: 0.0, ry: HALF, seg: 9, tseg: 4 });
    gun.at({ rx: HALF }, q => q.cyl('lacquer', 0.236, 0.226, 0.06, lvl > 1 ? C.burgundy : GLASS, { y: -0.08, seg: 18, open: true }));
    const n = lvl === 1 ? 3 : 5, rr = lvl === 1 ? 0.115 : 0.142, gat = R.part('gat', {}, gun);
    for (let i = 0; i < n; i++) { const a = TAU * i / n + HALF; gat.at({ x: Math.cos(a) * rr, y: Math.sin(a) * rr, z: -0.05, rx: HALF }, q => bottle(q, lvl === 1 ? 0.6 : 0.66, 0.082, { seg: 8 }, GLASS, C.gold)); }
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 0.3; gun.box('lacquer', 0.07, 0.07, 0.07, 0xd5f0ff, { x: Math.cos(a) * 0.215, y: Math.sin(a) * 0.215, z: 0.06, rx: i, ry: i * 2.1 }); }
    if (lvl > 1) {                                         // a hopper of spares and a crank for the under-butler
      tur.box('paint', 0.34, 0.14, 0.13, C.wood, { y: 0.13, z: -0.3 });
      for (const s of [-1, 0, 1]) tur.at({ x: s * 0.1, y: 0.16, z: -0.3, rx: -0.2 }, q => bottle(q, 0.36, 0.05, { seg: 6 }, s ? GLASS : 0x7d2b4e, s ? C.gold : C.silver));
      const crank = R.part('crank', { x: 0.4, y: 0.36 }, tur);
      crank.torus('metal', 0.1, 0.018, C.gold, { ry: HALF, seg: 12, tseg: 4 }); crank.box('metal', 0.02, 0.19, 0.03, C.gold); crank.rod('paint', [0, 0.1, 0], [0.09, 0.1, 0], 0.022, C.burgundy);
    }
    muzzle = [0, y + 0.36 + 0.18, 0.55]; height = 0.95;
  }
  drink(R, y);
  return { rig: R, port: pt, muzzle, height,
    animate: (P, u) => { let spin = 0; return (st, dt, t) => {
      P.tur.rotation.y = u.ang;
      const breathe = Math.sin(t * 1.7 + u.ph) * 0.012;
      if (P.gat) {
        P.gun.position.z = -0.1 * u.kick; P.gun.rotation.x = P.gun.o.rx - 0.1 * u.kick + breathe;
        spin = damp(spin, u.n * TAU / 3, 12, dt); P.gat.rotation.z = spin + (st ? 0 : t * 0.7);
        if (P.crank) P.crank.rotation.x = spin * 1.5 + (st ? 0 : t * 1.4);
      } else if (P.gun) { P.gun.position.z = -0.2 * u.kick; P.gun.rotation.x = P.gun.o.rx - 0.2 * u.kick + breathe; P.tur.position.z = -Math.cos(u.ang) * 0.04 * u.kick; P.tur.position.x = -Math.sin(u.ang) * 0.04 * u.kick; }
      else for (let i = 0; i < 3; i++) { const g = i === 0 ? P.gun0 : i === 1 ? P.gun1 : P.gun2, k = clamp01(1 - Math.abs(u.since - i * 0.05) * 6); g.position.z = g.o.z - 0.13 * k; g.rotation.x = g.o.rx - 0.12 * k + Math.sin(t * 2 + i * 2 + u.ph) * 0.02; }
    }; } };
}

// ───────────────────────────── Chicago Typewriter ─────────────────────────────
export function typewriter(lvl, br) {
  const R = new Rig(), b = R.still, y0 = plinth(b, lvl, C.burgundy), pt = port(b, -0.37, -0.38, 0.4 + lvl * 0.05);
  const body = br === 'a' ? 0xd9dcf2 : br === 'b' ? 0x8a2b3c : 0x232c4e, trim = br === 'a' ? C.silver : C.gold;
  // the machine: stepped body, sloping keyboard toward +z, platen and paper at the back
  b.at({ y: y0 }, q => {
    q.loft('lacquer', 0.8, 0.42, 0.1, [[0, 0], [0, 0.2], [0.05, 0.27]], body, { z: -0.12 });
    q.extrude('lacquer', [[0, 0], [0.33, 0], [0.33, 0.07], [0, 0.2]], 0.76, body, { x: 0, z: 0.06, ry: -HALF });
    q.box('metal', 0.8, 0.018, 0.03, trim, { y: 0.075, z: 0.385 }); q.box('metal', 0.5, 0.03, 0.012, trim, { y: 0.17, z: 0.092 });
    q.rod('lacquer', [-0.45, 0.33, -0.27], [0.45, 0.33, -0.27], 0.062, 0x2a2a36, { seg: 10 });
    for (const s of [-1, 1]) q.cyl('metal', 0.075, 0.075, 0.04, trim, { x: s * 0.45, y: 0.33, z: -0.27, rz: HALF, seg: 10 });
    q.rod('metal', [-0.43, 0.36, -0.24], [-0.53, 0.42, -0.06], 0.016, trim);
  });
  // the letter in the machine, curling back; it creeps up as he writes
  const page = R.part('page', { y: y0 + 0.33, z: -0.3 });
  page.sheet('cloth', 1, 5, (i, j) => [(i - 0.5) * 0.52, j * 0.52, -0.08 * Math.sin(j * 2.4) - 0.09 * j], C.ivory, { both: true });
  for (let i = 0; i < 4; i++) page.box('paint', i === 3 ? 0.2 : 0.38, 0.016, 0.006, i === 0 ? C.burgundy : 0x5a6488, { x: i === 3 ? -0.09 : 0, y: 0.42 - i * 0.085, z: -0.118 + i * 0.013, rx: -0.12 });
  // three banks of keys that clack in turn
  for (let k = 0; k < 3; k++) {
    const keys = R.part('keys' + k, { y: y0 });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) if ((i + r * 2) % 3 === k) keys.cyl(r === 0 && i === 2 ? 'glow' : 'paint', 0.045, 0.04, 0.04, r === 0 && i === 2 ? C.coral : C.ivory, { x: (i - 2) * 0.135 + (r - 1) * 0.035, y: 0.115 + (2 - r) * 0.036, z: 0.34 - (2 - r) * 0.095, seg: 6 });
  }
  const deck = y0 + 0.27, S = br === 'b' ? 0.98 : 1.32;
  const tommy = (q, barrel, long) => {
    q.tube('metal', 0.03, 0.03, 0.1, long ? 0.66 : 0.46, barrel, { seg: 7 }); q.tube('metal', 0.045, 0.045, 0.14, 0.26, 0x55607e, { seg: 8 });
    q.box('metal', 0.06, 0.08, 0.2, 0x46506e, { z: 0.02 }); q.box('paint', 0.05, 0.08, 0.17, C.wood, { z: -0.14, y: -0.03, rx: 0.2 });
    q.tube('metal', 0.1, 0.1, 0.07, 0.12, long ? C.gold : 0x6d7896, { y: -0.07, seg: 11 }); q.tube('metal', 0.045, 0.045, 0.06, 0.13, C.gold, { y: -0.07, seg: 7 });
    q.box('paint', 0.035, 0.07, 0.04, C.wood, { y: -0.06, z: 0.24 });
    q.tube('metal', 0.04, 0.045, long ? 0.62 : 0.43, long ? 0.7 : 0.49, C.gold, { seg: 7 });
  };
  const arms = (q, coat, skin, ch) => { for (const s of [-1, 1]) { q.rod(ch, [s * 0.125, 0.06, -0.12], [s * 0.05, -0.04, s > 0 ? 0.2 : 0.02], 0.04, coat); q.ball('paint', 0.035, skin, { x: s * 0.035, y: -0.05, z: s > 0 ? 0.22 : 0.04, seg: 6 }); } };
  let muzzle, height;
  if (br === 'b') {                                        // three columnists on a tiered desk
    b.cyl('metal', 0.27, 0.32, 0.05, C.gold, { y: deck + 0.02, z: -0.06, seg: 14 });
    const coats = [0xd8b06a, 0x5c79c4, 0xb9566a], hats = [0x6b4a2e, 0x26356b, 0x4c1e30];
    for (let i = 0; i < 3; i++) {
      const a = (i - 1) * 2.1, tur = R.part('tur' + i, { x: Math.sin(a) * 0.23, y: deck + (i === 1 ? 0.14 : 0.0), z: i === 1 ? -0.2 : 0.02, s: S });
      if (i === 1) b.cyl('paint', 0.15, 0.19, 0.16, C.ivory, { y: deck + 0.07, z: -0.2, seg: 12 });
      gent(tur, { coat: coats[i], hat: hats[i], band: C.gold, seg: 7 });
      const gun = R.part('gun' + i, { y: 0.335, z: 0.13 }, tur); tommy(gun, STEEL, false); arms(gun, coats[i], 0xf2c9a0, 'cloth');
    }
    muzzle = [0, deck + 0.42, 0.6]; height = 1.45;
  } else {
    const tur = R.part('tur', { y: deck, z: -0.05, s: S });
    if (br === 'a') {                                      // The Ghostwriter: pale, legless, and armed with a fountain pen
      const veil = 0xcfd4ff;
      tur.sheet('cloth', 14, 4, (i, j) => { const a = i * TAU, r = 0.19 - 0.075 * j + Math.sin(a * 4) * 0.028 * (1 - j); return [Math.cos(-a) * r, 0.02 + j * 0.28 - (1 - j) * 0.05 * (1 + Math.sin(a * 4)), Math.sin(-a) * r]; }, veil, { both: true });
      gent(tur, { coat: 0xe9ebff, hat: 0xf6f3ff, band: C.lavender, skin: 0xbfe8ff, belt: C.lavender, ghost: true });
      for (const s of [-1, 1]) tur.ball('glow', 0.018, C.shine, { x: s * 0.03, y: 0.51, z: 0.07, seg: 5, boost: 2.2 });
      const gun = R.part('gun', { y: 0.335, z: 0.13 }, tur);
      gun.tube('lacquer', 0.055, 0.06, -0.2, 0.34, 0x3a2f7a, { seg: 9 }); gun.tube('metal', 0.066, 0.066, 0.1, 0.14, C.gold, { seg: 9 }); gun.tube('metal', 0.062, 0.05, 0.34, 0.42, C.gold, { seg: 9 }); gun.tube('lacquer', 0.03, 0.055, -0.26, -0.2, 0x3a2f7a, { seg: 9 });
      gun.extrude('metal', [[-0.05, 0], [0.05, 0], [0.055, 0.09], [0, 0.26], [-0.055, 0.09]], 0.02, C.gold, { z: 0.42, rx: HALF }); gun.box('metal', 0.02, 0.02, 0.24, C.gold, { y: 0.07, z: 0.0 });
      gun.box('glow', 0.012, 0.03, 0.12, C.shine, { z: 0.58, boost: 1.6 });
      arms(gun, 0xe9ebff, 0xbfe8ff, 'cloth');
      for (let i = 0; i < 4; i++) { const s = R.part('leaf' + i, { x: 0.36, y: 0.5 + deck }); s.sheet('cloth', 1, 2, (a, j) => [(a - 0.5) * 0.17, (j - 0.5) * 0.22, 0.03 * Math.sin(j * PI)], C.ivory, { both: true }); s.box('paint', 0.11, 0.014, 0.004, C.lavender, { y: 0.04, z: 0.036 }); s.box('paint', 0.11, 0.014, 0.004, C.lavender, { y: -0.01, z: 0.036 }); }
    } else {
      gent(tur, { coat: lvl > 1 ? 0xd6a45e : TAN, hat: lvl > 1 ? 0x5e3a2a : 0x59607e, band: C.burgundy });
      if (lvl > 1) { tur.box('paint', 0.06, 0.05, 0.02, C.blood, { x: 0.075, y: 0.39, z: 0.115 }); tur.rod('paint', [0.03, 0.475, 0.07], [0.06, 0.47, 0.14], 0.014, C.wood); tur.ball('glow', 0.017, C.coral, { x: 0.062, y: 0.47, z: 0.145, seg: 5, boost: 2 }); }
      const gun = R.part('gun', { y: 0.335, z: 0.13 }, tur); tommy(gun, lvl > 1 ? C.gold : STEEL, lvl > 1); arms(gun, lvl > 1 ? 0xd6a45e : TAN, 0xf2c9a0, 'cloth');
    }
    muzzle = [0, deck + 0.335 * S, br === 'a' ? 1.05 : 0.8]; height = 1.35;
  }
  drink(R, y0);
  return { rig: R, port: pt, muzzle, height,
    animate: (P, u) => { let clack = 0, ang = [0, 0, 0]; return (st, dt, t) => {
      // keys: a flurry that dies out after the last shot
      clack = damp(clack, u.since < 0.35 ? 1 : st ? 0 : 0.6, 10, dt);
      for (let i = 0; i < 3; i++) { const k = i === 0 ? P.keys0 : i === 1 ? P.keys1 : P.keys2; k.position.y = k.o.y - Math.max(0, Math.sin(t * 34 + i * 2.1)) * 0.028 * clack; }
      P.page.position.y = P.page.o.y - 0.12 + ((u.n % 24) / 24) * 0.16;
      if (P.tur1) for (let i = 0; i < 3; i++) {
        const tr = i === 0 ? P.tur0 : i === 1 ? P.tur1 : P.tur2, g = i === 0 ? P.gun0 : i === 1 ? P.gun1 : P.gun2;
        ang[i] = u.ang + (i - 1) * 0.42; tr.rotation.y = ang[i]; tr.rotation.x = -0.04 * u.kick;
        const k = u.since < 0.3 ? Math.max(0, Math.sin(t * 60 + i * 2)) * 0.05 : 0; g.position.z = g.o.z - k; tr.position.y = tr.o.y + Math.sin(t * 2 + i * 2 + u.ph) * 0.006;
      } else {
        P.tur.rotation.y = u.ang; P.tur.rotation.x = -0.07 * u.kick; P.gun.position.z = P.gun.o.z - 0.06 * u.kick;
        if (P.leaf0) {
          P.tur.position.y = P.tur.o.y + 0.05 + Math.sin(t * 1.6 + u.ph) * 0.045;
          for (let i = 0; i < 4; i++) { const l = i === 0 ? P.leaf0 : i === 1 ? P.leaf1 : i === 2 ? P.leaf2 : P.leaf3, a = t * 0.9 + i * HALF + u.ph; l.position.set(Math.sin(a) * 0.42, P.tur.position.y + 0.42 + Math.sin(t * 1.3 + i * 1.7) * 0.2, Math.cos(a) * 0.42); l.rotation.set(-0.5 + Math.sin(t * 2 + i) * 0.3, a, 0.2); }
        } else P.tur.position.y = P.tur.o.y + Math.sin(t * 2 + u.ph) * 0.006;
      }
    }; } };
}

// ───────────────────────────── The Haberdasher ─────────────────────────────
function shirt(q, s, c, trim) {   // laid out flat, hanging from y=0, facing +z
  q.extrude('cloth', [[-0.06, 0], [0.06, 0], [0.13, -0.05], [0.17, -0.17], [0.115, -0.19], [0.095, -0.12], [0.095, -0.31], [-0.095, -0.31], [-0.095, -0.12], [-0.115, -0.19], [-0.17, -0.17], [-0.13, -0.05]].map(p => [p[0] * s, p[1] * s]), 0.02, c);
  q.box('cloth', 0.035 * s, 0.27 * s, 0.026, trim, { y: -0.165 * s }); q.extrude('cloth', [[-0.06, 0.01], [0.06, 0.01], [0, -0.07]].map(p => [p[0] * s, p[1] * s]), 0.034, trim);
}
export function haberdasher(lvl, br) {
  const acc = br === 'a' ? 0x3b62d0 : br === 'b' ? 0xf4f1ea : C.lavender, second = br === 'b' ? INK2 : C.ivory;
  const R = new Rig(), b = R.still, y = plinth(b, lvl, br === 'a' ? 0x2b4aa6 : br === 'b' ? INK : 0x8a6fd0), pt = port(b, -0.38, -0.38, 0.5 + lvl * 0.05);
  const h = lvl === 1 ? 0.4 : 0.46, W = 0.66, D = 0.56, wall = br === 'a' ? 0xdfe8ff : br === 'b' ? 0x2a3560 : C.ivory;
  b.loft('paint', W, D, 0.07, [[0, y], [0, y + h]], wall, { z: -0.06 });
  b.loft('metal', W + 0.05, D + 0.05, 0.08, [[0, y + h], [0, y + h + 0.025], [0.02, y + h + 0.04]], C.gold, { z: -0.06 });
  b.loft('lacquer', W - 0.05, D - 0.05, 0.07, [[0, y + h + 0.03], [0, y + h + 0.052]], br === 'a' ? 0x2b4aa6 : br === 'b' ? 0x131c3c : 0x5d46a8, { z: -0.06 }); inlay(b, y + h + 0.054, 0.2, 0.5, 10, C.ivory, { z: -0.06, half: 0.24, w: 0.1 });
  // display window and door
  b.box('glow', 0.3, 0.22, 0.02, C.lamp, { x: -0.13, y: y + 0.14, z: 0.225, boost: 1.05 }); b.box('metal', 0.34, 0.025, 0.05, C.gold, { x: -0.13, y: y + 0.025, z: 0.23 });
  b.at({ x: -0.13, y: y + 0.24, z: 0.24 }, q => shirt(q, 0.62, br === 'b' ? C.white : C.coral, C.ivory));
  b.box('lacquer', 0.14, 0.28, 0.03, C.burgundy, { x: 0.18, y: y + 0.14, z: 0.225 }); b.ball('metal', 0.016, C.gold, { x: 0.22, y: y + 0.14, z: 0.245, seg: 5 });
  if (br !== 'b') awning(b, 0.74, 0.2, 0.1, 6, acc, second, { y: y + h - 0.02, z: 0.2 });
  else {                                                   // The Stiff Collar: the shop itself is in evening dress
    b.sheet('cloth', 16, 2, (i, j) => { const a = -HALF + 0.42 + i * (TAU - 0.84), r = 0.4 + 0.05 * j; return [Math.cos(-a - PI) * r * 1.02, y + h - 0.08 + j * 0.2 + (i < 0.06 || i > 0.94 ? j * 0.04 : 0), Math.sin(-a - PI) * r * -1 - 0.04]; }, C.white, { both: true });
    b.extrude('cloth', [[0, 0.02], [0.2, 0.1], [0.2, -0.1], [0, -0.02], [-0.2, -0.1], [-0.2, 0.1]], 0.07, C.blood, { y: y + h - 0.02, z: 0.36 }); b.box('cloth', 0.08, 0.09, 0.1, 0xa01030, { y: y + h - 0.02, z: 0.36 });
    for (let i = 0; i < 2; i++) b.ball('metal', 0.022, C.gold, { x: 0.05, y: y + 0.24 - i * 0.12, z: 0.235, seg: 6 });
  }
  const roof = y + h + 0.04;
  // the gun: a round hatbox on its side, lid ajar
  const tur = R.part('tur', { y: roof, z: -0.06 });
  tur.cyl('metal', 0.17, 0.2, 0.05, C.brass, { y: 0.03, seg: 14 });
  for (const s of [-1, 1]) tur.box('metal', 0.035, 0.2, 0.1, C.brass, { x: s * 0.2, y: 0.12 });
  const gun = R.part('gun', { y: 0.2, rx: -0.55 }, tur), g1 = br === 'b' ? 0.24 : lvl === 1 ? 0.19 : 0.22;
  if (br === 'b') {                                        // collar and cuffs rolled into a barrel
    gun.tube('cloth', 0.17, g1, -0.2, 0.34, C.white, { seg: 14, open: true }); gun.tube('cloth', 0.14, 0.2, -0.19, 0.27, 0x2a3158, { seg: 14 }); for (let i = 0; i < 3; i++) gun.box('cloth', 0.17, 0.05, 0.12, [C.white, 0xdfe6ff, C.blood][i], { x: Math.sin(i * 2.1) * 0.08, y: Math.cos(i * 2.1) * 0.08, z: 0.29, rx: i, rz: i * 2 });
    gun.torus('lacquer', 0.2, 0.028, INK2, { z: 0.02, seg: 14, tseg: 4 }); gun.torus('metal', g1, 0.018, C.gold, { z: 0.34, seg: 14, tseg: 4 }); gun.tube('metal', 0.1, 0.16, -0.28, -0.2, C.silver, { seg: 12 });
  } else {
    const n = 5; for (let i = 0; i < n; i++) gun.tube('paint', g1, g1, -0.2 + i * 0.1, -0.1 + i * 0.1, i % 2 ? second : acc, { seg: 14, open: true });
    gun.tube('metal', 0.1, g1, -0.24, -0.2, C.gold, { seg: 14 }); gun.torus('metal', g1, 0.022, C.gold, { z: 0.3, seg: 14, tseg: 4 }); gun.tube('paint', 0.12, g1 - 0.01, 0.2, 0.24, 0x3a2550, { seg: 14 });
    for (let i = 0; i < 3; i++) gun.box('cloth', 0.17, 0.05, 0.12, [C.coral, C.apple, C.ivory][i], { x: Math.sin(i * 2.1) * 0.07, y: Math.cos(i * 2.1) * 0.07, z: 0.26, rx: i, rz: i * 2 });
    const lid = R.part('lid', { y: g1 + 0.01, z: 0.31 }, gun);
    lid.tube('paint', g1 + 0.02, g1 + 0.02, 0, 0.055, acc, { y: -g1, seg: 14 }); lid.tube('metal', g1 + 0.03, g1 + 0.03, 0, 0.014, C.gold, { y: -g1, seg: 14, open: true });
    lid.box('paint', 0.05, g1 * 2, 0.012, C.coral, { y: -g1, z: 0.06 }); lid.box('paint', g1 * 2, 0.05, 0.012, C.coral, { y: -g1, z: 0.06 }); lid.extrude('cloth', [[0, 0], [0.1, 0.07], [0.1, -0.07], [0, 0], [-0.1, -0.07], [-0.1, 0.07]], 0.03, C.coral, { y: -g1, z: 0.08 });
  }
  // the washing line: today's shirts
  const n = lvl === 1 ? 2 : 3, hues = br === 'a' ? [0x3b62d0, 0x5b86f0, 0x3b62d0] : br === 'b' ? [C.white, 0xe6ecff, C.white] : [C.coral, C.apple, C.orange], ly = roof + (lvl === 1 ? 0.42 : 0.54);
  for (const s of [-1, 1]) { b.rod('metal', [s * 0.42, y, -0.36], [s * 0.42, ly + 0.03, -0.36], 0.02, C.gold); b.ball('metal', 0.035, C.gold, { x: s * 0.42, y: ly + 0.05, z: -0.36, seg: 7 }); }
  b.rod('paint', [-0.42, ly, -0.36], [0.42, ly, -0.36], 0.008, C.cream, { seg: 4 });
  for (let i = 0; i < n; i++) { const sh = R.part('shirt' + i, { x: (i - (n - 1) / 2) * (lvl === 1 ? 0.38 : 0.28), y: ly, z: -0.36 }); shirt(sh, lvl === 1 ? 1 : 0.92, hues[i], br === 'a' ? C.gold : C.ivory); if (br === 'a') sh.gee('metal', C.gold, { y: -0.17, z: 0.024, s: 0.052 }); }
  if (br === 'a') {                                        // a banner monogram over the door, stacks of Indian blue
    b.at({ x: 0, y: roof + 0.0, z: 0.3, rx: -0.35 }, q => { q.cyl('metal', 0.17, 0.17, 0.03, C.gold, { rx: HALF, seg: 16 }); q.cyl('lacquer', 0.145, 0.145, 0.04, 0x24409c, { rx: HALF, seg: 16 }); q.gee('glow', 0xffc24a, { z: 0.02, s: 0.095 }); });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.loft('cloth', 0.15, 0.12, 0.03, [[0, 0], [0, 0.035]], i % 2 ? 0x5b86f0 : 0x3357c4, { x: s * 0.37, y: y + i * 0.04, z: 0.02, ry: i * 0.2 });
  }
  if (lvl === 2) for (const s of [-1, 1]) b.at({ x: s * 0.39, y, z: 0.13 }, q => { q.rod('metal', [0, 0, 0], [0, 0.18, 0], 0.012, C.gold); q.lathe('cloth', [[0.04, 0.15], [0.055, 0.2], [0.075, 0.31], [0.03, 0.34], [0.025, 0.36], [0, 0.365]], s > 0 ? C.coral : C.apple, { seg: 8 }); });
  drink(R, y);
  return { rig: R, port: pt, muzzle: [0, roof + 0.42, 0.28], height: ly + 0.1,
    animate: (P, u) => (st, dt, t) => {
      P.tur.rotation.y = u.ang; P.gun.rotation.x = P.gun.o.rx - 0.18 * u.kick; P.gun.position.z = -0.08 * u.kick;
      if (P.lid) P.lid.rotation.x = -2.05 - 0.6 * u.kick + Math.sin(t * 2 + u.ph) * 0.03 - (u.since < 0.5 ? Math.sin(u.since * 30) * 0.2 * (0.5 - u.since) : 0);
      for (let i = 0; i < n; i++) { const s = i === 0 ? P.shirt0 : i === 1 ? P.shirt1 : P.shirt2, w = t * 2.4 + i * 1.3 + u.ph; s.rotation.x = Math.sin(w) * 0.2 - 0.55 * u.kick; s.rotation.z = Math.sin(w * 0.7) * 0.07; s.rotation.y = Math.sin(w * 0.55) * 0.16; }
    } };
}

// ───────────────────────────── Fireworks Mortar ─────────────────────────────
const SQUIB = [C.coral, C.gold, C.lavender, 0x59c2ff, C.pink, C.apple, C.orange, 0xff6f9a];
/** A rocket standing on y=0. */
function rocket(q, L, r, c, o = {}) {
  q.at(o, k => {
    k.cyl('lacquer', r, r, L * 0.62, c, { y: L * 0.36, seg: 9 });
    k.cyl('paint', r * 1.03, r * 1.03, L * 0.1, C.ivory, { y: L * 0.3, seg: 9, open: true }); k.cyl('metal', r * 1.08, r * 1.08, L * 0.05, C.gold, { y: L * 0.64, seg: 9, open: true });
    k.lathe('lacquer', [[r * 1.25, L * 0.67], [r * 0.9, L * 0.78], [r * 0.35, L * 0.93], [0, L]], o.nose || C.ivory, { seg: 9 });
    for (let i = 0; i < 3; i++) k.at({ ry: i * TAU / 3 }, f => f.extrude('metal', [[r * 0.8, 0], [r * 2.1, -L * 0.04], [r * 2.1, L * 0.1], [r * 0.8, L * 0.28]], 0.016, C.gold));
  });
}
export function fireworks(lvl, br) {
  const R = new Rig(), b = R.still, y = plinth(b, lvl, 0xd8513f), pt = port(b, -0.37, -0.37, 0.4 + lvl * 0.04);
  const tur = R.part('tur', { y });
  tur.cyl('metal', 0.3, 0.35, 0.05, C.brass, { y: 0.025, seg: 16 }); tur.cyl('lacquer', 0.27, 0.27, 0.03, C.burgundy, { y: 0.06, seg: 16 });
  const tubeAt = (q, i, L, r, o) => q.at(o, k => {        // paper-wrapped mortar tube, striped like a barber's pole
    k.lathe('lacquer', [[r, 0], [r, L * 0.96], [r * 0.8, L * 0.96], [r * 0.74, L * 0.86]], SQUIB[i % 8], { seg: 10 }); k.cyl('lacquer', r * 0.8, r * 0.8, 0.01, INK2, { y: L * 0.86, seg: 8 });
    for (const h of [0.3, 0.62]) k.cyl('paint', r * 1.03, r * 1.03, L * 0.13, C.ivory, { y: L * h, seg: 10, open: true });
    k.torus('metal', r * 0.98, r * 0.17, C.gold, { rx: HALF, y: L * 0.95, seg: 9, tseg: 3 });
    k.lathe('lacquer', [[r * 0.62, 0], [r * 0.6, r * 0.7], [r * 0.3, r * 1.5], [0, r * 1.9]], i % 2 ? C.ivory : SQUIB[(i + 3) % 8], { y: L * 0.86, seg: 7 }); k.ball('glow', r * 0.16, C.gold, { y: L * 0.86 + r * 1.95, seg: 5, hseg: 3, boost: 1.8 });
  });
  let muzzle, height;
  if (br === 'b') {                                        // Catherine Wheel
    for (const s of [-1, 1]) { tur.rod('metal', [s * 0.2, 0.06, 0.08], [s * 0.03, 0.55, -0.06], 0.032, C.brass); tur.rod('metal', [s * 0.17, 0.06, -0.24], [s * 0.03, 0.55, -0.08], 0.026, C.brass); }
    const tilt = R.part('tilt', { y: 0.58, rx: -0.72 }, tur); tilt.tube('metal', 0.07, 0.05, -0.12, 0.02, C.gold, { seg: 9 });
    const w = R.part('wheel', { z: 0.05 }, tilt);              // it faces the enemy and the gallery at once
    w.at({}, q => {
      q.torus('metal', 0.35, 0.028, C.gold, { seg: 18, tseg: 4 }); q.torus('metal', 0.2, 0.02, C.brass, { seg: 12, tseg: 4 });
      for (let i = 0; i < 8; i++) { const a = i * PI / 4; q.at({ rz: a }, k => { k.box('paint', 0.32, 0.035, 0.03, i % 2 ? C.ivory : C.burgundy, { x: 0.19 }); rocket(k, 0.33, 0.05, SQUIB[i], { x: 0.37, y: -0.15 }); k.ball('glow', 0.05, i % 2 ? C.gold : C.orange, { x: 0.37, y: -0.17, seg: 6, hseg: 4, boost: 1.9 }); }); }
      q.fan('metal', 0.13, 6, C.gold, C.coral, 0.07); q.at({ rz: PI }, k => k.fan('metal', 0.13, 6, C.gold, C.coral, 0.07)); q.ball('glow', 0.05, C.lamp, { z: 0.04, seg: 8, boost: 1.4 });
    });
    muzzle = [0, y + 0.95, 0.1]; height = y + 1.0;
  } else {
    const rack = R.part('gun', { y: 0.1, rx: 0.5 }, tur);
    if (br === 'a') {                                      // Grand Finale: a pipe organ of eight, with the big one in the middle
      rack.loft('lacquer', 0.7, 0.4, 0.08, [[0, -0.06], [0, 0.1], [0.03, 0.13]], C.burgundy); rack.loft('metal', 0.73, 0.43, 0.08, [[0, 0.04], [0, 0.07]], C.gold, { open: true });
      for (let i = 0; i < 8; i++) { const row = i < 4 ? 0 : 1, k = (i % 4) - 1.5; tubeAt(rack, i, 0.34 + (1.5 - Math.abs(k)) * 0.07 + (row ? 0 : 0.16), 0.074, { x: k * 0.172, y: 0.04, z: row ? 0.12 : -0.07, rz: -k * 0.12 }); }
      const big = R.part('big', { y: 0.04, z: -0.22 }, rack); rocket(big, 0.95, 0.105, C.blood, { nose: C.gold }); big.ball('glow', 0.05, C.gold, { y: 0.98, seg: 6, boost: 2 });
      for (const s of [-1, 1]) tur.at({ x: s * 0.36, y: 0.06, z: 0.05 }, q => { q.rod('metal', [0, 0, 0], [0, 0.42, 0], 0.016, C.gold); for (let i = 0; i < 3; i++) q.box('glow', 0.13, 0.026, 0.026, i % 2 ? C.gold : C.coral, { y: 0.46, rz: i * PI / 3, boost: 1.8 }); });
      muzzle = [0, y + 0.62, 0.34]; height = y + 1.05;
    } else {
      const n = lvl === 1 ? 3 : 5;
      rack.loft('lacquer', 0.5, 0.36, 0.08, [[0, -0.06], [0, 0.07], [0.03, 0.1]], C.burgundy); rack.loft('metal', 0.53, 0.39, 0.08, [[0, 0.01], [0, 0.04]], C.gold, { open: true });
      if (n === 3) for (let i = 0; i < 3; i++) tubeAt(rack, i, 0.46 + (i === 1 ? 0.08 : 0), 0.102, { x: (i - 1) * 0.2, y: 0.02, z: i === 1 ? -0.07 : 0.03, rz: -(i - 1) * 0.16 });
      else for (let i = 0; i < 5; i++) { const back = i < 3; tubeAt(rack, i, back ? 0.62 : 0.42, 0.1, { x: back ? (i - 1) * 0.2 : (i - 3.5) * 0.22, y: 0.02, z: back ? -0.09 : 0.12, rz: back ? -(i - 1) * 0.16 : -(i - 3.5) * 0.12 }); }
      for (const s of lvl === 1 ? [1] : [-1, 1]) rocket(b, 0.4, 0.045, s > 0 ? C.coral : 0x59c2ff, { x: s * 0.37, y: y + 0.02, z: -0.32 * s, s: 1.05 });
      muzzle = [0, y + 0.5, 0.33]; height = y + 0.75;
    }
  }
  // the fuse: a spark that runs up when a shell is due
  const fuse = R.part('fuse', { x: 0.24, y: 0.09, z: -0.26 }, tur); fuse.ball('glow', 0.035, C.gold, { seg: 6, boost: 2.6 }); fuse.box('glow', 0.13, 0.014, 0.014, C.white, { boost: 2 }); fuse.box('glow', 0.014, 0.13, 0.014, C.white, { boost: 2 });
  drink(R, y);
  return { rig: R, port: pt, muzzle, height,
    animate: (P, u) => { let roll = 0, sp = 0; return (st, dt, t) => {
      P.tur.rotation.y = u.ang;
      if (P.wheel) { sp = damp(sp, u.since < 0.8 ? 16 : st ? 1 + u.aim * 3 : 1.8, 2.5, dt); roll += sp * dt * (0.2 + 0.8 * u.live); P.wheel.rotation.z = -roll % TAU; P.tilt.rotation.x = P.tilt.o.rx - 0.16 * u.kick; }
      else { P.gun.rotation.x = P.gun.o.rx - 0.22 * u.kick; P.gun.position.y = P.gun.o.y - 0.05 * u.kick; if (P.big) { P.big.position.y = P.big.o.y + 0.02 * Math.sin(t * 3) + 0.12 * u.kick; } }
      const lit = st ? (u.aim > 0.5 && st.cd < 0.7 && u.wet > 0.5 ? 1 : 0) : 0.5; show(P.fuse, lit * (0.7 + flick(Math.floor(t * 22)) * 0.7)); P.fuse.rotation.z = t * 9;
    }; } };
}

// ───────────────────────────── The Yellow Car ─────────────────────────────
/** The front two-thirds of a very long car, nose toward +z, wheels on y=0. */
export function motorcar(q, k = {}) {
  const body = k.body || 0xffcf45, wing = k.wing || C.cream, trim = k.trim || C.silver;
  q.loft('lacquer', 0.44, 1.0, 0.1, [[0, 0.13], [0, 0.26], [0.03, 0.31]], body, { z: -0.12 });
  q.loft('lacquer', 0.32, 0.56, 0.06, [[0, 0.28], [0.01, 0.37], [0.05, 0.41]], body, { z: 0.14 });
  q.box('metal', 0.02, 0.02, 0.54, trim, { y: 0.415, z: 0.14 });
  q.arch('metal', 0, 0.155, 0.05, trim, { y: 0.27, z: 0.43, seg: 8 }); q.box('metal', 0.31, 0.16, 0.05, trim, { y: 0.21, z: 0.43 });
  for (let i = -2; i <= 2; i++) q.box('lacquer', 0.022, 0.2, 0.02, k.grille || INK2, { x: i * 0.05, y: 0.25, z: 0.452 });
  q.box('metal', 0.56, 0.045, 0.045, trim, { y: 0.12, z: 0.5 });
  for (const s of [-1, 1]) {
    q.at({ x: s * 0.255, y: 0.13, z: 0.26, ry: HALF }, w => { w.tube('lacquer', 0.13, 0.13, -0.05, 0.05, 0x20202c, { seg: 12 }); w.tube('metal', 0.075, 0.075, -0.06, 0.06, trim, { seg: 9 }); w.arch('lacquer', 0.14, 0.18, 0.14, wing, { a0: 0.1, a1: PI, seg: 7 }); });
    q.at({ x: s * 0.255, y: 0.13, z: -0.42, ry: HALF }, w => { w.tube('lacquer', 0.13, 0.13, -0.05, 0.05, 0x20202c, { seg: 10 }); w.arch('lacquer', 0.14, 0.18, 0.14, wing, { a0: 0, a1: PI, seg: 7 }); });
    q.box('lacquer', 0.09, 0.03, 0.42, wing, { x: s * 0.255, y: 0.12, z: -0.08 });
    q.tube('metal', 0.045, 0.072, 0.36, 0.45, trim, { x: s * 0.185, y: 0.36, seg: 9 }); q.tube('glow', 0.06, 0.06, 0.44, 0.458, k.lamp || C.lamp, { x: s * 0.185, y: 0.36, seg: 9, boost: 2.2 });
  }
  q.box('metal', 0.4, 0.02, 0.02, trim, { y: 0.52, z: -0.14 }); q.box('lacquer', 0.38, 0.18, 0.012, k.pane || 0x9fd8ff, { y: 0.42, z: -0.15, rx: -0.2 });
  q.box('cloth', 0.36, 0.12, 0.09, k.seat || C.felt, { y: 0.35, z: -0.42 });
  q.extrude('metal', [[-0.03, 0], [0.03, 0], [0, 0.09]], 0.05, C.gold, { y: 0.41, z: 0.4 });
}
export function garage(lvl, br) {
  const R = new Rig(), b = R.still, death = br === 'a', circus = br === 'b';
  const acc = death ? 0x6d1326 : circus ? 0xe8603f : 0x2c5fa8, wall = death ? 0x39324e : circus ? C.cream : C.ivory, trim = death ? 0xc9304a : C.gold;
  // forecourt
  const dy = 0.075 + 0.03 * (lvl - 1);
  b.loft('paint', 1.92, 1.92, 0.2, [[0, 0], [0, dy - 0.02], [0.02, dy]], death ? 0x4a4560 : 0x6c7694); pips(b, lvl, 0.963, 0.04, 0.055);
  b.loft('metal', 1.84, 1.84, 0.19, [[0, dy], [0, dy + 0.012]], trim); b.loft('paint', 1.8, 1.8, 0.18, [[0, dy + 0.012], [0, dy + 0.02]], death ? 0x3b3852 : 0x57618a);
  const y = dy + 0.02, H = lvl === 1 ? 0.66 : 0.74, cars = circus ? [-0.42, 0.42] : [lvl === 1 ? -0.16 : -0.1], open = circus ? 0.66 : 0.78, zF = 0.28;
  for (const cx of cars) { b.box('paint', 0.05, 0.014, 0.5, death ? C.blood : C.cream, { x: cx - open / 2 - 0.02, y: y + 0.004, z: 0.62 }); b.box('paint', 0.05, 0.014, 0.5, death ? C.blood : C.cream, { x: cx + open / 2 + 0.02, y: y + 0.004, z: 0.62 }); }
  // walls as piers round the mouths, then a stepped parapet
  const L = -0.86, Rr = 0.86, D = 1.1, zc = zF - D / 2;
  b.box('paint', Rr - L, H, 0.08, wall, { y: y + H / 2, z: zF - D + 0.04 });
  let edge = L; for (const cx of [...cars, null]) { const to = cx === null ? Rr : cx - open / 2; if (to - edge > 0.02) b.loft('paint', to - edge, 0.16, 0.03, [[0, 0], [0, H]], wall, { x: (edge + to) / 2, y, z: zF - 0.08 }); edge = cx === null ? 0 : cx + open / 2; }
  for (const s of [-1, 1]) b.box('paint', 0.08, H, D - 0.1, wall, { x: s * 0.82, y: y + H / 2, z: zc });
  b.box('lacquer', 1.6, 0.02, D - 0.1, 0x2a2440, { y: y + 0.012, z: zc }); b.box('glow', 1.5, H * 0.8, 0.02, death ? 0xb02038 : C.orange, { y: y + H * 0.45, z: zF - D + 0.1, boost: 0.75 });
  b.box('paint', Rr - L, 0.12, 0.18, wall, { y: y + H - 0.02, z: zF - 0.08 });
  b.loft('metal', 1.8, D + 0.08, 0.12, [[0, y + H], [0, y + H + 0.035], [0.02, y + H + 0.05]], trim, { z: zc });
  const rf = y + H + 0.05;
  if (circus) {                                            // striped big top with pennants
    const n = 16; for (let i = 0; i < n; i++) { const a0 = TAU * i / n, a1 = TAU * (i + 1) / n; b.sheet('cloth', 1, 4, (u, v) => { const a = a1 + (a0 - a1) * u, r = 1 - v, bulge = r * r * 0.55 + r * 0.45; return [Math.cos(a) * bulge * 0.92, rf + 0.02 + v * 0.78, zc + Math.sin(a) * bulge * 0.66]; }, i % 2 ? C.ivory : acc); }
    for (let i = 0; i < 9; i++) b.at({ x: -0.8 + i * 0.2, y: rf + 0.0, z: zF + 0.05 }, q => q.arch('cloth', 0, 0.1, 0.03, i % 2 ? C.ivory : C.gold, { a0: PI, a1: TAU, seg: 5 }));
    b.rod('metal', [0, rf + 0.74, zc], [0, rf + 1.0, zc], 0.018, C.gold);
  } else {
    b.loft('paint', 1.46, D - 0.14, 0.12, [[0, rf], [0, rf + 0.1]], acc, { z: zc }); b.loft('metal', 1.5, D - 0.1, 0.12, [[0, rf + 0.1], [0.0, rf + 0.13], [0.02, rf + 0.14]], trim, { z: zc }); b.loft('lacquer', 1.42, D - 0.18, 0.1, [[0, rf + 0.13], [0, rf + 0.155]], death ? 0x3a0f22 : 0x3f7fc8, { z: zc });
    // the roof is the part most often admired: a sunburst the length of the building
    b.at({ x: cars[0], y: rf + 0.158, z: zc + 0.4 }, q => { for (let i = 0; i < 9; i++) { const a = (i + 0.5) * PI / 9, L1 = Math.min(0.78, 0.74 / Math.max(0.05, Math.sin(a)), (Math.cos(a) > 0 ? 0.62 - cars[0] : 0.64 + cars[0]) / Math.max(0.05, Math.abs(Math.cos(a)))); q.sheet('metal', 1, 1, (u, v) => { const k = a + (0.5 - u) * 0.17 * (0.3 + v), r = 0.17 + v * (L1 - 0.17); return [Math.cos(k) * r, 0, -Math.sin(k) * r]; }, i % 2 ? C.cream : trim); } });
    b.at({ x: cars[0], y: rf - 0.05, z: zF + 0.035 }, q => { q.fan('metal', 0.3, 7, trim, death ? INK2 : C.coral, 0.05); q.arch('metal', 0.29, 0.33, 0.07, trim, { seg: 10 }); });
    if (lvl >= 2) {                                        // the tower
      b.loft('paint', 0.42, 0.42, 0.08, [[0, y], [0, rf + 0.42]], wall, { x: 0.68, z: zF - 0.18 }); b.loft('metal', 0.48, 0.48, 0.09, [[0, rf + 0.42], [0, rf + 0.46], [0.03, rf + 0.48]], trim, { x: 0.68, z: zF - 0.18 });
      b.loft('paint', 0.3, 0.3, 0.07, [[0, rf + 0.48], [0, rf + 0.6], [0.06, rf + 0.62]], acc, { x: 0.68, z: zF - 0.18 });
      for (let i = -1; i <= 1; i++) b.box('glow', 0.05, 0.42, 0.02, death ? 0xff3050 : C.lamp, { x: 0.68 + i * 0.1, y: rf + 0.13, z: zF + 0.035, boost: 1.2 });
      b.rod('metal', [0.68, rf + 0.6, zF - 0.18], [0.68, rf + 0.86, zF - 0.18], 0.02, trim); b.ball('glow', 0.045, death ? 0xff3050 : C.lamp, { x: 0.68, y: rf + 0.88, z: zF - 0.18, seg: 7, boost: 2 });
    }
  }
  // a pump, tyres
  if (!circus) b.at({ x: 0.66, y, z: 0.68 }, q => { q.loft('metal', 0.2, 0.17, 0.04, [[0, 0], [0, 0.03], [0.02, 0.05]], trim); q.loft('lacquer', 0.15, 0.13, 0.03, [[0, 0.05], [0, 0.34], [0.02, 0.37]], death ? C.blood : C.coral); q.box('paint', 0.1, 0.08, 0.012, C.ivory, { y: 0.27, z: 0.068 }); q.ball('glow', 0.075, death ? 0xff8090 : C.shine, { y: 0.44, seg: 8, boost: 1.3 }); q.pipe('lacquer', [[0.08, 0.25, 0], [0.16, 0.18, 0.04], [0.14, 0.05, 0.06], [0.08, 0.12, 0.05]], 0.014, 0x20202c, { seg: 6, rseg: 4 }); });
  for (let i = 0; i < (circus ? 0 : 1 + lvl); i++) b.torus('lacquer', 0.1, 0.045, 0x2a2a38, { x: -0.72, y: y + 0.05 + i * 0.085, z: 0.66, rx: HALF, seg: 10, tseg: 5 });
  if (death) for (const s of [-1, 1]) b.at({ x: cars[0] + s * 0.5, y: y + H * 0.7, z: zF + 0.03 }, q => { q.torus('cloth', 0.09, 0.034, 0x2f7a4a, { seg: 9, tseg: 4 }); q.box('cloth', 0.07, 0.05, 0.03, C.blood, { y: -0.09, z: 0.02 }); });
  const paint = death ? { body: 0xffd95e, wing: 0x2b2438, trim: C.silver, lamp: 0xff5468, seat: C.blood, pane: 0x7a2036 } : {};
  cars.forEach((cx, i) => motorcar(R.part('car' + i, { x: cx, y, z: 0.1, s: circus ? 0.94 : 1.12 }), circus ? (i ? { body: 0xff8a6b, wing: C.ivory, seat: C.lavender } : { wing: 0x59a7e0, seat: C.coral }) : paint));
  // each mouth has a pair of leaf doors that fold outward, shut while the next car is fetched
  cars.forEach((cx, i) => { for (const s of [-1, 1]) {
    const dr = R.part('door' + i + (s < 0 ? 'l' : 'r'), { x: cx + s * open / 2, y, z: zF - 0.03 }), w = open / 2;
    dr.box('lacquer', w, H - 0.09, 0.035, acc, { x: -s * w / 2, y: (H - 0.09) / 2 }); dr.box('metal', w - 0.06, 0.03, 0.045, trim, { x: -s * w / 2, y: 0.12 }); dr.box('metal', w - 0.06, 0.03, 0.045, trim, { x: -s * w / 2, y: H - 0.18 });
    dr.box('glow', w - 0.16, 0.12, 0.045, death ? 0xff4a60 : C.lamp, { x: -s * w / 2, y: H * 0.52, boost: 0.9 });
  } });
  if (circus) { const f = R.part('flag', { y: rf + 0.98, z: zc }); f.extrude('cloth', [[0, 0], [0.32, -0.07], [0, -0.15]], 0.02, C.coral); }
  return { rig: R, port: port(b, 0.86, -0.86, 0.55), muzzle: [cars[0], y + 0.3, 0.8], height: rf + 0.5, pool: [death ? 0xff4058 : C.orange, 0.9, 0.35, cars.length > 1 ? 0.001 : cars[0], 0.7],
    animate: (P, u) => { let doors = 1; const N = cars.length; return (st, dt, t) => {
      // shot: car leaps out and is gone (the sim's own car takes over on the road); the doors shut, and a fresh one rolls up
      const k = u.since, away = k < 0.28, back = ease((k - 1.5) / 1.1), idle = st ? 0 : Math.sin(t * 1.3) * 0.02;
      doors = damp(doors, k > 0.35 && k < 1.35 ? 0 : 1, 9, dt);
      for (let i = 0; i < N; i++) {
        const c = i ? P.car1 : P.car0, l = i ? P.door1l : P.door0l, r = i ? P.door1r : P.door0r;
        l.rotation.y = -HALF * 1.18 * doors; r.rotation.y = HALF * 1.18 * doors;
        c.position.z = away ? c.o.z + k * k * 12 : c.o.z - 0.7 * (1 - back) + idle; show(c, !away && k < 1.35 ? 0 : circus ? 0.94 : 1.12);
        const rev = (st ? u.aim * 0.5 + (st.cd < 1.2 ? 0.6 : 0) : 0.35) * u.live; c.position.y = c.o.y + Math.abs(Math.sin(t * 26 + i)) * 0.012 * rev; c.rotation.x = Math.sin(t * 19 + i) * 0.006 * rev;
      }
      if (P.flag) { P.flag.rotation.y = Math.sin(t * 2.2) * 0.4 - 0.3; P.flag.rotation.z = Math.sin(t * 3.1) * 0.1; }
    }; } };
}
