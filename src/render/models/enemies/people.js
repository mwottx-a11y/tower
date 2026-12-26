// The living: Gatsby himself, his motor-car (three ways), and guests who have not noticed anything is the matter.
import { C } from '../../kit.js';
import { Fig, defineRig, seeded, TAU } from './rig.js';
import { biped, walk, moods, lerp, ease } from './poses.js';
import { legs, arms, head, shirtfront, hat } from './parts.js';

const { sin, cos, abs, max, min, PI } = Math;
const G = {};

// ───────────────────────────── Jay Gatsby ─────────────────────────────
{
  const rig = biped([['cane', 'foreR', -0.158, 0.29, 0.02], ['drum', 'cane', -0.158, 0.235, 0.02], ['hat', 'head', 0, 0.8, -0.02], ['tails', 'body', 0, 0.36, 0], ['flash', 'cane', -0.158, 0.0, 0.02]]);
  G.hero = {
    rig, variants: 1, big: 1.18, size: 1.2, height: 1.12, stride: 7,
    make() {
      const f = new Fig(rig), white = 0xf6efe0, shade = 0xcdc5c6, silver = 0xc9d6e8, skin = 0xf4bd94, hair = 0xc98a3c;
      legs(f, white, 0x9a5a30, { r: 0.054, spat: white });
      f.on('body').lathe('cloth', [[0, 0.29], [0.115, 0.29], [0.118, 0.36], [0.158, 0.48], [0.132, 0.555], [0.05, 0.595], [0, 0.6]], white, { seg: 14, sz: 0.82 });
      f.dome('metal', 0.1, silver, { y: 0.485, z: 0.068, sx: 0.62, sy: 1.0, sz: 0.72, seg: 10, rings: 3 });
      for (const s of [1, -1]) {
        f.leaf('cloth', [[0, 0.1], [0.062, 0.075], [0.075, 0.02], [0.018, -0.1]], shade, { x: s * 0.018, y: 0.485, z: 0.142, ry: s > 0 ? 0.42 : PI - 0.42, rx: -0.1 });
        f.box('cloth', 0.09, 0.022, 0.08, white, { x: s * 0.118, y: 0.553, rz: -s * 0.3 });
        f.dome('metal', 0.012, C.gold, { x: s * 0.028, y: 0.36, z: 0.103, rings: 1, seg: 6 });
      }
      f.extrude('metal', [[-0.016, 0.075], [0.016, 0.075], [0.03, -0.05], [0, -0.085], [-0.03, -0.05]], 0.016, C.gold, { y: 0.478, z: 0.148, rx: -0.06 }).orb('metal', 0.022, C.gold, { y: 0.555, z: 0.138, seg: 6, rings: 4 });
      f.leaf('glow', [[-0.022, 0], [0.022, 0], [0.026, 0.03], [0.008, 0.02], [0, 0.036], [-0.01, 0.02], [-0.024, 0.032]], C.green, { x: 0.088, y: 0.505, z: 0.128, ry: 0.5, boost: 1.7 });                        // a pocket square of a particular colour
      f.on('tails').shell('cloth', [[0.12, 0.37], [0.148, 0.25], [0.142, 0.24]], white, { gap: 0.42, seg: 12, sz: 0.86 });
      arms(f, white, skin, { r: 0.043, cuff: silver, hand: 0.043 });
      head(f, skin, { r: 0.152, eye: 0xffffff, boost: 0.88, er: 0.03, socket: 0xd99a72, brow: 0xb07a38, browTilt: -0.1, browH: 0.09, nose: 0xf2b086, seg: 12 });
      f.on('head');
      for (const s of [1, -1]) f.dome('paint', 0.0165, 0x1d4a8a, { x: s * 0.064, y: 0.725, z: 0.149, seg: 7, rings: 1 });
      f.leaf('paint', [[-0.05, 0.012], [-0.025, -0.016], [0.025, -0.016], [0.05, 0.012], [0.02, 0.004], [-0.02, 0.004]], 0xffffff, { y: 0.655, z: 0.149, rx: 0.28 });            // one of those rare smiles
      f.orb('lacquer', 0.164, hair, { y: 0.727, z: -0.022, seg: 12, rings: 6, rx: -0.42, arc: 1.78 });
      f.on('hat'); hat(f, 'fedora', white, C.green, { y: 0.8, z: -0.025, rx: -0.2, s: 1.0, seg: 16, bandCh: 'cloth' });
      f.torus('glow', 0.135, 0.009, C.green, { y: 0.848, z: -0.034, rx: PI / 2 - 0.2, seg: 16, tseg: 3, boost: 1.7 });
      // The cane: walnut and silver, six chambers, one careful owner.
      const x = -0.158, z = 0.02;
      f.on('cane').rod('metal', [x, 0.02, z], [x, 0.2, z], 0.0135, 0.016, 0xf2f6ff, { seg: 8, cap: true }).rod('metal', [x, 0.2, z], [x, 0.275, z], 0.012, 0.012, 0xdfe6f5, { seg: 6 })
        .rod('lacquer', [x, 0.27, z], [x, 0.33, z], 0.018, 0.02, 0x7a4526, { seg: 7 }).orb('metal', 0.034, C.gold, { x, y: 0.35, z, seg: 9, rings: 6 }).torus('metal', 0.022, 0.005, C.gold, { x, y: 0.25, z: z + 0.035, ry: PI / 2, seg: 8, tseg: 3 });
      f.orb('glow', 0.013, C.moon, { x, y: 0.015, z, seg: 6, rings: 3, boost: 1.8 });
      f.on('drum').cyl('metal', 0.034, 0.034, 0.062, 0xffffff, { x, y: 0.225, z, seg: 6 }); for (let i = 0; i < 6; i++) f.box('paint', 0.012, 0.045, 0.006, 0x5a6a8a, { x: x + sin(i * TAU / 6) * 0.031, y: 0.225, z: z + cos(i * TAU / 6) * 0.031, ry: i * TAU / 6 });
      f.on('flash').cone('glow', 0.05, 0.15, 0xdfeaff, { x, y: -0.075, z, rx: PI, seg: 6, boost: 3 }); for (let i = 0; i < 4; i++) f.cone('glow', 0.022, 0.12, C.moon, { x: x + cos(i * PI / 2) * 0.04, y: -0.03, z: z + sin(i * PI / 2) * 0.04, rx: sin(i * PI / 2) * 1.3 + (i % 2 ? 0 : PI), rz: -cos(i * PI / 2) * 1.3, seg: 4, boost: 2.4 });
      return f;
    },
    pose(r, J, k, h, dt, t) {
      // The hero record is not an enemy: gear the feet to his own movement.
      if (h) {
        const moved = Math.hypot(h.x - (k.hx === undefined ? h.x : k.hx), h.y - (k.hy === undefined ? h.y : k.hy)); k.hx = h.x; k.hy = h.y;
        if (moved < 1) { k.goal += moved * 7.6; k.ph = abs(k.goal - k.ph) > 9 ? k.goal : ease(k.ph, k.goal, 20, dt); }
        k.amp = ease(k.amp, h.moving || moved > 0.002 ? 1 : 0, 10, dt);
        if (h.cd > (k.hcd || 0) + 0.02) { k.kick = 1; k.spin = (k.spin || 0) + PI / 3; k.aimT = 0.9; } k.hcd = h.cd || 0;
        k.down = ease(k.down || 0, h.rest > 0 ? 1 : 0, 6, dt); k.aimT = max(0, (k.aimT || 0) - dt);
        k.aim = ease(k.aim || 0, !(h.rest > 0) && (k.aimT > 0 || (h.target !== null && h.target !== undefined)) ? 1 : 0, 12, dt);
      }
      k.kick = max(0, (k.kick || 0) - dt * 5); k.turnd = ease(k.turnd || 0, k.spin || 0, 18, dt);
      const aim = k.aim || 0, down = k.down || 0, A = k.amp, s = sin(k.ph), rec = k.kick * k.kick, idle = (1 - A) * (1 - aim);
      walk(r, J, k, t, 0.78, 0.04, 0.05, 0.5, 0.3);
      r.turn(J.head, 0.02, 0, 0.05 * idle);
      const twirl = A * (1 - aim);
      // at rest he leans on the cane; out walking he swings it; otherwise it is pointed at somebody
      r.mix(J.armR, -0.42, 0, -0.34, idle); r.mix(J.foreR, -0.22, 0, 0.2, idle); r.mix(J.armL, 0.12, 0, 0.3, idle); r.mix(J.foreL, -1.1, 0, -0.95, idle);       // left hand in the pocket, more or less
      r.mix(J.legL, 0, 0.35, 0.1, idle); r.turn(J.body, 0, 0, -0.04 * idle);
      r.mix(J.armR, -PI / 2 - rec * 0.55, -0.1, 0, aim); r.mix(J.foreR, -0.04 - rec * 0.4, 0, 0, aim); r.mix(J.armL, 0.35, 0, 0.55, aim * 0.8); r.turn(J.body, -rec * 0.14, 0.28 * aim, 0); r.turn(J.head, 0, -0.28 * aim, 0); r.move(J.root, 0, 0, -rec * 0.04);
      const R = r.p[J.armR * 9 + 3] + r.p[J.foreR * 9 + 3], Z = r.p[J.armR * 9 + 5] + r.p[J.foreR * 9 + 5];
      r.rot(J.cane, lerp(-R, 0, aim) + twirl * (-0.4 + s * 0.55), 0, lerp(-Z, 0, aim));
      r.rot(J.drum, 0, k.turnd, 0); const fl = k.kick > 0.55 ? 1 : 0.001; r.scale(J.flash, fl, fl, fl);
      r.rot(J.tails, 0.08 * A, s * 0.1 * A, 0); r.rot(J.hat, 0, 0, 0);
      if (down > 0.01) {                                // sat down rather suddenly on the lawn
        r.move(J.root, 0, -0.2 * down, 0); r.mix(J.legL, -1.45, 0.1, 0.25, down); r.mix(J.legR, -1.5, -0.1, -0.2, down); r.mix(J.shinL, 0.15, 0, 0, down); r.mix(J.shinR, 0.5, 0, 0, down);
        r.mix(J.body, -0.12, 0, 0, down); r.mix(J.head, 0.42 + sin(t * 1.6) * 0.05, 0.1, 0.12, down); r.mix(J.hat, 0.35, 0, 0.1, down); r.move(J.hat, 0, 0, 0.02 * down);
        r.mix(J.armL, 0.6, 0, 0.35, down); r.mix(J.foreL, -0.2, 0, 0, down); r.mix(J.armR, -0.2, 0, -0.3, down); r.mix(J.cane, 1.2, 0, 0.2, down);
      }
    },
  };
}

