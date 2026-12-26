// How the dead get about. One rig for everything with two legs, and one library of poses that blend into each other.
import { defineRig, TAU } from './rig.js';

export const lerp = (a, b, k) => a + (b - a) * k;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
/** Frame-rate independent easing toward a target. */
export const ease = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt));
const sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max;

// Standard biped, hips at 0.30, crown of the head about 0.88. Extra joints hang wherever you like.
const BASE = [
  ['root', null, 0, 0, 0], ['body', 'root', 0, 0.3, 0], ['head', 'body', 0, 0.575, 0],
  ['armL', 'body', 0.145, 0.525, 0], ['foreL', 'armL', 0.155, 0.415, 0], ['armR', 'body', -0.145, 0.525, 0], ['foreR', 'armR', -0.155, 0.415, 0],
  ['legL', 'root', 0.075, 0.3, 0], ['shinL', 'legL', 0.075, 0.165, 0], ['legR', 'root', -0.075, 0.3, 0], ['shinR', 'legR', -0.075, 0.165, 0],
];
/** extra: more joints. at: { joint: [x, y, z] } moves pivots of the standard ones. */
export const biped = (extra = [], at = {}) => defineRig(BASE.map(j => at[j[0]] ? [j[0], j[1], ...at[j[0]]] : j).concat(extra));

/** Per-figure memory. Everything the animation remembers between frames lives here. */
export function memory(seed = 0) {
  return { ph: seed * 1.7, goal: seed * 1.7, d: NaN, amp: 0, v: 0, yaw: 0, flash: 0, hp: NaN, max0: 0, grow: 1, cd: NaN, cast: 0, charge: 0, off: seed, age: 0,
    dance: 0, weep: 0, stun: 0, charm: 0, lock: 0, hid: 0, inv: 0, kind: seed & 3 };
}

/**
 * Read an enemy record and advance the memory. Feet are geared to distance actually covered, so nobody ever skates:
 * a slowed guest takes slow steps, a stopped one stops.
 */
export function track(k, en, dt, t, stride) {
  if (!(dt > 0)) dt = 0; if (dt > 0.1) dt = 0.1;
  k.age += dt;
  if (!en) { k.amp = ease(k.amp, 0, 6, dt); return dt; }
  const d = en.d;
  if (d === d && d !== undefined) {
    const step = d - k.d; k.d = d;
    if (abs(step) < 1.2) k.goal += abs(step) * stride;          // NaN and rewinds fail the test and are ignored
    k.ph = abs(k.goal - k.ph) > 9 ? k.goal : ease(k.ph, k.goal, 20, dt);
  }
  const vx = (en.x - en.px) * 30, vy = (en.y - en.py) * 30, v = Math.hypot(vx, vy) || 0;
  if (dt > 0) k.v = ease(k.v, v, 8, dt);
  k.amp = ease(k.amp, k.v > 0.03 ? clamp(0.35 + 0.65 * k.v / (en.spd || 1), 0, 1.35) : 0, 9, dt);
  // Struck: a flash in proportion to the hurt, so a beam simmers and a crate pops.
  const hp = en.hp; if (hp < k.hp) k.flash = max(k.flash, clamp((k.hp - hp) / (en.max || 100) * 7 + 0.06, 0, 0.85)); k.hp = hp;
  k.flash = ease(k.flash, 0, 11, dt);
  if (!k.max0) k.max0 = en.max || 1;
  k.grow = ease(k.grow, clamp(Math.pow((en.max || 1) / k.max0, 0.42), 1, 1.75), 4, dt);
  // The generic ability timer jumps when an ability goes off: strike a pose.
  const cd = en.cd; if (cd === cd && cd !== undefined) { if (abs(cd - k.cd) > 1) k.cast = 1; k.cd = cd; }
  k.cast = max(0, k.cast - dt / 1.5);
  k.dance = ease(k.dance, en.danceT > 0 ? 1 : 0, 10, dt);
  k.weep = ease(k.weep, en.weepT > 0 ? 1 : 0, 6, dt);
  k.stun = ease(k.stun, en.stunT > 0 ? 1 : 0, 12, dt);
  k.lock = ease(k.lock, en.lockT > 0 ? 1 : 0, 8, dt);
  k.charge = ease(k.charge, en.chargeT > 0 ? 1 : 0, 9, dt);
  k.inv = ease(k.inv, en.invT > 0 ? 1 : 0, 9, dt);
  // Charmed guests go home. If the sim has not already turned the heading round, we do.
  const back = en.charmT > 0; k.charm = ease(k.charm, back ? 1 : 0, 6, dt);
  let yaw = 0;
  if (back) yaw = v > 0.02 ? (vx * sin(en.dir) + vy * cos(en.dir) < 0 ? Math.PI : 0) : k.yawTo || 0;
  k.yawTo = yaw; k.yaw = ease(k.yaw, yaw, 9, dt);
  return dt;
}

