// Everything that glitters. createFX(scene, view) -> { handle(event, s), sync(s, alpha, dt), update(dt, s), clear(), setQuality(q) }
//
//   handle   one-off happenings, from game events.
//   sync     whatever the state says is true right now: shots, beams, capsules, zones, icons. Reads s, keeps nothing of it.
//   update   moves the clocks and sends the frame's instances to the GPU. Works in either order with sync, and without it (title screen).
//
// Drawing is about a dozen instanced calls in all, however busy the lawn: see fx/particles.js, batches.js, debris.js, tubes.js.
import { STRUCTS, statRow } from '../data/structures.js';
import { ENEMIES } from '../data/enemies.js';
import { MOON_YIELD } from '../data/goods.js';
import { DT } from '../sim/state.js';
import { HERO } from '../data/abilities.js';
import { T } from './fx/atlas.js';
import { Particles, style, FLAT, RING, TEXT, FLAP } from './fx/particles.js';
import { Sprites, Beams, Decals, B, D } from './fx/batches.js';
import { Debris } from './fx/debris.js';
import { Tubes } from './fx/tubes.js';
import { Clock } from './fx/clock.js';
import { burst } from './fx/fireworks.js';
import { createStagecraft } from './fx/bosses.js';
import { K, GOOD, SHIRTS, ARC, BEAD } from './fx/palette.js';

// ───────────────────────────── particle styles ─────────────────────────────
const SPARK = style({ tile: T.soft, s0: 0.1, s1: 0.03, life: 0.34, hdr: 2.6, grav: -5, drag: 2.5, stretch: 0.03 });
const EMBER = style({ tile: T.soft, s0: 0.075, s1: 0.025, life: 1.3, hdr: 2.4, grav: 0.9, drag: 1.6, turb: 0.25, twinkle: 0.5 });
const GLINT = style({ tile: T.star, s0: 0.42, s1: 0.1, life: 0.2, hdr: 2.6, spin: 3 });
const FLARE = style({ tile: T.soft, s0: 0.55, s1: 0.9, life: 0.13, hdr: 2.2, vary: 0 });
const MOTE = style({ tile: T.soft, s0: 0.09, s1: 0.03, life: 1.0, hdr: 1.8, drag: 1.2, turb: 0.2, fadeIn: 0.15 });
const FOAM = style({ tile: T.drop, s0: 0.085, s1: 0.03, life: 0.5, add: 0.12, alpha: 0.92, hdr: 1.1, grav: -4.5, drag: 1.8 });
const FIZZ = style({ tile: T.bubble, s0: 0.05, s1: 0.13, life: 0.6, add: 0.45, alpha: 0.9, hdr: 1.2, grav: 1.1, drag: 3, turb: 0.12 });
const FROTH = style({ tile: T.puffA, s0: 0.22, s1: 0.62, life: 0.5, add: 0.15, alpha: 0.75, drag: 3, grav: -0.6, spin: 2 });
const WISP = style({ tile: T.puffB, s0: 0.14, s1: 0.5, life: 0.7, add: 0, alpha: 0.3, drag: 2, grav: 0.7, spin: 1.4 });
const STEAM = style({ tile: T.puffA, s0: 0.2, s1: 0.95, life: 2.1, add: 0.12, alpha: 0.42, drag: 0.8, grav: 0.35, turb: 0.35, fadeIn: 0.14, spin: 0.8 });
const SMOKE = style({ tile: T.puffB, s0: 0.24, s1: 1.15, life: 2.6, add: 0, alpha: 0.5, drag: 0.7, grav: 0.3, turb: 0.4, fadeIn: 0.12, spin: 0.7 });
const DUST = style({ tile: T.puffA, s0: 0.22, s1: 0.8, life: 0.85, add: 0, alpha: 0.42, drag: 3, grav: 0.35, fadeIn: 0.05, spin: 1.2 });
const CRUMB = style({ tile: T.drop, s0: 0.08, s1: 0.04, life: 0.9, add: 0, alpha: 1, grav: -5, drag: 1.2 });
const GROUND = style({ tile: T.soft, s0: 1.2, s1: 1.7, life: 0.5, hdr: 0.7, mode: FLAT, vary: 0 });
const WAVE = style({ s0: 0.25, s1: 2, life: 0.5, hdr: 1.4, mode: RING, vary: 0 });
const NOTE = style({ tile: T.note, s0: 0.42, s1: 0.54, life: 1.5, add: 0.25, alpha: 1, hdr: 1.25, grav: 0.35, drag: 1.4, turb: 0.35, fadeIn: 0.08, rot: 0 });
const NOTES = { ...NOTE, tile: T.notes }, CLEF = { ...NOTE, tile: T.clef };
const BAT = style({ tile: T.bat, s0: 0.42, s1: 0.3, life: 1.5, add: 0, alpha: 1, grav: 1.5, drag: 1.0, turb: 0.8, mode: FLAP, rot: 0 });
const FUR = style({ tile: T.fur, s0: 0.22, s1: 0.16, life: 1.1, add: 0, alpha: 1, grav: -1.6, drag: 2.6, turb: 0.4, spin: 5 });
const PETAL = style({ tile: T.petal, s0: 0.13, s1: 0.1, life: 1.6, add: 0, alpha: 1, hdr: 1.1, grav: -1.1, drag: 2, turb: 0.5, spin: 6 });
const CONFETTI = style({ tile: T.confetti, s0: 0.1, s1: 0.08, life: 1.6, add: 0.1, alpha: 1, hdr: 1.2, grav: -1.8, drag: 2.2, turb: 0.5, spin: 9 });
const RAYS = style({ tile: T.rays, s0: 0.8, s1: 2.0, life: 0.5, hdr: 1.6, spin: 0.8, vary: 0 });
const TEARDROP = style({ tile: T.drop, s0: 0.06, s1: 0.05, life: 0.6, add: 0.3, hdr: 1.3, grav: -4 });
const SPEED = style({ tile: T.streak, s0: 0.05, s1: 0.03, life: 0.28, alpha: 0.8, hdr: 0.9, drag: 0.5, stretch: 0.13 });
const DIGIT = style({ s0: 0.52, s1: 0.46, life: 1.15, add: 0, alpha: 1, grav: 0, drag: 2.2, mode: TEXT, vary: 0, hdr: 1.35 });
const FORE = style({ tile: T.fore, s0: 0.75, s1: 0.95, life: 0.8, add: 0, drag: 1.4, mode: TEXT, vary: 0 });
const WET = style({ tile: T.soft, s0: 0.22, s1: 0.34, life: 2.4, add: 0.3, alpha: 0.3, mode: FLAT, fadeIn: 0.1 });
const INWARD = style({ tile: T.star, s0: 0.5, s1: 0.1, life: 0.9, hdr: 2.2, drag: 0.4, spin: 3 });

const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v), pick = a => a[(Math.random() * a.length) | 0];
const PARTY = [K.coral, K.gold, K.lavender, K.apple, K.ivory, K.shine];
const FAMILY_WARMTH = { still: 1, press: 1, foundry: 1, speakeasy: 1, moondish: 1, dredge: 1 };

