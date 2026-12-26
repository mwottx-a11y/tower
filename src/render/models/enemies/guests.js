// The ordinary dead, and one ordinary living man with a padlock. Each entry: { variants, size, height, make(v), pose(r, J, k, en, dt, t) }.
import { C } from '../../kit.js';
import { Fig, defineRig, TAU } from './rig.js';
import { biped, walk, moods, lerp, clamp } from './poses.js';
import { legs, arms, head, shirtfront, hat, star } from './parts.js';

const { sin, cos, abs, max, min, PI } = Math;
const G = {};

// ───────────────────────────── Uninvited Guest ─────────────────────────────
{
  const rig = biped([['glass', 'foreR', -0.158, 0.29, 0.02], ['hat', 'head', 0, 0.84, 0]]);
  const suits = [[0x4a68c8, C.coral, C.gold], [0x9a4fa0, C.gold, 0xc9b4ff], [0x3a95a0, C.pink, C.coral]];
  G.crasher = {
    rig, big: 1.17, variants: 3, size: 1, height: 1.02,
    make(v) {
      const f = new Fig(rig), [coat, tie, paper] = suits[v], skin = 0x9fcba6;
      legs(f, 0x343c66, 0x1a1c2e);
      f.on('body').lathe('cloth', [[0, 0.27], [0.115, 0.27], [0.135, 0.36], [0.15, 0.47], [0.125, 0.55], [0.05, 0.59], [0, 0.59]], coat, { sz: 0.82, seg: 10 });
      for (const s of [1, -1]) f.box('cloth', 0.085, 0.17, 0.02, coat, { x: s * 0.05, y: 0.215, z: -0.1, rx: 0.2, rz: s * 0.12 });
      shirtfront(f, { tie, askew: true, lapel: 0x1c2140, z: 0.105 });
      arms(f, coat, skin, { cuff: C.ivory, hand: 0.046 });
      head(f, skin, { eye: 0xffd04a, boost: 1.9, er: 0.037, mouth: 0x3a1830, mouthW: 0.62, mouthH: 0.34, top: 0xbfe0bd });
      f.on('head').box('paint', 0.03, 0.022, 0.012, C.ivory, { x: 0.02, y: 0.654, z: 0.146 });          // one tooth, kept for best
      for (const [x, z, a] of [[0.13, -0.02, -1.1], [-0.13, -0.02, 1.1], [0.09, -0.11, -0.7], [-0.09, -0.11, 0.7]]) f.cone('cloth', 0.035, 0.12, 0x6b5647, { x, y: 0.77, z, rz: a, rx: -0.3, seg: 4 });
      f.orb('cloth', 0.166, 0x6b5647, { y: 0.715, z: -0.012, seg: 9, rings: 3, arc: 1.15, rx: -1.35 });
      f.on('hat').cone('paint', 0.085, 0.2, paper, { x: 0.035, y: 0.935, rz: -0.28, seg: 9 });
      f.torus('paint', 0.076, 0.012, C.ivory, { x: 0.012, y: 0.862, rx: PI / 2, ry: -0.28, seg: 9, tseg: 3 });
      f.orb('paint', 0.028, C.ivory, { x: 0.066, y: 1.03, seg: 5, rings: 3 });
      f.on('glass').lathe('lacquer', [[0.036, 0.235], [0.007, 0.24], [0.007, 0.33], [0.062, 0.39]], C.silver, { x: -0.158, z: 0.03, seg: 8 });
      f.disc('glow', 0.05, v === 1 ? C.coral : C.shine, { x: -0.158, y: 0.377, z: 0.03, seg: 8, boost: 1.3 });
      return f;
    },
    pose(r, J, k, en, dt, t) {                       // one good leg, one that follows it
      walk(r, J, k, t, 0.62, 0.15, 0.03, 0.18, 0.5);
      const s = sin(k.ph), A = k.amp;
      r.rot(J.legR, s * 0.34 * A - 0.08, -0.45, 0); r.rot(J.shinR, 0.12, 0, 0);
      r.turn(J.body, 0.12, 0, 0.09); r.turn(J.head, 0.02, 0, 0.2 + sin(t * 1.3 + k.off) * 0.1);
      r.rot(J.armL, -1.15 + sin(t * 2.2 + k.off) * 0.14, 0, 0.12 + s * 0.12 * A); r.rot(J.foreL, -0.3, 0, 0);
      r.rot(J.armR, -0.75 + s * 0.12 * A, 0, -0.25); r.rot(J.foreR, -0.95, 0, 0);
      moods(r, J, k, en, dt, t);
      // He may have lost his pulse but he will not spill.
      const R = J.armR * 9 + 3, B = J.foreR * 9 + 3; r.rot(J.glass, -(r.p[R] + r.p[B]) + sin(t * 3 + k.off) * 0.16, 0, cos(t * 2.7 + k.off) * 0.2 + s * 0.12 * A);
      r.rot(J.hat, 0, 0, s * 0.1 * A);
    },
  };
}

// ───────────────────────────── Ash-Grey Man ─────────────────────────────
{
  const rig = biped([['spade', 'body', -0.12, 0.5, -0.02], ['crumbs', 'root', 0, 0.3, 0], ['crumbs2', 'root', 0, 0.3, 0]]);
  G.ashman = {
    rig, big: 1.17, variants: 1, size: 1.1, height: 0.98,
    make() {
      const f = new Fig(rig), a = 0xb9b2ab, b = 0x918a88, d = 0x6c6670;
      legs(f, b, d, { r: 0.06, shin: 0.062 });
      f.on('body').lathe('cloth', [[0, 0.26], [0.13, 0.26], [0.15, 0.34], [0.185, 0.47], [0.16, 0.56], [0.07, 0.61], [0, 0.61]], b, { sz: 0.86, seg: 9, top: a });
      f.box('cloth', 0.05, 0.3, 0.02, d, { x: 0.07, y: 0.42, z: 0.135, rx: -0.1 }); f.box('cloth', 0.05, 0.3, 0.02, d, { x: -0.07, y: 0.42, z: 0.135, rx: -0.1 });   // braces
      f.box('cloth', 0.2, 0.13, 0.02, d, { y: 0.34, z: 0.137 });
      for (const [x, y, z, r, s] of [[0.15, 0.54, -0.04, 0.062, 3], [-0.15, 0.53, 0.02, 0.058, 4], [0.07, 0.3, -0.12, 0.05, 5], [-0.1, 0.4, -0.13, 0.055, 6]]) f.clod('cloth', r, a, { x, y, z, seed: s });
      arms(f, b, a, { r: 0.05, hand: 0.056 });
      head(f, a, { eye: 0xff8a3c, boost: 2.6, socket: 0x3b3438, r: 0.155, y: 0.7, z: 0.03, brow: d, browTilt: -0.35, mouth: 0x4a4448, mouthW: 0.7, mouthH: 0.12, top: 0xd6d0c8 });
      f.on('head').orb('cloth', 0.182, d, { y: 0.745, z: 0.012, sy: 0.72, arc: PI / 2, seg: 9, rings: 3 });           // flat cap
      f.orb('cloth', 0.12, d, { y: 0.765, z: 0.13, sy: 0.22, sz: 0.85, seg: 8, rings: 3 });
      f.clod('cloth', 0.05, a, { x: -0.11, y: 0.84, z: -0.05, seed: 9 });
      // the leaden spade, over the shoulder
      f.on('spade').rod('paint', [-0.12, 0.42, 0.24], [-0.12, 0.72, -0.38], 0.017, 0.017, 0x9a6a4a, { seg: 5 });
      f.extrude('metal', [[-0.075, 0], [0.075, 0], [0.08, 0.14], [0, 0.21], [-0.08, 0.14]], 0.022, 0xdbe4f2, { x: -0.12, y: 0.71, z: -0.36, rx: -1.12 });
      f.rod('paint', [-0.165, 0.42, 0.245], [-0.075, 0.42, 0.245], 0.016, 0.016, 0x9a6a4a, { seg: 5 });
      // bits of him that have stopped keeping up
      f.on('crumbs').clod('cloth', 0.036, a, { x: 0.2, y: 0.3, z: -0.14, seed: 11 }).clod('cloth', 0.026, b, { x: -0.16, y: 0.16, z: -0.2, seed: 12 });
      f.on('crumbs2').clod('cloth', 0.03, a, { x: -0.22, y: 0.34, z: -0.1, seed: 13 }).clod('cloth', 0.022, b, { x: 0.12, y: 0.2, z: -0.22, seed: 14 });
      return f;
    },
    pose(r, J, k, en, dt, t) {
      walk(r, J, k, t, 0.5, 0.11, 0.035, 0.5, 0.25);
      r.turn(J.body, 0.2, 0, 0); r.turn(J.head, -0.12, 0, 0);
      const hold = 1 - max(k.dance, k.weep);
      r.mix(J.armR, -0.95, 0, 0.1, hold); r.mix(J.foreR, -1.05, 0, 0.12, hold);
      for (const [b, o] of [[J.crumbs, 0], [J.crumbs2, 0.5]]) {
        const u = (t * 0.55 + o + k.off) % 1; r.move(b, 0, 0.18 - u * u * 0.42, -u * 0.1); r.rot(b, u * 4, 0, 0); const s = 1 - u * u * 0.8; r.scale(b, 1, 1, 1); r.scale(b, lerp(1, s, 0.4), s, lerp(1, s, 0.4));
      }
      moods(r, J, k, en, dt, t);
      r.turn(J.spade, k.dance * sin(t * 8) * 0.3, 0, k.dance * 0.4);
    },
  };
}