/** The common walk. o: {swing, lift, waddle, bob, arms, elbow, lean} all optional multipliers. */
export function walk(r, J, k, t, swing = 0.75, waddle = 0.09, bob = 0.045, arms = 0.6, elbow = 0.35) {
  const s = sin(k.ph), c = cos(k.ph), A = k.amp, idle = max(0, 1 - A), br = sin(t * 2.1 + k.off);
  r.rot(J.legL, -s * swing * A, 0, 0); r.rot(J.legR, s * swing * A, 0, 0);
  r.rot(J.shinL, max(0, c) * swing * 1.35 * A, 0, 0); r.rot(J.shinR, max(0, -c) * swing * 1.35 * A, 0, 0);
  r.move(J.root, 0, abs(c) * bob * A, 0); r.turn(J.root, 0, 0, s * waddle * A);
  r.rot(J.body, 0.06 * A + br * 0.012 * idle, s * 0.16 * A, -s * waddle * 0.5 * A);
  r.rot(J.head, -0.15 + br * 0.02, -s * 0.13 * A + sin(t * 0.7 + k.off * 3) * 0.22 * idle, -s * waddle * 0.7 * A);
  r.rot(J.armL, s * arms * A, 0, 0.16 + br * 0.03 * idle); r.rot(J.armR, -s * arms * A, 0, -0.16 - br * 0.03 * idle);
  r.rot(J.foreL, -elbow - max(0, -s) * 0.4 * A, 0, 0); r.rot(J.foreR, -elbow - max(0, s) * 0.4 * A, 0, 0);
}