// ───────────────────────────── The Yellow Car ─────────────────────────────
{
  const rig = defineRig([
    ['root', null, 0, 0, 0], ['body', 'root', 0, 0.2, 0], ['axF', 'root', 0, 0.15, 0.6], ['axR', 'root', 0, 0.15, -0.56], ['boxes', 'body', 0, 0.42, -0.62], ['glass', 'body', 0, 0.46, 0.1],
    ['flagA', 'body', 0.31, 0.46, 0.36], ['flagB', 'body', -0.31, 0.46, 0.36], ['top', 'body', 0, 0.42, -0.3], ['driver', 'body', 0.1, 0.44, -0.02], ['balloons', 'body', 0, 0.9, -0.5], ['jaw', 'body', 0, 0.24, 0.94],
  ]);
  G.car = {
    rig, variants: 3, size: 2.3, height: 0.95, stride: 1 / 0.15, bake: { shadeTo: 0.22, shade: 0.7 },
    make(v) {
      const f = new Fig(rig), dead = v === 1, circus = v === 2, cream = dead ? 0xedb94e : 0xffcd52, deep = 0xd99a34, nickel = 0xf3f7ff, leather = 0x2f8f6c, red = C.blood;
      const flat = (pts, y, h, c, ch, o = {}) => f.extrude(ch, pts, h, c, { y, rx: -PI / 2, ...o });     // plan view outline, forward = -y in the outline
      const plan = (w0, w1, z0, z1, n = 5) => { const L = [], R = []; for (let i = 0; i <= n; i++) { const u = i / n, z = lerp(z0, z1, u), w = lerp(w0, w1, u) + sin(u * PI) * 0.03; L.push([w, -z]); R.unshift([-w, -z]); } return L.concat(R); };
      // hull: a boat's tail, a swelling middle, and a hood that simply goes on
      f.on('body'); flat(plan(0.17, 0.215, -0.92, 0.2), 0.27, 0.16, cream, 'lacquer'); flat(plan(0.2, 0.15, 0.2, 0.9), 0.26, 0.13, cream, 'lacquer');
      flat(plan(0.18, 0.225, -0.9, 0.24), 0.355, 0.016, nickel, 'metal'); flat(plan(0.205, 0.16, 0.2, 0.9), 0.33, 0.012, nickel, 'metal');
      f.cyl('lacquer', 0.135, 0.18, 0.66, cream, { y: 0.335, z: 0.55, rx: PI / 2, seg: 14, sz: 0.62 }).box('metal', 0.026, 0.02, 0.64, nickel, { y: 0.452, z: 0.55, rx: 0.035 });
      for (const s of [1, -1]) {
        for (let i = 0; i < 6; i++) f.box('paint', 0.008, 0.07, 0.022, deep, { x: s * 0.176 - s * i * 0.006, y: 0.335, z: 0.34 + i * 0.075, rz: s * 0.18 });
        for (let i = 0; i < 3; i++) f.pipe('metal', [[s * 0.15, 0.33, 0.42 + i * 0.12], [s * 0.24, 0.3, 0.4 + i * 0.12], [s * 0.25, 0.2, 0.32 + i * 0.12], [s * 0.24, 0.17, 0.16 + i * 0.1]], 0.02, nickel, { seg: 7, rseg: 5 });
        // wings, sweeping
        const w = [[0.62, 0.17], [0.76, 0.18], [0.78, 0.27], [0.68, 0.345], [0.52, 0.34], [0.38, 0.25], [0.2, 0.17], [-0.26, 0.17], [-0.36, 0.26], [-0.48, 0.34], [-0.64, 0.345], [-0.76, 0.27], [-0.82, 0.16]];
        for (let i = 1; i < w.length - 1; i++) { const [a, b] = [w[i], w[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.012; f.box('lacquer', 0.13, 0.022, len, dead ? 0x6d1f38 : circus ? red : deep, { x: s * 0.265, y: (a[1] + b[1]) / 2, z: (a[0] + b[0]) / 2, rx: Math.atan2(a[1] - b[1], b[0] - a[0]) }); }
        // headlamps like soup tureens
        f.lathe('metal', [[0, -0.05], [0.05, -0.035], [0.078, 0.02], [0.074, 0.035]], nickel, { x: s * 0.19, y: 0.4, z: 0.83, rx: PI / 2, seg: 12 }).disc('glow', 0.07, dead ? 0xff3a2a : 0xffe9b0, { x: s * 0.19, y: 0.4, z: 0.862, rx: 0, seg: 12, boost: 2.8 });
        f.cyl('metal', 0.115, 0.115, 0.05, nickel, { x: s * 0.245, y: 0.33, z: 0.27, rz: PI / 2, seg: 12 }).cyl('paint', 0.095, 0.095, 0.056, 0x2a2440, { x: s * 0.246, y: 0.33, z: 0.27, rz: PI / 2, seg: 12 }).dome('metal', 0.045, nickel, { x: s * 0.275, y: 0.33, z: 0.27, ry: s * PI / 2, rings: 1 });
      }
      // radiator
      f.extrude('metal', [[-0.13, 0], [0.13, 0], [0.145, 0.16], [0.08, 0.23], [0, 0.25], [-0.08, 0.23], [-0.145, 0.16]], 0.05, nickel, { y: 0.21, z: 0.9 });
      if (dead) {                                       // a grin of nickel
        f.dome('paint', 0.12, 0x2a1022, { y: 0.3, z: 0.92, sz: 0.2, sy: 0.75, seg: 12, rings: 1 });
        for (let i = -3; i <= 3; i++) f.cone('metal', 0.021, 0.075, 0xffffff, { x: i * 0.034, y: 0.355 - i * i * 0.003, z: 0.945, rx: PI, seg: 4 });
        f.on('jaw').box('metal', 0.27, 0.035, 0.05, nickel, { y: 0.215, z: 0.945 }); for (let i = -3; i <= 3; i++) f.cone('metal', 0.02, 0.07, 0xffffff, { x: i * 0.036 + 0.004, y: 0.26 + i * i * 0.004, z: 0.95, seg: 4 }); f.on('body');
      } else {
        for (let i = -3; i <= 3; i++) f.box('paint', 0.012, 0.17, 0.012, 0x6a7fa8, { x: i * 0.032, y: 0.31, z: 0.928 });
        f.on('jaw').box('metal', 0.5, 0.035, 0.03, nickel, { y: 0.2, z: 0.965 }).on('body');
      }
      f.cone('metal', 0.02, 0.05, nickel, { y: 0.48, z: 0.9, seg: 6 }).extrude('glow', [[0, 0], [0.05, 0.05], [0.045, 0.09], [0, 0.045], [-0.045, 0.09], [-0.05, 0.05]], 0.012, dead ? 0xff5040 : C.green, { y: 0.495, z: 0.9, rx: -0.3, boost: 1.5 });   // mascot
      // a green leather conservatory
      flat(plan(0.15, 0.17, -0.42, 0.1, 3), 0.362, 0.014, 0x1f5a48, 'paint');
      for (const z of [-0.36, -0.1]) f.box('lacquer', 0.32, 0.07, 0.13, leather, { y: 0.4, z: z + 0.04 }).box('lacquer', 0.32, 0.13, 0.05, leather, { y: 0.45, z: z - 0.04, rx: -0.2 });
      // the labyrinth of wind-shields, each with a sun of its own
      f.on('glass'); const suns = seeded(7);
      for (let i = 0; i < 5; i++) {
        const z = 0.17 - i * 0.135 - (i > 2 ? 0.05 : 0), w = 0.33 - i * 0.012, h = 0.15 - i * 0.008, y = 0.375 + (i % 2) * 0.012;
        f.leaf('metal', [[-w / 2, 0], [w / 2, 0], [w / 2 + 0.012, h], [-w / 2 - 0.012, h]], 0xb9dcff, { y, z, rx: -0.32 });
        f.rod('metal', [-w / 2 - 0.012, y + h * 0.95, z - h * 0.31], [w / 2 + 0.012, y + h * 0.95, z - h * 0.31], 0.009, 0.009, nickel, { seg: 5 });
        for (const s of [1, -1]) f.rod('metal', [s * w / 2, y, z], [s * (w / 2 + 0.012), y + h * 0.95, z - h * 0.31], 0.008, 0.008, nickel, { seg: 4 });
        for (let q = 0; q < 2; q++) { const u = suns() * 0.8 + 0.1; f.disc('glow', 0.013 + suns() * 0.012, 0xfff0b0, { x: (q ? 1 : -1) * w * 0.25 * (0.6 + u), y: y + h * u, z: z - h * u * 0.33 + 0.006, rx: -0.32, seg: 7, boost: 2.2 }); }
      }
      // luggage, triumphant
      f.on('boxes');
      if (circus) {
        const y = 0.36;                                 // the big top
        for (const [x, z] of [[-0.19, -0.78], [0.19, -0.78], [-0.19, -0.42], [0.19, -0.42]]) f.rod('metal', [x, y, z], [x, y + 0.26, z], 0.012, 0.012, C.gold, { seg: 5 });
        for (let i = 0; i < 12; i++) f.shell('cloth', [[0.29, y + 0.25], [0.17, y + 0.33], [0.06, y + 0.44], [0, y + 0.5]], i % 2 ? 0xfff6e4 : red, { z: -0.6, at: i * TAU / 12, len: TAU / 12, seg: 1 });
        for (let i = 0; i < 12; i++) f.leaf('cloth', [[0.074, 0], [-0.074, 0], [0, -0.07]], i % 2 ? red : C.gold, { x: sin((i + 0.5) * TAU / 12) * 0.28, y: y + 0.25, z: -0.6 + cos((i + 0.5) * TAU / 12) * 0.28, ry: (i + 0.5) * TAU / 12 });
        for (let i = 0; i < 5; i++) f.cyl('metal', 0.018, 0.018, 0.1 + i * 0.022, C.gold, { x: -0.1 + i * 0.05, y: y + 0.06 + i * 0.011, z: -0.62, seg: 6 });
        f.box('lacquer', 0.3, 0.05, 0.12, C.lavender, { y: y + 0.02, z: -0.62 });
        f.on('balloons'); const bc = [C.coral, C.gold, C.lavender, 0x6fd0ff, C.pink]; for (let i = 0; i < 5; i++) { const x = cos(i * 1.257) * 0.09, z = -0.5 + sin(i * 1.257) * 0.09, y2 = 1.02 + (i % 2) * 0.09; f.orb('lacquer', 0.07, bc[i], { x, y: y2, z, sy: 1.18, seg: 8, rings: 6 }).rod('paint', [0, 0.72, -0.56], [x, y2 - 0.07, z], 0.004, 0.004, C.ivory, { seg: 3 }); }
        f.on('body'); const flags = [red, C.gold, 0x6fd0ff, C.ivory];
        for (const s of [1, -1]) for (let i = 0; i < 9; i++) f.leaf('cloth', [[0.045, 0], [-0.045, 0], [0, -0.085]], flags[i % 4], { x: s * 0.236, y: 0.352 - sin((i % 3 + 0.5) / 3 * PI) * 0.016, z: -0.4 + i * 0.094 - 0.3, ry: PI / 2 });
        for (const s of [1, -1]) f.torus('metal', 0.05, 0.012, C.gold, { x: s * 0.225, y: 0.27, z: 0.05, ry: PI / 2, seg: 8, tseg: 3 }).orb('metal', 0.02, C.gold, { x: s * 0.23, y: 0.27, z: 0.05, seg: 6, rings: 3 });
      } else {
        const hb = dead ? [0xb0486a, 0xf0e0c0, 0x7a4a8a] : [C.coral, C.ivory, C.lavender];
        f.cyl('lacquer', 0.13, 0.13, 0.12, hb[0], { x: -0.03, y: 0.43, z: -0.7, seg: 14 }).cyl('lacquer', 0.138, 0.138, 0.03, C.gold, { x: -0.03, y: 0.485, z: -0.7, seg: 14 });
        f.cyl('lacquer', 0.1, 0.1, 0.1, hb[1], { x: 0.01, y: 0.55, z: -0.69, seg: 12 }).cyl('lacquer', 0.107, 0.107, 0.026, hb[2], { x: 0.01, y: 0.595, z: -0.69, seg: 12 }).orb('cloth', 0.034, hb[0], { x: 0.01, y: 0.625, z: -0.69, seg: 6, rings: 4, sy: 0.6 });
        f.box('lacquer', 0.3, 0.1, 0.13, 0x9a5a34, { y: 0.42, z: -0.5 }).box('metal', 0.305, 0.014, 0.135, C.gold, { y: 0.435, z: -0.5 }).box('lacquer', 0.2, 0.07, 0.11, hb[2], { x: 0.04, y: 0.505, z: -0.5, ry: 0.15 });
        f.box('lacquer', 0.045, 0.09, 0.24, 0x7f4a2c, { x: 0.235, y: 0.29, z: -0.1 }).box('lacquer', 0.045, 0.09, 0.24, 0x7f4a2c, { x: -0.235, y: 0.29, z: -0.1 });
      }
      // whoever is at the wheel
      f.on('driver').rod('cloth', [0.1, 0.36, -0.06], [0.1, 0.5, -0.05], 0.075, 0.05, dead ? 0x5a3560 : circus ? red : 0xfffaf0, { seg: 8, cap: true }).orb('skin', 0.075, dead ? 0xb9d6c4 : 0xf4bd94, { x: 0.1, y: 0.575, z: -0.04, seg: 9, rings: 6 });
      if (circus) f.lathe('lacquer', [[0, 0], [0.095, 0], [0.095, 0.012], [0.062, 0.012], [0.07, 0.09], [0, 0.09]], 0x2c2350, { x: 0.1, y: 0.625, z: -0.045, seg: 10 }).orb('lacquer', 0.024, red, { x: 0.1, y: 0.57, z: 0.04, seg: 6, rings: 4 });
      else f.orb('lacquer', 0.082, 0x8a5230, { x: 0.1, y: 0.585, z: -0.048, arc: 1.7, rx: -0.3, seg: 9, rings: 4 });
      for (const s of [1, -1]) f.dome(dead ? 'glow' : 'metal', 0.024, dead ? 0xff5a3c : 0xd8ecff, { x: 0.1 + s * 0.03, y: 0.582, z: 0.022, rings: 1, boost: 2.2 });
      f.leaf('cloth', [[0, 0.02], [0.0, -0.02], [-0.16, -0.045], [-0.2, 0.0], [-0.15, 0.03]], dead ? red : circus ? C.gold : 0xffffff, { x: 0.1, y: 0.52, z: -0.09, ry: -PI / 2 }).torus('lacquer', 0.055, 0.008, 0x4a2a1c, { x: 0.1, y: 0.46, z: 0.075, rx: -0.6, seg: 10, tseg: 3 });
      if (dead) {                                       // it was the death car, the newspapers called it
        f.on('body'); const q = seeded(19), spl = 0xc01838;
        for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, z = 0.9 - q() * q() * 0.75; f.dome('lacquer', 0.03 + q() * 0.035, spl, { x: s * (0.165 + (0.9 - z) * 0.05), y: 0.25 + q() * 0.09, z, ry: s * PI / 2, sz: 0.2, sx: 0.8 + q() * 0.7, seg: 8, rings: 1 }); }
        for (let i = 0; i < 6; i++) f.dome('lacquer', 0.02 + q() * 0.035, spl, { x: (q() - 0.5) * 0.16, y: 0.445 - i * 0.004 + 0.008, z: 0.84 - i * 0.075, rx: -PI / 2, sz: 0.22, sx: 0.7 + q() * 0.6, seg: 8, rings: 1 });
        f.torus('cloth', 0.09, 0.03, 0x3f7a56, { y: 0.36, z: -0.945, seg: 10, tseg: 4 }); for (let i = 0; i < 5; i++) f.clod('cloth', 0.03, i % 2 ? C.ivory : red, { x: cos(i * 1.257) * 0.09, y: 0.36 + sin(i * 1.257) * 0.09, z: -0.965, seed: i + 1 });
      }
      for (const s of [1, -1]) { f.on(s > 0 ? 'flagA' : 'flagB').rod('metal', [s * 0.27, 0.33, 0.46], [s * 0.3, 0.52, 0.46], 0.007, 0.007, nickel, { seg: 4 }).leaf('cloth', [[0, 0], [0, 0.07], [-0.15, 0.035]], dead ? 0x3a2350 : circus ? red : C.coral, { x: s * 0.3, y: 0.45, z: 0.455, ry: -PI / 2 }); }
      for (const [b, z] of [['axF', 0.6], ['axR', -0.56]]) {
        f.on(b); const spoke = circus ? red : dead ? 0xd0a0a8 : C.ivory, rim = circus ? C.gold : 0x2a2440;
        for (const s of [1, -1]) {
          f.torus('paint', 0.122, 0.03, rim, { x: s * 0.265, y: 0.15, z, ry: PI / 2, seg: 14, tseg: 6 }); for (let i = 0; i < 4; i++) f.box(circus ? 'lacquer' : 'metal', 0.012, 0.21, circus ? 0.028 : 0.014, spoke, { x: s * 0.27, y: 0.15, z, rx: i * PI / 4 });
          f.dome('metal', 0.045, nickel, { x: s * 0.275, y: 0.15, z, ry: s * PI / 2, seg: 9, rings: 2 });
        }
      }
      return f;
    },
    pose(r, J, k, en, dt, t) {
      // cars carry x,y,px,py,spd; the wheels are geared to the ground in track() when `d` is present
      const ph = k.ph, going = en ? min(1, k.v / 3 + 0.3) : 0.25;
      r.rot(J.axF, ph, 0, 0); r.rot(J.axR, ph, 0, 0);
      r.move(J.body, 0, sin(t * 31) * 0.004 + abs(sin(t * 11)) * 0.018 * going, 0); r.rot(J.body, -0.035 * going + sin(t * 9) * 0.014 * going, 0, sin(t * 6.3) * 0.03 * going);
      r.rot(J.boxes, 0, 0, sin(t * 8.1) * 0.07 * going); r.move(J.boxes, 0, abs(sin(t * 11 - 0.6)) * 0.03 * going, 0); r.rot(J.glass, sin(t * 24) * 0.012, 0, 0);
      const fl = sin(t * 13) * 0.35; r.rot(J.flagA, 0, fl, 0); r.rot(J.flagB, 0, -fl, 0); r.rot(J.driver, -0.1 * going, sin(t * 2.3) * 0.25, sin(t * 7) * 0.05);
      r.rot(J.balloons, -0.45 * going, 0, sin(t * 3.1) * 0.2); r.rot(J.jaw, 0.1 + max(0, sin(t * 7)) * 0.35 * going, 0, 0);
    },
  };
}

// ───────────────────────────── A living guest ─────────────────────────────
{
  const rig = biped([['bits', 'head', 0, 0.84, 0]]);
  const skins = [0xf2c09a, 0xd9996e, 0x9a6244, 0xf7d0b4, 0x7a4a36, 0xe8b088], frocks = [0xff7f66, 0xffd36b, 0xb79cff, 0x6fd0d8, 0xff9fc4, 0xfff0d8], suits = [0x4a5aa0, 0xf3ead8, 0x2f7480, 0x7a4a86, 0xc98f5a, 0x5a6488], hairs = [0x3a2430, 0xc98a3c, 0x20203a, 0x8a4a2a, 0x2a1c24, 0xe0b868];
  G.guest = {
    rig, variants: 12, size: 1.1, height: 0.95,
    make(v) {
      const f = new Fig(rig), i = v >> 1, lady = v % 2 === 0, skin = skins[(i + (lady ? 0 : 2)) % 6], si = (i + (lady ? 0 : 2)) % 6, hair = hairs[si === 2 || si === 4 ? [0, 4][i % 2] : (i * 5 + (lady ? 1 : 3)) % 6], c = lady ? frocks[i] : suits[i], c2 = frocks[(i + 2) % 6];
      const stub = (n, a, b, r0, r1, col) => f.on(n).rod('cloth', a, b, r0, r1, col, { seg: 5 });
      for (const [s, L, S, A, B] of [[1, 'legL', 'shinL', 'armL', 'foreL'], [-1, 'legR', 'shinR', 'armR', 'foreR']]) {
        const x = s * 0.07, w = lady ? 0.034 : 0.05, lc = lady ? skin : i === 1 ? c : 0x3a3f66;
        stub(L, [x, 0.33, 0], [x, 0.15, 0], w, w, lc); stub(S, [x, 0.17, 0], [x, 0.03, 0], w, w * 0.8, lc); f.orb('lacquer', 0.045, lady ? c2 : 0x2a2230, { x, y: 0.03, z: 0.025, sy: 0.7, sz: 1.5, seg: 5, rings: 3 });
        stub(A, [s * 0.12, 0.54, 0], [s * 0.15, 0.41, 0], w * 0.95, w * 0.8, lady ? skin : c); stub(B, [s * 0.15, 0.42, 0], [s * 0.155, 0.31, 0], w * 0.8, w * 0.8, lady ? skin : c); f.orb('skin', 0.036, skin, { x: s * 0.155, y: 0.29, seg: 5, rings: 3 });
      }
      f.on('body');
      if (lady) f.lathe('cloth', [[0.15, 0.24], [0.125, 0.33], [0.095, 0.4], [0.1, 0.5], [0.05, 0.57], [0, 0.59]], c, { seg: 9, sz: 0.85 }).lathe('cloth', [[0.158, 0.225], [0.142, 0.28]], c2, { seg: 9, sz: 0.85 });
      else { f.lathe('cloth', [[0.115, 0.27], [0.13, 0.38], [0.145, 0.48], [0.1, 0.56], [0, 0.59]], c, { seg: 9, sz: 0.82 }); shirtfront(f, { tie: i === 1 ? C.coral : 0x2a2230, z: 0.1, w: 0.6 }); }
      f.on('head').orb('skin', 0.14, skin, { y: 0.7, seg: 9, rings: 6 }); for (const s of [1, -1]) f.dome('paint', 0.019, 0x2a1c2e, { x: s * 0.052, y: 0.715, z: 0.128, seg: 5, rings: 1 }).dome('skin', 0.024, 0xf58a7a, { x: s * 0.082, y: 0.67, z: 0.108, ry: s * 0.6, seg: 5, rings: 1, sz: 0.4 });
      f.leaf('paint', [[-0.032, 0.008], [0, -0.02], [0.032, 0.008]], lady ? C.blood : 0x8a3a3a, { y: 0.645, z: 0.133, rx: 0.3 });
      f.orb('cloth', lady ? 0.158 : 0.15, hair, { y: 0.715, z: -0.02, seg: 9, rings: 5, arc: lady ? 2.1 : 1.6, rx: -0.45 });
      f.on('bits');
      if (lady) f.lathe('metal', [[0.152, 0.74], [0.148, 0.77]], C.gold, { seg: 9 }).leaf('cloth', [[0, 0], [0.04, 0.09], [0.03, 0.2], [-0.03, 0.19], [-0.03, 0.08]], c2, { x: 0.08, y: 0.78, z: 0.05, rz: -0.2, ry: 0.4 });
      else if (i % 3 === 0) hat(f, 'boater', 0xf6e3ac, C.blood, { y: 0.785, s: 0.9, seg: 9 }); else if (i % 3 === 1) f.cone('paint', 0.07, 0.17, c2, { x: 0.02, y: 0.9, rz: -0.18, seg: 7 });
      if (i % 2) f.on('foreR').lathe('lacquer', [[0.03, 0.2], [0.006, 0.21], [0.006, 0.31], [0.05, 0.36]], C.silver, { x: -0.155, y: 0.02, z: 0.03, seg: 6, rx: 0.9 });
      return f;
    },
    pose(r, J, k, en, dt, t) {
      walk(r, J, k, t, 0.6, 0.06, 0.03, 0.4, 0.4);
      const m = (k.kind * 7 + 3) % 5, s = sin(t * 2.2 + k.off), c = sin(t * 5.4 + k.off);
      if (m < 2) k.dance = 1;                           // dancing, or
      else if (m === 2) { r.rot(J.armR, -0.75, 0, -0.35); r.rot(J.foreR, -1.45 - max(0, sin(t * 0.8 + k.off) - 0.8) * 3, 0, 0); r.rot(J.armL, -0.5 + s * 0.25, 0, 0.5); r.rot(J.foreL, -1.0 + s * 0.3, 0, 0); r.turn(J.head, 0, s * 0.3, 0); }    // holding forth, or
      else if (m === 3) { r.rot(J.armL, -2.7 + c * 0.2, 0, 0.35); r.rot(J.armR, -2.7 - c * 0.2, 0, -0.35); r.move(J.root, 0, abs(c) * 0.05, 0); }     // cheering, or
      else { r.turn(J.root, 0, s * 0.35, s * 0.07); r.rot(J.armL, -0.9, 0, -0.35); r.rot(J.foreL, -1.1, 0, -0.5); r.rot(J.armR, -0.9, 0, 0.35); r.rot(J.foreR, -1.1, 0, 0.5); }          // swaying to something slow
      moods(r, J, k, null, dt, t);
    },
  };
}
export default G;
