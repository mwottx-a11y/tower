// The Mortar's repertoire. A star is one bright particle under drag and gravity; its trail is a string of embers, each laid down at
// the moment and place the star will pass (the arc is solved in closed form, so the whole burst is written in one go) and left to hang and droop.
// Shapes: chrysanthemum, palm, willow, peony with a ring, crossette, and Catherine's pinwheel.
import { T } from './atlas.js';
import { style, FLAT, RING } from './particles.js';
import { K } from './palette.js';

const G = -1.0;                                    // gravity on stars
const STAR = style({ tile: T.soft, s0: 0.23, s1: 0.1, life: 1.05, grav: G, drag: 2.6, stretch: 0.03, hdr: 2.7, rot: 0, vary: 0.1 });
const EMBER = style({ tile: T.soft, s0: 0.095, s1: 0.035, life: 0.66, grav: -0.55, drag: 1.4, stretch: 0.5, hdr: 1.9, rot: 0, vary: 0.25 });
const GOLDRAIN = style({ ...EMBER, s0: 0.08, life: 1.25, grav: -0.75, hdr: 1.8, twinkle: 0.6, stretch: 0.34 });
const GLITTER = style({ tile: T.star, s0: 0.26, s1: 0.08, life: 0.38, hdr: 3, grav: -0.5, drag: 1, twinkle: 1, spin: 4 });
const FLASH = style({ tile: T.soft, s0: 1.0, s1: 1.7, life: 0.12, hdr: 2.2, vary: 0 });
const GLOW = style({ tile: T.soft, s0: 2.2, s1: 3.2, life: 0.8, hdr: 0.13, vary: 0 });
const POOL = style({ tile: T.soft, s0: 2.6, s1: 3.6, life: 1.1, hdr: 0.24, mode: FLAT, vary: 0 });
const WAVE = style({ s0: 0.4, s1: 2.2, life: 0.3, hdr: 0.22, mode: RING, vary: 0 });
const HAZE = style({ tile: T.puffA, s0: 0.5, s1: 1.7, life: 1.9, add: 0, alpha: 0.16, grav: 0.25, drag: 1.5, fadeIn: 0.15, spin: 0.6, vary: 0.3 });

// Burning salts, not paint: purer than the party palette, because bright light washes itself out.
const F = { coral: { r: 1, g: 0.13, b: 0.06 }, gold: { r: 1, g: 0.5, b: 0.1 }, violet: { r: 0.36, g: 0.12, b: 1 }, apple: { r: 0.3, g: 1, b: 0.1 }, opal: { r: 0.12, g: 0.95, b: 0.8 }, pink: { r: 1, g: 0.14, b: 0.42 }, green: { r: 0.04, g: 1, b: 0.34 }, blue: { r: 0.12, g: 0.35, b: 1 }, ember: { r: 1, g: 0.2, b: 0.02 } };
const DUETS = [[F.coral, F.gold], [F.violet, F.pink], [F.apple, F.gold], [F.opal, F.violet], [F.gold, F.coral], [F.pink, F.blue], [F.green, F.gold], [F.gold, F.violet]];
let turn = 0;

/** One star and the embers it sheds. n: embers; upTo: seconds of flight that leave a trail; r: brightness of trail relative to its style. */
function star(P, x, y, z, vx, vy, vz, a, b, { head = STAR, tail = EMBER, n = 7, upTo = 0.5, size = 1, life = 1 } = {}) {
  P.put(head, x, y, z, vx, vy, vz, a, b, size, life);
  const d = head.drag, g = head.grav;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.35 + Math.random() * 0.3) / n; const at = t * t * 0.35 * upTo + t * 0.65 * upTo, ex = Math.exp(-d * at), e = (1 - ex) / d;   // denser where the star is fast
    const wx = vx * ex, wy = vy * ex + g * e, wz = vz * ex, py = y + vy * e + g * (at - e) / d; if (py < 0.08) continue;
    P.put(tail, x + vx * e, py, z + vz * e, wx * 0.24, wy * 0.24, wz * 0.24, a, b, size * (1 - t * 0.35), life, at);
  }
}

