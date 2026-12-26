// The five set pieces. One draw call each, a few thousand triangles, and no manners.
import { C } from '../../kit.js';
import { Fig, defineRig, scaleRig, seeded, TAU } from './rig.js';
import { biped, walk, lerp, clamp, ease } from './poses.js';
import { arms, head, hat, star, coffinShape } from './parts.js';

const { sin, cos, abs, max, min, PI } = Math;
const B = {};

/** Bosses cannot be charmed or taught to dance for long, but they do notice being hit. */
function reel(r, J, k, t) {
  if (k.stun > 0.01) { r.turn(J.root, sin(t * 7) * 0.04 * k.stun, 0, cos(t * 7) * 0.09 * k.stun); }
  if (k.dance > 0.01) r.turn(J.root, 0, sin(t * 6) * 0.25 * k.dance, sin(t * 12) * 0.05 * k.dance);
  if (k.weep > 0.01 && J.head !== undefined) r.turn(J.head, 0.35 * k.weep, 0, sin(t * 13) * 0.04 * k.weep);
  if (k.yaw > 0.01) r.turn(J.root, 0, k.yaw, 0);
}

// ───────────────────────────── Klipspringer ─────────────────────────────
{
  const rig = defineRig([
    ['root', null, 0, 0, 0], ['piano', 'root', 0, 0.75, 0], ['lid', 'piano', -0.58, 0.93, 0], ['keysA', 'piano', 0, 0.8, 0.5], ['keysB', 'piano', 0, 0.8, 0.5], ['maw', 'piano', 0, 0.66, 0.46],
    ['legA', 'piano', 0.42, 0.66, 0.3], ['legB', 'piano', -0.42, 0.66, 0.3], ['legC', 'piano', 0, 0.66, -0.62], ['shoes', 'piano', 0.1, 0.8, -0.86],
    ['body', 'piano', 0, 0.9, -0.02], ['head', 'body', 0, 1.36, 0.12], ['armL', 'body', 0.17, 1.27, 0.06], ['foreL', 'armL', 0.3, 1.08, 0.2], ['armR', 'body', -0.17, 1.27, 0.06], ['foreR', 'armR', -0.3, 1.08, 0.2],
    ['wisp', 'piano', 0, 0.62, 0], ['wisp2', 'wisp', 0, 0.38, -0.08], ['notesA', 'root', 0, 1.2, 0], ['notesB', 'root', 0, 1.2, 0], ['flames', 'piano', 0, 1.2, 0.4],
  ]);
  // Grand piano in plan: x right, y toward the tail (that is, -z). Bass side straight, treble side waisted.
  const plan = (g = 0) => { const p = [[-0.58 - g, -0.36 - g], [0.58 + g, -0.36 - g], [0.58 + g, 0.12]]; for (let i = 1; i <= 7; i++) { const u = i / 7; p.push([lerp(0.58, 0.02, u * u * (3 - 2 * u)) + g, lerp(0.12, 0.62, u)]); } for (let i = 1; i <= 5; i++) { const a = i / 5 * PI; p.push([-0.28 + cos(a) * (0.3 + g), 0.62 + sin(a) * (0.27 + g)]); } return p; };
  B.klipspringer = {
    rig, big: 1.15, size: 2.4, height: 2.05, stride: 3, bake: { shadeTo: 0.8, shade: 0.75 },
    make() {
      const f = new Fig(rig), ebony = 0x3a2468, trim = C.gold, skin = 0xcfe0ea, py = 0x8fb4e8, stripe = 0xf6f0ff;
      f.on('piano').extrude('lacquer', plan(), 0.24, ebony, { y: 0.79, rx: -PI / 2 }).extrude('metal', plan(0.018), 0.025, trim, { y: 0.9, rx: -PI / 2 }).extrude('metal', plan(0.018), 0.025, trim, { y: 0.68, rx: -PI / 2 });
      f.extrude('metal', plan(-0.05), 0.01, 0xd98f3c, { y: 0.912, rx: -PI / 2 });                                   // soundboard
      for (let i = 0; i < 11; i++) f.box('metal', 0.007, 0.007, 0.92 - i * 0.052, 0xfff0c0, { x: -0.47 + i * 0.085, y: 0.924, z: -0.1 + i * 0.026 + 0.02 });
      // keyboard, cheek blocks, fall board
      f.box('lacquer', 1.2, 0.07, 0.24, ebony, { y: 0.735, z: 0.46 }).box('metal', 1.22, 0.018, 0.25, trim, { y: 0.703, z: 0.46 }); for (const s of [1, -1]) f.box('lacquer', 0.08, 0.13, 0.24, ebony, { x: s * 0.56, y: 0.8, z: 0.46 }).orb('metal', 0.035, trim, { x: s * 0.56, y: 0.885, z: 0.52, seg: 8, rings: 5 });
      f.extrude('lacquer', [[-0.36, 0], [0.36, 0], [0.33, 0.17], [0.2, 0.17], [0.16, 0.22], [-0.16, 0.22], [-0.2, 0.17], [-0.33, 0.17]], 0.02, ebony, { y: 0.92, z: 0.3, rx: -0.25 });
      f.leaf('paint', [[-0.15, 0], [0, 0.015], [0.15, 0], [0.15, 0.17], [0, 0.185], [-0.15, 0.17]], C.ivory, { y: 0.95, z: 0.318, rx: -0.25 });
      for (let i = 0; i < 4; i++) for (const s of [1, -1]) f.box('paint', 0.1, 0.006, 0.004, 0x4a3a6a, { x: s * 0.075, y: 0.99 + i * 0.032, z: 0.31 - i * 0.0075, rx: -0.25 });
      for (let i = 0; i < 14; i++) { const x = -0.487 + i * 0.075; f.on(i % 2 ? 'keysA' : 'keysB').box('lacquer', 0.069, 0.035, 0.2, 0xfffbef, { x, y: 0.79, z: 0.475 }); if ([0, 1, 3, 4, 5].includes(i % 7)) f.box('lacquer', 0.036, 0.035, 0.11, 0x2a1c48, { x: x + 0.037, y: 0.82, z: 0.435 }); }
      // the thing under the keyboard that keeps time
      f.on('piano').box('glow', 0.96, 0.03, 0.02, 0xff5a7a, { y: 0.67, z: 0.555, boost: 1.1 });
      f.on('maw'); for (let i = 0; i < 13; i++) f.cone('paint', 0.034, i % 2 ? 0.1 : 0.15, 0xfff6e0, { x: -0.45 + i * 0.075, y: 0.645 - (i % 2 ? 0 : 0.02), z: 0.55, rx: PI, seg: 5 });
      // legs with opinions
      for (const [n, x, z] of [['legA', 0.42, 0.3], ['legB', -0.42, 0.3], ['legC', -0.1, -0.62]]) f.on(n).lathe('lacquer', [[0.03, 0.2], [0.05, 0.27], [0.032, 0.32], [0.06, 0.42], [0.085, 0.56], [0.05, 0.62], [0.09, 0.68]], ebony, { x, z, seg: 9 }).torus('metal', 0.06, 0.016, trim, { x, y: 0.59, z, rx: PI / 2, seg: 9, tseg: 4 }).orb('metal', 0.052, trim, { x, y: 0.17, z, seg: 8, rings: 5 }).cone('metal', 0.02, 0.07, trim, { x: x + 0.03, y: 0.16, z: z + 0.045, rx: 2.2, seg: 4 }).cone('metal', 0.02, 0.07, trim, { x: x - 0.03, y: 0.16, z: z + 0.045, rx: 2.2, seg: 4 });
      // lid: a great black wing, scarlet beneath
      const lid = plan(0.02).map(p => [p[0] + 0.58, p[1]]);
      f.on('lid').extrude('lacquer', lid, 0.024, ebony, { x: -0.58, y: 0.945, rx: -PI / 2 }).extrude('cloth', plan(-0.03).map(p => [p[0] + 0.58, p[1]]), 0.006, 0xd02a55, { x: -0.58, y: 0.93, rx: -PI / 2 });
      for (let i = 0; i < 5; i++) f.box('metal', 0.95 - abs(i - 0.7) * 0.18, 0.008, 0.012, trim, { x: -0.58 + 0.03 + (0.95 - abs(i - 0.7) * 0.18) / 2, y: 0.961, z: 0.22 - i * 0.2, ry: (i - 1) * 0.1 });
      // the boarder: striped pyjamas, shell-rimmed glasses, tennis shoes
      f.on('body').lathe('cloth', [[0.23, 0.9], [0.19, 0.98], [0.17, 1.1], [0.2, 1.22], [0.13, 1.31], [0.055, 1.34], [0, 1.35]], py, { seg: 14, sz: 0.8 });
      for (let i = 0; i < 9; i++) { const a = -1.6 + i * 0.4; f.pipe('cloth', [[sin(a) * 0.215, 0.92, cos(a) * 0.17], [sin(a) * 0.176, 1.1, cos(a) * 0.14], [sin(a) * 0.2, 1.215, cos(a) * 0.163], [sin(a) * 0.137, 1.305, cos(a) * 0.11]], 0.008, stripe, { seg: 5, rseg: 3 }); }
      for (const s of [1, -1]) f.leaf('cloth', [[0, 0.09], [0.08, 0.06], [0.03, -0.09]], stripe, { x: s * 0.008, y: 1.26, z: 0.155, ry: s > 0 ? 0.4 : PI - 0.4, rx: -0.25 });
      for (const [s, a, b] of [[1, 'armL', 'foreL'], [-1, 'armR', 'foreR']]) {
        f.on(a).rod('cloth', [s * 0.16, 1.28, 0.04], [s * 0.3, 1.08, 0.2], 0.065, 0.052, py, { seg: 8 }).orb('cloth', 0.058, py, { x: s * 0.3, y: 1.08, z: 0.2, seg: 7, rings: 4 });
        f.on(b).rod('cloth', [s * 0.3, 1.08, 0.2], [s * 0.27, 0.95, 0.42], 0.05, 0.062, py, { seg: 8 }).torus('cloth', 0.06, 0.012, stripe, { x: s * 0.27, y: 0.95, z: 0.42, rx: 1.05, seg: 8, tseg: 4 }).orb('skin', 0.045, skin, { x: s * 0.268, y: 0.93, z: 0.455, seg: 7, rings: 5 });
        for (let i = -1.5; i < 2; i++) f.rod('skin', [s * 0.268 + i * 0.022, 0.925, 0.48], [s * 0.268 + i * 0.042, 0.935, 0.54], 0.012, 0.01, skin, { seg: 4 }).rod('skin', [s * 0.268 + i * 0.042, 0.935, 0.54], [s * 0.268 + i * 0.046, 0.86, 0.565], 0.01, 0.005, skin, { seg: 4 });
      }
      head(f, skin, { r: 0.18, y: 1.5, z: 0.14, eye: 0x9fe8ff, boost: 2.3, er: 0.042, socket: 0x3a4a80, seg: 14, nose: 0xe6b8c4, mouth: 0x4a2a58, mouthW: 0.5, mouthH: 0.32, brow: 0xe8c878, browTilt: -0.4 });
      f.on('head'); for (const s of [1, -1]) f.torus('lacquer', 0.07, 0.014, 0x8a4a22, { x: s * 0.08, y: 1.518, z: 0.315, seg: 14, tseg: 5 }).rod('lacquer', [s * 0.145, 1.52, 0.3], [s * 0.178, 1.51, 0.12], 0.008, 0.008, 0x8a4a22, { seg: 4 });
      f.rod('lacquer', [-0.02, 1.525, 0.325], [0.02, 1.525, 0.325], 0.009, 0.009, 0x8a4a22, { seg: 4 });
      for (let i = 0; i < 7; i++) f.pipe('cloth', [[-0.09 + i * 0.03, 1.665, 0.12], [-0.1 + i * 0.036, 1.735 + (i % 3) * 0.02, 0.1], [-0.14 + i * 0.05, 1.755 + (i % 2) * 0.03, 0.02 - i * 0.008]], 0.013, 0xe8c878, { seg: 4, rseg: 4 });                 // scanty blond hair
      f.on('shoes'); for (const s of [1, -1]) f.rod('cloth', [0.1 + s * 0.09, 0.82, -0.72], [0.1 + s * 0.1, 0.8, -1.0], 0.05, 0.045, py, { seg: 7 }).orb('cloth', 0.06, 0xffffff, { x: 0.1 + s * 0.1, y: 0.82, z: -1.06, sy: 1.6, sx: 0.85, seg: 8, rings: 5 }).box('paint', 0.105, 0.2, 0.024, 0xe86a50, { x: 0.1 + s * 0.1, y: 0.82, z: -1.115 });
      // candelabra
      f.on('piano'); for (const s of [1, -1]) { f.pipe('metal', [[s * 0.47, 0.92, 0.36], [s * 0.47, 1.06, 0.36]], 0.012, trim, { seg: 2, rseg: 5 }).cyl('metal', 0.05, 0.06, 0.018, trim, { x: s * 0.47, y: 0.925, z: 0.36, seg: 9 }); for (let i = -1; i < 2; i++) f.pipe('metal', [[s * 0.47, 1.0, 0.36], [s * 0.47 + i * 0.05, 1.0, 0.36], [s * 0.47 + i * 0.07, 1.06, 0.36]], 0.009, trim, { seg: 4, rseg: 4 }).cyl('paint', 0.017, 0.017, 0.08, C.ivory, { x: s * 0.47 + i * 0.07, y: 1.1 + (i ? 0 : 0.03), z: 0.36, seg: 6 }); }
      f.on('flames'); for (const s of [1, -1]) for (let i = -1; i < 2; i++) f.cone('glow', 0.019, 0.07, 0x8fd8ff, { x: s * 0.47 + i * 0.07, y: 1.175 + (i ? 0 : 0.03), z: 0.36, seg: 5, boost: 2.6 });
      // what holds it up
      f.on('wisp'); for (let i = 0; i < 5; i++) f.cone('glow', 0.17 - i * 0.012, 0.34, 0x6a7cff, { x: cos(i * 1.257) * 0.24, y: 0.5, z: sin(i * 1.257) * 0.3 - 0.05, rx: PI, seg: 7, boost: 0.55 });
      f.on('wisp2').cone('glow', 0.17, 0.38, 0x9fb4ff, { y: 0.24, z: -0.08, rx: PI, seg: 8, boost: 0.7 });
      // eighth notes at large
      const nc = [C.gold, 0xff8fa8, 0x9fe8ff, 0xd0a8ff]; for (let i = 0; i < 6; i++) { const a = i * TAU / 6, x = cos(a) * 0.95, z = sin(a) * 0.95, y = 1.15 + (i % 3) * 0.2; f.on(i % 2 ? 'notesA' : 'notesB').orb('glow', 0.045, nc[i % 4], { x, y, z, sx: 1.25, sy: 0.85, rz: 0.4, seg: 7, rings: 4, boost: 1.4 }).box('glow', 0.014, 0.17, 0.014, nc[i % 4], { x: x + 0.045, y: y + 0.09, z, boost: 1.4 }).leaf('glow', [[0, 0], [0.07, -0.045], [0.055, -0.1], [0.05, -0.06], [0, -0.045]], nc[i % 4], { x: x + 0.045, y: y + 0.175, z, boost: 1.4 }); }
      return f;
    },
    pose(r, J, k, en, dt, t) {
      const song = k.cast, tempo = t * (song > 0 ? 17 : 8.5), a = sin(tempo), b = sin(tempo + PI), bob = sin(t * 1.7);
      r.move(J.root, 0, bob * 0.07 + song * 0.1, 0); r.rot(J.piano, sin(t * 1.3) * 0.05 + 0.04 * k.amp, sin(t * 0.9) * 0.09, sin(t * 1.1) * 0.07);
      r.move(J.keysA, 0, min(0, a) * 0.024, 0); r.move(J.keysB, 0, min(0, b) * 0.024, 0); r.rot(J.maw, 0.1 + abs(a) * (0.12 + song * 0.4), 0, 0);
      r.rot(J.lid, 0, 0, 0.95 + sin(t * 1.7 + 0.6) * 0.09 + song * (0.25 + sin(t * 14) * 0.12));
      r.rot(J.legA, sin(t * 3) * 0.28, 0, 0.12); r.rot(J.legB, sin(t * 3 + 2) * 0.28, 0, -0.12); r.rot(J.legC, sin(t * 3 + 4) * 0.28, 0, 0); r.rot(J.shoes, sin(t * 4) * 0.22, 0, 0);
      r.rot(J.body, 0.12 + a * 0.05 - song * 0.2, sin(tempo * 0.25) * 0.24, sin(tempo * 0.5) * 0.08); r.rot(J.head, 0.02 - song * 0.45 + sin(tempo * 0.5) * 0.1, sin(t * 1.1) * 0.3, sin(tempo * 0.25) * 0.16);
      r.rot(J.armL, -0.05 + min(0, a) * 0.05 - max(0, a) * 0.32 - song * 0.25, sin(tempo * 0.25) * 0.25, 0); r.rot(J.armR, -0.05 + min(0, b) * 0.05 - max(0, b) * 0.32 - song * 0.25, sin(tempo * 0.25 + 1) * 0.25, 0);
      r.rot(J.foreL, max(0, a) * 0.2, 0, 0); r.rot(J.foreR, max(0, b) * 0.2, 0, 0);
      r.rot(J.wisp, 0, t * 1.2, 0); r.rot(J.wisp2, 0.3 * k.amp + sin(t * 2) * 0.2, 0, cos(t * 1.7) * 0.2); r.scale(J.wisp, 1, 1 + sin(t * 6) * 0.1, 1);
      r.rot(J.notesA, 0, t * (0.7 + song * 2), 0); r.rot(J.notesB, 0, -t * (0.5 + song * 2), 0); r.move(J.notesA, 0, sin(t * 2) * 0.1, 0); r.move(J.notesB, 0, cos(t * 2.2) * 0.1, 0);
      const e = 1 + song * 0.5; r.scale(J.notesA, e, e, e); r.scale(J.notesB, e, e, e); r.scale(J.flames, 1, 1 + sin(t * 19) * 0.06 + song * 0.1, 1);
      reel(r, J, k, t);
    },
  };
}