// ───────────────────────────── Bloodless Flapper ─────────────────────────────
{
  const rig = biped([['skirt', 'body', 0, 0.4, 0], ['fringe', 'skirt', 0, 0.3, 0], ['plume', 'head', 0.09, 0.8, 0.05], ['holder', 'foreR', -0.158, 0.29, 0.02]]);
  const frocks = [[0xff7f66, 0xffd36b, 0xffe9c0], [0xb79cff, 0xff9fc4, 0xf4ecff], [0xffc14f, 0xd3193c, 0xfff1c9]];
  G.flapper = {
    rig, big: 1.17, variants: 3, size: 1, height: 1.0,
    make(v) {
      const f = new Fig(rig), [frock, trim, pale] = frocks[v], skin = 0xf0e8ec, hair = [0x2c1b38, 0x74203c, 0x20264c][v];
      legs(f, skin, trim, { r: 0.034, shin: 0.026 });
      f.on('body').lathe('cloth', [[0, 0.36], [0.098, 0.36], [0.088, 0.44], [0.1, 0.51], [0.07, 0.555], [0.03, 0.59], [0, 0.6]], frock, { sz: 0.8, seg: 9 });
      for (const s of [1, -1]) f.strip('lacquer', [[s * 0.03, 0.57, 0.07], [s * 0.052, 0.48, 0.092], [s * 0.03, 0.39, 0.092], [0, 0.365, 0.096]], 0.018, C.white);  // rope of pearls
      f.on('skirt').lathe('cloth', [[0.094, 0.42], [0.128, 0.34], [0.118, 0.33]], trim, { sz: 0.86, seg: 10 });
      f.lathe('cloth', [[0.105, 0.355], [0.15, 0.275]], frock, { sz: 0.88, seg: 10 });
      f.on('fringe'); for (let i = 0; i < 12; i++) { const a = TAU * i / 12; f.leaf('cloth', [[0.036, 0], [-0.036, 0], [0, -0.115]], i % 2 ? pale : trim, { x: sin(a) * 0.136, y: 0.295, z: cos(a) * 0.12, ry: a, rx: 0 }); }
      arms(f, skin, skin, { r: 0.024, hand: 0.034, bare: true });
      head(f, skin, { eye: 0xff5a7a, boost: 2.2, er: 0.036, socket: 0x3c2546, r: 0.15, ears: false });
      f.on('head').orb('lacquer', 0.034, C.blood, { y: 0.645, z: 0.13, sy: 0.5, sz: 0.5, seg: 5, rings: 3 });
      f.orb('lacquer', 0.172, hair, { y: 0.725, z: -0.026, seg: 10, rings: 6, rx: -0.5, arc: 2.2 });        // the bob
      for (const s of [1, -1]) f.extrude('lacquer', [[0, 0.09], [0.07, 0.05], [0.055, -0.045], [-0.055, -0.03]], 0.03, hair, { x: s * 0.133, y: 0.67, z: 0.045, ry: s * 1.1 - (s < 0 ? PI : 0) });
      f.lathe('metal', [[0.166, 0.765], [0.163, 0.8]], C.gold, { rx: 0, sz: 1, seg: 10 });
      f.orb('glow', 0.026, trim, { x: 0.09, y: 0.785, z: 0.145, sz: 0.5, seg: 6, rings: 3, boost: 1.6 });
      f.on('plume').leaf('cloth', [[0, 0], [0.05, 0.08], [0.062, 0.18], [0.02, 0.29], [-0.035, 0.3], [-0.02, 0.2], [-0.045, 0.1]], pale, { x: 0.09, y: 0.8, z: 0.05, rz: -0.25, ry: 0.35 });
      f.on('holder').rod('lacquer', [-0.158, 0.285, 0.03], [-0.158, 0.31, 0.25], 0.008, 0.008, 0x2a2036, { seg: 4 }).rod('paint', [-0.158, 0.31, 0.25], [-0.158, 0.317, 0.32], 0.011, 0.011, C.ivory, { seg: 4 });
      f.orb('glow', 0.02, C.orange, { x: -0.158, y: 0.318, z: 0.325, seg: 5, rings: 3, boost: 3.4 });
      return f;
    },
    pose(r, J, k, en, dt, t) {                       // she has never walked anywhere in her life
      const s = sin(k.ph), c = cos(k.ph), A = k.amp;
      walk(r, J, k, t, 0.8, 0.12, 0.07, 0.2, 1.2);
      r.turn(J.legL, 0, s * 0.45 * A, 0.12 * A); r.turn(J.legR, 0, -s * 0.45 * A, -0.12 * A);
      r.rot(J.armL, -0.4 - s * 0.7 * A, 0, 0.7 + 0.25 * c * A); r.rot(J.foreL, -1.35 + s * 0.35 * A, 0, 0.55);
      r.rot(J.armR, -0.75, 0, -0.55 + 0.1 * c * A); r.rot(J.foreR, -1.0, 0, 0);
      r.turn(J.body, 0.12 * A, 0, 0); r.turn(J.head, 0, 0, s * 0.12);
      moods(r, J, k, en, dt, t);
      const swish = s * 0.22 * A + sin(t * 9) * 0.25 * k.dance; r.rot(J.skirt, 0.08 * A, swish, 0); r.rot(J.fringe, 0.06 * A, swish * 0.9, -swish * 0.5);
      r.rot(J.plume, -0.25 * A + c * 0.1 * A, 0, s * 0.12 * A + sin(t * 2 + k.off) * 0.05); r.rot(J.holder, 1.1, 0, 0);
    },
  };
}

// ───────────────────────────── Debutante ─────────────────────────────
{
  const Y = 0.62;                                    // cruising altitude: built into the model, reported as userData.fly; `height` is hers alone
  const rig = biped([['handL', 'foreL', 0.62, Y + 0.55, 0], ['handR', 'foreR', -0.62, Y + 0.55, 0], ['gown', 'body', 0, Y + 0.38, 0], ['train', 'gown', 0, Y + 0.16, 0]]
  );
  // Same names, new pivots: her arms are wings.
  const P = { body: [0, Y + 0.3, 0], head: [0, Y + 0.575, 0], armL: [0.09, Y + 0.53, 0], armR: [-0.09, Y + 0.53, 0], foreL: [0.34, Y + 0.55, 0], foreR: [-0.34, Y + 0.55, 0] };
  for (const n in P) rig.pivot.set(P[n], rig.J[n] * 3);
  G.bat = {
    rig, big: 1.12, variants: 2, size: 1.5, height: 0.92, fly: Y,
    make(v) {
      const f = new Fig(rig), skin = 0xf3ecf4, gown = 0xfff4f2, sash = [0xff9fc4, 0xb79cff][v], web = [0xc78bff, 0xff8fb0][v], hair = [0x5a2a4c, 0xd9a24a][v];
      f.on('body').lathe('cloth', [[0, Y + 0.36], [0.075, Y + 0.36], [0.07, Y + 0.41], [0.1, Y + 0.51], [0.05, Y + 0.565], [0, Y + 0.6]], gown, { seg: 9, sz: 0.85 });
      f.lathe('cloth', [[0.082, Y + 0.355], [0.079, Y + 0.405]], sash, { seg: 9 });
      f.on('gown').lathe('cloth', [[0.07, Y + 0.38], [0.15, Y + 0.28], [0.19, Y + 0.16]], gown, { seg: 11 });
      f.lathe('cloth', [[0.165, Y + 0.225], [0.205, Y + 0.175], [0.18, Y + 0.17]], sash, { seg: 11 });
      f.on('train').lathe('cloth', [[0.17, Y + 0.18], [0.21, Y + 0.06], [0.19, Y - 0.04]], gown, { seg: 11, top: 0xffffff });
      for (let i = 0; i < 9; i++) { const a = TAU * i / 9; f.leaf('cloth', [[0.075, 0.02], [-0.075, 0.02], [0, -0.09]], i % 2 ? sash : gown, { x: sin(a) * 0.192, y: Y - 0.035, z: cos(a) * 0.192, ry: a }); }
      const webInner = [[0, 0.02], [0.25, 0.04], [0.26, -0.2], [0.17, -0.15], [0.09, -0.21], [0.0, -0.12]], webOuter = [[0, 0.04], [0.28, 0.03], [0.4, -0.07], [0.28, -0.1], [0.22, -0.19], [0.12, -0.14], [0, -0.2]];
      for (const s of [1, -1]) {
        const flip = q => q.map(p => [p[0] * s, p[1]]);
        f.on(s > 0 ? 'armL' : 'armR').rod('skin', [s * 0.08, Y + 0.53, 0], [s * 0.34, Y + 0.55, 0], 0.03, 0.024, C.white, { seg: 6 });
        f.leaf('cloth', flip(webInner), web, { x: s * 0.085, y: Y + 0.535, rx: PI / 2 });
        f.on(s > 0 ? 'foreL' : 'foreR').rod('skin', [s * 0.33, Y + 0.55, 0], [s * 0.62, Y + 0.55, 0.02], 0.025, 0.02, C.white, { seg: 6 });
        f.leaf('cloth', flip(webOuter), web, { x: s * 0.335, y: Y + 0.545, rx: PI / 2 });
        f.on(s > 0 ? 'handL' : 'handR').orb('skin', 0.038, C.white, { x: s * 0.64, y: Y + 0.555, z: 0.02, seg: 6, rings: 4 });
        for (let i = 0; i < 3; i++) f.rod('skin', [s * 0.65, Y + 0.555, 0.02], [s * (0.71 - i * 0.012), Y + 0.565, 0.055 - i * 0.045], 0.012, 0.006, C.white, { seg: 4 });
      }
      head(f, skin, { eye: 0xff4a6a, boost: 2.4, er: 0.034, r: 0.145, y: Y + 0.71, ears: false, socket: 0x54304e, fangs: true });
      f.on('head').orb('cloth', 0.158, hair, { y: Y + 0.735, z: -0.03, seg: 9, rings: 5, rx: -0.55, arc: 1.9 });
      f.orb('cloth', 0.075, hair, { y: Y + 0.86, z: -0.08, seg: 7, rings: 4 });
      for (const s of [1, -1]) f.cone('cloth', 0.036, 0.1, hair, { x: s * 0.105, y: Y + 0.86, z: -0.02, rz: -s * 0.4, seg: 4 });   // or are they ears
      for (let i = -2; i <= 2; i++) f.cone('metal', 0.022, 0.085 - abs(i) * 0.018, 0xf4f8ff, { x: sin(i * 0.42) * 0.14, y: Y + 0.85 - abs(i) * 0.008, z: cos(i * 0.42) * 0.125, seg: 4 });
      f.orb('glow', 0.02, C.moon, { y: Y + 0.86, z: 0.137, seg: 5, rings: 3, boost: 2.4 });
      return f;
    },
    pose(r, J, k, en, dt, t) {
      const beat = en ? k.age * 13 + k.off * 2 : t * 5, f = sin(beat), g = sin(beat - 0.9), stun = k.stun;
      const glide = 0.5 + 0.5 * sin(t * 0.9 + k.off * 2), a = lerp(0.72, 0.3, glide * (1 - k.charm));
      r.move(J.root, sin(t * 1.4 + k.off) * 0.05, -f * 0.045 + sin(t * 1.9 + k.off) * 0.05 - stun * 0.2, 0);
      r.turn(J.root, 0, k.yaw + k.dance * sin(t * 5) * 0.5, sin(t * 1.4 + k.off) * 0.12 + stun * sin(t * 11) * 0.3);
      r.rot(J.body, 0.42 - k.charm * 0.3, 0, 0); r.rot(J.head, -0.42 + k.weep * 0.8 + stun * sin(t * 6) * 0.3, sin(t * 0.8 + k.off) * 0.25, k.charm * 0.3);
      r.rot(J.armL, 0.1, 0.12, f * a + 0.12 - k.weep * 0.5); r.rot(J.armR, 0.1, -0.12, -f * a - 0.12 + k.weep * 0.5);
      r.rot(J.foreL, 0, 0, g * a * 0.9); r.rot(J.foreR, 0, 0, -g * a * 0.9);
      r.rot(J.handL, 0, 0, g * 0.5); r.rot(J.handR, 0, 0, -g * 0.5);
      r.rot(J.gown, 0.16 + sin(t * 3 + k.off) * 0.06, 0, sin(t * 1.4 + k.off) * 0.1); r.rot(J.train, 0.35 + sin(t * 3 + k.off - 1) * 0.14, 0, sin(t * 1.4 + k.off - 0.8) * 0.14);
    },
  };
}