export function burst(P, x, y, z, R, { kind = null, density = 1, duet = null } = {}) {
  const pair = duet || DUETS[turn % DUETS.length], a = pair[0], b = pair[1];
  if (kind === null) kind = [0, 1, 3, 2, 4][turn % 5];
  turn++;
  P.put(FLASH, x, y, z, 0, 0, 0, K.white, a, R * 0.8); P.put(GLOW, x, y, z, 0, 0, 0, a, b, R * 0.8);
  P.put(POOL, x, 0.06, z, 0, 0, 0, a, b, R * 0.7); P.put(WAVE, x, 0.07, z, 0, 0, 0, K.white, a, R * 0.9);
  for (let i = 0; i < 3; i++) P.put(HAZE, x + (Math.random() - 0.5) * R * 0.7, y + (Math.random() - 0.5) * 0.4, z + (Math.random() - 0.5) * R * 0.7, (Math.random() - 0.5) * 0.7, 0.15, (Math.random() - 0.5) * 0.7, K.smoke, K.smoke, R * 0.7, 1, 0.12);
  const v = R * 2.9, rich = density > 0.6;
  if (kind === 1) {                                   // palm: a few thick golden fronds
    const n = Math.max(6, Math.round(11 * density)), r0 = Math.random() * 6.28, o = { tail: GOLDRAIN, n: rich ? 15 : 9, upTo: 0.95, size: 1.25, life: 1.25 };
    for (let i = 0; i < n; i++) { const th = r0 + i / n * 6.283, h = v * 0.8, up = 0.7 + Math.random() * 0.45; star(P, x, y, z, Math.cos(th) * h, up * h, Math.sin(th) * h, F.gold, i % 2 ? a : F.ember, o); }
    for (let i = 0; i < 3; i++) star(P, x, y, z, (Math.random() - 0.5) * v * 0.4, v * 0.9, (Math.random() - 0.5) * v * 0.4, F.gold, F.gold, o);
  } else if (kind === 2) {                            // willow: hangs in the air and comes down as hair
    const n = Math.round(26 * density), o = { tail: GOLDRAIN, n: rich ? 11 : 7, upTo: 1.15, size: 0.9, life: 1.5 };
    for (let i = 0; i < n; i++) { const th = i * 2.39996, c = 1 - (i + 0.5) / n * 1.2, q = Math.sqrt(Math.max(0, 1 - c * c)), sp = v * (0.82 + Math.random() * 0.2); star(P, x, y, z, Math.cos(th) * q * sp, c * sp + 0.7, Math.sin(th) * q * sp, F.gold, F.ember, o); }
  } else if (kind === 5) {                            // pinwheel: Catherine's
    const arms = 6, n = Math.round(12 * density);
    for (let i = 0; i < arms; i++) for (let j = 0; j < n; j++) { const th = i / arms * 6.283 + j * 0.14, sp = v * (0.5 + 0.75 * j / n); P.put(STAR, x, 0.35, z, Math.cos(th) * sp, 0.5, Math.sin(th) * sp, F.gold, j % 2 ? F.ember : F.gold, 0.9, 0.7, j * 0.022); P.put(EMBER, x, 0.35, z, Math.cos(th) * sp * 0.8, 0.4, Math.sin(th) * sp * 0.8, F.gold, F.coral, 1.3, 1, j * 0.022 + 0.03); }
  } else {
    // chrysanthemum (0), peony with a tilted ring (3), crossette (4): an even sphere of stars
    const n = Math.round((kind === 0 ? 52 : kind === 3 ? 34 : 26) * density), o = { n: kind === 3 ? 4 : rich ? 8 : 5, upTo: kind === 4 ? 0.42 : 0.55, size: kind === 0 ? 0.95 : 1.1 };
    for (let i = 0; i < n; i++) {
      const c = 1 - 2 * (i + 0.5) / n, q = Math.sqrt(1 - c * c), th = i * 2.39996, sp = v * (0.94 + Math.random() * 0.12), vx = Math.cos(th) * q * sp, vz = Math.sin(th) * q * sp, vy = c * sp + 0.35;
      star(P, x, y, z, vx, vy, vz, a, kind === 0 ? b : a, o);
      if (kind === 4 && i % 2 === 0) {                // each star splits into a cross
        const e = (1 - Math.exp(-2.6 * 0.5)) / 2.6, px = x + vx * e, py = y + vy * e + G * (0.5 - e) / 2.6, pz = z + vz * e; if (py < 0.15) continue;
        P.put(GLITTER, px, py, pz, 0, 0, 0, K.white, b, 1, 0.6, 0.5);
        for (let j = 0; j < 4; j++) { const u = j * 1.5708 + 0.78; P.put(STAR, px, py, pz, Math.cos(u) * 3.4, Math.sin(u) * 3.4, Math.sin(u + 1) * 1.8, b, b, 0.55, 0.6, 0.5); P.put(EMBER, px, py, pz, Math.cos(u) * 2.4, Math.sin(u) * 2.4, Math.sin(u + 1) * 1.2, b, b, 0.9, 0.9, 0.52); }
      } else if (kind === 0 && i % 3 === 0) { const e = (1 - Math.exp(-2.6 * 0.8)) / 2.6; P.put(GLITTER, x + vx * e, Math.max(0.15, y + vy * e - 0.25), z + vz * e, 0, 0, 0, K.warm, b, 1, 1, 0.62 + Math.random() * 0.5); }
    }
    if (kind === 3) {                                 // the ring
      const m = Math.round(30 * density), tx = Math.random() * 0.9 - 0.45, tz = Math.random() * 0.9 - 0.45, h = v * 1.3;
      for (let i = 0; i < m; i++) { const th = i / m * 6.283; star(P, x, y, z, Math.cos(th) * h, (Math.cos(th) * tx + Math.sin(th) * tz) * h + 0.3, Math.sin(th) * h, b, b, { n: 2, upTo: 0.4, size: 0.9 }); }
    }
    const m = Math.round(14 * density), w = v * 0.45;    // a pistil in the second colour
    for (let i = 0; i < m; i++) { const c = 1 - 2 * (i + 0.5) / m, q = Math.sqrt(1 - c * c), th = i * 2.39996; P.put(STAR, x, y, z, Math.cos(th) * q * w, c * w + 0.3, Math.sin(th) * q * w, b, b, 0.85, 0.8); }
  }
}