// ───────────────────────────── The Foul Dust ─────────────────────────────
{
  const H = [0.14, 0.44, 0.78, 1.14, 1.48, 1.78], RAD = [0.74, 0.58, 0.48, 0.56, 0.62, 0.42];
  const rig = defineRig([
    ['root', null, 0, 0, 0], ['r0', 'root', 0, H[0], 0], ['r1', 'root', 0, H[1], 0], ['r2', 'root', 0, H[2], 0], ['r3', 'root', 0, H[3], 0], ['r4', 'root', 0, H[4], 0], ['r5', 'root', 0, H[5], 0], ['core', 'root', 0, 0.9, 0],
    ['head', 'core', 0, 1.86, 0.12], ['jaw', 'head', 0, 1.98, 0.3], ['armL', 'core', 0.6, 1.58, 0.05], ['foreL', 'armL', 0.95, 1.18, 0.16], ['armR', 'core', -0.6, 1.58, 0.05], ['foreR', 'armR', -0.95, 1.18, 0.16], ['orbitA', 'root', 0, 1.0, 0], ['orbitB', 'root', 0, 1.6, 0], ['motes', 'root', 0, 1.2, 0],
  ]);
  B.fouldust = {
    rig, size: 2.9, height: 2.75, stride: 4, bake: { shadeTo: 0.9, shade: 0.62 },
    make() {
      const f = new Fig(rig), pale = 0x8b8083, mid = 0x685e68, dark = 0x40394e, ember = 0xff7a2c, rnd = seeded(41);
      f.on('core').lathe('cloth', [[0.62, 0.0], [0.52, 0.35], [0.38, 0.8], [0.47, 1.2], [0.5, 1.5], [0.26, 1.84], [0, 1.9]], dark, { seg: 12, top: mid });
      const tone = [dark, 0x4e4659, 0x5b5261, mid, 0x7a6f75, pale], count = [8, 7, 6, 7, 7, 5];
      for (let i = 0; i < 6; i++) {
        f.on('r' + i);
        for (let j = 0; j < count[i]; j++) { const a = (j + rnd() * 0.5) * TAU / count[i], q = RAD[i] * (0.86 + rnd() * 0.26), s = (0.17 + rnd() * 0.08) * (i === 0 ? 1.15 : i === 5 ? 0.8 : 1); f.clod('cloth', s, tone[i], { x: cos(a) * q, y: H[i] + (rnd() - 0.5) * 0.16, z: sin(a) * q, sy: 0.72, seed: i * 20 + j + 1, detail: 1, top: tone[min(5, i + 1)] }); }
        f.torus('glow', RAD[i] * 0.86, 0.045, i % 2 ? 0xff3a10 : 0xff5a18, { y: H[i] + 0.15, rx: PI / 2, seg: 15, tseg: 3, boost: 1.1 });          // still burning, further in
        for (let j = 0; j < 2; j++) { const a = rnd() * TAU, q = RAD[i] * 1.06; f.clod('glow', 0.03 + rnd() * 0.025, 0xffa040, { x: cos(a) * q, y: H[i] + 0.1, z: sin(a) * q, seed: j + 1, boost: 2 }); }
      }
      // carried along: everything anybody ever left at a party
      const spec = (x, y, z, ry, s = 1) => { for (const q of [1, -1]) f.torus('metal', 0.06 * s, 0.012 * s, C.gold, { x: x + cos(ry) * q * 0.07 * s, y, z: z - sin(ry) * q * 0.07 * s, ry, seg: 10, tseg: 3 }); };
      f.on('r1'); hat(f, 'boater', 0xf6e3ac, C.blood, { x: 0.62, y: 0.52, z: 0.12, rz: -0.8, s: 1.05, seg: 9 }); spec(-0.3, 0.52, 0.55, -0.5, 1.2);
      f.on('r2'); hat(f, 'bowler', 0x4a4f86, C.coral, { x: -0.52, y: 0.8, z: 0.16, rz: 0.9, seg: 9 }); f.extrude('lacquer', [[0, 0], [0.12, 0], [0.15, 0.05], [0.06, 0.09], [0.02, 0.2], [-0.03, 0.2]], 0.06, C.blood, { x: 0.38, y: 0.72, z: 0.38, ry: 0.6 });
      f.on('r3'); hat(f, 'fedora', 0xc98f5a, 0x4a2c30, { x: 0.15, y: 1.2, z: 0.6, rx: 1.0, seg: 9 }); f.cyl('metal', 0.1, 0.1, 0.04, C.gold, { x: -0.5, y: 1.15, z: 0.36, rx: PI / 2, rz: 0.4, ry: -0.9, seg: 14 }).cyl('paint', 0.083, 0.083, 0.044, C.ivory, { x: -0.503, y: 1.15, z: 0.364, rx: PI / 2, rz: 0.4, ry: -0.9, seg: 14 });
      f.on('r4'); hat(f, 'top', 0x5a3f8c, C.gold, { x: 0.6, y: 1.62, z: -0.18, rz: -0.65, seg: 9 }); hat(f, 'boater', 0xf6e3ac, 0x4a6ab0, { x: -0.52, y: 1.6, z: -0.3, rz: 0.7, rx: -0.4, seg: 9 });
      f.on('orbitA'); hat(f, 'boater', 0xf6e3ac, C.coral, { x: 1.0, y: 0.8, z: 0, rz: 0.5, seg: 9 }); hat(f, 'bowler', 0x5a4a6a, C.gold, { x: -0.7, y: 1.05, z: 0.74, rz: -0.6, seg: 9 }); spec(-0.2, 1.0, -1.02, 0.3, 1.6); f.box('paint', 0.16, 0.003, 0.1, C.ivory, { x: 0.65, y: 1.3, z: 0.75, rx: 0.6 }).box('paint', 0.14, 0.003, 0.1, C.ivory, { x: -0.95, y: 0.6, z: -0.3, rz: 0.7 });
      f.on('orbitB'); hat(f, 'fedora', 0x8a6a78, C.ivory, { x: -0.98, y: 1.72, z: 0.1, rz: -0.4, seg: 9 }); f.leaf('cloth', [[0, 0], [0.06, 0.12], [0.05, 0.28], [-0.05, 0.3], [-0.04, 0.12]], C.coral, { x: 0.92, y: 1.85, z: 0.35, rz: 1.1 }); spec(0.45, 2.15, -0.8, 0.8, 1.4);
      f.on('motes'); for (let i = 0; i < 16; i++) { const a = rnd() * TAU, q = 0.75 + rnd() * 0.45; f.clod('cloth', 0.03 + rnd() * 0.04, i % 3 ? pale : mid, { x: cos(a) * q, y: 0.2 + rnd() * 2.1, z: sin(a) * q, seed: i + 90 }); }
      // the wind that brought him: long pale strokes, going round
      for (let i = 0; i < 9; i++) { const y = 0.15 + i * 0.23, q = 0.95 - 0.2 * sin(i / 8 * PI) + (i % 3) * 0.08, a0 = i * 2.4, P = []; f.on(i % 2 ? 'orbitB' : 'motes'); for (let j = 0; j <= 9; j++) { const a = a0 + j * 0.17; P.push([cos(a) * q, y + sin(j * 0.5) * 0.05 + j * 0.012, sin(a) * q]); }
        const U = P.map((p, j) => [p[0], p[1] + sin(j / 9 * PI) * 0.03, p[2]]), D = P.map((p, j) => [p[0], p[1] - sin(j / 9 * PI) * 0.03, p[2]]); f.ribbon('cloth', U, D, 0xd8cbc4); }
      // arms like slag heaps
      for (const [s, a, b] of [[1, 'armL', 'foreL'], [-1, 'armR', 'foreR']]) {
        f.on(a).clod('cloth', 0.25, pale, { x: s * 0.62, y: 1.6, z: 0.04, detail: 1, seed: 60 + s }).clod('cloth', 0.19, mid, { x: s * 0.8, y: 1.38, z: 0.1, detail: 1, seed: 63 + s });
        f.on(b).clod('cloth', 0.17, mid, { x: s * 0.95, y: 1.14, z: 0.18, detail: 1, seed: 66 + s }).clod('cloth', 0.22, pale, { x: s * 0.99, y: 0.86, z: 0.26, detail: 1, seed: 69 + s }).orb('glow', 0.05, ember, { x: s * 0.96, y: 1.02, z: 0.33, seg: 6, rings: 3, boost: 1.8 });
        for (let i = -1; i < 2; i++) f.clod('cloth', 0.085, dark, { x: s * 0.99 + i * 0.11, y: 0.68, z: 0.34, sy: 1.7, seed: 72 + i + s });
      }
      // a face, borrowed
      f.on('head').clod('cloth', 0.34, pale, { y: 2.02, z: 0.14, detail: 2, seed: 77, top: 0xa89c9b }).clod('cloth', 0.16, mid, { x: 0.26, y: 1.88, z: 0.08, detail: 1, seed: 78 }).clod('cloth', 0.17, mid, { x: -0.25, y: 1.9, z: 0.05, detail: 1, seed: 79 });
      for (const s of [1, -1]) f.dome('paint', 0.11, 0x2c2430, { x: s * 0.145, y: 2.07, z: 0.4, seg: 12, rings: 2, sz: 0.4 }).dome('glow', 0.075, 0xffa23c, { x: s * 0.145, y: 2.07, z: 0.44, seg: 10, rings: 2, boost: 2.4, sz: 0.5 }).torus('metal', 0.128, 0.024, C.gold, { x: s * 0.145, y: 2.07, z: 0.46, seg: 16, tseg: 5 }).rod('metal', [s * 0.27, 2.08, 0.46], [s * 0.34, 2.06, 0.1], 0.014, 0.014, C.gold, { seg: 5 });
      f.pipe('metal', [[-0.03, 2.08, 0.47], [0, 2.1, 0.49], [0.03, 2.08, 0.47]], 0.014, C.gold, { seg: 4, rseg: 5 });
      f.dome('paint', 0.13, 0x241a22, { y: 1.87, z: 0.4, sz: 0.35, sy: 0.6, seg: 10, rings: 1 }).dome('glow', 0.085, ember, { y: 1.86, z: 0.415, sz: 0.35, sy: 0.5, seg: 8, rings: 1, boost: 1.5 });
      f.on('jaw').clod('cloth', 0.17, mid, { y: 1.75, z: 0.3, sx: 1.25, sy: 0.55, detail: 1, seed: 81 });
      f.on('head'); hat(f, 'top', 0x463a72, C.blood, { x: 0.05, y: 2.27, z: 0.08, rz: -0.16, s: 1.55, seg: 14, ch: 'lacquer' });
      return f;
    },
    pose(r, J, k, en, dt, t) {
      const hpK = en ? clamp(en.hp / (en.max || 1)) : 1; k.bulk = k.bulk === undefined ? hpK : ease(k.bulk, hpK, 3, dt);
      const thin = lerp(0.74, 1, k.bulk), sw = sin(t * 1.1);
      r.scale(J.root, thin, lerp(0.84, 1, k.bulk), thin); r.move(J.root, sin(t * 0.8) * 0.06, 0, 0);
      const hurry = 1 + (1 - k.bulk) * 1.6;
      k.whirl = (k.whirl || 0) + dt * hurry; const w = en ? k.whirl : t;
      for (let i = 0; i < 6; i++) { const b = J.r0 + i, o = i * 0.65; r.rot(b, sin(t * 1.3 - o) * 0.06, w * (i % 2 ? -1 : 1) * (1.9 - i * 0.24), cos(t * 1.1 - o) * 0.06); r.move(b, sin(t * 1.2 - o) * 0.06 * i * 0.5, sin(t * 2 + o * 2) * 0.03, cos(t * 1.0 - o) * 0.03 * i * 0.5); const p = 1 + sin(t * 2.3 - o) * 0.05; r.scale(b, p, 1, p); }
      r.rot(J.core, 0.05, 0, sw * 0.05); r.move(J.core, sin(t * 1.2 - 2.4) * 0.09, 0, 0);
      r.rot(J.head, 0.1 + sin(t * 1.4) * 0.06 - k.cast * 0.3, sin(t * 0.7) * 0.35, sw * 0.08); r.rot(J.jaw, 0.15 + max(0, sin(t * 2.6)) * 0.25 + k.flash * 0.6, 0, 0);
      const s = sin(k.ph), A = k.amp; r.rot(J.armL, -0.25 - s * 0.45 * A + sin(t * 1.2) * 0.1, 0, 0.12 + sw * 0.1); r.rot(J.armR, -0.25 + s * 0.45 * A + cos(t * 1.2) * 0.1, 0, -0.12 + sw * 0.1); r.rot(J.foreL, -0.45 + sin(t * 1.6) * 0.15, 0, -0.1); r.rot(J.foreR, -0.45 + cos(t * 1.6) * 0.15, 0, 0.1);
      r.rot(J.orbitA, 0.1, w * 1.25, 0.06); r.rot(J.orbitB, -0.08, -w * 0.95, 0.1); r.rot(J.motes, 0, w * 0.75, 0); r.move(J.motes, 0, sin(t * 1.5) * 0.1, 0);
      reel(r, J, k, t);
    },
  };
}