// ───────────────────────────── Old Money ─────────────────────────────
{
  const rig = biped([['belly', 'body', 0, 0.4, 0], ['cape', 'body', 0, 0.57, -0.06], ['cane', 'foreR', -0.27, 0.29, 0.04], ['hat', 'head', 0, 0.86, 0]]);
  for (const [n, x, y] of [['armL', 0.23, 0.52], ['foreL', 0.255, 0.41], ['armR', -0.23, 0.52], ['foreR', -0.255, 0.41], ['legL', 0.1, 0.2], ['legR', -0.1, 0.2], ['shinL', 0.1, 0.11], ['shinR', -0.1, 0.11], ['body', 0, 0.2], ['head', 0, 0.62]]) { rig.pivot[rig.J[n] * 3] = x; rig.pivot[rig.J[n] * 3 + 1] = y; }
  G.oldmoney = {
    rig, big: 1.05, variants: 1, size: 1.4, height: 1.22,
    make() {
      const f = new Fig(rig), skin = 0xc4c8ea, plum = 0x633a92, gold = C.gold;
      for (const s of [1, -1]) {
        f.on(s > 0 ? 'legL' : 'legR').rod('cloth', [s * 0.1, 0.24, 0], [s * 0.1, 0.1, 0], 0.075, 0.062, 0x6d6a8a, { seg: 7, open: true });
        f.on(s > 0 ? 'shinL' : 'shinR').rod('cloth', [s * 0.1, 0.12, 0], [s * 0.1, 0.03, 0], 0.064, 0.07, C.ivory, { seg: 7, open: true });
        f.orb('lacquer', 0.065, 0x241a34, { x: s * 0.1, y: 0.04, z: 0.04, sy: 0.65, sz: 1.5, seg: 6, rings: 3 });
      }
      // a figure of substance
      f.on('belly').orb('cloth', 0.255, plum, { y: 0.41, sy: 0.92, sz: 0.94, seg: 11, rings: 6 });
      f.dome('cloth', 0.185, C.ivory, { y: 0.42, z: 0.115, sx: 0.8, sy: 1.02, sz: 0.86, seg: 10, rings: 3 });
      for (let i = 0; i < 3; i++) f.dome('metal', 0.018, gold, { y: 0.49 - i * 0.075, z: [0.252, 0.273, 0.262][i], seg: 6, rings: 1 });
      f.pipe('metal', [[-0.16, 0.42, 0.175], [-0.08, 0.36, 0.25], [0.02, 0.35, 0.265], [0.13, 0.42, 0.21]], 0.01, gold, { seg: 5, rseg: 3 });
      f.cyl('metal', 0.034, 0.034, 0.018, gold, { x: 0.14, y: 0.4, z: 0.215, rx: PI / 2, ry: 0.5, seg: 8 });
      for (const s of [1, -1]) {
        f.on(s > 0 ? 'armL' : 'armR').rod('cloth', [s * 0.21, 0.54, 0], [s * 0.26, 0.4, 0.02], 0.068, 0.054, plum, { seg: 6 });
        f.on(s > 0 ? 'foreL' : 'foreR').rod('cloth', [s * 0.26, 0.42, 0.02], [s * 0.27, 0.32, 0.04], 0.053, 0.056, plum, { seg: 6 }).orb('cloth', 0.055, C.white, { x: s * 0.27, y: 0.285, z: 0.04, seg: 5, rings: 3 });
      }
      f.on('cape').shell('cloth', [[0.1, 0.61], [0.235, 0.53], [0.3, 0.36], [0.335, 0.1]], 0x4c3084, { gap: 1.12, seg: 9 });
      f.shell('cloth', [[0.09, 0.6], [0.225, 0.52], [0.288, 0.36], [0.323, 0.1]], C.blood, { gap: 1.1, seg: 9 });
      f.shell('lacquer', [[0.323, 0.1], [0.342, 0.095], [0.335, 0.13]], gold, { gap: 1.1, seg: 9 });
      f.shell('cloth', [[0.1, 0.58], [0.2, 0.72], [0.21, 0.74]], C.blood, { gap: 0.95, seg: 8 });                         // the collar, up
      head(f, skin, { r: 0.15, y: 0.735, eye: 0xff5a4a, boost: 1.8, mouth: 0x5a2038, mouthW: 0.45, mouthH: 0.1, fangs: true, nose: 0xe8c6d2, brow: C.white, browTilt: 0.35 });
      f.on('head').orb('skin', 0.115, skin, { y: 0.645, z: 0.035, sx: 1.1, sy: 0.62, seg: 7, rings: 3 });                  // chins, several
      f.torus('metal', 0.047, 0.011, gold, { x: -0.063, y: 0.75, z: 0.148, seg: 9, tseg: 3 });
      f.disc('glow', 0.04, 0xfff0b8, { x: -0.063, y: 0.75, z: 0.146, rx: 0, seg: 8, boost: 1.5 });
      for (const s of [1, -1]) f.cone('cloth', 0.034, 0.1, C.white, { x: s * 0.06, y: 0.69, z: 0.148, rz: s * 1.9, seg: 5 });    // moustache
      f.on('hat'); hat(f, 'top', 0x4c3888, gold, { y: 0.845, s: 0.98, bandCh: 'metal', ch: 'lacquer', seg: 9 });
      f.on('cane').rod('lacquer', [-0.27, 0.0, 0.07], [-0.27, 0.33, 0.07], 0.014, 0.014, 0x2a1c34, { seg: 5 }).orb('metal', 0.034, gold, { x: -0.27, y: 0.345, z: 0.07, seg: 5, rings: 3 });
      return f;
    },
    pose(r, J, k, en, dt, t) {
      const s = sin(k.ph), c = cos(k.ph), A = k.amp;
      walk(r, J, k, t, 0.5, 0.13, 0.04, 0.3, 0.3);
      r.turn(J.body, -0.1, 0, 0); r.turn(J.head, 0.06, 0, 0);
      const gr = k.grow - 1, puff = 1 + sin(t * 1.6 + k.off) * 0.018 + gr * 0.55 + max(0, sin(t * 5)) * min(0.03, gr);
      r.scale(J.root, 1 + gr * 0.42, 1 + gr * 0.42, 1 + gr * 0.42);
      r.scale(J.belly, puff, 1 + (puff - 1) * 0.75, puff); r.scale(J.cape, 1 + gr * 0.35, 1, 1 + gr * 0.35);
      r.move(J.armL, gr * 0.1, 0, 0); r.move(J.armR, -gr * 0.1, 0, 0);
      const plant = max(0, s);
      r.rot(J.armR, -0.3 - plant * 0.4 * A, 0, -0.12); r.rot(J.foreR, -0.55 + plant * 0.3 * A, 0, 0);
      r.rot(J.armL, 0.25, 0, 0.35); r.rot(J.foreL, -1.25, 0, -0.9);           // thumb in the waistcoat
      moods(r, J, k, en, dt, t);
      const R = J.armR * 9 + 3, B = J.foreR * 9 + 3; r.rot(J.cane, -(r.p[R] + r.p[B]), 0, 0);
      r.rot(J.cape, 0.1 * A + sin(t * 1.7 + k.off) * 0.03, s * 0.06 * A, 0); r.scale(J.hat, 1, 1, 1); r.rot(J.hat, 0, 0, c * 0.03 * A);
    },
  };
}