export function createFX(scene, view) {
  const P = new Particles(7168), O = new Particles(512, { overlay: true, order: 22 });
  const GS = new Sprites(512, { order: 5 }), IS = new Sprites(512, { overlay: true, order: 20 });
  const BM = new Beams(1400, 6), DC = new Decals(72, 3), DB = new Debris(scene), TB = new Tubes(scene, view), CK = new Clock(scene);
  for (const b of [P, O, GS, IS, BM, DC]) scene.add(b.mesh);

  // ── timed things, pooled ──
  const pool = (n, make) => { const a = []; for (let i = 0; i < n; i++) a.push(make()); a.i = 0; a.next = () => { const o = a[a.i]; a.i = (a.i + 1) % n; return o; }; return a; };
  const bolts = pool(14, () => ({ t: 0, life: 0.15, n: 0, p: new Float32Array(13 * 3), seed: 0, w: 1 }));
  const ribbons = pool(320, () => ({ t: 0, life: 1, ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, wa: 0, wb: 0, c: K.white, a: 1, boost: 1 }));
  const columns = pool(8, () => ({ t: 0, life: 1, x: 0, z: 0, w: 1, h: 8, c: K.white, p: 1 }));
  const waves = pool(16, () => ({ t: 0, life: 1, x: 0, z: 0, r: 1, c: K.gold, a: 1 }));
  const later = pool(96, () => ({ t: 0, fn: null, a: 0, b: 0, c: 0, d: 0 }));       // small scheduled encores

  const tills = pool(12, () => ({ t: 0, x: 0, y: 0, z: 0, n: 0, k: 0, late: false })), shown = pool(16, () => ({ t: 0, x: 0, z: 0, lane: 0 }));     // money being counted, and money lately announced
  const finale = { on: false, x: 0, z: 0, rest: 0 };                                // the Grand Finale: where the eight shells are bound

  // ── scratch ──
  const mz = { x: 0, y: 0, z: 0 }, loc = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0 }, hqp = { x: 3, z: 8, w: 4, h: 5 };
  const enById = new Map(), waits = new Map();
  const digits = new Uint8Array(12);
  let time = 0, lastT = null, sdt = 0, filled = false, density = 1, heat = 0, reversing = 0, flicker = 0, lastNight = false, level = null, far = 1;      // far: how much to enlarge lettering and badges when the camera stands back

  // ───────────────────────────── finding things ─────────────────────────────
  const find = (list, id) => { if (id === null || id === undefined) return null; for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; };
  const model = st => (view && view.structObject ? view.structObject(st.id) : null), body = en => (view && view.enemyObject ? view.enemyObject(en.id) : null);
  /** World position of a structure's business end. Models keep userData.muzzle turned to their current heading. */
  function muzzle(st) {
    const o = model(st), m = o && o.userData ? o.userData.muzzle : null;
    if (m && m.length === 3) { mz.x = st.cx + m[0]; mz.y = o.position.y + m[1]; mz.z = st.cy + m[2]; } else { mz.x = st.cx; mz.y = st.size > 1 ? 1.0 : 0.7; mz.z = st.cy; }
    return mz;
  }
  const topOf = st => { const o = model(st), h = o && o.userData ? o.userData.height : 0; return h ? h + 0.36 : st.size > 1 ? 1.75 : 1.35; };
  /** Heights: middle of the body, and just above the hat. Flyers carry their altitude in userData.fly. */
  const midOf = en => { const o = body(en), u = o ? o.userData : null; return en.fly ? (u && u.fly ? u.fly + (u.height || 0.5) * 0.4 : 1.45) : u && u.height ? u.height * 0.5 : en.boss ? 0.85 : 0.45; };
  const headOf = en => { const o = body(en), u = o ? o.userData : null, r = ENEMIES[en.key] ? ENEMIES[en.key].r : 0.3; return (en.fly ? (u && u.fly) || 1.3 : 0) + ((u && u.height) || (en.boss ? 1.1 + r : 0.55 + r)) + 0.16; };
  const flying = (s, id, x, y) => { const e = find(s.enemies, id); if (e) return midOf(e); for (let i = 0; i < s.enemies.length; i++) { const n = s.enemies[i]; if (n.fly && Math.abs(n.x - x) + Math.abs(n.y - y) < 0.6) return 1.4; } return 0.5; };
  const count = n => { const v = n * density; return (v | 0) + (Math.random() < v % 1 ? 1 : 0); };
  /** How many to emit this frame of something that happens `rate` times a second of game time. */
  const flow = rate => { const v = rate * density * sdt; return (v | 0) + (Math.random() < v % 1 ? 1 : 0); };

  // ───────────────────────────── phrases ─────────────────────────────
  /** n sparks leaving a point; dir (dx,dz) optional. */
  function sparks(x, y, z, n, sp, a, b, size = 1, dx = 0, dz = 0, st = SPARK) {
    for (let i = count(n); i > 0; i--) { const th = Math.random() * TAU, u = rand(-0.2, 1), q = Math.sqrt(Math.max(0, 1 - u * u)), v = sp * rand(0.45, 1.1); P.put(st, x, y, z, Math.cos(th) * q * v + dx * sp, u * v, Math.sin(th) * q * v + dz * sp, a, b, size); }
  }
  function puffs(st, x, y, z, n, sp, a, b, size = 1, spread = 0.15) {
    for (let i = count(n); i > 0; i--) { const th = Math.random() * TAU, v = sp * rand(0.3, 1); P.put(st, x + rand(-spread, spread), y + rand(0, spread), z + rand(-spread, spread), Math.cos(th) * v, rand(0.1, 0.6) * sp, Math.sin(th) * v, a, b, size); }
  }
  const ring = (x, z, r, c, life = 1, c2 = c, y = 0.07) => P.put(WAVE, x, y, z, 0, 0, 0, c, c2, r, life);
  const wash = (x, z, r, c, life = 1, c2 = c) => P.put(GROUND, x, 0.05, z, 0, 0, 0, c, c2, r, life);
  const flash = (x, y, z, size, c, life = 1) => { if (view && view.calm) { size *= 0.45; life *= 1.5; } P.put(FLARE, x, y, z, 0, 0, 0, K.white, c, size, life); P.put(GLINT, x, y, z, 0, 0, 0, K.white, c, size, life); };

  /** Floating numerals: prefix glyphs, then the figure. */
  function figure(x, y, z, n, c, size = 1, sign = T.plus, dollar = true, bang = false, life = 1, lane = 0) {
    n = Math.round(Math.abs(n)); let k = 0;
    if (bang) digits[k++] = T.bang;
    let c3 = 0; do { if (c3 && c3 % 3 === 0 && k < 9) digits[k++] = T.comma; digits[k++] = T.d0 + n % 10; n = (n / 10) | 0; c3++; } while (n > 0 && k < 9);
    if (dollar) digits[k++] = T.dollar; if (sign) digits[k++] = sign;
    size *= 0.35 + far * 0.65; const adv = 0.47, w = (k - 1) * adv, vx = lane ? 0 : rand(-0.12, 0.12), hop = lane ? 0 : rand(0, 0.1);
    for (let i = 0; i < k; i++) { DIGIT.tile = digits[k - 1 - i]; O.put(DIGIT, x, y + hop, z, vx, 1.25, 0, c, c, size, life, 0, i * adv - w / 2 + lane); }
  }
  /** Several people dying together are one sum, not five numerals on top of each other. Late additions stand beside the last figure, not over it. */
  function till(x, y, z, n) {
    for (const q of tills) if (q.t > 0 && Math.abs(q.x - x) < 1.4 && Math.abs(q.z - z) < 1.3) { q.n += n; q.k++; q.x += (x - q.x) / q.k; q.z += (z - q.z) / q.k; q.y = Math.max(q.y, y); return; }
    const q = tills.next(); if (q.t > 0) { q.late = true; ringUp(q); } q.t = crowded(x, z) ? 0.42 : 0.13; q.x = x; q.y = y; q.z = z; q.n = n; q.k = 1; q.late = false;
  }
  const crowded = (x, z) => { let c = 0; for (const h of shown) if (h.t > 0 && Math.abs(h.x - x) < 1.6 && Math.abs(h.z - z) < 1.1) c++; return c; };
  function ringUp(q) {
    q.t = 0; if (q.n < 0.5) return; let lane = null;
    for (const l of LANES) { let free = true; for (const h of shown) if (h.t > 0 && h.lane === l && Math.abs(h.x - q.x) < 2 && Math.abs(h.z - q.z) < 1.4) free = false; if (free) { lane = l; break; } }
    if (lane === null) { if (!q.late) { q.late = true; q.t = 0.4; return; } lane = 0; }      // no room beside the others: count a little longer
    const h = shown.next(); h.t = 0.85; h.x = q.x; h.z = q.z; h.lane = lane; figure(q.x, q.y, q.z, q.n, K.gold, 0.84 + Math.min(0.5, q.n / 110), T.plus, true, false, 1, lane);
  }
  const LANES = [0, 2.6, -2.6];
  function coins(x, y, z, n) {
    for (let i = 0; i < n; i++) { const th = Math.random() * TAU, v = rand(0.4, 1.3); DB.coins.spawn(x, y, z, Math.cos(th) * v, rand(3, 4.6), Math.sin(th) * v, rand(0.75, 1.15), rand(0.85, 1.15)); P.put(GLINT, x + Math.cos(th) * v * 0.3, y + 0.9 + rand(-0.2, 0.2), z + Math.sin(th) * v * 0.3, 0, 0, 0, K.gold, K.gold, 0.6, 1.2, rand(0.1, 0.4)); }
  }
  function ribbon(ax, ay, az, bx, by, bz, wa, wb, c, life, a = 1, boost = 1) {
    const r = ribbons.next(); r.t = r.life = life; r.ax = ax; r.ay = ay; r.az = az; r.bx = bx; r.by = by; r.bz = bz; r.wa = wa; r.wb = wb; r.c = c; r.a = a; r.boost = boost;
  }
  function wave(x, z, r, c, life, a = 1) { const w = waves.next(); w.t = w.life = life; w.x = x; w.z = z; w.r = r; w.c = c; w.a = a; }
  function column(x, z, w, c, life, h = 8, power = 1) { const o = columns.next(); o.p = power; o.t = o.life = life; o.x = x; o.z = z; o.w = w; o.c = c; o.h = h; }
  function soon(t, fn, a = 0, b = 0, c = 0, d = 0) { const o = later.next(); o.t = t; o.fn = fn; o.a = a; o.b = b; o.c = c; o.d = d; }
  function throwShirts(x, y, z, n, r, up, life = 2.4) {
    for (let i = count(n); i > 0; i--) { const th = Math.random() * TAU, d = r * Math.sqrt(Math.random()) * 2.6; DB.shirts.spawn(x, y, z, Math.cos(th) * d, up * rand(0.6, 1.2), Math.sin(th) * d, life * rand(0.75, 1.2), rand(0.42, 0.58), pick(SHIRTS), rand(0, 0.06)); }
  }
  function sky(d, kind) { const a = hqp.w * 0.9 + 1.5; burst(P, hqp.x + rand(-a, a), rand(3.6, 5.6), hqp.z + rand(-a, a), rand(1.7, 2.5), { density: d, kind }); }
  const encore = o => sky(o.a, null);

  const SC = createStagecraft({ P, DB, BM, GS, column, flash, wash, soon, coins, figure, shake: n => view && view.shake && view.shake(n), density: () => density });

  // ───────────────────────────── events ─────────────────────────────
  function shotFired(e, s) {
    const st = e.kind === 'hero' ? null : find(s.structs, e.id);
    let x = e.x, y = 0.75, z = e.y; if (st) { const m = muzzle(st); x = m.x; y = m.y; z = m.z; }
    let dx = e.tx - e.x, dz = e.ty - e.y; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    switch (e.kind) {
      case 'champagne': {
        const big = e.branch === 'a' ? 1.9 : 1;
        for (let i = count(7 * big); i > 0; i--) { const v = rand(1.5, 4.2); P.put(FOAM, x, y, z, dx * v + rand(-0.7, 0.7), rand(0.2, 1.7), dz * v + rand(-0.7, 0.7), K.foam, K.foam, rand(0.7, 1.4) * Math.sqrt(big)); }
        P.put(FROTH, x + dx * 0.1, y, z + dz * 0.1, dx * 1.6, 0.3, dz * 1.6, K.foam, K.foam, 0.75 * big);
        P.put(FLARE, x, y, z, 0, 0, 0, K.gold, K.gold, 0.6 * big); break;
      }
      case 'typewriter': case 'hero':
        P.put(GLINT, x + dx * 0.08, y, z + dz * 0.08, 0, 0, 0, K.white, K.amber, 1.25, 0.55); P.put(FLARE, x + dx * 0.12, y, z + dz * 0.12, 0, 0, 0, K.warm, K.amber, 0.75, 0.7);
        sparks(x, y, z, 1.4, 2, K.warm, K.amber, 0.7, dx * 1.3, dz * 1.3);
        if (Math.random() < 0.3) P.put(WISP, x, y, z, dx * 0.5, 0.3, dz * 0.5, K.steam, K.steam, 0.8);
        if (e.kind === 'typewriter' && Math.random() < 0.25) P.put(CONFETTI, x, y, z, -dz * 0.8, 1.6, dx * 0.8, K.ivory, K.ivory, 0.9);   // a page comes out of the carriage
        break;
      case 'jordan':
        ring(st ? st.cx : x, st ? st.cy : z, 0.75, K.white, 1.1); O.put(FORE, x, y + 0.65, z, 0, 0.8, 0, K.ivory, K.ivory, 0.72, 1, 0, 0);
        P.put(FLARE, x, y, z, 0, 0, 0, K.white, K.ice, 0.9); puffs(CRUMB, x, y - 0.3, z, 5, 1.6, K.apple, K.deep, 0.7, 0.05); break;
      case 'haberdasher':
        puffs(WISP, x, y, z, 2, 0.8, K.ivory, K.ivory, 1.1, 0.05);
        for (let i = count(5); i > 0; i--) P.put(CONFETTI, x, y, z, dx * 1.5 + rand(-1, 1), rand(1.4, 3), dz * 1.5 + rand(-1, 1), pick(SHIRTS), K.ivory, 0.8, 0.7);
        P.put(FLARE, x, y, z, 0, 0, 0, K.pink, K.lavender, 0.7); break;
      case 'fireworks':
        P.put(FLARE, x, y, z, 0, 0, 0, K.warm, K.ember, 1.3, 1.4); wash(x, z, 1, K.ember, 0.7);
        sparks(x, y, z, 9, 2.8, K.warm, K.ember, 1, dx * 0.3, dz * 0.3); puffs(SMOKE, x, y, z, 2, 0.7, K.smoke, K.smoke, 0.7, 0.08); break;
      default: P.put(GLINT, x, y, z, 0, 0, 0, K.white, K.gold, 0.8);
    }
  }
  function struck(e, s) {
    const y = flying(s, e.id, e.x, e.y), x = e.x + rand(-0.08, 0.08), z = e.y + rand(-0.08, 0.08);
    switch (e.kind) {
      case 'champagne':
        for (let i = count(5); i > 0; i--) P.put(FIZZ, x, y, z, rand(-1.3, 1.3), rand(0, 1.6), rand(-1.3, 1.3), K.foam, K.gold, rand(0.7, 1.3));
        puffs(FOAM, x, y, z, 4, 2.4, K.foam, K.foam, 0.9, 0.05); if (Math.random() < 0.55) DB.corks.spawn(x, y, z, rand(-1.6, 1.6), rand(1.6, 3.2), rand(-1.6, 1.6), rand(0.7, 1.1), 0.9); break;
      case 'typewriter': case 'hero':
        sparks(x, y, z, 2.5, 3.2, K.ice, K.moon, 0.75); if (Math.random() < 0.5) P.put(GLINT, x, y, z, 0, 0, 0, K.white, K.moon, 0.7); break;
      case 'jordan':
        flash(x, y, z, 1.5, K.ice, 1.3); sparks(x, y, z, 9, 4, K.white, K.ice, 0.9); ring(x, z, 0.8, K.white, 0.9);
        DB.golf.spawn(x, y, z, rand(-1.6, 1.6), rand(2.6, 4), rand(-1.6, 1.6), 1.2, 1); puffs(DUST, x, y - 0.1, z, 2, 1, K.dust, K.dust, 0.8); break;
      case 'garage':
        flash(x, y, z, 1.6, K.gold, 1.2); sparks(x, y, z, 8, 4.4, K.warm, K.amber); puffs(DUST, x, 0.15, z, 4, 2, K.dust, K.dust, 1.1); break;
      case 'chandelier': sparks(x, y, z, 2, 2.6, K.ice, K.violet, 0.7); break;
      case 'fireworks': sparks(x, y, z, 2, 2.4, K.warm, K.ember, 0.8); break;
      case 'haberdasher': break;
      default: P.put(GLINT, x, y, z, 0, 0, 0, K.white, e.type === 'moon' ? K.moon : K.gold, 0.7);
    }
    if (e.crit) {
      flash(x, y, z, 2.1, K.gold, 1.6); P.put(RAYS, x, y, z, 0, 0, 0, K.warm, K.amber, 0.65, 0.7);
      if (!crowded(e.x, e.y)) { const h = shown.next(); h.t = 0.45; h.x = e.x; h.z = e.y; h.lane = 0; figure(e.x, y + 0.75, e.y, e.n, K.coral, 1.1, 0, false, true, 0.8); }
    }
  }
  function landed(e) {
    const x = e.x, z = e.y;
    if (e.kind === 'fireworks') {
      heat += 1; const d = density * (heat > 3 ? 0.5 : heat > 1.5 ? 0.72 : 1);
      if (e.branch === 'b') { burst(P, x, 0.7, z, e.r * 1.05, { kind: 5, density: d, duet: [K.amber, K.red] }); burst(P, x, 1.0, z, e.r * 0.8, { kind: 0, density: d * 0.4, duet: [K.orange, K.gold] }); }
      else if (e.branch === 'a') burst(P, x, rand(1.3, 2.6), z, e.r * rand(1.05, 1.3), { density: d });
      else burst(P, x, 1.35, z, e.r * 1.1, { density: d * 0.9 });
    } else if (e.kind === 'haberdasher') {
      throwShirts(x, 0.6, z, 6, e.r, 2.6, 1.55); ring(x, z, e.r * 1.05, K.pink, 1.1, K.lavender); wash(x, z, e.r * 1.2, K.lavender, 1.2);
      for (let i = count(12); i > 0; i--) P.put(CONFETTI, x, 0.5, z, rand(-2.6, 2.6), rand(1, 3.4), rand(-2.6, 2.6), pick(SHIRTS), K.ivory, 0.9);
      if (e.branch === 'b') { flash(x, 0.5, z, 2, K.ivory, 1.5); puffs(DUST, x, 0.2, z, 7, 2.4, K.ivory, K.ivory, 1, 0.3); }                 // starch
      if (e.branch === 'a') sparks(x, 0.5, z, 10, 3, K.blue, K.violet, 1.1);
    } else if (e.kind === 'champagne') {
      flash(x, 0.5, z, 2, K.gold, 1.3); ring(x, z, e.r, K.foam, 0.9, K.gold); puffs(FROTH, x, 0.4, z, 6, 2.6, K.foam, K.foam, 1.1, 0.2);
      puffs(FOAM, x, 0.45, z, 14, 4.2, K.foam, K.foam, 1.2, 0.1); for (let i = count(9); i > 0; i--) P.put(FIZZ, x, 0.5, z, rand(-2.4, 2.4), rand(0.4, 2.4), rand(-2.4, 2.4), K.foam, K.gold, rand(1, 1.8));
      for (let i = 0; i < 3; i++) DB.corks.spawn(x, 0.5, z, rand(-3, 3), rand(2.5, 4.4), rand(-3, 3), 1.2, 0.9);
    } else { flash(x, 0.5, z, 1.6, K.gold); ring(x, z, e.r || 1, K.gold); sparks(x, 0.5, z, 12, 4, K.warm, K.gold); }
  }
  function lightning(e, s) {
    const b = bolts.next(), n = Math.min(12, e.pts.length); b.n = n; b.t = b.life = e.branch === 'b' ? 0.2 : 0.16; b.seed = (Math.random() * 1e6) | 0; b.w = e.branch === 'b' ? 1.45 : 1;
    let st = find(s.structs, e.id); if (!st) for (const q of s.structs) if (q.key === 'chandelier' && Math.hypot(q.cx - e.pts[0][0], q.cy - e.pts[0][1]) < 0.7) { st = q; break; }
    for (let i = 0; i < n; i++) {
      const p = e.pts[i]; let x = p[0], z = p[1], y = 0.5;
      if (i === 0 && st) { const m = muzzle(st); x = m.x; y = m.y; z = m.z; P.put(FLARE, x, y, z, 0, 0, 0, K.white, K.violet, 1.7, 1.3); P.put(GLINT, x, y, z, 0, 0, 0, K.white, K.ice, 1.6, 0.9); }
      else { y = flying(s, null, x, z); P.put(FLARE, x, y, z, 0, 0, 0, K.ice, K.violet, 0.95, 1.3); sparks(x, y, z, 3, 3, K.ice, K.violet, 0.8); wash(x, z, 0.7, K.violet, 0.6); }
      b.p[i * 3] = x; b.p[i * 3 + 1] = y; b.p[i * 3 + 2] = z;
    }
  }
  function died(e) {
    const x = e.x, z = e.y, def = ENEMIES[e.key] || {}, y = def.fly ? 1.4 : 0.45, cash = e.cash || 0;
    if (e.boss) { SC.exit(e.key, x, z, cash); return; }
    if (def.human) { DB.badges.spawn(x, 0.6, z, rand(-0.8, 0.8), 3.2, rand(-0.8, 0.8), 2.6, 1.25); puffs(DUST, x, 0.2, z, 4, 1.2, K.dust, K.dust, 0.9); P.put(GLINT, x, 0.9, z, 0, 0, 0, K.gold, K.gold, 1, 1.5, 0.25); }
    else if (def.family === 'wolf') {
      for (let i = count(11); i > 0; i--) P.put(FUR, x, y, z, rand(-2.4, 2.4), rand(0.6, 2.8), rand(-2.4, 2.4), K.fur, Math.random() < 0.3 ? K.dust : K.fur, rand(0.8, 1.5));
      if (e.key === 'wolf') for (let i = 0; i < 3; i++) DB.balls.spawn(x, 0.5, z, rand(-1.8, 1.8), rand(2, 3.8), rand(-1.8, 1.8), rand(1.4, 2.2), 1);
      puffs(DUST, x, 0.2, z, 4, 1.6, K.dust, K.dust, 1); sparks(x, y, z, 4, 2.6, K.ice, K.moon);
    } else if (def.family === 'oldmoney') {
      const big = e.key === 'oldmoney' || e.key === 'dowager' ? 1.35 : 1;
      for (let i = count(5 * big); i > 0; i--) { const a = Math.random() * TAU, v = rand(0.7, 2); P.put(BAT, x, y, z, Math.cos(a) * v, rand(1, 2.4), Math.sin(a) * v, K.bat, K.bat, rand(0.7, 1.1) * big); }
      puffs(SMOKE, x, y - 0.1, z, 4 * big, 1.2, K.soot, K.smoke, 0.75, 0.15); sparks(x, y, z, 9 * big, 2.3, K.ember, K.red, 0.85, 0, 0, EMBER); P.put(FLARE, x, y, z, 0, 0, 0, K.amber, K.blood, 1.1, 1.5);
    } else {        // ash, and whatever the Sound gives back
      const wet = e.key === 'drowned', a = wet ? K.shine : K.ash, b = wet ? K.blue : K.ashDark;
      puffs(DUST, x, y - 0.15, z, 8, 1.7, a, b, 1.15, 0.2);
      if (wet) { puffs(FOAM, x, y, z, 12, 3, K.shine, K.moon, 1, 0.1); ring(x, z, 0.8, K.shine, 1); } else for (let i = count(7); i > 0; i--) DB.clods.spawn(x + rand(-0.15, 0.15), rand(0.2, 0.75), z + rand(-0.15, 0.15), rand(-1.5, 1.5), rand(0.5, 2.4), rand(-1.5, 1.5), rand(0.7, 1.4), rand(0.6, 1.2), K.ash);
      if (e.key === 'hearse') { for (let i = 0; i < 16; i++) P.put(PETAL, x, 0.8, z, rand(-2.5, 2.5), rand(1.5, 4), rand(-2.5, 2.5), i % 3 ? K.blood : K.ivory, K.blood, 1.4); flash(x, 0.6, z, 2, K.amber, 1.4); }
    }
    if (cash > 0) { coins(x, y + 0.1, z, Math.min(7, 1 + Math.floor(cash / 7))); till(x, y + 0.7, z, cash); }
  }
  const HANDLERS = {
    shot: shotFired, hit: struck, boom: landed, chain: lightning, death: died,
    aura(e, s) {
      const st = find(s.structs, e.id), warm = st && st.branch === 'b' ? K.coral : K.gold; wave(e.x, e.y, e.r, warm, 0.95, 1); wave(e.x, e.y, e.r * 0.72, K.warm, 0.7, 0.55);
      const n = count(st && st.branch === 'a' ? 14 : 9);
      for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(-0.2, 0.2), v = rand(1.6, 3.2); P.put(i % 5 === 0 ? CLEF : i % 2 ? NOTE : NOTES, e.x + Math.cos(a) * 0.4, 1.0, e.y + Math.sin(a) * 0.4, Math.cos(a) * v, rand(0.7, 1.5), Math.sin(a) * v, pick(PARTY), K.gold, rand(0.85, 1.2)); }
    },
    smite(e, s) {
      const x = e.x, z = e.y; column(x, z, 1.05, K.blue, 0.7, 11); flash(x, 0.5, z, 2.2, K.ice, 2); ring(x, z, 1.7, K.white, 1.2, K.moon); ring(x, z, 1.0, K.gold, 0.9); wash(x, z, 2, K.blue, 1.5);
      for (let i = count(26); i > 0; i--) { const a = Math.random() * TAU, r = rand(0.1, 0.6); P.put(MOTE, x + Math.cos(a) * r, rand(0, 1.4), z + Math.sin(a) * r, Math.cos(a) * 0.6, rand(1.5, 5), Math.sin(a) * 0.6, K.white, K.moon, rand(1, 1.8), rand(0.6, 1.2)); }
      const st = find(s.structs, e.id); if (st) { const m = muzzle(st); P.put(GLINT, m.x, m.y, m.z, 0, 0, 0, K.white, K.blue, 3, 2); }
    },
    car(e, s) { const x = e.x !== undefined ? e.x : 0, z = e.y; if (e.x === undefined) return; puffs(DUST, x, 0.15, z, 9, 2.2, K.dust, K.dust, 1.2, 0.3); P.put(FLARE, x, 0.5, z, 0, 0, 0, K.gold, K.gold, 1.8, 1.6); },
    execute(e) {
      const x = e.x, z = e.y; flash(x, 0.6, z, 2, K.green, 2); P.put(RAYS, x, 0.7, z, 0, 0, 0, K.green, K.honey, 1.2, 1.2); ring(x, z, 1.2, K.green, 1.2, K.gold); ring(x, z, 0.7, K.white, 0.8);
      for (let i = 0; i < 18; i++) P.put(CONFETTI, x, 0.7, z, rand(-2, 2), rand(2, 4.6), rand(-2, 2), pick(PARTY), K.ivory, 1.1);
      sparks(x, 0.6, z, 16, 4.2, K.white, K.green);
    },
    again(e, s) { const st = find(s.structs, e.id); if (!st) return; ring(st.cx, st.cy, 0.9, K.green, 1); const y = topOf(st); DIGIT.tile = T.times; O.put(DIGIT, st.cx, y, st.cy, 0, 1, 0, K.green, K.green, 0.95, 0.8, 0, -0.23); DIGIT.tile = T.d0 + 2; O.put(DIGIT, st.cx, y, st.cy, 0, 1, 0, K.green, K.green, 0.95, 0.8, 0, 0.23); },
    spawn(e, s) {
      const x = e.x, z = e.y, def = ENEMIES[e.key] || {};
      if (!def.boss) { if (def.fly) return; if (e.key === 'drowned') ring(x, z, 0.6, K.blue, 1.2); else puffs(DUST, x, 0.1, z, 2, 0.8, K.smoke, K.smoke, 0.9); return; }
      const c = SC.hue(e.key);
      column(x, z, 2.4, c, 1.5, 12, 0.6); flash(x, 1, z, 2.2, c, 3); wash(x, z, 4.5, c, 3.2);
      for (let i = 0; i < 4; i++) P.put(WAVE, x, 0.08, z, 0, 0, 0, c, c, 1.6 + i * 1.1, 1.5 + i * 0.35, i * 0.16);
      for (let i = 0; i < 44; i++) { const a = i / 44 * TAU * 3, r = 2.6 - i / 44 * 1.8; P.put(EMBER, x + Math.cos(a) * r, 0.1 + i * 0.045, z + Math.sin(a) * r, -Math.sin(a) * 2.4, 1.2, Math.cos(a) * 2.4, K.warm, c, 1.5, 1, i * 0.02); }
      SC.enter(e.key, x, z);
      puffs(SMOKE, x, 0.2, z, 12, 2.4, K.soot, K.smoke, 1.8, 0.8);
      const b = bolts.next(); b.n = 2; b.t = b.life = 0.32; b.seed = (Math.random() * 1e6) | 0; b.w = 2.4; b.p[0] = x + rand(-1, 1); b.p[1] = 9; b.p[2] = z + rand(-1, 1); b.p[3] = x; b.p[4] = 0.3; b.p[5] = z;
    },
    leak(e, s) {
      setHouse(s); const hx = hqp.x, hz = hqp.z, x = e.x !== undefined ? e.x : hx, z = e.y !== undefined ? e.y : hz, big = Math.min(2, 0.8 + (e.n || 1) * 0.08);
      for (let i = 0; i < 3; i++) P.put(WAVE, hx, 0.09, hz, 0, 0, 0, K.coral, i ? K.blood : K.coral, (2.6 + i * 1.1) * big, 1.5, i * 0.12);
      wash(hx, hz, 5 * big, K.coral, 1.8, K.blood); flash(x, 0.8, z, 2.6, K.coral, 2); sparks(x, 0.7, z, 16, 4, K.coral, K.blood, 1.1); flicker = 1.1;
      DIGIT.tile = T.minus; const n = Math.round(e.n || 1); figure(x, 1.7, z, n, K.badText, 1.5, T.minus, false, false, 1.2);
    },
    bats(e) { const x = e.x, z = e.y; flash(x, 0.9, z, 3.4, K.blood, 2.2); ring(x, z, 2, K.blood, 1.4, K.violet); puffs(SMOKE, x, 0.6, z, 12, 2, K.soot, K.smoke, 1.5, 0.4); for (let i = 0; i < 30; i++) { const a = Math.random() * TAU, v = rand(1.5, 4.6); P.put(BAT, x, rand(0.4, 1.5), z, Math.cos(a) * v, rand(0.6, 3), Math.sin(a) * v, K.bat, K.bat, rand(0.8, 1.5), 1.3); } },
    howl(e) { for (let i = 0; i < 4; i++) P.put(WAVE, e.x, 0.08 + i * 0.02, e.y, 0, 0, 0, K.moon, K.amber, 2.2 + i * 1.3, 1.6, i * 0.16); flash(e.x, 1.5, e.y, 2, K.moon, 2); wash(e.x, e.y, 3.4, K.amber, 2); },
    song(e) { for (let i = 0; i < 3; i++) P.put(WAVE, e.x, 0.08, e.y, 0, 0, 0, K.lavender, K.violet, e.r * (0.55 + i * 0.25), 1.8, i * 0.2); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, v = rand(1.8, 4); P.put(i % 2 ? NOTE : NOTES, e.x, 1.2, e.y, Math.cos(a) * v, rand(0.4, 1.4), Math.sin(a) * v, K.lavender, K.violet, 1.1, 1.2, rand(0, 0.4)); } },
    boxes(e) { puffs(DUST, e.x, 0.15, e.y, 9, 2, K.dust, K.dust, 1.2, 0.5); ring(e.x, e.y, 1.3, K.dust, 1); for (let i = 0; i < 10; i++) DB.clods.spawn(e.x, 0.3, e.y, rand(-2, 2), rand(1.5, 3.5), rand(-2, 2), 1.2, 1, K.rust); },
    shed(e) { puffs(SMOKE, e.x, 0.8, e.y, 12, 2.6, K.ash, K.ashDark, 1.7, 0.5); ring(e.x, e.y, 1.8, K.dust, 1.2); for (let i = 0; i < 16; i++) DB.clods.spawn(e.x, 0.9, e.y, rand(-3, 3), rand(1.5, 4.5), rand(-3, 3), rand(1, 1.7), rand(0.8, 1.7), K.ash); },
    padlock(e, s) { const st = find(s.structs, e.id); if (!st) return; ring(st.cx, st.cy, st.size, K.red, 1, K.coral); sparks(st.cx, topOf(st), st.cy, 8, 2.5, K.steel, K.coral); flash(st.cx, topOf(st), st.cy, 1.4, K.coral, 1.4); },
    reveal(e, s) { const en = find(s.enemies, e.id); if (!en) return; ring(en.x, en.y, 0.7, K.green, 1); sparks(en.x, 0.5, en.y, 6, 1.6, K.shine, K.green); },
    herodown(e, s) { const h = s.hero; if (!h) return; const x = e.x ?? h.x, z = e.y ?? h.y; ring(x, z, 1.4, K.coral, 1.4); for (let i = 0; i < 16; i++) P.put(PETAL, x, 0.7, z, rand(-1.4, 1.4), rand(0.8, 2.6), rand(-1.4, 1.4), K.pink, K.coral, 1.2, 1.2); puffs(DUST, x, 0.2, z, 5, 1.4, K.dust, K.dust); },
    heroup(e, s) { const h = s.hero; if (!h) return; const x = e.x ?? h.x, z = e.y ?? h.y; ring(x, z, 1.2, K.gold, 1.2); wash(x, z, 1.4, K.gold, 1.4); for (let i = 0; i < 16; i++) P.put(MOTE, x + rand(-0.4, 0.4), 0.1, z + rand(-0.4, 0.4), 0, rand(0.8, 2.2), 0, K.warm, K.gold, 1.4); },
    ability(e) {
      const { x, y: z } = e, r = e.r || 2;
      if (e.key === 'smile') { ring(x, z, r * 1.1, K.gold, 1.2); flash(x, 0.6, z, 1.6, K.honey, 1.6); P.put(RAYS, x, 0.6, z, 0, 0, 0, K.gold, K.honey, r * 0.8, 1.2); for (let i = count(30); i > 0; i--) { const a = Math.random() * TAU, q = rand(0.5, 1) * r; P.put(MOTE, x + Math.cos(a) * 0.3, 0.3, z + Math.sin(a) * 0.3, Math.cos(a) * q * 1.6, rand(0.3, 1.4), Math.sin(a) * q * 1.6, K.warm, K.gold, 1.5, 1.4); } }
      if (e.key === 'shirts') { throwShirts(x, 3.4, z, 15, r, 0.9, 3.2); ring(x, z, r, K.coral, 1.2, K.lavender); }
      if (e.key === 'light') soon(0.42, o => { ring(o.a, o.b, o.c * 1.6, K.white, 1.3, K.green); ring(o.a, o.b, o.c * 1.05, K.green, 1.0); flash(o.a, 0.5, o.b, 3, K.green, 2.4); wash(o.a, o.b, o.c * 2, K.green, 1.8); sparks(o.a, 0.3, o.b, 24, 5, K.white, K.green, 1.1); }, x, z, r);
    },
    rewind() {
      CK.start(); reversing = 0.85; for (const a of [bolts, ribbons, columns, waves, later, tills, shown]) for (const o of a) o.t = 0; SC.clear(); finale.on = false; lastT = null; waits.clear(); flicker = 0;
      for (let i = 0; i < 70; i++) { const a = i / 70 * TAU * 2, r = rand(6, 11), sp = r * 1.05; O.put(INWARD, 14 + Math.cos(a) * r, 0.6 + rand(0, 1.6), 9 + Math.sin(a) * r, -Math.cos(a) * sp + Math.sin(a) * sp * 0.7, rand(-0.2, 0.5), -Math.sin(a) * sp - Math.cos(a) * sp * 0.7, K.gold, K.green, 1, 1, i * 0.008); }
    },
    made(e, s) { const st = find(s.structs, e.id), c = GOOD[e.good]; if (!st || !c) return; const y = topOf(st) - 0.25; P.put(FLARE, st.cx, y, st.cy, 0, 0.3, 0, c, c, st.size > 1 ? 0.95 : 0.6, 1.8); if (st.size > 1) for (let i = count(3); i > 0; i--) P.put(MOTE, st.cx + rand(-0.3, 0.3), y - 0.2, st.cy + rand(-0.3, 0.3), 0, rand(0.6, 1.4), 0, c, c, 1.2); },
    sale(e, s) { const x = e.x, z = e.y; if (x === undefined) return; const c = GOOD[e.good] || K.gold; coins(x, 1, z, Math.min(4, 1 + Math.floor((e.cash || 0) / 8))); till(x, 1.6, z, e.cash || 0); P.put(FLARE, x, 1, z, 0, 0, 0, c, c, 0.9, 1.4); },
    cash(e, s) { let x = e.x, z = e.y; if (x === undefined || !e.n) return; if (e.n > 0) coins(x, 0.6, z, Math.min(6, 1 + Math.floor(e.n / 10))); if (e.n > 0) till(x, 1.2, z, e.n); else figure(x, 1.2, z, e.n, K.badText, 0.95, T.minus); },
    press(e, s) { const st = find(s.structs, e.id); if (!st) return; const m = muzzle(st), y = Math.max(0.7, m.y); ring(st.cx, st.cy, 0.9, K.citrus, 0.8); for (let i = count(12); i > 0; i--) P.put(FOAM, st.cx, y, st.cy, rand(-1.9, 1.9), rand(1.4, 3.4), rand(-1.9, 1.9), i % 3 ? K.citrus : K.lime, K.citrus, 0.95); P.put(FLARE, st.cx, y, st.cy, 0, 0, 0, K.gold, K.citrus, 1); },
    built(e, s) {
      const st = find(s.structs, e.id); if (!st) return; const x = st.cx, z = st.cy, n = st.size || 1; ring(x, z, 0.75 * n, K.gold, 1.1); wash(x, z, n, K.gold, 1.2);
      for (let i = count(9 * n); i > 0; i--) { const a = Math.random() * TAU; P.put(DUST, x + Math.cos(a) * n * 0.45, 0.08, z + Math.sin(a) * n * 0.45, Math.cos(a) * 1.5, 0.2, Math.sin(a) * 1.5, K.dust, K.dust, 0.7); }
      for (let i = count(8 * n); i > 0; i--) P.put(GLINT, x + rand(-0.45, 0.45) * n, rand(0.2, 1.1), z + rand(-0.45, 0.45) * n, 0, 0.4, 0, K.warm, K.gold, 0.6, 1.4, rand(0, 0.35));
    },
    upgraded(e, s) {
      const st = find(s.structs, e.id); if (!st) return; const x = st.cx, z = st.cy, n = st.size || 1, c = st.lvl >= 3 ? K.green : K.gold;
      for (let i = 0; i < 3; i++) P.put(WAVE, x, 0.1 + i * 0.35, z, 0, 1.4, 0, c, c, 0.7 * n, 1.2, i * 0.1);
      column(x, z, 0.8 * n, c, 0.7, 4.5, 0.42); P.put(RAYS, x, 0.8, z, 0, 0, 0, c, c, 0.9 * n, 1.2); for (let i = count(22 * n); i > 0; i--) { const a = Math.random() * TAU, r = 0.5 * n; P.put(MOTE, x + Math.cos(a) * r, rand(0, 0.5), z + Math.sin(a) * r, 0, rand(1.2, 3.4), 0, K.warm, c, 1.5, 1, rand(0, 0.25)); }
      if (st.lvl >= 3) for (let i = 0; i < 16; i++) P.put(CONFETTI, x, 1, z, rand(-1.8, 1.8), rand(1.5, 3.8), rand(-1.8, 1.8), pick(PARTY), K.ivory, 1);
    },
    sold(e) { const n = e.size || 1, x = e.x + (n - 1) / 2, z = e.y + (n - 1) / 2; puffs(DUST, x, 0.2, z, 9 * n, 1.8, K.dust, K.dust, 1.1, 0.3 * n); coins(x, 0.5, z, 5 * n); ring(x, z, 0.8 * n, K.dust); for (let i = 0; i < 6 * n; i++) DB.clods.spawn(x, 0.4, z, rand(-1.6, 1.6), rand(1.2, 3), rand(-1.6, 1.6), 1, 0.9, K.brass); },
    dusk(e, s) { setHouse(s); ring(hqp.x, hqp.z, 5, K.gold, 2.4, K.lavender); wash(hqp.x, hqp.z, 6, K.amber, 3); for (let i = 0; i < 40; i++) P.put(MOTE, hqp.x + rand(-3, 3), rand(0.2, 1.5), hqp.z + rand(-3, 3), rand(-0.3, 0.3), rand(0.5, 1.4), rand(-0.3, 0.3), K.warm, K.gold, 1.6, 2.2, rand(0, 0.8)); },
    dawn(e, s) { setHouse(s); ring(hqp.x, hqp.z, 9, K.orange, 3, K.pink); for (let i = 0; i < 70; i++) P.put(PETAL, hqp.x + rand(-5, 5), rand(2, 5), hqp.z + rand(-5, 5), rand(0.2, 0.9), 0, rand(-0.3, 0.3), pick(PARTY), K.gold, 1.1, 2.2, rand(0, 1.4)); },
    won(e, s) { setHouse(s); for (let i = 0; i < 18; i++) soon(0.1 + i * 0.32 + rand(0, 0.15), encore, i % 6 === 5 ? 1 : 0.7); for (let i = 0; i < 80; i++) P.put(CONFETTI, hqp.x + rand(-5, 5), rand(3, 6), hqp.z + rand(-5, 5), rand(-0.5, 0.5), 0, rand(-0.5, 0.5), pick(PARTY), K.ivory, 1.3, 2, rand(0, 2)); },
    lost(e, s) { setHouse(s); flicker = 3; for (let i = 0; i < 4; i++) P.put(WAVE, hqp.x, 0.1, hqp.z, 0, 0, 0, K.blood, K.blood, 3 + i * 1.6, 2.4, i * 0.25); puffs(SMOKE, hqp.x, 1, hqp.z, 26, 2, K.soot, K.smoke, 2.4, 1.6); for (let i = 0; i < 24; i++) P.put(BAT, hqp.x + rand(-1.5, 1.5), rand(0.5, 3), hqp.z + rand(-1.5, 1.5), rand(-2.4, 2.4), rand(0.6, 2.4), rand(-2.4, 2.4), K.bat, K.bat, 1.5, 1.8, rand(0, 1)); },
    margin(e, s) { setHouse(s); figure(hqp.x, 2.6, hqp.z, e.cash || 0, K.badText, 1.3, T.minus); },
  };
  function setHouse(s) { const q = s && s.structs && s.structs[0]; if (q && q.kind === 'hq') { hqp.x = q.cx; hqp.z = q.cy; hqp.w = q.w; hqp.h = q.h; } }

  // ───────────────────────────── continuous things ─────────────────────────────
  /** Where the green light shines from: the world may tell us, otherwise far out on the bay. */
  function beacon() { const g = view && view.greenLight; if (g && Number.isFinite(g.x)) { mz.x = g.x; mz.y = g.y; mz.z = g.z; } else { mz.x = 32; mz.y = 3.2; mz.z = 8; } return mz; }

  /** Every fifth volley is the last one: the mortar announces it, and when the eighth shell is down a crown opens over the lot. */
  let finaleN = 0;
  function finaleOpens(q, s) {
    finale.on = true; const st = find(s.structs, q.from); if (!st) return; const m = muzzle(st), x = m.x, y = m.y, z = m.z;
    P.put(FLARE, x, y, z, 0, 0, 0, K.white, K.gold, 3, 2); P.put(RAYS, x, y, z, 0, 0, 0, K.gold, K.coral, 1.1, 1.4); ring(st.cx, st.cy, 1.6, K.gold, 1.5, K.coral); puffs(SMOKE, x, y, z, 6, 1.6, K.smoke, K.smoke, 0.9, 0.12);
    for (let i = count(26); i > 0; i--) P.put(SPARK, x, y, z, rand(-1, 1), rand(4, 8), rand(-1, 1), K.white, pick(PARTY), 1.2, 2);
  }
  function finaleCloses() {
    finale.on = false; if (finale.rest > 0) return; finale.rest = 1.2; const x = finale.x, z = finale.z;
    burst(P, x, 3.3, z, 3.1, { kind: 2, density: density * 0.9 }); burst(P, x, 2.9, z, 2.3, { kind: 3, density: density * 0.8, duet: CROWN });
    for (let i = 0; i < 3; i++) P.put(WAVE, x, 0.08, z, 0, 0, 0, K.gold, i ? K.coral : K.gold, 2.6 + i * 1.1, 1.8, i * 0.13);
    wash(x, z, 4.2, K.gold, 2.6, K.coral); for (let i = count(30); i > 0; i--) P.put(CONFETTI, x + rand(-2, 2), rand(2.4, 3.8), z + rand(-2, 2), rand(-0.5, 0.5), 0, rand(-0.5, 0.5), pick(PARTY), K.ivory, 1.1, 1.3, rand(0, 0.6));
    if (view && view.shake) view.shake(0.24);
  }
  const CROWN = [{ r: 1, g: 0.13, b: 0.06 }, { r: 0.04, g: 1, b: 0.34 }];
  function drawShot(q, s, alpha) {
    const x = q.px + (q.x - q.px) * alpha, y = q.pz + (q.z - q.pz) * alpha, z = q.py + (q.y - q.py) * alpha;
    let vx = q.x - q.px, vy = q.z - q.pz, vz = q.y - q.py; const stp = Math.hypot(vx, vy, vz) || 1e-4, moved = stp * sdt / DT; vx /= stp; vy /= stp; vz /= stp;
    switch (q.kind) {
      case 'champagne': {
        const k = q.branch === 'a' ? 1.9 : 1; DB.corks.pose(x, y, z, time * 19, Math.atan2(vx, vz), 0, 1.15 * k);
        for (let i = Math.min(6, count(moved * 4.5 * k)); i > 0; i--) { const u = Math.random() * moved; P.put(FOAM, x - vx * u, y - vy * u, z - vz * u, rand(-0.4, 0.4), rand(-0.1, 0.6), rand(-0.4, 0.4), K.foam, K.foam, rand(0.6, 1.1) * Math.sqrt(k), 0.7); }
        BM.add(B.ribbon, x - vx * 0.55, y - vy * 0.55, z - vz * 0.55, 0.02, x, y, z, 0.09 * k, K.foam, 1, 0.5, 0, 0, 0.3); break;
      }
      case 'typewriter': case 'hero': {
        const L = q.crit ? 1.3 : 0.85, back = Math.min(L, q.t * 20), c = q.crit ? K.gold : q.kind === 'hero' ? K.gold : K.moon;
        BM.add(B.tracer, x - vx * back, y - vy * back, z - vz * back, 0.02, x, y, z, q.crit ? 0.2 : 0.13, c, 1.9, 1); GS.add(T.soft, x, y, z, q.crit ? 0.42 : 0.24, c, 1.5); break;
      }
      case 'jordan':
        DB.golf.pose(x, y, z, 0, 0, 0, 1.25); GS.add(T.soft, x, y, z, 0.5, K.ice, 1.1); if (moved > 0.01) ribbon(x - vx * moved * 1.04, y - vy * moved * 1.04, z - vz * moved * 1.04, x, y, z, 0.075, 0.075, K.ice, 0.55, 0.95, 1.5); break;
      case 'haberdasher':
        for (let i = 0; i < 3; i++) DB.shirts.pose(x - vx * i * 0.2 + Math.sin(q.id + i * 2.1) * 0.13, y - vy * i * 0.2 + i * 0.04, z - vz * i * 0.2 + Math.cos(q.id * 1.7 + i) * 0.13, time * (5 + i) + i, q.id + time * 3, time * (4 - i) + q.id, 0.66, SHIRTS[(q.id + i * 2) % SHIRTS.length], q.id + i * 2, 1.3);
        for (let i = flow(16); i > 0; i--) P.put(CONFETTI, x, y, z, rand(-0.5, 0.5), rand(-0.3, 0.5), rand(-0.5, 0.5), pick(SHIRTS), K.ivory, 0.6, 0.6); break;
      case 'fireworks': {
        if (q.finale) { finaleN++; finale.fx += q.tx; finale.fz += q.ty; if (!finale.on) finaleOpens(q, s); }
        const f = q.branch === 'b' ? K.ember : q.finale ? PARTY[q.id % 4] : K.gold; GS.add(T.soft, x, y, z, 0.5, f, 1.6); GS.add(T.star, x, y, z, 0.5, K.white, 1.6, 1, 1, time * 9);
        BM.add(B.tracer, x - vx * 0.7, y - vy * 0.7, z - vz * 0.7, 0.02, x, y, z, 0.17, f, 1.5, 0.9);
        for (let i = Math.min(10, count(moved * (q.finale ? 9 : 14))); i > 0; i--) { const u = Math.random() * moved; P.put(SPARK, x - vx * u, y - vy * u, z - vz * u, -vx * 1.2 + rand(-0.5, 0.5), -vy * 1.2 + rand(-0.4, 0.4), -vz * 1.2 + rand(-0.5, 0.5), K.warm, f, 0.95, 1.7); }
        if (Math.random() < moved * 2) P.put(WISP, x, y, z, 0, 0, 0, K.smoke, K.smoke, 0.8, 1.2); break;
      }
      default: BM.add(B.tracer, x - vx * 0.6, y - vy * 0.6, z - vz * 0.6, 0.02, x, y, z, 0.12, K.gold, 1.6, 1); GS.add(T.soft, x, y, z, 0.25, K.gold, 1.4);
    }
  }

  const targetXYZ = (en, alpha) => { loc.x = en.px + (en.x - en.px) * alpha; loc.z = en.py + (en.y - en.py) * alpha; loc.y = midOf(en); return loc; };
  function drawBeam(st, alpha) {
    const many = Array.isArray(st.beams) && st.beams.length ? st.beams : null, n = many ? many.length : st.target !== null && st.target !== undefined ? 1 : 0; if (!n) return;
    const m = muzzle(st), mx = m.x, my = m.y, mzz = m.z, c = st.branch === 'a' ? K.harvest : st.branch === 'b' ? K.blue : K.moon, dim = st.dry ? 0.35 : 1;
    for (let i = 0; i < n; i++) {
      const en = enById.get(many ? many[i] : st.target); if (!en) continue;
      const ramp = clamp01(Array.isArray(st.ramps) && st.ramps.length > i ? st.ramps[i] : st.ramp || 0), p = targetXYZ(en, alpha), hot = ramp * (st.branch === 'b' ? 1.35 : 1), shim = 1 + Math.sin(time * 31 + i) * 0.05;
      BM.add(B.volume, mx, my, mzz, 0.14, p.x, p.y, p.z, (0.5 + hot * 0.24) * shim, c, (0.95 + hot * 0.8) * dim, 0.7 + hot * 0.25, clamp01(hot * 0.8), st.id * 3.1 + i);
      GS.add(T.soft, p.x, p.y, p.z, (0.6 + hot * 0.5) * shim, c, (0.5 + hot * 0.7) * dim); if (!st.dry) GS.add(T.star, p.x, p.y, p.z, (0.45 + hot * 0.65) * shim, K.white, 0.7 + hot, 1, 1, time * 1.3);
      DC.add(D.soft, p.x, 0.05, p.z, 0.65 + hot * 0.35, c, (0.3 + hot * 0.3) * dim);
      for (let k = flow(9 + hot * 16) * (st.dry ? 0 : 1); k > 0; k--) { const u = Math.random(); P.put(MOTE, mx + (p.x - mx) * u + rand(-0.12, 0.12) * u, my + (p.y - my) * u + rand(-0.12, 0.12) * u, mzz + (p.z - mzz) * u + rand(-0.12, 0.12) * u, rand(-0.2, 0.2), rand(0.1, 0.7), rand(-0.2, 0.2), K.shine, K.moon, rand(0.7, 1.3)); }
      for (let k = flow(hot * 22); k > 0; k--) P.put(EMBER, p.x + rand(-0.15, 0.15), p.y, p.z + rand(-0.15, 0.15), rand(-1, 1), rand(0.3, 1.6), rand(-1, 1), K.white, c, 0.9, 0.6);
    }
    GS.add(T.soft, mx, my, mzz, 0.42 + (st.ramp || 0) * 0.25, c, 0.9 * dim);
  }
  function drawGaze(st, alpha) {
    const many = Array.isArray(st.beams) && st.beams.length ? st.beams : null, n = Math.min(12, many ? many.length : st.target !== null && st.target !== undefined ? 1 : 0); if (!n) return;
    const m = muzzle(st), mx = m.x, my = m.y, mzz = m.z, a = st.ang || 0, sx = Math.cos(a) * 0.2, sz = -Math.sin(a) * 0.2;
    for (let i = 0; i < n; i++) {
      const en = enById.get(many ? many[i] : st.target); if (!en) continue; const p = targetXYZ(en, alpha), al = i < 3 ? 0.62 : 0.3;
      if (i < 4) for (let q = -1; q <= 1; q += 2) BM.add(B.gaze, mx + sx * q, my, mzz + sz * q, 0.07, p.x, p.y, p.z, 0.36, K.blue, 0.95, al, 0, st.id + q);
      else BM.add(B.gaze, mx, my, mzz, 0.08, p.x, p.y, p.z, 0.4, K.blue, 0.9, al, 0, st.id);
      DC.add(D.soft, p.x, 0.05, p.z, 0.6, K.blue, 0.4);
    }
    for (let q = -1; q <= 1; q += 2) { GS.add(T.soft, mx + sx * q, my, mzz + sz * q, 0.4, K.blue, 1.3); GS.add(T.star, mx + sx * q, my, mzz + sz * q, 0.38, K.gold, 0.9); }
  }

  /** Small enamel roundels over anything that needs the player's attention: one at a time, worst first. */
  function notice(st, s, night) {
    if (st.kind === 'hq') return;
    const top = topOf(st) + Math.sin(time * 2.4 + st.id) * 0.05, x = st.cx, z = st.cy, orphan = st.comp !== 0 && (st.parent === null || st.parent === undefined);
    let tile = -1, size = 0.52, alpha = 1;
    const d = STRUCTS[st.key]; if (!d) return;
    if (st.lock > 0) { tile = T.lock; size = 0.6; if (st.lock < 2) alpha = 0.55 + 0.45 * Math.sin(time * 14); }
    else if (st.silence > 0) { tile = T.mute; size = 0.48; }
    else if (st.kind === 'tower' && st.dry && night) { tile = T.dry; size = 0.48; }
    else if (st.comp !== undefined && st.comp !== 0 && orphan && (st.kind === 'industry' || (statRow(st) || {}).ammo)) { tile = T.unplug; size = 0.46; }
    else if (st.kind === 'industry' && night && (st.idle === 'input' || st.idle === 'full')) {
      // Every still waits a moment between pails. Only say so when it has become a habit.
      let w = waits.get(st.id); if (w === undefined) { w = 0; } w += sdt; waits.set(st.id, w);
      const need = st.idle === 'input' ? 3.5 : 7; if (w > need) { tile = st.idle === 'input' ? T.empty : T.full; size = 0.42; alpha = Math.min(0.92, (w - need) * 2); }
    } else if (waits.size && waits.get(st.id)) waits.set(st.id, 0);
    size *= far; const y = top + Math.max(0, size * 0.62 - 0.36);      // the bigger the badge, the higher it hangs: it must not sit on the works
    if (tile >= 0) { GS.add(T.soft, x, y, z, size * 1.7, K.ink, 1, 0, 0.35 * alpha); IS.add(tile, x, y, z, size, K.white, 1, 0, alpha); }
    if (st.servT > 0) { IS.add(T.martini, x, y, z, 0.42 * far, K.white, 1, 0, st.servT < 3 ? 0.5 + 0.5 * Math.sin(time * 9) : 1, Math.sin(time * 3) * 0.14, tile >= 0 ? 0.52 * far : 0, 0); for (let i = flow(1.6); i > 0; i--) P.put(FIZZ, x + rand(-0.2, 0.2), y - 0.3, z, 0, 0.4, 0, K.shine, K.apple, 0.9); }
  }

  function industry(st, s, night, shine) {
    const busy = night && st.busy !== false && !st.idle && !(st.lock > 0), x = st.cx, z = st.cy, y = topOf(st) - 0.3;
    if (!busy) return;
    switch (st.key) {
      case 'moondish': {
        const a = 0.05 + shine * 0.085, sw = Math.sin(time * 0.4 + st.id) * 0.12;
        BM.add(B.shaft, x, 0.42, z, 0.62, x - 1.15 + sw, 4.6, z - 0.9, 1.25, K.moon, 1.5, a * 2.2, 0, st.id * 1.7); GS.add(T.soft, x, 0.5, z, 0.7, K.moon, 0.35 + shine * 0.3);
        for (let i = flow(1.3 + shine * 2); i > 0; i--) { const u = rand(0.35, 0.95), jx = rand(-0.3, 0.3), jz = rand(-0.3, 0.3); P.put(MOTE, x - 1.15 * u + jx, 0.42 + 4.2 * u * 0.6, z - 0.9 * u + jz, 0.55 * u, -1.5, 0.45 * u, K.ice, K.moon, 0.85, 1.15); } break;
      }
      case 'still': {
        for (let i = flow(2.6); i > 0; i--) P.put(STEAM, x + rand(-0.12, 0.12), y, z + rand(-0.12, 0.12), rand(-0.15, 0.25), rand(0.6, 1), rand(-0.15, 0.15), K.steam, K.shine, rand(0.75, 1.1));
        for (let i = flow(1.4); i > 0; i--) P.put(MOTE, x + rand(-0.5, 0.5), rand(0.3, 1), z + rand(-0.5, 0.5), 0, 0.6, 0, K.shine, K.shine, 1); break;
      }
      case 'press': for (let i = flow(1.8); i > 0; i--) P.put(FOAM, x + rand(-0.2, 0.2), y - 0.2, z + rand(-0.2, 0.2), rand(-0.8, 0.8), rand(1, 2), rand(-0.8, 0.8), Math.random() < 0.7 ? K.citrus : K.lime, K.citrus, 0.7); break;
      case 'dredge': for (let i = flow(2.2); i > 0; i--) P.put(DUST, x + rand(-0.3, 0.3), 0.2, z + rand(-0.3, 0.3), rand(-0.4, 0.4), rand(0.4, 0.9), rand(-0.4, 0.4), K.ash, K.ashDark, 0.8); break;
      case 'foundry':
        for (let i = flow(2.4); i > 0; i--) P.put(SMOKE, x + rand(-0.08, 0.08), y + 0.1, z + rand(-0.08, 0.08), rand(0, 0.35), rand(0.7, 1.1), rand(-0.1, 0.1), K.smoke, K.smoke, 0.8);
        for (let i = flow(8); i > 0; i--) P.put(EMBER, x + rand(-0.3, 0.3), Math.random() < 0.5 ? y : 0.4, z + (Math.random() < 0.5 ? 0.6 : rand(-0.2, 0.2)), rand(-0.4, 0.4), rand(0.8, 2), rand(-0.2, 0.7), K.warm, K.ember, 1, 0.9);
        if (flow(1.1)) sparks(x + rand(-0.2, 0.2), 0.5, z + 0.7, 5, 2.4, K.warm, K.amber, 0.8); GS.add(T.soft, x, 0.45, z + 0.6, 1.3, K.ember, 0.26 + 0.05 * Math.sin(time * 13 + st.id)); break;
      case 'speakeasy': if (flow(0.7)) P.put(pick(NOTE_SET), x + rand(-0.4, 0.4), 0.9, z + rand(-0.4, 0.4), rand(-0.2, 0.2), 0.6, 0, K.orange, K.coral, 0.6, 0.9); break;
    }
  }
  const NOTE_SET = [NOTE, NOTES];

  function guest(en, s, alpha) {
    const x = en.px + (en.x - en.px) * alpha, z = en.py + (en.y - en.py) * alpha, def = ENEMIES[en.key] || {}, r = def.r || 0.3;
    if (def.hidden && !(en.revealT > 0)) { if (flow(1.4)) P.put(WET, x + rand(-0.12, 0.12), 0.04, z + rand(-0.12, 0.12), 0, 0, 0, K.shine, K.blue, 1); return; }
    const top = headOf(en), hurt = en.hp < en.max * 0.995 && en.hp > 0; let row = top;
    if (hurt && !en.boss) { const w = (0.42 + r * 0.75) * (0.5 + far * 0.5), f = clamp01(en.hp / en.max); IS.bar(x, top, z, w, 0.105 * far, f, en.charmT > 0 ? K.gold : f > 0.35 ? K.coral : K.red); row += 0.12 + 0.12 * far; }
    // status: little enamel charms in a row
    let n = 0; const tear = en.weepT > 0, mark = en.markT > 0, stun = en.stunT > 0, charm = en.charmT > 0, cast = en.lockT > 0 && !en.boss;
    n = tear + mark + stun + charm + cast; if (en.boss) row += 0.12;
    if (n) {
      const g = 0.25 * far; let ox = -(n - 1) * g / 2;
      if (cast) { IS.add(T.lock, x, row, z, (0.36 + 0.05 * Math.sin(time * 16)) * far, K.white, 1, 0, 1, 0, ox, 0.03); ox += g; }
      if (tear) { IS.add(T.tear, x, row, z, 0.23 * far, K.white, 1, 0, 1, 0, ox, Math.sin(time * 5 + en.id) * 0.02); ox += g; if (flow(1.4)) P.put(TEARDROP, x + rand(-0.12, 0.12), top - 0.25, z, rand(-0.4, 0.4), 0.6, rand(-0.4, 0.4), K.blue, K.moon); }
      if (mark) { IS.add(T.specs, x, row, z, 0.34 * far, K.white, 1, 0, 1, 0, ox, 0); ox += g; }
      if (stun) { IS.add(T.dizzy, x, row, z, 0.24 * far, K.white, 1, 0, 1, time * 4, ox, 0); ox += g; }
      if (charm) IS.add(T.sun, x, row, z, 0.3 * far, K.white, 1, 0, 1, 0, ox, 0);
    }
    if (tear && en.slowT > 0 && en.slow >= 0.45 && !en.boss) DB.shirts.pose(x + Math.sin(en.id) * 0.05, top - 0.17, z + 0.02, 0.18 * Math.sin(en.id * 3), (en.dir || 0) + en.id, 0.16 * Math.cos(en.id * 2), 0.6, SHIRTS[en.id % SHIRTS.length], en.id, 0.18, 0.95);   // somebody is wearing it now
    if (en.danceT > 0 && flow(1.8)) P.put(Math.random() < 0.5 ? NOTE : NOTES, x + rand(-0.25, 0.25), top - 0.1, z, rand(-0.4, 0.4), 0.9, 0, pick(PARTY), K.gold, 0.72, 0.75);
    if (en.burnT > 0) for (let i = flow(11); i > 0; i--) P.put(BURN, x + rand(-0.16, 0.16), rand(0.15, 0.6) + (en.fly ? 1.1 : 0), z + rand(-0.16, 0.16), 0, rand(0.6, 1.3), 0, K.warm, K.ember, rand(0.7, 1.2));
    if (en.hasteT > 0 && flow(14)) P.put(SPEED, x + rand(-0.2, 0.2), rand(0.2, 0.7), z + rand(-0.2, 0.2), -Math.sin(en.dir) * 2.4, 0, -Math.cos(en.dir) * 2.4, K.amber, K.red, 1.1);
    if (en.chargeT > 0) for (let i = flow(12); i > 0; i--) { P.put(DUST, x, 0.12, z, -Math.sin(en.dir) * 1.2 + rand(-0.4, 0.4), 0.3, -Math.cos(en.dir) * 1.2 + rand(-0.4, 0.4), K.dust, K.dust, 0.7); P.put(SPEED, x + rand(-0.25, 0.25), rand(0.3, 0.8), z + rand(-0.25, 0.25), -Math.sin(en.dir) * 2, 0, -Math.cos(en.dir) * 2, K.white, K.moon, 0.9); }
    if (def.ward) { DC.add(D.ward, x, 0.05, z, def.ward.range, K.lavender, 0.8, 0.5); }
    if (en.boss) DC.add(D.court, x, 0.055, z, 1.02 + r * 0.55, SC.hue(en.key), 1, 1);
    if (en.key === 'oldmoney' && !(en.moonT > 0) && flow(0.9)) P.put(GLINT, x + rand(-0.25, 0.25), rand(0.4, 1), z + rand(-0.2, 0.2), 0, 0.5, 0, K.gold, K.gold, 0.55, 2.2);   // interest accrues
    if (def.drain && flow(1.5)) P.put(SIPHON, x + rand(-0.7, 0.7), 1.7, z + rand(-0.7, 0.7), 0, -0.4, 0, K.white, K.white, 0.8);
    if (en.invT > 0 && flow(20)) P.put(BAT, x + rand(-0.5, 0.5), rand(0.4, 1.6), z + rand(-0.5, 0.5), rand(-1.6, 1.6), rand(-0.2, 1), rand(-1.6, 1.6), K.bat, K.bat, rand(0.8, 1.2), 0.5);
  }
  /** A ring of the right green under the man in white, a small light over his hat, and a mark where he has been asked to go. */
  function gatsby(h, s, alpha) {
    if (h.rest > 0) return;
    let x = h.px + (h.x - h.px) * alpha, z = h.py + (h.y - h.py) * alpha; if (Math.abs(h.x - x) + Math.abs(h.y - z) > 2) { x = h.x; z = h.y; }
    const beat = 0.5 + 0.5 * Math.sin(time * 2.2), k = 0.55 + far * 0.45;
    DC.add(D.hero, x, 0.075, z, 0.62 * k, K.green, 1, 1);
    const g = view && view.heroObject ? view.heroObject() : null, top = ((g && g.userData.height) || 1.12) + 0.3 + beat * 0.05, w = 0.3 * far;
    IS.add(T.diamond, x, top, z, w * 1.5, K.ink, 1, 0, 0.75, 0, 0, 0, 0.95); IS.add(T.diamond, x, top, z, w, K.green, 1.15, 0.15, 1, 0, 0, 0, 0.95);
    if (h.hp < HERO.hp * 0.97) IS.bar(x, top + 0.2 * far, z, 0.72 * (0.5 + far * 0.5), 0.12 * far, clamp01(h.hp / HERO.hp), h.hp > HERO.hp * 0.35 ? K.green : K.red);
    if (h.tx !== null && h.tx !== undefined && Math.hypot(h.tx - x, h.ty - z) > 0.7) DC.add(D.hero, h.tx, 0.075, h.ty, (0.34 + beat * 0.06) * k, K.green, 1, 0.8);
  }
  const BURN = style({ tile: T.flame, s0: 0.3, s1: 0.1, life: 0.42, hdr: 1.7, drag: 1, grav: 1.2, turb: 0.1, rot: 0, fadeIn: 0.15 });
  const SIPHON = style({ tile: T.coin, s0: 0.2, s1: 0.09, life: 0.6, add: 0, alpha: 1, grav: -3, drag: 0.5, fadeIn: 0.15, rot: 0 });

  function drawZone(q, s) {
    const x = q.x, z = q.y, r = q.r, max = q.max || q.t || 1, age = Math.max(0, max - q.t), left = q.t;
    switch (q.kind) {
      case 'smile':
        DC.add(D.smile, x, 0.07, z, r * 1.12, K.honey, 0.95, 0.95, age, left); for (let i = flow(9); i > 0; i--) { const a = Math.random() * TAU, d = r * Math.sqrt(Math.random()); P.put(MOTE, x + Math.cos(a) * d, 0.1, z + Math.sin(a) * d, 0, rand(0.5, 1.2), 0, K.warm, K.gold, 1.2, 1.2); } break;
      case 'shirts':
        DC.add(D.shirts, x, 0.06, z, r * 1.05, K.ivory, 1, 0.62, age, left); if (left > 0.7) for (let i = flow(6.5); i > 0; i--) { const a = Math.random() * TAU, d = r * 0.92 * Math.sqrt(Math.random()); DB.shirts.spawn(x + Math.cos(a) * d, rand(3.6, 5), z + Math.sin(a) * d, rand(-0.4, 0.4), rand(-1.4, -0.5), rand(-0.4, 0.4), rand(2.3, 3), rand(0.42, 0.6), pick(SHIRTS), rand(0, 0.08)); }
        for (let i = flow(4); i > 0; i--) P.put(CONFETTI, x + rand(-r, r) * 0.7, rand(2, 3), z + rand(-r, r) * 0.7, 0, -0.3, 0, pick(SHIRTS), K.ivory, 0.8); break;
      case 'light': {
        // Swings in off the bay, then stands.
        const b = beacon(), bx = b.x, by = b.y, bz = b.z, k = clamp01(age / 0.42), e = 1 - Math.pow(1 - k, 3), dx = x - bx, dz = z - bz, d = Math.hypot(dx, dz) || 1, sw = (1 - e) * Math.min(6, d * 0.45);
        const tx = x - dz / d * sw + dx / d * (e - 1) * 2, tz = z + dx / d * sw + dz / d * (e - 1) * 2, out = clamp01(left / 0.45), beat = 1 + 0.06 * Math.sin(time * 23) + 0.04 * Math.sin(time * 41);
        BM.add(B.volume, bx, by, bz, 0.22, tx, 0.35, tz, r * 1.5, K.green, 0.85 * beat, 0.62 * out, 0.35, 7); GS.add(T.soft, bx, by, bz, 3.2, K.green, 2 * out); GS.add(T.star, bx, by, bz, 3.4, K.white, 1.4 * out, 1, 1, time * 0.5);
        const st = smooth(0.7, 1, k) * out; DC.add(D.glare, tx, 0.07, tz, r * (1.1 + 0.9 * st), K.green, (0.5 + 0.45 * st) * beat, out, age, left);
        if (st > 0) {
          BM.add(B.column, x, 0.02, z, r * 2.15 * beat, x, 11, z, r * 2.5, K.green, 0.8 * beat, 0.7 * st, 0.25, 3); BM.add(B.column, x, 0.02, z, r * 0.5, x, 11, z, r * 0.62, K.green, 0.9, 0.62 * st, 0.4, 11);
          GS.add(T.soft, x, 0.4, z, r * 2.2, K.green, 0.2 * st * beat); if (left < 0.5 && left + sdt >= 0.5) goodnight(x, z, r);
          for (let i = flow(46); i > 0; i--) { const a = Math.random() * TAU, q2 = r * Math.sqrt(Math.random()); P.put(MOTE, x + Math.cos(a) * q2, rand(0, 0.5), z + Math.sin(a) * q2, -Math.sin(a) * 0.7, rand(2, 5.4), Math.cos(a) * 0.7, K.white, K.green, rand(1, 2), rand(0.7, 1.3)); }
          for (let i = flow(12); i > 0; i--) P.put(EMBER, x + rand(-r, r) * 0.6, 0.1, z + rand(-r, r) * 0.6, rand(-2, 2), rand(0.6, 2), rand(-2, 2), K.white, K.green, 1.2, 0.7);
        }
        break;
      }
      case 'fire':
        DC.add(D.wheel, x, 0.06, z, r * 1.05, K.ember, 1, 0.9, age, left); GS.add(T.soft, x, 0.25, z, r * 1.7, K.ember, 0.12 * clamp01(left * 2));
        if (left > 0.3) {
          const a0 = -time * 7; for (let i = flow(46); i > 0; i--) { const a = a0 + ((Math.random() * 4) | 0) * TAU / 4, d = r * rand(0.75, 1); P.put(SPARK, x + Math.cos(a) * d, 0.12, z + Math.sin(a) * d, Math.sin(a) * 3.4 + Math.cos(a) * 1.2, rand(0.8, 2.6), -Math.cos(a) * 3.4 + Math.sin(a) * 1.2, K.warm, K.ember, 1, 1.5); }
          for (let i = flow(16); i > 0; i--) { const a = Math.random() * TAU, d = r * Math.sqrt(Math.random()) * 0.9; P.put(BURN, x + Math.cos(a) * d, 0.18, z + Math.sin(a) * d, 0, rand(0.5, 1.2), 0, K.warm, K.ember, rand(0.8, 1.4), 1.1); }
          for (let i = flow(1.6); i > 0; i--) P.put(SMOKE, x + rand(-r, r) * 0.5, 0.4, z + rand(-r, r) * 0.5, 0, 0.7, 0, K.smoke, K.smoke, 0.8, 0.7);
        }
        break;
    }
  }
  /** The green light goes out as a lighthouse does: all at once, leaving its motes behind. */
  function goodnight(x, z, r) {
    for (let i = 0; i < 3; i++) P.put(WAVE, x, 0.09, z, 0, 0, 0, K.white, K.green, r * (1.2 + i * 0.5), 1.8, 0.35 + i * 0.12);
    for (let i = count(46); i > 0; i--) { const a = Math.random() * TAU, d = r * Math.sqrt(Math.random()); P.put(EMBER, x + Math.cos(a) * d, rand(0.1, 3.4), z + Math.sin(a) * d, Math.cos(a) * 0.4, rand(0.2, 1.1), Math.sin(a) * 0.4, K.white, K.green, rand(1, 1.7), 1.7, rand(0, 0.5)); }
  }
  const smooth = (a, b, v) => { v = clamp01((v - a) / (b - a)); return v * v * (3 - 2 * v); };

  function drawCar(c, s, alpha) {
    const x = c.px + (c.x - c.px) * alpha, z = c.py + (c.y - c.py) * alpha, dx = Math.sin(c.dir), dz = Math.cos(c.dir), sx = dz, sz = -dx;
    for (let q = -1; q <= 1; q += 2) { const hx = x + dx * 0.55 + sx * 0.2 * q, hz = z + dz * 0.55 + sz * 0.2 * q; BM.add(B.lamp, hx, 0.36, hz, 0.12, hx + dx * 3 + sx * 0.25 * q, 0.1, hz + dz * 3 + sz * 0.25 * q, 1.15, K.warm, 1.1, 0.75, 0, q); GS.add(T.soft, hx, 0.36, hz, 0.42, K.warm, 1.6); }
    DC.add(D.soft, x + dx * 1.7, 0.05, z + dz * 1.7, 1.35, K.gold, 0.6);
    const mv = Math.hypot(c.x - c.px, c.y - c.py) > 1e-4; if (!mv) return;
    for (let i = flow(26); i > 0; i--) P.put(DUST, x - dx * 0.5 + sx * rand(-0.3, 0.3), 0.1, z - dz * 0.5 + sz * rand(-0.3, 0.3), -dx * 0.8 + rand(-0.4, 0.4), rand(0.2, 0.7), -dz * 0.8 + rand(-0.4, 0.4), K.dust, K.dust, 0.85);
    for (let i = flow(24); i > 0; i--) P.put(SPEED, x + sx * rand(-0.5, 0.5) - dx * 0.3, rand(0.15, 0.8), z + sz * rand(-0.5, 0.5) - dz * 0.3, -dx * 2.2, 0, -dz * 2.2, K.warm, K.gold, 1, 1.1);
  }

  function capsule(c, alpha) {
    const a = c.route && c.route[c.leg], b = c.route && c.route[c.leg + 1], col = GOOD[c.good] || K.gold, x = c.px + (c.x - c.px) * alpha, y = c.py + (c.y - c.py) * alpha;
    if (a === undefined || b === undefined || !TB.locate(a, b, x, y, loc)) { loc.x = x; loc.z = y; loc.y = 0.85; loc.tx = loc.ty = loc.tz = 0; }
    const k = (1.0 + Math.min(10, c.n || 1) * 0.04) * (0.55 + far * 0.45), tail = 0.6 * k, g = BEAD[c.good] || col;
    if (loc.tx || loc.tz) BM.add(B.ribbon, loc.x - loc.tx * tail, loc.y - loc.ty * tail, loc.z - loc.tz * tail, 0.03, loc.x + loc.tx * 0.06, loc.y + loc.ty * 0.06, loc.z + loc.tz * 0.06, 0.15 * k, g, 1.7, 0.95, 0, 0, 0.55);
    GS.add(T.soft, loc.x, loc.y, loc.z, 0.8 * k, g, c.good === 'ash' ? 0.6 : 0.95); GS.add(T.drop, loc.x, loc.y, loc.z, 0.27 * k, g, 1.5, 0); GS.add(T.drop, loc.x, loc.y + 0.03, loc.z, 0.13 * k, col, 1.6, 0.2);
    if (c.good === 'silver') GS.add(T.star, loc.x, loc.y, loc.z, 0.34, K.white, 0.9, 1, 1, time * 2 + c.id);
  }

  // ───────────────────────────── the three doors ─────────────────────────────
  function handle(e, s) { const h = e && HANDLERS[e.e]; if (!h || !s) return; try { h(e, s); } catch (err) { warn(err); } }
  let warned = 0; const warn = err => { if (warned++ < 5) console.warn('fx:', err); };

  function begin() { GS.begin(); IS.begin(); BM.begin(); DC.begin(); DB.begin(); filled = true; }
  function sync(s, alpha, dt) {
    if (!s) return; begin(); if (!(alpha >= 0)) alpha = 1;
    try {
      const rt = s.t + alpha * DT; sdt = lastT === null || rt < lastT - 0.5 || rt > lastT + 1 ? 0 : Math.max(0, Math.min(0.12, rt - lastT)); lastT = rt;
      if (reversing > 0) sdt = 0;
      far = view && view.dist > 0 ? Math.max(0.72, Math.min(1.7, view.dist / 21)) : 1;
      const night = s.phase === 'night', shine = clamp01(((MOON_YIELD[((s.moon % 8) + 8) % 8] || 1) - 0.4) / 1.1);
      setHouse(s); enById.clear();
      for (let i = 0; i < s.enemies.length; i++) enById.set(s.enemies[i].id, s.enemies[i]);
      TB.sync(s, dt || 0);
      if (night !== lastNight) { waits.clear(); lastNight = night; }
      for (let i = 0; i < s.structs.length; i++) {
        const st = s.structs[i];
        if (st.kind === 'tower') { if (st.key === 'moonbeam') drawBeam(st, alpha); else if (st.key === 'eyes') drawGaze(st, alpha); else if (st.key === 'chandelier' && night && !st.dry && flow(1.2)) { const m = muzzle(st); sparks(m.x, m.y, m.z, 2, 1.6, K.ice, K.violet, 0.6); }
          if (st.buff > 0 && night && flow(0.8)) P.put(NOTE, st.cx + rand(-0.3, 0.3), 1, st.cy, 0, 0.7, 0, K.gold, K.coral, 0.55, 0.8); }
        else if (FAMILY_WARMTH[st.key]) industry(st, s, night, shine);
        notice(st, s, night);
      }
      for (let i = 0; i < s.enemies.length; i++) guest(s.enemies[i], s, alpha);
      finaleN = finale.fx = finale.fz = 0; for (let i = 0; i < s.shots.length; i++) drawShot(s.shots[i], s, alpha);
      if (finaleN) { finale.on = true; finale.x = finale.fx / finaleN; finale.z = finale.fz / finaleN; } else if (finale.on) finaleCloses();
      finale.rest = Math.max(0, finale.rest - sdt);
      for (let i = 0; i < s.zones.length; i++) drawZone(s.zones[i], s);
      for (let i = 0; i < s.cars.length; i++) drawCar(s.cars[i], s, alpha);
      for (let i = 0; i < s.capsules.length; i++) capsule(s.capsules[i], alpha);
      if (s.hero) gatsby(s.hero, s, alpha);
      const h = s.hero; if (h && h.moving && flow(5)) P.put(MOTE, h.x + rand(-0.15, 0.15), 0.06, h.y + rand(-0.15, 0.15), 0, 0.3, 0, K.gold, K.gold, 0.7, 0.8);
      if (night && s.party >= 3 && !reversing && Math.random() < sdt / 3.2) sky(0.5 * density, null);     // a Spectacle is as good as its word
      if (night && s.party > 0) for (let i = flow(s.party * 1.1); i > 0; i--) P.put(CONFETTI, hqp.x + rand(-2, 2), rand(2.2, 3.2), hqp.z + rand(-2, 2), rand(-0.6, 0.6), rand(0, 0.8), rand(-0.6, 0.6), pick(PARTY), K.ivory, 0.8);
    } catch (err) { warn(err); }
  }

  function timed(dt) {
    for (const r of ribbons) { if (r.t <= 0) continue; r.t -= dt; if (r.t <= 0) continue; const k = r.t / r.life; BM.add(B.ribbon, r.ax, r.ay, r.az, r.wa * (0.25 + 0.75 * k), r.bx, r.by, r.bz, r.wb * (0.25 + 0.75 * k), r.c, r.boost, r.a * k * k, 1); }
    for (const c of columns) { if (c.t <= 0) continue; c.t -= dt; if (c.t <= 0) continue; const k = c.t / c.life, w = c.w * (0.18 + 0.82 * Math.sqrt(k)) * (1 + 0.4 * smooth(0.85, 1, k)); BM.add(B.column, c.x, 0.02, c.z, w, c.x, c.h, c.z, w * 1.25, c.c, 0.8 + 0.5 * k, smooth(0, 0.6, k) * c.p, 0.7 * c.p, c.x); BM.add(B.column, c.x, 0.02, c.z, w * 0.36, c.x, c.h, c.z, w * 0.4, c.p < 1 ? c.c : K.ice, 0.8 * k, k * c.p, c.p, 5); }
    for (const w of waves) { if (w.t <= 0) continue; w.t -= dt; if (w.t <= 0) continue; DC.add(D.scallop, w.x, 0.08, w.z, w.r, w.c, 1.5, w.a, 1 - w.t / w.life); }
    for (const q of tills) if (q.t > 0 && (q.t -= dt) <= 0) ringUp(q);
    for (const h of shown) if (h.t > 0) h.t -= dt;
    SC.daisy(dt, beacon(), time);
    for (const o of later) { if (o.t <= 0) continue; o.t -= dt; if (o.t <= 0 && o.fn) { o.fn(o); o.fn = null; } }
    for (const b of bolts) {
      if (b.t <= 0) continue; b.t -= dt; if (b.t <= 0) continue;
      const k = b.t / b.life; let r = (b.seed + Math.floor((b.life - b.t) / 0.034) * 7919) >>> 0; const rn = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296 - 0.5; };
      for (let i = 0; i < b.n - 1; i++) {
        const o = i * 3, ax = b.p[o], ay = b.p[o + 1], az = b.p[o + 2], ex = b.p[o + 3], ey = b.p[o + 4], ez = b.p[o + 5], len = Math.hypot(ex - ax, ey - ay, ez - az), n = Math.max(3, Math.min(12, Math.round(len / 0.24)));
        for (let strand = 0; strand < 2; strand++) {
          let x = ax, y = ay, z = az; const j = (strand ? 0.36 : 0.24) * Math.min(1.4, 0.5 + len * 0.3), w = (strand ? 0.09 : 0.2) * b.w * (0.5 + 0.5 * k), al = (strand ? 0.5 : 1) * (0.35 + 0.65 * k);
          for (let q = 1; q <= n; q++) {
            const u = q / n, amp = q === n ? 0 : j, nx = ax + (ex - ax) * u + rn() * amp, ny = ay + (ey - ay) * u + rn() * amp * 1.2 + Math.sin(u * Math.PI) * 0.1, nz = az + (ez - az) * u + rn() * amp;
            BM.add(B.bolt, x, y, z, w, nx, ny, nz, w, strand ? K.violet : ARC, strand ? 1.5 : 1.8, al);
            if (!strand && q < n && rn() > 0.26) { const fx = nx + rn() * 0.9, fy = ny + rn() * 0.7 - 0.1, fz = nz + rn() * 0.9; BM.add(B.bolt, nx, ny, nz, w * 0.6, fx, fy, fz, w * 0.15, K.violet, 1.4, al * 0.8); }
            x = nx; y = ny; z = nz;
          }
        }
      }
    }
    if (flicker > 0) {                                                 // Daisy's light gutters, far across the water
      flicker -= dt; const b = beacon(), on = Math.sin(time * 47) + Math.sin(time * 31) > -0.2 || (view && view.calm) ? 1 : 0.1; GS.add(T.soft, b.x, b.y, b.z, 2.4 * on, K.green, 1.3 * clamp01(flicker * 2)); GS.add(T.star, b.x, b.y, b.z, 2.2 * on, K.green, 1.6 * clamp01(flicker * 2));
    }
  }

  function update(dt) {
    if (view && view.level && view.level !== level) setQuality(level = view.level);
    dt = dt > 0 ? Math.min(dt, 0.25) : 0; time += dt; heat = Math.max(0, heat - dt * 4);
    if (!filled) begin();
    try {
      timed(dt); DB.end(reversing > 0 ? 0 : dt);
      GS.end(); IS.end(); BM.end(); DC.end();
      BM.mat.uniforms.uT.value = DC.mat.uniforms.uT.value = time % 1000;
      CK.update(dt); O.flush(dt);
      // Repeat the Past: every spark flies home into the thing it came from. Then the slate is wiped.
      if (reversing > 0) { reversing -= dt; P.flush(-dt * 1.7); if (reversing <= 0) { reversing = 0; P.clear(); DB.clear(); } } else P.flush(dt);
    } catch (err) { warn(err); }
    filled = false;
  }

  function clear() {
    for (const a of [bolts, ribbons, columns, waves, later, tills, shown]) for (const o of a) o.t = 0;
    SC.clear(); finale.on = false; finale.rest = 0; P.clear(); O.clear(); DB.clear(); TB.clear(); CK.clear(); waits.clear(); enById.clear(); lastT = null; reversing = 0; flicker = 0; heat = 0;
    begin(); GS.end(); IS.end(); BM.end(); DC.end(); DB.end(0); filled = false;
  }
  /** 'low' halves the confetti; the information (icons, beams, tubes) never changes. */
  function setQuality(q) { density = { high: 1, medium: 0.85, low: 0.55, dire: 0.4 }[q] || 1; }

  return { handle, sync, update, clear, setQuality, stats: () => ({ particles: P.top, sprites: GS.n + IS.n, beams: BM.n }) };
}