// ───────────────────────────── Meyer Wolfsheim ─────────────────────────────
{
  const S = 2.25;
  const base = biped([['jaw', 'head', 0, 0.665, 0.17], ['tail', 'body', 0, 0.34, -0.13], ['coat', 'body', 0, 0.36, 0], ['earL', 'head', 0.075, 0.86, 0.08], ['earR', 'head', -0.075, 0.86, 0.08]],
    { body: [0, 0.27, 0], head: [0, 0.62, 0.1], armL: [0.22, 0.575, 0.05], foreL: [0.275, 0.37, 0.08], armR: [-0.22, 0.575, 0.05], foreR: [-0.275, 0.37, 0.08], legL: [0.09, 0.28, 0], legR: [-0.09, 0.28, 0], shinL: [0.09, 0.15, 0], shinR: [-0.09, 0.15, 0] });
  const rig = scaleRig(base, S);
  B.wolfsheim = {
    rig, size: 2.7, height: 2.3, stride: 3.6, bake: { scale: S, shadeTo: 0.4 },
    make() {
      const f = new Fig(base), fur = 0x8c7a8a, light = 0xc9b8bd, dark = 0x5d4e66, suit = 0x7a2d52, line = 0xe09ab4, vest = 0xe9b44c;
      for (const [s, L, H] of [[1, 'legL', 'shinL'], [-1, 'legR', 'shinR']]) {
        const x = s * 0.09; f.on(L).rod('cloth', [x, 0.32, 0], [x, 0.14, 0], 0.085, 0.066, suit, { seg: 10 }); f.on(H).rod('cloth', [x, 0.16, 0], [x, 0.045, 0.0], 0.066, 0.06, suit, { seg: 10 });
        f.orb('lacquer', 0.062, 0x3a2030, { x, y: 0.034, z: 0.035, sy: 0.62, sz: 1.65, seg: 10, rings: 6 }).rod('cloth', [x, 0.035, 0.005], [x, 0.085, 0], 0.07, 0.062, C.ivory, { seg: 10 });
        f.on(L).strip('cloth', [[x, 0.31, 0.087], [x, 0.15, 0.069]], 0.007, line);
      }
      // chest like a bank vault
      f.on('body').lathe('cloth', [[0, 0.26], [0.15, 0.26], [0.165, 0.32], [0.235, 0.47], [0.245, 0.55], [0.19, 0.625], [0.08, 0.67], [0, 0.68]], suit, { seg: 18, sz: 0.82, z: 0.015 });
      f.dome('cloth', 0.17, vest, { y: 0.43, z: 0.105, sx: 0.78, sy: 1.12, sz: 0.62, seg: 14, rings: 4 }).dome('cloth', 0.08, 0xfff6ea, { y: 0.585, z: 0.145, sx: 0.95, sy: 0.95, sz: 0.55, seg: 10, rings: 2, rx: -0.3 });
      for (let i = 0; i < 4; i++) f.dome('metal', 0.013, 0xfff0c0, { y: 0.5 - i * 0.05, z: [0.206, 0.212, 0.21, 0.2][i], seg: 7, rings: 1 });
      f.extrude('cloth', [[-0.022, 0.05], [0.022, 0.05], [0.034, -0.035], [0, -0.07], [-0.034, -0.035]], 0.018, 0x5fb0c8, { y: 0.572, z: 0.196, rx: -0.2 }).orb('metal', 0.012, C.gold, { y: 0.55, z: 0.21, seg: 6, rings: 4 });
      for (const s of [1, -1]) {
        f.extrude('cloth', [[0, 0.13], [0.09, 0.11], [0.105, 0.045], [0.085, 0.035], [0.012, -0.15]], 0.016, 0x5e2040, { x: s * 0.058, y: 0.53, z: 0.196, ry: s > 0 ? 0.35 : PI - 0.35, rx: -0.12 });
        for (let i = 0; i < 4; i++) { const a = s * (0.85 + i * 0.42), sa = sin(a), ca = cos(a) * 0.82; f.pipe('cloth', [[sa * 0.17, 0.33, ca * 0.17 + 0.015], [sa * 0.238, 0.47, ca * 0.238 + 0.015], [sa * 0.248, 0.55, ca * 0.248 + 0.015], [sa * 0.193, 0.625, ca * 0.193 + 0.015]], 0.0045, line, { seg: 5, rseg: 3 }); }
      }
      f.pipe('metal', [[-0.12, 0.4, 0.165], [-0.06, 0.345, 0.2], [0.02, 0.34, 0.212], [0.09, 0.39, 0.19]], 0.008, C.gold, { seg: 10, rseg: 5 });
      for (let i = 0; i < 6; i++) f.dome('cloth', 0.021, i ? 0xff8a70 : 0xffc0a8, { x: 0.155 + (i ? cos(i * 1.257) * 0.02 : 0), y: 0.575 + (i ? sin(i * 1.257) * 0.02 : 0), z: 0.168 + (i ? 0 : 0.012), ry: 0.5, seg: 6, rings: 1 });      // carnation
      f.clod('cloth', 0.17, light, { y: 0.63, z: -0.01, sx: 1.25, sy: 0.6, detail: 1, seed: 5 });
      f.on('coat').shell('cloth', [[0.172, 0.35], [0.21, 0.22], [0.205, 0.21]], suit, { gap: 0.45, seg: 16, sz: 0.85 }); for (let i = 0; i < 7; i++) { const a = 1 + i * 0.71; f.strip('cloth', [[sin(a) * 0.176, 0.345, cos(a) * 0.15], [sin(a) * 0.212, 0.222, cos(a) * 0.182]], 0.007, line); }
      for (const [s, a, b] of [[1, 'armL', 'foreL'], [-1, 'armR', 'foreR']]) {
        f.on(a).orb('cloth', 0.108, suit, { x: s * 0.215, y: 0.575, z: 0.04, seg: 11, rings: 7 }).rod('cloth', [s * 0.22, 0.57, 0.04], [s * 0.275, 0.36, 0.08], 0.09, 0.07, suit, { seg: 10 }).orb('cloth', 0.071, suit, { x: s * 0.275, y: 0.365, z: 0.08, seg: 9, rings: 5 });
        f.on(b).rod('cloth', [s * 0.275, 0.37, 0.08], [s * 0.28, 0.215, 0.115], 0.07, 0.08, suit, { seg: 10 }).rod('cloth', [s * 0.28, 0.225, 0.113], [s * 0.281, 0.185, 0.121], 0.083, 0.083, 0xfff6ea, { seg: 12 });
        // finest specimens of human molars
        f.box('paint', 0.05, 0.038, 0.03, 0xffffff, { x: s * 0.281, y: 0.207, z: 0.203 }); for (const q of [1, -1]) f.cone('paint', 0.012, 0.034, 0xffffff, { x: s * 0.281 + q * 0.014, y: 0.175, z: 0.203, rx: PI, seg: 5 }).orb('paint', 0.015, 0xffffff, { x: s * 0.281 + q * 0.013, y: 0.228, z: 0.206, seg: 6, rings: 4 }); f.torus('metal', 0.032, 0.006, C.gold, { x: s * 0.281, y: 0.207, z: 0.192, seg: 10, tseg: 3 });
        f.orb('cloth', 0.082, fur, { x: s * 0.282, y: 0.135, z: 0.13, sy: 0.9, seg: 10, rings: 6 }); for (let i = -1.5; i < 2; i++) f.orb('cloth', 0.032, dark, { x: s * 0.282 + i * 0.036, y: 0.085, z: 0.17, seg: 6, rings: 4 }).cone('paint', 0.014, 0.06, C.bone, { x: s * 0.282 + i * 0.038, y: 0.048, z: 0.19, rx: PI - 0.35, seg: 5 });
      }
      // the head
      f.on('head').orb('cloth', 0.135, fur, { y: 0.755, z: 0.1, seg: 14, rings: 9 }).orb('cloth', 0.1, light, { y: 0.71, z: 0.15, sx: 1.15, sy: 0.75, seg: 10, rings: 6 });
      f.rod('cloth', [0, 0.735, 0.17], [0, 0.705, 0.325], 0.078, 0.046, light, { seg: 10 }).orb('cloth', 0.047, light, { y: 0.705, z: 0.322, seg: 8, rings: 5 }).orb('lacquer', 0.03, 0x2a1a30, { y: 0.728, z: 0.352, sx: 1.25, seg: 7, rings: 5 });
      for (const s of [1, -1]) {
        f.on('head').dome('paint', 0.042, 0x3a2a44, { x: s * 0.062, y: 0.785, z: 0.205, ry: s * 0.35, sz: 0.5 }).dome('glow', 0.029, 0xffc83a, { x: s * 0.063, y: 0.785, z: 0.217, ry: s * 0.3, seg: 8, boost: 2.6 }).box('cloth', 0.075, 0.022, 0.03, dark, { x: s * 0.062, y: 0.822, z: 0.213, rz: s * 0.38 });
        for (let i = 0; i < 3; i++) f.cone('cloth', 0.04, 0.12, i % 2 ? fur : light, { x: s * (0.125 + i * 0.006), y: 0.755 - i * 0.045, z: 0.1 - i * 0.015, rz: -s * (1.9 + i * 0.3), seg: 5 });
        f.cone('paint', 0.012, 0.055, 0xffffff, { x: s * 0.034, y: 0.672, z: 0.315, rx: PI, seg: 5 }).cone('paint', 0.009, 0.034, 0xffffff, { x: s * 0.052, y: 0.677, z: 0.265, rx: PI, seg: 4 });
        f.on(s > 0 ? 'earL' : 'earR').cone('cloth', 0.055, 0.18, dark, { x: s * 0.105, y: 0.925, z: 0.075, rz: -s * 0.32, seg: 5 }).cone('cloth', 0.032, 0.125, 0xe39aa0, { x: s * 0.103, y: 0.913, z: 0.1, rz: -s * 0.32, seg: 4 });
      }
      f.on('jaw').rod('cloth', [0, 0.665, 0.16], [0, 0.65, 0.295], 0.055, 0.032, fur, { seg: 8, cap: true }).box('paint', 0.04, 0.008, 0.1, 0xe8607a, { y: 0.676, z: 0.235 }); for (const s of [1, -1]) f.cone('paint', 0.01, 0.04, 0xffffff, { x: s * 0.026, y: 0.686, z: 0.286, seg: 4 });
      f.on('head'); hat(f, 'fedora', 0x5e2040, C.gold, { y: 0.862, z: 0.075, rx: 0.04, s: 0.78, seg: 16, bandCh: 'metal' });
      f.on('tail').rod('cloth', [0, 0.34, -0.13], [0, 0.33, -0.32], 0.035, 0.075, fur, { seg: 7 }).rod('cloth', [0, 0.33, -0.32], [0, 0.45, -0.5], 0.075, 0.012, light, { seg: 7 });
      return f;
    },
    pose(r, J, k, en, dt, t) {
      const s = sin(k.ph), c = cos(k.ph), A = k.amp, br = sin(t * 1.7), h = sin(min(1, k.cast * 1.5) * PI / 2) * (k.cast > 0 ? 1 : 0);
      walk(r, J, k, t, 0.62, 0.05, 0.09, 0.45, 0.35);
      r.turn(J.body, 0.2 + br * 0.015, 0, 0); r.turn(J.head, -0.16, 0, 0); r.turn(J.armL, 0, 0, 0.1); r.turn(J.armR, 0, 0, -0.1);
      r.move(J.root, 0, -abs(s) * 0.02, 0); const p = 1 + br * 0.012; r.scale(J.body, p, 1, p);
      // the howl
      r.mix(J.body, -0.28, 0, 0, h); r.mix(J.head, -0.95 + sin(t * 24) * 0.02, 0, 0, h); r.mix(J.armL, 0.35, 0, 0.75, h); r.mix(J.armR, 0.35, 0, -0.75, h); r.mix(J.foreL, -0.9, 0, 0, h); r.mix(J.foreR, -0.9, 0, 0, h);
      r.rot(J.jaw, 0.08 + max(0, sin(t * 2.2)) * 0.1 + h * 0.55, 0, 0); r.rot(J.tail, 0.1 + c * 0.1, sin(t * 2.6) * 0.4, 0); r.rot(J.coat, 0.05, s * 0.1 * A, 0);
      const tw = max(0, sin(t * 0.9) - 0.9) * 5; r.rot(J.earL, 0, 0, sin(t * 30) * tw * 0.3); r.rot(J.earR, 0, 0, max(0, sin(t * 0.7 + 2) - 0.9) * sin(t * 28) * 1.5);
      reel(r, J, k, t);
    },
  };
}