// ───────────────────────────── Polo Revenant ─────────────────────────────
{
  const rig = defineRig([
    ['root', null, 0, 0, 0], ['horse', 'root', 0, 0.42, 0], ['neck', 'horse', 0, 0.52, 0.24], ['jaw', 'neck', 0, 0.76, 0.42], ['tail', 'horse', 0, 0.54, -0.28],
    ['fl', 'horse', 0.085, 0.42, 0.2], ['fr', 'horse', -0.085, 0.42, 0.2], ['bl', 'horse', 0.085, 0.42, -0.2], ['br', 'horse', -0.085, 0.42, -0.2],
    ['body', 'horse', 0, 0.58, -0.04], ['head', 'body', 0, 0.86, -0.02], ['armR', 'body', -0.12, 0.8, -0.02], ['mallet', 'armR', -0.17, 0.66, 0.06], ['armL', 'body', 0.12, 0.8, -0.02],
  ]);
  G.polo = {
    rig, big: 1.05, variants: 1, size: 1.7, height: 1.3, stride: 6,
    make() {
      const f = new Fig(rig), bone = 0xe9d9b4, dim = 0xb9a9c4, mane = 0x8ad8ff;
      // pony: a barrel of dusk with the ribs painted by nature
      f.on('horse').orb('cloth', 0.135, 0x4b3c78, { y: 0.45, sz: 2.05, sy: 0.92, seg: 8, rings: 6 });
      for (let i = 0; i < 4; i++) f.torus('paint', 0.136 - abs(i - 1.3) * 0.006, 0.017, bone, { y: 0.45, z: 0.15 - i * 0.092, sy: 0.96, seg: 7, tseg: 3 });
      f.rod('paint', [0, 0.565, 0.26], [0, 0.565, -0.29], 0.032, 0.027, bone, { seg: 5 });
      f.orb('paint', 0.095, bone, { y: 0.49, z: -0.25, sx: 1.05, sy: 0.85, seg: 6, rings: 3 }).orb('paint', 0.085, bone, { y: 0.47, z: 0.23, sx: 1.1, seg: 6, rings: 3 });
      f.box('cloth', 0.27, 0.03, 0.2, C.blood, { y: 0.575, z: -0.03 }); for (const s of [1, -1]) f.box('cloth', 0.018, 0.13, 0.2, C.blood, { x: s * 0.142, y: 0.515, z: -0.03, rz: s * 0.1 });
      f.on('neck').rod('paint', [0, 0.5, 0.24], [0, 0.72, 0.38], 0.062, 0.044, bone, { seg: 6 });
      f.on('jaw').rod('paint', [0, 0.775, 0.36], [0, 0.67, 0.6], 0.075, 0.042, bone, { seg: 7 }).orb('paint', 0.076, bone, { y: 0.765, z: 0.38, seg: 6, rings: 4 }).orb('paint', 0.046, bone, { y: 0.67, z: 0.595, seg: 5, rings: 3 });
      for (const s of [1, -1]) f.orb('glow', 0.026, 0xff7a3c, { x: s * 0.062, y: 0.768, z: 0.435, seg: 5, rings: 3, boost: 2.4 }).cone('paint', 0.024, 0.075, bone, { x: s * 0.045, y: 0.86, z: 0.35, rz: -s * 0.25, seg: 4 });
      f.on('neck'); for (let i = 0; i < 4; i++) f.cone('glow', 0.034, 0.13, mane, { y: 0.6 + i * 0.066, z: 0.225 + i * 0.038, rx: -1.0, seg: 4, boost: 0.95 });
      f.on('tail').cone('glow', 0.042, 0.28, mane, { y: 0.45, z: -0.38, rx: -2.5, seg: 5, boost: 0.95 });
      for (const [n, x, z] of [['fl', 0.085, 0.2], ['fr', -0.085, 0.2], ['bl', 0.085, -0.2], ['br', -0.085, -0.2]]) {
        f.on(n).rod('paint', [x, 0.44, z], [x, 0.23, z + 0.012], 0.036, 0.021, bone, { seg: 5 }).rod('paint', [x, 0.25, z + 0.012], [x, 0.06, z], 0.03, 0.021, bone, { seg: 5 });
        f.rod('lacquer', [x, 0.075, z], [x, 0, z + 0.014], 0.032, 0.046, dim, { seg: 6 });
      }
      // rider: hooped jersey, white breeches, no pulse
      f.on('body').lathe('cloth', [[0, 0.57], [0.085, 0.57], [0.09, 0.635]], C.cream, { seg: 8 });
      for (let i = 0; i < 4; i++) f.lathe('cloth', [[0.09 + i * 0.008, 0.635 + i * 0.05], [0.098 + (i < 3 ? i * 0.008 : -0.05), 0.685 + i * 0.05]], i % 2 ? C.cream : C.blood, { seg: 8, sz: 0.85 });
      for (const s of [1, -1]) f.rod('cloth', [s * 0.06, 0.6, 0], [s * 0.17, 0.48, 0.1], 0.052, 0.042, C.cream, { seg: 6 }).rod('lacquer', [s * 0.17, 0.5, 0.1], [s * 0.175, 0.31, 0.03], 0.042, 0.034, 0x6b3524, { seg: 6 }).orb('lacquer', 0.04, 0x6b3524, { x: s * 0.175, y: 0.3, z: 0.065, sz: 1.5, sy: 0.7, seg: 5, rings: 3 });
      f.on('armL').rod('cloth', [0.11, 0.81, -0.02], [0.13, 0.7, 0.08], 0.038, 0.034, C.blood, { seg: 5 }).rod('paint', [0.13, 0.7, 0.08], [0.05, 0.64, 0.2], 0.022, 0.018, bone, { seg: 5 });
      f.on('armR').rod('cloth', [-0.11, 0.81, -0.02], [-0.17, 0.68, 0.02], 0.038, 0.034, C.blood, { seg: 5 }).rod('paint', [-0.17, 0.69, 0.02], [-0.18, 0.6, 0.12], 0.022, 0.02, bone, { seg: 5 });
      f.on('mallet').rod('paint', [-0.18, 0.55, 0.12], [-0.18, 1.12, 0.12], 0.013, 0.013, 0xd9a55c, { seg: 5 }).rod('paint', [-0.18, 1.12, 0.0], [-0.18, 1.12, 0.24], 0.042, 0.042, C.ivory, { seg: 7 }).rod('paint', [-0.18, 1.12, 0.1], [-0.18, 1.12, 0.14], 0.046, 0.046, C.blood, { seg: 7, open: true });
      head(f, bone, { r: 0.108, y: 0.94, z: 0, eye: 0xff5a3c, boost: 2.4, er: 0.03, socket: 0x2b2038, ears: false, seg: 8 });
      f.on('head').box('paint', 0.1, 0.045, 0.06, bone, { y: 0.866, z: 0.065 }).box('paint', 0.075, 0.012, 0.01, 0x3b2f4a, { y: 0.873, z: 0.098 });
      f.lathe('lacquer', [[0.155, 0.965], [0.115, 0.99], [0.105, 1.05], [0.05, 1.09], [0, 1.1]], C.white, { seg: 10, sz: 1.15 }).lathe('cloth', [[0.12, 0.985], [0.113, 1.02]], C.blood, { seg: 10, sz: 1.15 });
      return f;
    },
    pose(r, J, k, en, dt, t) {
      const A = k.amp, q = k.charge, ph = k.ph, s = sin(ph), c = cos(ph), e = lerp(0.55, 0.95, q);
      // trot in diagonal pairs; in the charge, gather and spring
      const f1 = lerp(s, sin(ph), q), f2 = lerp(-s, sin(ph + 0.5), q), b1 = lerp(-s, sin(ph + 2.6), q), b2 = lerp(s, sin(ph + 3.1), q);
      r.rot(J.fl, -f1 * e * A, 0, 0); r.rot(J.fr, -f2 * e * A, 0, 0); r.rot(J.bl, -b1 * e * A, 0, 0); r.rot(J.br, -b2 * e * A, 0, 0);
      r.move(J.root, 0, abs(c) * lerp(0.05, 0.11, q) * A, 0); r.rot(J.horse, s * lerp(0.03, 0.13, q) * A, 0, 0);
      r.rot(J.neck, lerp(-0.12, 0.35, q) + c * 0.1 * A + sin(t * 1.3 + k.off) * 0.05, 0, 0); r.rot(J.jaw, lerp(0.1, -0.2, q) - c * 0.08 * A, 0, 0);
      r.rot(J.tail, lerp(0, -0.8, q) + s * 0.15, sin(t * 2.4 + k.off) * 0.3, 0);
      r.rot(J.body, lerp(-0.05, 0.42, q) + c * 0.05 * A, 0, 0); r.rot(J.head, lerp(0, -0.35, q), sin(t * 0.9 + k.off) * 0.2 * (1 - q), 0);
      const swing = sin(t * lerp(1.4, 9, q) + k.off); r.rot(J.armR, lerp(-0.25, -1.1, q) + swing * lerp(0.1, 0.6, q), 0, -0.2 - q * 0.3); r.rot(J.mallet, lerp(-0.2, 1.7, q) + swing * lerp(0.1, 0.5, q), 0, 0.1);
      r.turn(J.root, 0, k.yaw + k.dance * sin(t * 4) * 1.2, k.stun * sin(t * 9) * 0.12);
      if (k.dance > 0.01) { const b = t * TAU * 1.5, h = k.dance; r.move(J.root, 0, abs(sin(b)) * 0.09 * h, 0); r.mix(J.fl, -0.9 * max(0, sin(b)), 0, 0.2, h); r.mix(J.fr, -0.9 * max(0, -sin(b)), 0, -0.2, h); r.mix(J.neck, sin(b * 2) * 0.25, sin(b) * 0.3, 0, h); r.mix(J.armR, -2.6, 0, sin(b) * 0.6, h); }
      if (k.weep > 0.01) { r.mix(J.head, 0.75, 0, sin(t * 13) * 0.05, k.weep); r.mix(J.body, 0.35, 0, 0, k.weep); r.mix(J.neck, 0.75, sin(t * 2) * 0.1, 0, k.weep); }
      if (k.stun > 0.01) { r.mix(J.head, sin(t * 6) * 0.3, cos(t * 6) * 0.4, 0.2, k.stun); r.turn(J.neck, 0, sin(t * 5) * 0.4 * k.stun, 0); }
    },
  };
}