/** What the party does to people. Call after walk(). `prop` keeps the right hand sensible for figures holding something. */
export function moods(r, J, k, en, dt, t) {
  let w = k.dance;
  if (w > 0.01) {                                       // The Charleston, more or less as danced in 1922
    const b = t * TAU * 1.55 + k.off, s = sin(b), c = cos(b), hop = abs(sin(b)), kick = sin(b * 0.5);
    r.mix(J.legL, -max(0, kick) * 1.25 + max(0, -kick) * 0.35, s * 0.55, 0.2 + s * 0.16, w); r.mix(J.legR, -max(0, -kick) * 1.25 + max(0, kick) * 0.35, -s * 0.55, -0.2 + s * 0.16, w);
    r.mix(J.shinL, max(0, c) * 0.9, 0, 0, w); r.mix(J.shinR, max(0, -c) * 0.9, 0, 0, w);
    r.mix(J.armL, -0.5 - kick * 0.9, 0, 0.85 + s * 0.35, w); r.mix(J.armR, -0.5 + kick * 0.9, 0, -0.85 + s * 0.35, w);
    r.mix(J.foreL, -1.5 + c * 0.5, 0, 0.5, w); r.mix(J.foreR, -1.5 - c * 0.5, 0, -0.5, w);
    r.mix(J.body, 0.16 + hop * 0.1, kick * 0.4, s * 0.14, w); r.mix(J.head, -0.1, -kick * 0.35, -s * 0.22, w);
    r.move(J.root, 0, hop * 0.075 * w, 0); r.turn(J.root, 0, (sin(b * 0.25) * 0.45) * w, s * 0.05 * w);
  }
  w = k.weep * (1 - k.dance);
  if (w > 0.01) {                                       // Such beautiful shirts
    const sob = sin(t * 13 + k.off), heave = max(0, sin(t * 3.1 + k.off));
    r.mix(J.body, 0.34 + heave * 0.12, 0, sob * 0.025, w); r.mix(J.head, 0.42 + heave * 0.16, sin(t * 2.3) * 0.12, sob * 0.035, w);
    r.mix(J.armL, -1.35, 0, -0.32, w * 0.95); r.mix(J.foreL, -1.65 + sob * 0.05, 0, -0.35, w * 0.95);
    r.mix(J.armR, -1.35, 0, 0.32, w * 0.95); r.mix(J.foreR, -1.65 - sob * 0.05, 0, 0.35, w * 0.95);
    r.move(J.root, 0, -(0.045 + 0.015 * heave) * w, 0); r.mix(J.legL, -0.75, 0.1, 0.12, w * 0.6); r.mix(J.shinL, 1.2, 0, 0, w * 0.6); r.mix(J.legR, -0.75, -0.1, -0.12, w * 0.6); r.mix(J.shinR, 1.2, 0, 0, w * 0.6);
  }
  w = k.charm * (1 - k.dance);
  if (w > 0.01) {                                       // Moonstruck: hands clasped, head on one side, a skip in the step
    const sway = sin(t * 2.6 + k.off);
    r.mix(J.armL, -0.95, 0, -0.42, w); r.mix(J.foreL, -1.1, 0, -0.45, w); r.mix(J.armR, -0.95, 0, 0.42, w); r.mix(J.foreR, -1.1, 0, 0.45, w);
    r.mix(J.head, -0.22, sway * 0.2, 0.32 + sway * 0.12, w); r.turn(J.root, 0, 0, sway * 0.09 * w);
    r.move(J.root, 0, abs(sin(k.ph)) * 0.05 * w, 0);
  }
  if (k.yaw > 0.01) r.turn(J.root, 0, k.yaw, 0);
  w = k.stun * (1 - k.dance);
  if (w > 0.01) {                                       // Seeing stars
    const a = t * 6 + k.off;
    r.mix(J.head, -0.12 + sin(a) * 0.3, cos(a) * 0.4, cos(a) * 0.34, w); r.mix(J.body, 0.05, 0, sin(a * 0.5) * 0.12, w);
    r.mix(J.armL, 0.2, 0, 0.55 + sin(a) * 0.2, w); r.mix(J.armR, 0.2, 0, -0.55 + sin(a) * 0.2, w);
    r.turn(J.root, sin(a * 0.5) * 0.08 * w, 0, cos(a * 0.5) * 0.15 * w);
  }
}

/** Arrivals pop, blows squash. Every figure ends its frame here. */
export function finish(r, J, k, t, big) {
  if (big !== 1) r.scale(J.root, big, big, big);
  const a = k.age < 0.4 ? k.age / 0.4 : 1;
  if (a < 1) { const e = 1 + 2.4 * Math.pow(a - 1, 3) + 1.4 * (a - 1) * (a - 1); r.scale(J.root, max(0.05, e), max(0.05, e), max(0.05, e)); }
  if (k.flash > 0.02) r.scale(J.root, 1 + k.flash * 0.1, 1 - k.flash * 0.13, 1 + k.flash * 0.1);
  r.flash = k.flash; r.time = t;
  r.flush();
}
/** Death throes for the view: k from 0 to 1. Topples, flattens, and blows away as sparks. */
export function throes(r, J, m, k, fly, stout, big) {
  const i = J.root * 9, p = r.p; if (m.fell === undefined) { m.fell = p[i + 1]; m.lean = p[i + 5]; }
  p[i + 3] = -k * k * (stout ? 0.12 : 1.3); p[i + 5] = m.lean + k * (stout ? 0.05 : 0.25); p[i + 1] = m.fell - fly * k * k * 0.9; p[i + 7] = big * (stout ? 1 - k * k * 0.55 : 1); p[i + 6] = p[i + 8] = big;
  r.flash = max(0, 0.5 - k * 2); r.dissolve = clamp((k - 0.12) / 0.88) * 1.02;
  r.flush();
}