// ───────────────────────────── "Blocks" Biloxi ─────────────────────────────
{
  const S = 2.15;
  const base = biped([['load', 'body', 0, 0.4, -0.15], ['lidA', 'load', -0.09, 0.9, -0.12], ['lidB', 'load', 0.4, 0.62, -0.12], ['hammer', 'foreR', -0.27, 0.2, 0.05], ['lamp', 'load', 0.42, 1.04, 0.12], ['wheels', 'load', 0, 0.22, -0.24], ['apron', 'body', 0, 0.36, 0.14]],
    { body: [0, 0.27, 0], head: [0, 0.6, 0.05], armL: [0.21, 0.55, 0.02], foreL: [0.255, 0.38, 0.04], armR: [-0.21, 0.55, 0.02], foreR: [-0.255, 0.38, 0.04], legL: [0.1, 0.28, 0], legR: [-0.1, 0.28, 0], shinL: [0.1, 0.15, 0], shinR: [-0.1, 0.15, 0] });
  const rig = scaleRig(base, S);
  B.biloxi = {
    rig, size: 3.0, height: 2.7, stride: 3.4, bake: { scale: S, shadeTo: 0.35 },
    make() {
      const f = new Fig(base), skin = 0x8fb2c8, shirt = 0xf4ead2, stripe = 0x5a7ac0, apron = 0xb8693a, pine = 0xe6b36a, pineD = 0xc08643, trouser = 0x5a5078;
      for (const [s, L, H] of [[1, 'legL', 'shinL'], [-1, 'legR', 'shinR']]) { const x = s * 0.1; f.on(L).rod('cloth', [x, 0.33, 0], [x, 0.14, 0], 0.095, 0.08, trouser, { seg: 9 }); f.on(H).rod('cloth', [x, 0.16, 0], [x, 0.05, 0], 0.08, 0.075, trouser, { seg: 9 }).orb('lacquer', 0.075, 0x6a3a28, { x, y: 0.045, z: 0.035, sy: 0.66, sz: 1.5, seg: 9, rings: 6 }); }
      f.on('body').lathe('cloth', [[0, 0.25], [0.19, 0.25], [0.22, 0.34], [0.235, 0.46], [0.205, 0.56], [0.09, 0.62], [0, 0.63]], shirt, { seg: 16, sz: 0.85 });
      for (let i = 0; i < 12; i++) { const a = 1.0 + i * 0.39; f.pipe('cloth', [[sin(a) * 0.222, 0.34, cos(a) * 0.19], [sin(a) * 0.238, 0.46, cos(a) * 0.203], [sin(a) * 0.207, 0.56, cos(a) * 0.177]], 0.006, stripe, { seg: 3, rseg: 3 }); }
      f.on('apron').extrude('lacquer', [[-0.15, 0.22], [-0.09, 0.25], [0.09, 0.25], [0.15, 0.22], [0.17, 0], [0.18, -0.2], [-0.18, -0.2], [-0.17, 0]], 0.02, apron, { y: 0.33, z: 0.195, rx: -0.02 }).box('lacquer', 0.2, 0.09, 0.02, 0x8f4c28, { y: 0.27, z: 0.212 });
      for (let i = 0; i < 4; i++) f.rod('metal', [-0.07 + i * 0.045, 0.27, 0.215], [-0.07 + i * 0.045, 0.35 + (i % 2) * 0.02, 0.225], 0.009, 0.009, i % 2 ? C.gold : C.silver, { seg: 5, cap: true });
      f.on('body'); for (const s of [1, -1]) f.strip('lacquer', [[s * 0.12, 0.55, 0.18], [s * 0.135, 0.62, 0.05], [s * 0.13, 0.6, -0.12]], 0.05, 0x6a3a28);
      for (const [s, a, b] of [[1, 'armL', 'foreL'], [-1, 'armR', 'foreR']]) {
        f.on(a).orb('cloth', 0.098, shirt, { x: s * 0.205, y: 0.55, z: 0.015, seg: 10, rings: 6 }).rod('cloth', [s * 0.21, 0.55, 0.02], [s * 0.25, 0.4, 0.035], 0.088, 0.08, shirt, { seg: 9 }).torus('cloth', 0.078, 0.02, shirt, { x: s * 0.253, y: 0.395, z: 0.036, rx: PI / 2, seg: 10, tseg: 5 });
        f.on(b).rod('skin', [s * 0.255, 0.4, 0.04], [s * 0.265, 0.25, 0.05], 0.066, 0.056, skin, { seg: 9 }).orb('skin', 0.075, skin, { x: s * 0.268, y: 0.2, z: 0.055, seg: 9, rings: 6 }); for (let i = -1; i < 2; i++) f.orb('skin', 0.03, skin, { x: s * 0.268 + i * 0.036, y: 0.155, z: 0.075, sy: 1.4, seg: 6, rings: 4 });
      }
      head(f, skin, { r: 0.14, y: 0.725, z: 0.06, seg: 14, eye: 0xffd24a, boost: 2.3, er: 0.031, socket: 0x3a4468, nose: 0xe09a9a, brow: 0x7a5a42, browTilt: -0.35 });
      f.on('head'); for (const s of [1, -1]) f.cone('cloth', 0.05, 0.16, 0x8a6448, { x: s * 0.062, y: 0.665, z: 0.19, rz: s * 1.95, seg: 7 }).orb('cloth', 0.048, 0x8a6448, { x: s * 0.13, y: 0.7, z: 0.05, sy: 1.5, seg: 6, rings: 4 });
      f.rod('metal', [0.02, 0.645, 0.19], [0.1, 0.625, 0.25], 0.005, 0.005, C.silver, { seg: 4 }).rod('metal', [-0.01, 0.645, 0.19], [-0.06, 0.62, 0.255], 0.005, 0.005, C.silver, { seg: 4 }).rod('paint', [-0.15, 0.76, -0.02], [-0.15, 0.785, 0.17], 0.01, 0.01, C.gold, { seg: 6, cap: true });
      hat(f, 'bowler', 0x6a4a7a, C.gold, { y: 0.8, z: 0.045, rx: -0.08, s: 0.98, seg: 16 }); f.leaf('paint', [[-0.05, 0], [0.05, 0], [0.05, 0.06], [-0.05, 0.06]], C.ivory, { x: 0.1, y: 0.835, z: 0.155, ry: 0.5, rz: 0.15 });      // a ticket from the wedding
      // the load: five coffins in a sunburst, like a peacock with a trade
      f.on('load').box('paint', 0.62, 0.05, 0.05, 0x8a5230, { y: 0.32, z: -0.19 }).box('paint', 0.05, 0.36, 0.05, 0x8a5230, { x: 0.15, y: 0.42, z: -0.18 }).box('paint', 0.05, 0.36, 0.05, 0x8a5230, { x: -0.15, y: 0.42, z: -0.18 }).box('paint', 0.5, 0.05, 0.3, 0x8a5230, { y: 0.27, z: -0.28 });
      const fan = [[-1.18, 0.62, 0], [-0.6, 0.7, 1], [0, 0.78, 0], [0.6, 0.7, 1], [1.18, 0.62, 0]];
      for (let i = 0; i < 5; i++) {
        const [a, h, alt] = fan[i], z = -0.26 + (alt ? -0.07 : 0), px = -sin(-a) * 0.12, y0 = 0.34 + cos(a) * 0.12, pc = alt ? 0xd9713f : pine, open = i === 2 || i === 4;
        const at = (dz = 0) => ({ x: px, y: y0, z: z + dz, rz: -a });
        f.on('load').extrude('paint', coffinShape(0.27, h), 0.11, pc, at()).extrude('paint', coffinShape(0.23, h - 0.05).map(p => [p[0], p[1] + 0.022]), 0.006, open ? 0x2c1838 : pineD, at(0.056));
        if (open) { for (const s of [1, -1]) { const q = [s * 0.036, h * 0.78], X = px + q[0] * cos(-a) - q[1] * sin(-a), Y = y0 + q[0] * sin(-a) + q[1] * cos(-a); f.dome('glow', 0.024, 0xa8ff6a, { x: X, y: Y, z: z + 0.06, seg: 7, rings: 1, boost: 2.2 }); } }
        if (open) f.on(i === 2 ? 'lidA' : 'lidB');
        const lz = open ? 0.075 : 0.06; f.extrude('paint', coffinShape(0.25, h - 0.02).map(p => [p[0], p[1] + 0.01]), 0.022, pc, at(lz + 0.008)).extrude('metal', [[-0.012, h * 0.4], [0.012, h * 0.4], [0.012, h * 0.62], [0.05, h * 0.62], [0.05, h * 0.655], [0.012, h * 0.655], [0.012, h * 0.76], [-0.012, h * 0.76], [-0.012, h * 0.655], [-0.05, h * 0.655], [-0.05, h * 0.62], [-0.012, h * 0.62]], 0.01, C.gold, at(lz + 0.024));
      }
      f.on('load').torus('cloth', 0.27, 0.017, 0xf0dcae, { y: 0.44, z: -0.2, seg: 18, tseg: 4, sz: 0.4 });                                                         // rope
      f.on('wheels'); for (const s of [1, -1]) { f.torus('lacquer', 0.15, 0.022, C.blood, { x: s * 0.33, y: 0.22, z: -0.24, ry: PI / 2, seg: 16, tseg: 5 }); for (let i = 0; i < 4; i++) f.box('lacquer', 0.014, 0.29, 0.02, C.gold, { x: s * 0.33, y: 0.22, z: -0.24, rx: i * PI / 4 }); f.dome('metal', 0.035, C.gold, { x: s * 0.33, y: 0.22, z: -0.24, ry: s * PI / 2, rings: 1 }); }
      f.on('load').pipe('metal', [[0.27, 0.34, -0.14], [0.36, 0.8, -0.1], [0.4, 1.04, 0.0], [0.42, 1.05, 0.12]], 0.012, 0x9aa4c8, { seg: 10, rseg: 5 });
      f.on('lamp').lathe('metal', [[0, 1.03], [0.03, 1.02], [0.045, 0.99], [0.04, 0.985]], C.gold, { x: 0.42, z: 0.12, seg: 8 }).cyl('glow', 0.032, 0.032, 0.07, 0xffc860, { x: 0.42, y: 0.95, z: 0.12, seg: 8, boost: 2.2 }).cyl('metal', 0.045, 0.045, 0.016, C.gold, { x: 0.42, y: 0.907, z: 0.12, seg: 8 }); for (let i = 0; i < 4; i++) f.rod('metal', [0.42 + cos(i * PI / 2) * 0.038, 0.91, 0.12 + sin(i * PI / 2) * 0.038], [0.42 + cos(i * PI / 2) * 0.038, 0.99, 0.12 + sin(i * PI / 2) * 0.038], 0.005, 0.005, C.gold, { seg: 3 });
      const hx = -0.27, hz = 0.06; f.on('hammer').rod('paint', [hx, 0.09, hz], [hx, 0.62, hz], 0.021, 0.019, 0xb5773f, { seg: 7, cap: true }).box('metal', 0.1, 0.1, 0.17, 0xdfe7f8, { x: hx, y: 0.6, z: hz + 0.03 }).cyl('metal', 0.068, 0.068, 0.05, 0xdfe7f8, { x: hx, y: 0.6, z: hz + 0.13, rx: PI / 2, seg: 10 }).extrude('metal', [[0, 0.045], [-0.15, -0.015], [-0.15, -0.035], [0, -0.03]], 0.07, 0xdfe7f8, { x: hx, y: 0.6, z: hz - 0.04, ry: -PI / 2 });
      return f;
    },
    pose(r, J, k, en, dt, t) {
      const s = sin(k.ph), c = cos(k.ph), A = k.amp, h = k.cast > 0 ? sin(k.cast * PI) : 0;
      walk(r, J, k, t, 0.5, 0.09, 0.08, 0.3, 0.35);
      r.turn(J.body, 0.16 + h * 0.3, 0, 0); r.turn(J.head, -0.12, 0, 0);
      r.rot(J.armR, -0.5 + s * 0.2 * A - h * 1.8, 0, -0.22); r.rot(J.foreR, -1.0 - h * 0.4, 0, 0); r.rot(J.hammer, 0.85, 0, 0.62); r.turn(J.armL, 0, 0, 0.12);
      r.rot(J.load, -0.05 + c * 0.03 * A, 0, -s * 0.07 * A + sin(t * 1.5) * 0.02); r.move(J.load, 0, abs(s) * 0.03 * A, 0);
      const knock = max(0, sin(t * 1.4)) * abs(sin(t * 15)) * 0.16; r.rot(J.lidA, 0, -0.35 - knock - h * 1.7, 0); r.rot(J.lidB, 0, 0.35 + max(0, sin(t * 1.1 + 2)) * abs(sin(t * 13)) * 0.18 + h * 1.4, 0);
      r.rot(J.lamp, sin(t * 2.2) * 0.2 + c * 0.15 * A, 0, sin(t * 1.9) * 0.2 - s * 0.2 * A); r.rot(J.wheels, k.ph * 0.6, 0, 0); r.rot(J.apron, -0.05 * A + s * 0.04 * A, 0, 0);
      reel(r, J, k, t);
    },
  };
}