// ───────────────────────────── Black Sock ─────────────────────────────
{
  const rig = biped([['tail', 'body', 0, 0.32, -0.12], ['bat', 'foreR', -0.19, 0.27, 0.03], ['jaw', 'head', 0, 0.68, 0.1]]);
  for (const [n, x, y, z] of [['armL', 0.19, 0.54, 0.04], ['foreL', 0.205, 0.39, 0.05], ['armR', -0.19, 0.54, 0.04], ['foreR', -0.205, 0.39, 0.05], ['head', 0, 0.58, 0.08]]) rig.pivot.set([x, y, z], rig.J[n] * 3);
  G.wolf = {
    rig, big: 1.15, variants: 1, size: 1.25, height: 1.08, stride: 7,
    make() {
      const f = new Fig(rig), fur = 0x9c7b66, dark = 0x6d5148, kit = 0xfaf2e0, sock = 0x23233a;
      legs(f, kit, 0x1b1b2c, { r: 0.066, shin: 0.044, sock });
      for (const s of [1, -1]) f.on(s > 0 ? 'shinL' : 'shinR').rod('cloth', [s * 0.075, 0.115, 0], [s * 0.075, 0.135, 0], 0.055, 0.055, C.ivory, { seg: 7, open: true });
      f.on('body').lathe('cloth', [[0, 0.27], [0.125, 0.27], [0.14, 0.33], [0.19, 0.48], [0.15, 0.58], [0.06, 0.62], [0, 0.62]], kit, { seg: 10, sz: 0.88, z: 0.02 });
      f.lathe('lacquer', [[0.137, 0.3], [0.143, 0.335]], sock, { seg: 10, sz: 0.88, z: 0.02 });
      for (const x of [-0.1, -0.05, 0.05, 0.1]) f.strip('cloth', [[x * 1.05, 0.54, 0.182 - abs(x) * 0.62], [x * 1.1, 0.475, 0.193 - abs(x) * 0.55], [x * 0.85, 0.34, 0.153 - abs(x) * 0.42]], 0.012, 0x5a6aa8);        // pinstripes
      f.extrude('cloth', [[-0.04, 0.05], [-0.012, 0.05], [-0.012, 0], [0.012, 0], [0.012, 0.05], [0.04, 0.05], [0.04, -0.05], [0.012, -0.03], [-0.012, -0.03], [-0.04, -0.05]], 0.012, C.blood, { y: 0.45, z: 0.186, rx: -0.2 });
      f.clod('cloth', 0.13, fur, { y: 0.58, z: -0.05, seed: 5, sy: 0.75, sx: 1.25 });                                                                 // ruff
      for (const [s, A, B] of [[1, 'armL', 'foreL'], [-1, 'armR', 'foreR']]) {
        f.on(A).rod('cloth', [s * 0.17, 0.57, 0.03], [s * 0.21, 0.46, 0.04], 0.075, 0.066, kit, { seg: 6 }).rod('cloth', [s * 0.205, 0.48, 0.04], [s * 0.205, 0.38, 0.05], 0.048, 0.046, fur, { seg: 6 });
        f.on(B).rod('cloth', [s * 0.205, 0.41, 0.05], [s * 0.2, 0.28, 0.05], 0.048, 0.062, fur, { seg: 6 }).orb('cloth', 0.062, dark, { x: s * 0.2, y: 0.25, z: 0.05, seg: 6, rings: 4 });
        for (let i = -1; i < 2; i++) f.cone('paint', 0.014, 0.055, C.bone, { x: s * 0.2 + i * 0.03, y: 0.19, z: 0.075, rx: PI - 0.2, seg: 4 });
      }
      f.on('head').orb('cloth', 0.142, fur, { y: 0.72, z: 0.07, seg: 9, rings: 6 });
      f.rod('cloth', [0, 0.7, 0.15], [0, 0.675, 0.29], 0.075, 0.048, 0xb8977c, { seg: 7 }).orb('lacquer', 0.03, 0x1e1826, { y: 0.695, z: 0.295, seg: 5, rings: 3 });
      for (const s of [1, -1]) {
        f.cone('cloth', 0.058, 0.17, dark, { x: s * 0.115, y: 0.86, z: 0.03, rz: -s * 0.35, seg: 4 }).cone('cloth', 0.032, 0.11, 0xe09a90, { x: s * 0.112, y: 0.85, z: 0.057, rz: -s * 0.35, seg: 4 });
        f.orb('glow', 0.03, 0xffc832, { x: s * 0.062, y: 0.755, z: 0.187, sz: 0.6, seg: 6, rings: 3, boost: 2.4 }).cone('paint', 0.012, 0.045, C.white, { x: s * 0.032, y: 0.64, z: 0.265, rx: PI, seg: 4 });
        f.clod('cloth', 0.05, fur, { x: s * 0.13, y: 0.68, z: 0.05, seed: 8 + s });
      }
      f.orb('cloth', 0.135, sock, { y: 0.785, z: 0.055, sy: 0.72, arc: PI / 2, seg: 9, rings: 3 }).orb('cloth', 0.1, sock, { y: 0.8, z: 0.175, sy: 0.2, seg: 8, rings: 3 }).box('cloth', 0.05, 0.05, 0.01, C.white, { y: 0.835, z: 0.17, rx: -0.6 });
      f.on('jaw').box('cloth', 0.07, 0.03, 0.14, dark, { y: 0.632, z: 0.2, rx: 0.12 });
      f.on('tail').rod('cloth', [0, 0.32, -0.12], [0, 0.36, -0.3], 0.03, 0.062, fur, { seg: 5 }).rod('cloth', [0, 0.36, -0.3], [0, 0.47, -0.41], 0.062, 0.01, dark, { seg: 5 });
      f.on('bat').lathe('paint', [[0, -0.09], [0.028, -0.085], [0.017, -0.05], [0.018, 0.12], [0.046, 0.36], [0.04, 0.44], [0, 0.455]], 0xe2ad6a, { x: -0.2, y: 0.26, z: 0.05, seg: 7 });
      return f;
    },
    pose(r, J, k, en, dt, t) {
      const s = sin(k.ph), c = cos(k.ph), A = k.amp;
      walk(r, J, k, t, 0.85, 0.07, 0.07, 0.75, 0.45);
      r.turn(J.body, 0.34, 0, 0); r.turn(J.head, -0.3, 0, 0);
      r.rot(J.jaw, 0.12 + max(0, sin(t * 3 + k.off)) * 0.2, 0, 0); r.rot(J.tail, 0.2 + c * 0.15 * A, sin(t * 4 + k.off) * 0.35, 0);
      r.rot(J.armR, -0.55 - s * 0.2 * A, 0, -0.1); r.rot(J.foreR, -1.5, 0, 0.1);
      moods(r, J, k, en, dt, t);
      r.rot(J.bat, lerp(0.75, 0.2, k.dance) + s * 0.1 * A, 0, 0.36);
    },
  };
}

// ───────────────────────────── Prohibition Agent ─────────────────────────────
{
  const rig = biped([['axe', 'foreR', -0.158, 0.29, 0.02], ['lock', 'foreL', 0.158, 0.27, 0.02], ['coat', 'body', 0, 0.36, 0]]);
  G.agent = {
    rig, big: 1.17, variants: 1, size: 1.2, height: 1.02,
    make() {
      const f = new Fig(rig), tan = 0xd9ab6a, dark = 0xa87d48, skin = 0xf2b894;
      legs(f, 0x4c4a5e, 0x3a2620);
      f.on('body').lathe('cloth', [[0, 0.3], [0.13, 0.3], [0.128, 0.36], [0.165, 0.48], [0.14, 0.555], [0.06, 0.6], [0, 0.6]], tan, { seg: 10, sz: 0.85 });
      f.lathe('lacquer', [[0.136, 0.34], [0.138, 0.375]], 0x6a4428, { seg: 10, sz: 0.87 }).box('metal', 0.05, 0.045, 0.02, C.gold, { y: 0.358, z: 0.118 });
      for (const s of [1, -1]) { f.extrude('cloth', [[0, 0.1], [0.085, 0.07], [0.03, -0.09]], 0.016, dark, { x: s * 0.012, y: 0.5, z: 0.137, ry: s > 0 ? 0.2 : PI - 0.2, rx: -0.1 }); f.box('cloth', 0.08, 0.02, 0.07, dark, { x: s * 0.13, y: 0.562, rz: -s * 0.25 }); }
      f.shell('cloth', [[0.085, 0.575], [0.125, 0.64]], dark, { gap: 0.7, seg: 8 });                                      // collar turned up
      f.box('cloth', 0.035, 0.12, 0.012, 0x3d5a9e, { y: 0.51, z: 0.142, rx: -0.12 });
      f.extrude('metal', star(6, 0.052, 0.03), 0.014, C.gold, { x: 0.085, y: 0.465, z: 0.142, ry: 0.35, rx: -0.1 }).orb('glow', 0.016, 0xffe9a0, { x: 0.087, y: 0.465, z: 0.151, seg: 5, rings: 3, boost: 1.4 });
      f.on('coat').shell('cloth', [[0.13, 0.37], [0.185, 0.17], [0.19, 0.155]], tan, { gap: 0.22, seg: 11, sz: 0.88 });
      arms(f, tan, skin, { r: 0.047, cuff: dark });
      head(f, skin, { r: 0.15, eye: 0xffffff, boost: 0.9, er: 0.03, socket: 0xd98f70, mouth: 0x7a3a30, mouthW: 0.4, mouthH: 0.08, nose: 0xf09a7a, brow: 0x5a3524, browTilt: 0.35 });
      f.on('head'); for (const s of [1, -1]) f.orb('paint', 0.013, 0x1a1420, { x: s * 0.062, y: 0.724, z: 0.157, seg: 5, rings: 3 }).cone('cloth', 0.03, 0.085, 0x5a3524, { x: s * 0.036, y: 0.665, z: 0.147, rz: s * 1.75, seg: 5 });
      hat(f, 'fedora', 0x9a6a40, 0x3a2620, { y: 0.795, rx: 0.06, s: 1.08, seg: 10 });
      f.on('axe').rod('paint', [-0.158, 0.16, 0.03], [-0.158, 0.62, 0.03], 0.016, 0.016, 0xb5773f, { seg: 5 });
      f.extrude('metal', [[0, -0.045], [0.1, -0.095], [0.13, 0], [0.1, 0.095], [0, 0.045], [-0.05, 0.035], [-0.05, -0.035]], 0.03, 0xe6eefb, { x: -0.158, y: 0.57, z: 0.05, ry: -PI / 2 }).box('cloth', 0.034, 0.05, 0.05, C.blood, { x: -0.158, y: 0.57, z: 0.03 });
      f.on('lock').torus('metal', 0.052, 0.015, C.silver, { x: 0.158, y: 0.215, z: 0.03, seg: 7, tseg: 3, arc: PI }).box('metal', 0.15, 0.125, 0.06, 0xf2bf4e, { x: 0.158, y: 0.15, z: 0.03 }).box('paint', 0.022, 0.05, 0.066, 0x3a2620, { x: 0.158, y: 0.145, z: 0.03 });
      return f;
    },
    pose(r, J, k, en, dt, t) {
      const s = sin(k.ph), A = k.amp;
      walk(r, J, k, t, 0.72, 0.06, 0.035, 0.45, 0.3);
      r.rot(J.armR, -0.3 + s * 0.15 * A, 0, -0.42); r.rot(J.foreR, -1.0, 0, 0);
      r.rot(J.coat, 0.05 * A, s * 0.09 * A, 0);
      moods(r, J, k, en, dt, t);
      const w = k.lock;
      if (w > 0.01) {                                   // down on one knee, and bang, bang, bang
        const u = (t * 1.9 + k.off) % 1, up = u < 0.62 ? sin(u / 0.62 * PI / 2) : 1 - (u - 0.62) / 0.12, h = k.hit = clamp(up, 0, 1);
        r.move(J.root, 0, -0.09 * w, 0); r.mix(J.legL, -1.25, 0, 0.1, w); r.mix(J.shinL, 1.3, 0, 0, w); r.mix(J.legR, 0.25, 0, 0, w); r.mix(J.shinR, 1.2, 0, 0, w);
        r.mix(J.body, 0.42 - h * 0.3, 0.12, 0, w); r.mix(J.head, 0.14 + h * 0.1, 0.1, 0, w);
        r.mix(J.armL, -1.15, 0, -0.22, w); r.mix(J.foreL, -0.35, 0, 0, w);
        r.mix(J.armR, -0.8 - h * 1.9, 0, 0.22, w); r.mix(J.foreR, -0.5 - h * 0.8, 0, 0, w);
      }
      const L = J.armL * 9 + 3, B = J.foreL * 9 + 3; r.rot(J.lock, -(r.p[L] + r.p[B]) * 0.9 + sin(k.ph * 2) * 0.12 * A, 0, sin(k.ph) * 0.12 * A);
      const X = r.p[J.armR * 9 + 3] + r.p[J.foreR * 9 + 3]; r.rot(J.axe, lerp(1.1, -X + lerp(1.8, -0.55, k.hit || 0), w), 0, lerp(0.72, 0, w));
    },
  };
}

// ───────────────────────────── Drowned Guest ─────────────────────────────
{
  const rig = biped([['ring', 'body', 0, 0.36, 0], ['weedL', 'foreL', 0.158, 0.29, 0], ['weedR', 'foreR', -0.158, 0.29, 0], ['drip', 'root', 0, 0.2, 0]]);
  G.drowned = {
    rig, big: 1.17, variants: 1, size: 1.15, height: 1.0, ghostly: true,
    make() {
      const f = new Fig(rig), skin = 0x7fd6cc, suit = 0x2f7f92, weed = 0x3f9a5a;
      f.on('root').disc('lacquer', 0.24, 0x2c8aa0, { y: 0.012, seg: 11 }).disc('lacquer', 0.16, 0x7fe0e8, { x: 0.03, y: 0.02, z: 0.05, seg: 9 });
      legs(f, suit, 0x1f4a60);
      f.on('body').lathe('cloth', [[0, 0.27], [0.12, 0.27], [0.135, 0.36], [0.155, 0.47], [0.13, 0.55], [0.05, 0.59], [0, 0.59]], suit, { sz: 0.84, seg: 9 });
      shirtfront(f, { shirt: 0xc8f2ea, tie: 0x1f4a60, askew: true, z: 0.106 });
      f.on('ring'); for (let i = 0; i < 8; i++) f.torus('lacquer', 0.19, 0.056, i % 2 ? C.white : 0xff6a55, { y: 0.35, rx: PI / 2, rz: i * TAU / 8, arc: TAU / 8, seg: 2, tseg: 6 });
      arms(f, suit, skin, { cuff: 0xc8f2ea, hand: 0.047 });
      for (const [s, W] of [[1, 'weedL'], [-1, 'weedR']]) f.on(W).strip('cloth', [[s * 0.17, 0.33, -0.02], [s * 0.2, 0.22, -0.03], [s * 0.16, 0.12, -0.02], [s * 0.19, 0.03, -0.03]], 0.035, weed);
      head(f, skin, { eye: 0x9ffcff, boost: 2.1, er: 0.042, socket: 0x1f5a6a, r: 0.16, mouth: 0x1f4a60, mouthW: 0.36, mouthH: 0.3, top: 0xa6eadf });
      f.on('head').orb('cloth', 0.172, weed, { y: 0.735, z: -0.02, arc: 1.25, seg: 9, rings: 3 });
      for (let i = 0; i < 7; i++) { const a = 0.75 + i * 0.8, z = cos(a) * 0.16, x = sin(a) * 0.165; f.strip('cloth', [[x * 0.9, 0.79, z * 0.9 - 0.02], [x * 1.08, 0.69, z * 1.08 - 0.02], [x * 1.02, 0.6 - (i % 3) * 0.05, z - 0.01]], 0.055, i % 2 ? weed : 0x5cc07a); }
      f.orb('paint', 0.07, 0xff9a7a, { x: 0.07, y: 0.88, z: 0.0, sy: 0.4, seg: 5, rings: 3 }); for (let i = 0; i < 5; i++) f.cone('paint', 0.026, 0.075, 0xff9a7a, { x: 0.07 + sin(i * TAU / 5) * 0.06, y: 0.885, z: cos(i * TAU / 5) * 0.06, rx: cos(i * TAU / 5) * 1.5, rz: -sin(i * TAU / 5) * 1.5, seg: 4 });   // a starfish, very chic
      f.on('drip'); for (const [x, y, z] of [[0.16, 0.25, 0.1], [-0.17, 0.16, 0.05], [0.04, 0.12, 0.2], [-0.05, 0.3, -0.18]]) f.orb('glow', 0.018, 0x8fe8ff, { x, y, z, sy: 1.6, seg: 5, rings: 3, boost: 1.1 });
      return f;
    },
    pose(r, J, k, en, dt, t) {
      const s = sin(k.ph), A = k.amp;
      walk(r, J, k, t, 0.55, 0.12, 0.03, 0.3, 0.3);
      r.turn(J.body, 0.08 + sin(t * 1.1 + k.off) * 0.05, 0, sin(t * 0.9 + k.off) * 0.08); r.turn(J.head, 0.05, 0, sin(t * 0.8 + k.off) * 0.18);
      r.rot(J.armL, -1.05 + sin(t * 1.4 + k.off) * 0.2, 0, 0.3); r.rot(J.foreL, -0.35 + sin(t * 1.4 - 0.7) * 0.2, 0, 0); r.rot(J.armR, -1.05 + sin(t * 1.4 + k.off + 1.5) * 0.2, 0, -0.3); r.rot(J.foreR, -0.35 + sin(t * 1.4 + 1) * 0.2, 0, 0);
      moods(r, J, k, en, dt, t);
      r.rot(J.ring, 0.08 + sin(k.ph * 2) * 0.06 * A, 0, s * 0.1 * A);
      const L = r.p[J.armL * 9 + 3] + r.p[J.foreL * 9 + 3], R = r.p[J.armR * 9 + 3] + r.p[J.foreR * 9 + 3]; r.rot(J.weedL, -L, 0, sin(t * 2.2 + k.off) * 0.14); r.rot(J.weedR, -R, 0, sin(t * 2 + k.off) * 0.14);
      const u = (t * 1.1 + k.off) % 1; r.move(J.drip, 0, 0.1 - u * u * 0.35, 0); r.scale(J.drip, 1, 1, 1);
    },
  };
}