// ───────────────────────────── Count Buchanan ─────────────────────────────
{
  const S = 2.4;
  const base = biped([['collar', 'body', 0, 0.6, -0.05], ['capeL', 'body', 0.12, 0.6, -0.08], ['capeL2', 'capeL', 0.42, 0.5, -0.14], ['capeR', 'body', -0.12, 0.6, -0.08], ['capeR2', 'capeR', -0.42, 0.5, -0.14], ['back', 'body', 0, 0.6, -0.1], ['crop', 'foreR', -0.275, 0.24, 0.05], ['rage', 'head', 0, 0.78, 0.04], ['bats', 'root', 0, 0.6, 0], ['bats2', 'root', 0, 0.6, 0]],
    { body: [0, 0.32, 0], head: [0, 0.655, 0.05], armL: [0.215, 0.595, 0.02], foreL: [0.265, 0.42, 0.04], armR: [-0.215, 0.595, 0.02], foreR: [-0.265, 0.42, 0.04], legL: [0.09, 0.34, 0], legR: [-0.09, 0.34, 0], shinL: [0.095, 0.19, 0], shinR: [-0.095, 0.19, 0] });
  const rig = scaleRig(base, S);
  B.tom = {
    rig, size: 3.2, height: 2.5, stride: 3.3, bake: { scale: S, shadeTo: 0.3 },
    make() {
      const f = new Fig(base), skin = 0xd9d6ea, coat = 0xc98a3e, coatD = 0x9a5f28, night = 0x33245e, scarlet = 0xe01f45, boot = 0x7a3a22, straw = 0xe8bf62;
      for (const [s, L, H] of [[1, 'legL', 'shinL'], [-1, 'legR', 'shinR']]) {
        const x = s * 0.092; f.on(L).lathe('cloth', [[0.066, 0.17], [0.085, 0.22], [0.115, 0.29], [0.09, 0.37]], 0xfff6e6, { x, seg: 11, sx: 1.06 });
        f.on(H).lathe('lacquer', [[0.056, 0.05], [0.06, 0.1], [0.074, 0.19], [0.08, 0.2], [0.075, 0.205]], boot, { x, seg: 11 }).lathe('lacquer', [[0.079, 0.175], [0.083, 0.207]], C.cream, { x, seg: 11 }).orb('lacquer', 0.062, boot, { x, y: 0.036, z: 0.04, sy: 0.6, sz: 1.65, seg: 10, rings: 6 });
        f.cyl('metal', 0.02, 0.02, 0.01, C.gold, { x, y: 0.06, z: -0.085, seg: 8 }).rod('metal', [x, 0.06, -0.05], [x, 0.06, -0.085], 0.007, 0.007, C.gold, { seg: 4 });
      }
      // one of the most powerful ends that ever played football at New Haven
      f.on('body').lathe('cloth', [[0, 0.3], [0.135, 0.3], [0.14, 0.36], [0.215, 0.5], [0.24, 0.575], [0.19, 0.645], [0.085, 0.685], [0, 0.69]], coat, { seg: 18, sz: 0.8 });
      f.shell('cloth', [[0.142, 0.37], [0.185, 0.24], [0.18, 0.23]], coat, { gap: 0.32, seg: 16, sz: 0.88 }).lathe('lacquer', [[0.143, 0.345], [0.15, 0.385]], boot, { seg: 16, sz: 0.82 }).box('metal', 0.05, 0.05, 0.02, C.gold, { y: 0.365, z: 0.122 });
      f.dome('cloth', 0.085, 0xfffaf0, { y: 0.585, z: 0.118, sx: 0.85, sy: 1.1, sz: 0.62, seg: 10, rings: 2, rx: -0.1 }).dome('cloth', 0.052, scarlet, { y: 0.61, z: 0.152, sx: 0.9, sy: 1.15, sz: 0.6, seg: 8, rings: 2 });
      for (const s of [1, -1]) { f.extrude('cloth', [[0, 0.12], [0.085, 0.1], [0.095, 0.03], [0.012, -0.14]], 0.016, coatD, { x: s * 0.045, y: 0.545, z: 0.168, ry: s > 0 ? 0.34 : PI - 0.34, rx: -0.14 }); for (let i = 0; i < 3; i++) f.dome('metal', 0.013, C.gold, { x: s * 0.045, y: 0.46 - i * 0.045, z: 0.151 - i * 0.012, seg: 7, rings: 1 }); }
      f.extrude('metal', star(8, 0.044, 0.02), 0.014, C.gold, { y: 0.505, z: 0.178, rx: -0.15 }).orb('glow', 0.018, 0xff3050, { y: 0.505, z: 0.19, seg: 7, rings: 4, boost: 2 });
      for (const [s, a, b] of [[1, 'armL', 'foreL'], [-1, 'armR', 'foreR']]) {
        f.on(a).orb('cloth', 0.1, coat, { x: s * 0.212, y: 0.595, z: 0.015, seg: 11, rings: 7 }).rod('cloth', [s * 0.215, 0.59, 0.02], [s * 0.265, 0.42, 0.04], 0.09, 0.072, coat, { seg: 10 }).orb('cloth', 0.073, coat, { x: s * 0.265, y: 0.42, z: 0.04, seg: 9, rings: 5 });
        f.on(b).rod('cloth', [s * 0.265, 0.42, 0.04], [s * 0.272, 0.29, 0.055], 0.071, 0.064, coat, { seg: 10 }).lathe('lacquer', [[0.066, 0], [0.078, 0.045]], boot, { x: s * 0.272, y: 0.26, z: 0.056, seg: 10 }).orb('lacquer', 0.07, boot, { x: s * 0.274, y: 0.225, z: 0.06, seg: 9, rings: 6 }); for (let i = -1; i < 2; i++) f.orb('lacquer', 0.029, boot, { x: s * 0.274 + i * 0.035, y: 0.18, z: 0.082, sy: 1.35, seg: 6, rings: 4 });
      }
      // a hard mouth, a supercilious manner
      head(f, skin, { r: 0.122, y: 0.77, z: 0.055, seg: 14, eye: 0xff1428, boost: 2.8, er: 0.028, socket: 0x4a2a5a, nose: 0xc6bfe0, brow: 0xa87a30, browTilt: 0.5, browH: 0.17, mouth: 0x5a1a30, mouthW: 0.72, mouthH: 0.13, fangs: true });
      f.on('head').box('skin', 0.155, 0.06, 0.12, skin, { y: 0.69, z: 0.085 }).orb('lacquer', 0.132, straw, { y: 0.785, z: 0.032, seg: 14, rings: 7, rx: -0.5, arc: 1.7 }).orb('lacquer', 0.07, straw, { x: -0.035, y: 0.875, z: 0.11, sx: 1.35, sy: 0.5, seg: 9, rings: 5 }).cone('cloth', 0.026, 0.075, straw, { y: 0.868, z: 0.152, rx: PI - 0.5, seg: 4 });
      for (const s of [1, -1]) f.cone('skin', 0.028, 0.11, skin, { x: s * 0.133, y: 0.8, z: 0.03, rz: -s * 0.55, sz: 0.5, seg: 5 }).cone('paint', 0.012, 0.055, 0xffffff, { x: s * 0.034, y: 0.69, z: 0.162, rx: PI, seg: 5 });
      // the cape, which has more of a career than most men
      f.on('collar').shell('cloth', [[0.12, 0.62], [0.2, 0.78], [0.225, 0.86]], night, { gap: 0.95, seg: 12 }).shell('cloth', [[0.112, 0.62], [0.19, 0.78], [0.215, 0.855]], scarlet, { gap: 0.96, seg: 12 }).shell('metal', [[0.213, 0.853], [0.23, 0.862], [0.222, 0.835]], C.gold, { gap: 0.95, seg: 12 });
      for (const s of [1, -1]) f.orb('metal', 0.028, C.gold, { x: s * 0.13, y: 0.635, z: 0.125, seg: 8, rings: 5 }).orb('glow', 0.014, 0xff3050, { x: s * 0.13, y: 0.635, z: 0.15, seg: 5, rings: 3, boost: 1.8 }); f.pipe('metal', [[-0.13, 0.635, 0.135], [0, 0.61, 0.185], [0.13, 0.635, 0.135]], 0.008, C.gold, { seg: 8, rseg: 4 });
      const sheet = (P, dz, c) => f.leaf('cloth', P, c, { z: dz });
      f.on('back'); { const P = [[-0.17, 0.61], [0.17, 0.61], [0.25, 0.3], [0.27, 0.05], [0.18, 0.1], [0.09, 0.03], [0, 0.09], [-0.09, 0.03], [-0.18, 0.1], [-0.27, 0.05], [-0.25, 0.3]]; sheet(P, -0.215, night); sheet(P, -0.205, scarlet); }
      for (const s of [1, -1]) {
        const m = q => q.map(p => [p[0] * s, p[1]]);
        const P = m([[0.1, 0.625], [0.3, 0.6], [0.43, 0.52], [0.44, 0.05], [0.36, 0.11], [0.27, 0.02], [0.16, 0.09]]), Q = m([[0.42, 0.52], [0.62, 0.42], [0.78, 0.2], [0.72, 0.02], [0.64, 0.1], [0.55, 0.0], [0.43, 0.06]]);
        f.on(s > 0 ? 'capeL' : 'capeR'); sheet(P, -0.165, night); sheet(P, -0.155, scarlet); f.pipe('metal', m([[0.1, 0.625], [0.3, 0.6], [0.43, 0.52]]).map(p => [p[0], p[1], -0.16]), 0.011, C.gold, { seg: 6, rseg: 4 });
        f.on(s > 0 ? 'capeL2' : 'capeR2'); sheet(Q, -0.165, night); sheet(Q, -0.155, scarlet); f.pipe('metal', m([[0.42, 0.52], [0.62, 0.42], [0.78, 0.2]]).map(p => [p[0], p[1], -0.16]), 0.011, C.gold, { seg: 6, rseg: 4 }).cone('paint', 0.024, 0.09, C.bone, { x: s * 0.435, y: 0.56, z: -0.16, rz: -s * 0.4, seg: 5 });
        for (const [x0, y0, x1, y1] of [[0.43, 0.5, 0.55, 0.02], [0.43, 0.5, 0.71, 0.04]]) f.rod('cloth', [s * x0, y0, -0.151], [s * x1, y1, -0.151], 0.008, 0.004, 0x8f1230, { seg: 4 });
      }
      f.on('crop').rod('lacquer', [-0.275, 0.2, 0.06], [-0.275, 0.62, 0.06], 0.012, 0.008, 0x3a2030, { seg: 6 }).leaf('lacquer', [[-0.02, 0], [0.02, 0], [0.026, 0.08], [-0.026, 0.08]], scarlet, { x: -0.275, y: 0.6, z: 0.06 }).orb('metal', 0.02, C.gold, { x: -0.275, y: 0.185, z: 0.06, seg: 7, rings: 4 });
      // what shows when the manners go: a crown of angry light, and the household bats
      f.on('rage'); for (let i = 0; i < 9; i++) { const a = i * TAU / 9; f.cone('glow', 0.022, 0.1 + (i % 2) * 0.06, 0xff1226, { x: sin(a) * 0.13, y: 0.945 + (i % 2) * 0.02, z: 0.03 + cos(a) * 0.13, rz: -sin(a) * 0.35, rx: cos(a) * 0.35, seg: 4, boost: 1.9 }); }
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6, x = cos(a) * 0.5, z = sin(a) * 0.5, y = 0.35 + (i % 3) * 0.24; f.on(i % 2 ? 'bats' : 'bats2').orb('cloth', 0.036, 0x7a5cc0, { x, y, z, sy: 1.2, seg: 6, rings: 4 }).leaf('cloth', [[0, 0.02], [0.06, 0.06], [0.15, 0.03], [0.11, 0.0], [0.08, -0.035], [0.05, -0.005], [0, -0.02], [-0.05, -0.005], [-0.08, -0.035], [-0.11, 0.0], [-0.15, 0.03], [-0.06, 0.06]], 0x5a3f9e, { x, y: y + 0.01, z, ry: -a });
        for (const s of [1, -1]) f.dome('glow', 0.009, 0xff4a5a, { x: x + cos(a) * 0.034 - sin(a) * s * 0.014, y: y + 0.014, z: z + sin(a) * 0.034 + cos(a) * s * 0.014, ry: PI / 2 - a, seg: 5, rings: 1, boost: 2.4 }).cone('cloth', 0.013, 0.035, 0x7a5cc0, { x: x - sin(a) * s * 0.018, y: y + 0.05, z: z + cos(a) * s * 0.018, seg: 4 });
      }
      return f;
    },
    pose(r, J, k, en, dt, t) {
      const ph = en ? en.phase || 0 : 0; k.fury = ease(k.fury || 0, min(2, ph), 3, dt);
      const f1 = min(1, k.fury), f2 = max(0, k.fury - 1), s = sin(k.ph), c = cos(k.ph), A = k.amp, q = k.charge, inv = k.inv;
      walk(r, J, k, t, 0.58, 0.045, 0.06, 0.4, 0.4);
      r.turn(J.body, -0.07 + f1 * 0.14 + q * 0.35, 0, 0); r.turn(J.head, -0.02 - f1 * 0.1 - q * 0.3, 0, 0);
      const chest = 1 + sin(t * 1.5) * 0.012 + f1 * 0.05 + f2 * 0.05; r.scale(J.body, chest, 1, chest);
      // crop against the boot when he is bored; both fists when he is not
      const tap = max(0, sin(t * 4.2)) * (1 - f1); r.rot(J.armR, -0.25 + s * 0.15 * A - f1 * 0.5 - q * 0.9, 0, -0.24 - f1 * 0.2); r.rot(J.foreR, -0.75 - tap * 0.25 - f1 * 0.4, 0, 0); r.rot(J.crop, 0.75 + tap * 0.3 - f1 * 0.4, 0, 0.62);
      r.mix(J.armL, 0.28, 0, 0.42, 1 - f1); r.mix(J.foreL, -1.05, 0, -1.0, 1 - f1); r.mix(J.armL, -0.75 - q * 0.8, 0, 0.45, f1); r.mix(J.foreL, -1.15, 0, 0, f1);
      // cape: worn, then half spread, then wings
      const w = sin(t * lerp(1.6, 5.5, f2)) , open = lerp(lerp(0.62, 0.2, f1), -0.16, f2) - q * 0.15, bill = 0.06 * A + sin(t * 1.7) * 0.03;
      for (const [a, b, z] of [[J.capeL, J.capeL2, 1], [J.capeR, J.capeR2, -1]]) {
        r.rot(a, 0.04 + bill, -z * (-open) * -1 * 1.0, z * (f1 * 0.12 + f2 * (0.32 + w * 0.2)));
        r.rot(b, 0, -z * lerp(lerp(1.25, 0.7, f1), 0.05, f2), z * (f1 * 0.08 + f2 * (0.25 + sin(t * 5.5 - 0.8) * 0.28)));
      }
      r.rot(J.back, 0.08 + bill + q * 0.5 + s * 0.02, 0, 0); r.rot(J.collar, 0, 0, 0);
      r.move(J.root, 0, f2 * (0.1 + w * 0.05) + q * 0.04, 0);
      const e = max(0.001, f1 * 0.72 + f2 * 0.45) * (1 + sin(t * 13) * 0.06); r.scale(J.rage, e, e * (1 + sin(t * 17) * 0.1), e); r.rot(J.rage, 0, t * 1.5, 0);
      const b = max(0.001, f1 * 0.75 + f2 * 0.25 + inv * 0.6); r.scale(J.bats, b, b, b); r.scale(J.bats2, b, b, b); r.rot(J.bats, 0, -t * (1.6 + inv * 5), 0); r.rot(J.bats2, 0.1, -t * (1.2 + inv * 5) - 1, 0); r.move(J.bats, 0, sin(t * 7) * 0.05 + 0.1, 0); r.move(J.bats2, 0, cos(t * 7) * 0.05, 0);
      if (inv > 0.01) { const z = 1 - inv * 0.55; r.scale(J.root, z, 1 - inv * 0.35, z); r.turn(J.body, 0, sin(t * 20) * 0.3 * inv, 0); r.scale(J.bats, 1 / z, 1, 1 / z); r.scale(J.bats2, 1 / z, 1, 1 / z); }
      r.scale(J.root, 1 + (k.grow - 1) * 0.3, 1 + (k.grow - 1) * 0.3, 1 + (k.grow - 1) * 0.3);
      reel(r, J, k, t);
    },
  };
}
export default B;