// ───────────────────────────── Margin Caller ─────────────────────────────
{
  const rig = biped([['case', 'foreL', 0.158, 0.29, 0.02], ['tape1', 'case', 0.17, 0.2, -0.12], ['tape2', 'tape1', 0.17, 0.2, -0.32], ['tape3', 'tape2', 0.17, 0.2, -0.54]]);
  G.broker = {
    rig, big: 1.17, variants: 1, size: 1.3, height: 1.0,
    make() {
      const f = new Fig(rig), suit = 0x5b6fb0, stripe = 0xc6d4ff, skin = 0xc9bcc6;
      legs(f, suit, 0x231c30, { spat: C.ivory });
      f.on('body').lathe('cloth', [[0, 0.27], [0.12, 0.27], [0.135, 0.36], [0.16, 0.48], [0.13, 0.555], [0.05, 0.595], [0, 0.595]], suit, { sz: 0.84, seg: 10 });
      for (const [a, x] of [[-0.9, 0], [0.9, 0], [2.2, 0], [-2.2, 0], [PI, 0], [1.5, 0], [-1.5, 0]]) f.leaf('cloth', [[-0.006, -0.1], [0.006, -0.1], [0.006, 0.1], [-0.006, 0.1]], stripe, { x: sin(a) * 0.156, y: 0.4, z: cos(a) * 0.132, ry: a, rx: -0.12 * cos(a), rz: 0.12 * sin(a) });
      shirtfront(f, { lapel: 0x3f4f8c, z: 0.108, w: 0.55 });
      f.on('body').extrude('cloth', [[-0.018, 0.055], [0.018, 0.055], [0.028, -0.06], [0, -0.09], [-0.028, -0.06]], 0.012, C.gold, { y: 0.49, z: 0.145, rx: -0.08 });
      f.orb('paint', 0.024, 0xff6b7d, { x: 0.1, y: 0.51, z: 0.1, seg: 5, rings: 3 });
      arms(f, suit, skin, { cuff: C.ivory });
      head(f, skin, { eye: 0xff5a4a, boost: 2, er: 0.03, r: 0.152, mouth: 0x6a2a34, mouthW: 0.55, mouthH: 0.1, fangs: true, brow: 0x3a2a38, browTilt: 0.45, nose: 0xe8b8a8 });
      f.on('head'); for (const s of [1, -1]) f.torus('metal', 0.043, 0.008, C.gold, { x: s * 0.064, y: 0.726, z: 0.152, seg: 6, tseg: 3 });
      hat(f, 'bowler', 0x3c4378, 0xff7f66, { y: 0.795, s: 1.05, seg: 10, ch: 'lacquer' });
      // the receiver he never puts down
      f.on('foreR').rod('lacquer', [-0.158, 0.21, 0.035], [-0.158, 0.36, 0.035], 0.017, 0.017, 0x2a2238, { seg: 6 }).rod('metal', [-0.158, 0.345, 0.035], [-0.115, 0.365, 0.035], 0.036, 0.044, C.gold, { seg: 6 }).rod('metal', [-0.158, 0.215, 0.035], [-0.125, 0.2, 0.035], 0.026, 0.038, C.gold, { seg: 7 });
      f.on('case').box('lacquer', 0.075, 0.17, 0.27, 0x9c5230, { x: 0.17, y: 0.17, z: 0.02 }).box('metal', 0.08, 0.02, 0.275, C.gold, { x: 0.17, y: 0.2, z: 0.02 }).torus('lacquer', 0.034, 0.01, 0x5a2c1c, { x: 0.17, y: 0.258, z: 0.02, ry: PI / 2, arc: PI, seg: 4, tseg: 3 });
      for (const [y, z, a] of [[0.27, 0.09, 0.4], [0.27, -0.05, -0.3], [0.262, 0.14, 0.9]]) f.box('paint', 0.012, 0.075, 0.06, 0xd7f0b8, { x: 0.17, y, z, rx: a });                    // bills making a break for it
      const tape = [['case', 0.2, -0.08, -0.13], ['tape1', 0.2, -0.12, -0.33], ['tape2', 0.2, -0.32, -0.55], ['tape3', 0.2, -0.54, -0.8]];
      for (const [b, , z0, z1] of tape) if (b !== 'case') { f.on(b).strip('paint', [[0.17, 0.21, z0], [0.17, 0.2, z1]], 0.062, 0xfff6d8, {}); for (let i = 0; i < 2; i++) f.box('paint', 0.034, 0.004, 0.02, i ? 0xd3193c : 0x3a3454, { x: 0.17, y: 0.212, z: z0 + (z1 - z0) * (0.3 + i * 0.42) }); }
      f.on('head').strip('paint', [[0.12, 0.86, -0.08], [0.17, 0.78, -0.19], [0.15, 0.68, -0.22], [0.19, 0.6, -0.3]], 0.05, 0xfff6d8);
      return f;
    },
    pose(r, J, k, en, dt, t) {
      const s = sin(k.ph), A = k.amp;
      walk(r, J, k, t, 0.85, 0.05, 0.04, 0.35, 0.15);
      const talk = sin(t * 7 + k.off) * max(0, sin(t * 1.3 + k.off));
      r.rot(J.armR, -0.75, 0, -0.75); r.rot(J.foreR, -2.0, 0, 0.75); r.turn(J.head, talk * 0.09, -0.1, -0.16);
      r.turn(J.body, 0.12 * A, 0, 0);
      moods(r, J, k, en, dt, t);
      const L = r.p[J.armL * 9 + 3] + r.p[J.foreL * 9 + 3]; r.rot(J.case, -L * 0.9 + s * 0.1 * A, 0, 0);
      const w = t * 5 + k.off, g = 0.25 + 0.75 * min(1, A); r.rot(J.tape1, (0.35 - 0.3 * g) * -1 + sin(w) * 0.2, sin(w * 0.7) * 0.25, 0.5 + sin(w) * 0.3); r.rot(J.tape2, sin(w - 1) * 0.4, sin(w * 0.7 - 1) * 0.35, sin(w - 1) * 0.4); r.rot(J.tape3, sin(w - 2) * 0.55, sin(w * 0.7 - 2) * 0.4, sin(w - 2) * 0.5);
    },
  };
}

// ───────────────────────────── The Hearse ─────────────────────────────
{
  const rig = defineRig([['root', null, 0, 0, 0], ['body', 'root', 0, 0.16, 0], ['axF', 'root', 0, 0.135, 0.38], ['axR', 'root', 0, 0.135, -0.36], ['blooms', 'body', 0, 0.72, -0.2], ['driver', 'body', 0, 0.5, 0.14], ['lid', 'body', 0.1, 0.42, -0.2], ['lamps', 'body', 0, 0.3, 0.6]]);
  G.hearse = {
    rig, big: 1.05, variants: 1, size: 1.7, height: 1.08, stride: 1 / 0.135, vehicle: true,
    make() {
      const f = new Fig(rig), body = 0x4d3b8c, trim = C.gold, dark = 0x261d47;
      f.on('body').box('lacquer', 0.44, 0.09, 1.1, dark, { y: 0.17, z: 0.0 });
      f.box('lacquer', 0.3, 0.19, 0.34, body, { y: 0.31, z: 0.42 }).cyl('lacquer', 0.15, 0.15, 0.34, body, { y: 0.4, z: 0.42, rx: PI / 2, seg: 10, sy: 1, sz: 0.5 });
      f.box('metal', 0.25, 0.22, 0.03, 0xf0f4ff, { y: 0.32, z: 0.6 }); for (let i = -2; i <= 2; i++) f.leaf('paint', [[-0.007, -0.09], [0.007, -0.09], [0.007, 0.09], [-0.007, 0.09]], 0x30285a, { x: i * 0.042, y: 0.32, z: 0.617 });
      f.box('metal', 0.03, 0.03, 0.3, trim, { y: 0.492, z: 0.44 });
      // the glazed part, lit from within for no good reason
      f.box('lacquer', 0.46, 0.13, 0.66, body, { y: 0.27, z: -0.21 }).box('glow', 0.4, 0.23, 0.6, 0x9f7cff, { y: 0.44, z: -0.21, boost: 0.85 });
      for (const x of [-0.215, 0.215]) for (const z of [-0.53, -0.32, -0.1, 0.11]) f.rod('lacquer', [x, 0.32, z], [x, 0.58, z], 0.024, 0.024, body, { seg: 5, open: true });
      for (const s of [1, -1]) for (const z of [-0.425, -0.21, 0.005]) f.leaf('cloth', [[-0.095, 0.0], [0.095, 0], [0.095, -0.05], [0.06, -0.1], [0, -0.055], [-0.06, -0.1], [-0.095, -0.05]], C.blood, { x: s * 0.212, y: 0.575, z, ry: PI / 2 });
      f.box('lacquer', 0.5, 0.045, 0.72, body, { y: 0.6, z: -0.21 }).box('metal', 0.52, 0.018, 0.74, trim, { y: 0.582, z: -0.21 }).box('lacquer', 0.4, 0.045, 0.6, body, { y: 0.64, z: -0.21 }).box('lacquer', 0.42, 0.04, 0.24, body, { y: 0.63, z: 0.2 });
      for (const x of [-0.18, 0.18]) f.rod('lacquer', [x, 0.36, 0.28], [x, 0.63, 0.25], 0.014, 0.014, trim, { seg: 4 });
      for (const x of [-0.215, 0.215]) for (const z of [0.12, -0.54]) f.cone('metal', 0.03, 0.12, trim, { x, y: 0.66, z, seg: 5 }).orb('metal', 0.026, trim, { x, y: 0.72, z, seg: 4, rings: 2 });
      for (const s of [1, -1]) {
        for (const z of [0.38, -0.36]) f.torus('lacquer', 0.165, 0.03, dark, { x: s * 0.255, y: 0.135, z, ry: PI / 2, sz: 1.8, arc: PI, seg: 5, tseg: 3 });
        f.box('lacquer', 0.075, 0.025, 0.42, trim, { x: s * 0.255, y: 0.135, z: 0.01 });
        f.on('lamps').orb('metal', 0.06, trim, { x: s * 0.185, y: 0.36, z: 0.56, seg: 6, rings: 3 }).disc('glow', 0.05, 0xffe2a0, { x: s * 0.185, y: 0.36, z: 0.606, rx: 0, seg: 8, boost: 2.6 }).on('body');
      }
      // wheels
      for (const [b, z] of [['axF', 0.38], ['axR', -0.36]]) { f.on(b); for (const s of [1, -1]) { f.cyl('paint', 0.135, 0.135, 0.06, 0x1d1a30, { x: s * 0.25, y: 0.135, z, rz: PI / 2, seg: 11 }); for (let i = 0; i < 3; i++) f.leaf('paint', [[-0.012, -0.105], [0.012, -0.105], [0.012, 0.105], [-0.012, 0.105]], C.ivory, { x: s * 0.283, y: 0.135, z, rx: i * PI / 3, ry: s * PI / 2 }); f.dome('metal', 0.034, trim, { x: s * 0.283, y: 0.135, z, ry: s * PI / 2, seg: 6, rings: 1, sz: 0.6 }); } }
      // heaped with blooms
      f.on('blooms'); const cols = [C.coral, C.ivory, C.pink, C.gold, C.white, 0xff9fc4, C.lavender], n = 10;
      for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt(i / n), x = cos(a) * q * 0.165, z = -0.2 + sin(a) * q * 0.27, y = 0.76 - q * q * 0.05; f.clod(i % 5 ? 'cloth' : 'cloth', 0.084 + (i % 3) * 0.013, cols[i % 7], { x, y, z, sy: 0.75, seed: i + 2 }); }
      for (let i = 0; i < 6; i++) f.leaf('cloth', [[0, -0.05], [0.05, 0.02], [0, 0.13], [-0.05, 0.02]], 0x58a878, { x: cos(i * 1.05) * 0.2, y: 0.705, z: -0.2 + sin(i * 1.05) * 0.3, rx: -PI / 2 + 0.25, rz: 0, ry: i * 1.05 });
      f.torus('cloth', 0.12, 0.036, C.ivory, { y: 0.8, z: -0.5, rx: -0.35, seg: 8, tseg: 3 });
      // he was driving
      f.on('driver').orb('skin', 0.075, C.bone, { y: 0.5, z: 0.15, seg: 6, rings: 4 }); for (const s of [1, -1]) f.dome('glow', 0.02, 0xff6a3c, { x: s * 0.03, y: 0.508, z: 0.21, seg: 5, rings: 1, boost: 2.6 });
      f.lathe('lacquer', [[0, 0], [0.1, 0], [0.066, 0.012], [0.062, 0.05], [0, 0.05]], dark, { y: 0.545, z: 0.15, seg: 7 }).rod('cloth', [0, 0.3, 0.13], [0, 0.45, 0.14], 0.1, 0.06, dark, { seg: 6 });
      return f;
    },
    pose(r, J, k, en, dt, t) {
      const ph = k.ph, s = sin(ph * 0.9), A = k.amp;
      r.rot(J.axF, ph, 0, 0); r.rot(J.axR, ph, 0, 0);
      r.move(J.body, 0, abs(sin(ph * 0.7)) * 0.018 * A + sin(t * 26) * 0.003, 0); r.rot(J.body, sin(ph * 0.45) * 0.02 * A, 0, s * 0.03 * A);
      r.rot(J.blooms, sin(t * 4 + k.off) * 0.025, 0, -s * 0.06 * A); r.scale(J.blooms, 1, 1 + abs(sin(ph * 0.7)) * 0.07 * A, 1);
      r.rot(J.driver, 0, sin(t * 0.8 + k.off) * 0.5, sin(t * 26) * 0.02 + k.stun * sin(t * 8) * 0.3);
      r.turn(J.root, 0, k.yaw, k.stun * sin(t * 17) * 0.03);
    },
  };
}

// ───────────────────────────── The Chaperone ─────────────────────────────
{
  const rig = biped([['dress', 'root', 0, 0.4, 0], ['hem', 'dress', 0, 0.16, 0], ['parasol', 'foreR', -0.158, 0.29, 0.03], ['canopy', 'parasol', -0.158, 1.03, 0.03], ['lorg', 'foreL', 0.158, 0.29, 0.02], ['plumes', 'head', 0, 0.86, -0.04]]);
  G.dowager = {
    rig, big: 1.08, variants: 1, size: 1.6, height: 1.34,
    make() {
      const f = new Fig(rig), silk = 0x9a5fb8, deep = 0x6a3f92, lace = 0xfff0f4, skin = 0xe0c9d8;
      // a dress with its own weather
      f.on('dress').lathe('cloth', [[0.1, 0.44], [0.17, 0.36], [0.235, 0.24], [0.265, 0.14]], silk, { seg: 12, sz: 1.06 });
      f.on('hem').lathe('cloth', [[0.255, 0.17], [0.31, 0.07], [0.325, 0.01]], deep, { seg: 12, sz: 1.06 });
      f.lathe('cloth', [[0.262, 0.185], [0.305, 0.125], [0.285, 0.12]], lace, { seg: 12, sz: 1.06 }).lathe('cloth', [[0.312, 0.05], [0.345, 0.0]], lace, { seg: 12, sz: 1.06 });
      f.on('dress'); for (let i = 0; i < 5; i++) f.dome('cloth', 0.034, C.gold, { ry: i * 0.42 - 0.84, rings: 1,  x: sin(i * 0.42 - 0.84) * 0.243, y: 0.215 - abs(i - 2) * 0.004, z: cos(i * 0.42 - 0.84) * 0.255, seg: 6 });
      f.orb('cloth', 0.12, deep, { y: 0.34, z: -0.17, sx: 1.2, sy: 0.85, seg: 6, rings: 3 });                                             // bustle
      f.on('body').lathe('cloth', [[0.11, 0.4], [0.105, 0.44], [0.165, 0.51], [0.13, 0.565], [0.05, 0.585], [0.055, 0.63]], silk, { seg: 10, sz: 0.95 });
      f.lathe('cloth', [[0.17, 0.525], [0.1, 0.575], [0.06, 0.6]], lace, { seg: 10, sz: 0.95 }).orb('glow', 0.024, C.lavender, { y: 0.57, z: 0.108, seg: 6, rings: 3, boost: 1.7 });
      for (const s of [1, -1]) { f.on(s > 0 ? 'armL' : 'armR').orb('cloth', 0.075, silk, { x: s * 0.155, y: 0.505, seg: 6, rings: 3 }); }
      arms(f, silk, C.white, { r: 0.034, cuff: lace, hand: 0.038 });
      head(f, skin, { r: 0.145, eye: 0xd98aff, boost: 2.1, er: 0.03, brow: 0xcfc6da, browTilt: 0.5, mouth: 0x8a3050, mouthW: 0.3, mouthH: 0.12, ears: false, seg: 9 });
      f.on('head').orb('cloth', 0.17, 0xe4def0, { y: 0.77, z: -0.03, sy: 0.85, seg: 9, rings: 5, rx: -0.5, arc: 2 });                 // pompadour
      f.lathe('cloth', [[0, 0.865], [0.22, 0.85], [0.225, 0.87], [0.12, 0.885], [0.11, 0.94], [0, 0.95]], deep, { seg: 11, rx: -0.08 }).lathe('cloth', [[0.124, 0.886], [0.119, 0.912]], C.gold, { seg: 11, rx: -0.08 });
      f.on('plumes'); for (const [a, l, c] of [[0.5, 0.26, lace], [-0.2, 0.3, C.pink], [1.1, 0.2, C.lavender]]) f.leaf('cloth', [[0, 0], [0.055, 0.35 * l], [0.065, 0.7 * l], [0.01, l], [-0.05, l * 0.85], [-0.035, 0.5 * l]], c, { x: 0.05, y: 0.9, z: -0.06, rz: -a, ry: 0.5, rx: -0.35 });
      f.on('lorg').rod('metal', [0.158, 0.27, 0.03], [0.158, 0.4, 0.03], 0.008, 0.008, C.gold, { seg: 4 }); for (const s of [1, -1]) f.torus('metal', 0.03, 0.007, C.gold, { x: 0.158 + s * 0.034, y: 0.43, z: 0.03, seg: 5, tseg: 3 }).disc('glow', 0.026, 0xe9d2ff, { x: 0.158 + s * 0.034, y: 0.43, z: 0.032, rx: 0, seg: 7, boost: 1.2 });
      f.on('parasol').rod('lacquer', [-0.158, 0.2, 0.03], [-0.158, 1.1, 0.03], 0.011, 0.011, C.gold, { seg: 5 });
      f.on('canopy'); const n = 8;
      for (let i = 0; i < n; i++) f.shell('cloth', [[0.33, 0.935], [0.26, 1.0], [0.14, 1.05], [0, 1.07]], i % 2 ? lace : 0xc07adf, { x: -0.158, z: 0.03, at: i * TAU / n, len: TAU / n, seg: 1 });
      f.lathe('glow', [[0.33, 0.92], [0.345, 0.945]], 0xd9a6ff, { x: -0.158, z: 0.03, seg: 16, boost: 1.9 }).orb('glow', 0.026, 0xf1d8ff, { x: -0.158, y: 1.115, z: 0.03, seg: 5, rings: 3, boost: 2 });
      return f;
    },
    pose(r, J, k, en, dt, t) {                          // she does not walk; she is conveyed
      const A = k.amp, s = sin(k.ph * 0.6), glide = sin(t * 1.5 + k.off);
      walk(r, J, k, t, 0.01, 0.02, 0.02, 0.05, 0.2);
      r.rot(J.dress, 0.05 * A, s * 0.1 * A, s * 0.045 * A); r.rot(J.hem, 0.06 * A + glide * 0.015, s * 0.12 * A, -s * 0.05 * A);
      r.turn(J.head, 0.02, glide * 0.2, 0);
      r.rot(J.armL, -1.05, 0, -0.25 + glide * 0.05); r.rot(J.foreL, -1.35, 0, -0.35);
      r.rot(J.armR, -0.5, 0, -0.35); r.rot(J.foreR, -1.0, 0, 0);
      moods(r, J, k, en, dt, t);
      const w = k.weep, R = r.p[J.armR * 9 + 3] + r.p[J.foreR * 9 + 3], Z = r.p[J.armR * 9 + 5] + r.p[J.foreR * 9 + 5];
      r.rot(J.parasol, -R - 0.32 + w * 0.5 + sin(t * 1.2 + k.off) * 0.05, 0, -Z - 0.1 + s * 0.05); r.rot(J.canopy, 0, t * 0.7 + k.dance * t * 3, 0);
      const e = 1 + sin(t * 2.4 + k.off) * 0.03 + k.cast * 0.15; r.scale(J.canopy, e, 1, e);
      r.rot(J.lorg, 0.9 + max(0, sin(t * 0.6)) * 0.2, 0, 0); r.rot(J.plumes, -0.12 * A + sin(t * 2 + k.off) * 0.06, 0, s * 0.12);
      r.scale(J.legL, 0.01, 0.01, 0.01); r.scale(J.legR, 0.01, 0.01, 0.01);
    },
  };
}

export default G;
