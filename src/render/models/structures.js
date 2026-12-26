// The player's toys. makeStructure(key, lvl, branch) returns a Group that knows how to come alive:
//   group.userData.anim(st, dt, t, s)   once a frame; st null means "stand there looking pleasant" (icons, ghosts, title screen)
//   group.userData.muzzle               [x,y,z] where shots leave when the heading is 0 (+z). Rotate it by st.ang; it never changes
//   group.userData.port                 [x,y,z] mouth of the brass standpipe the pneumatic tube plugs into, in group space
//   group.userData.height               rough height, for bars and badges
//   group.userData.dispose()            frees the instance's bone texture. Optional; geometry and materials are shared, never dispose those.
import { STRUCTS } from '../../data/structures.js';
import { instance, lightPool, turn, damp, clamp01, show } from './structures/tin.js';
import * as guns from './structures/guns.js';
import * as wonders from './structures/wonders.js';
import * as works from './structures/works.js';

const DEFS = { ...guns, ...wonders, ...works };
const baked = {};
let born = 0;

function blueprint(key, lvl, branch) {
  const id = key + lvl + (branch || '');
  if (baked[id]) return baked[id];
  const d = DEFS[key](lvl, branch);
  d.shape = d.rig.bake(); d.rig = null;
  return (baked[id] = d);
}

/** Bake a model ahead of need. Costs nothing if it has been done. */
export function prepare(key, lvl = 1, branch = null) { if (DEFS[key]) blueprint(key, lvl, STRUCTS[key].kind === 'tower' && lvl >= 3 ? branch || 'a' : null); }

export function makeStructure(key, lvl = 1, branch = null) {
  if (!DEFS[key]) throw new Error('No blueprint for ' + key);
  lvl = Math.max(1, Math.min(3, lvl | 0));
  const data = STRUCTS[key], tower = data.kind === 'tower', size = data.size;
  const d = blueprint(key, lvl, tower && lvl >= 3 ? branch || 'a' : null);
  const { group, P } = instance(d.shape, size);
  if (d.pool) { const p = lightPool(d.pool[0], d.pool[1], d.pool[2]); if (d.pool[3]) { p.position.x = d.pool[3]; p.position.z = d.pool[4]; } group.add(p); }
  // u is everything an animation may want to know, already smoothed. Lives as long as the model.
  const u = {
    ph: (born++ * 2.399) % 6.283,  // so that ten batteries never move in step
    kick: 0,       // 1 at the instant of firing, then falls away
    since: 99,     // seconds since the last shot
    n: 0,          // shots seen
    fired: false,  // true on the frame a shot is noticed
    ang: 0,        // smoothed heading
    aim: 0,        // 0..1 has a target
    live: 1,       // 0..1 awake (not silenced, padlocked, or switched off)
    work: 0,       // 0..1 industry is actually running
    run: 0,        // working time: use as a phase so machines spool up and coast to a stop
    wet: 1,        // 0..1 has ammunition
    sip: 0,        // 0..1 open bar
    eve: 0,        // 0..1 it is night
    prog: 0, jab: 0, done: 0, // batch progress; 1 when a thumb pressed the button; 1 when a batch came out. Both decay
    t: 0, lvl,
  };
  let shots = -1, first = true;
  const animate = d.animate(P, u);
  group.userData = Object.assign(group.userData, {
    key, lvl, branch, muzzle: d.muzzle.slice(), port: d.port, height: d.height || 1.2,
    anim(st, dt, t, s) {
      if (!(dt > 0)) dt = 0; else if (dt > 0.1) dt = 0.1;
      u.t = t; u.fired = false; u.since += dt;
      u.kick = damp(u.kick, 0, 8, dt); u.jab = damp(u.jab, 0, 7, dt); u.done = damp(u.done, 0, 3, dt);
      if (st) {
        const n = st.shots || 0;
        if (shots >= 0 && n > shots) { u.fired = true; u.kick = 1; u.since = 0; u.n++; }
        shots = n;
        const ok = st.on !== false && !(st.lock > 0) && !(st.silence > 0), night = !!s && s.phase === 'night';
        u.eve = damp(u.eve, night ? 1 : 0, 3, dt);
        u.live = damp(u.live, ok ? 1 : 0, 6, dt);
        u.work = damp(u.work, ok && st.busy ? 1 : 0, st.busy ? 5 : 2.5, dt);
        u.wet = damp(u.wet, st.dry ? 0 : 1, 6, dt);
        u.sip = damp(u.sip, st.servT > 0 ? 1 : 0, 6, dt);
        const locked = st.target !== null && st.target !== undefined;
        u.aim = damp(u.aim, locked ? 1 : 0, 6, dt);
        if (tower && Number.isFinite(st.ang)) u.ang = first ? st.ang : turn(u.ang, st.ang, 13, dt);
        if (!tower) {
          const p = st.prog || 0, step = p - u.prog;
          if (!first && step < -0.05) u.done = 1;                              // a batch came out
          else if (!first && step > 0.12 + dt * 2) u.jab = 1;                  // no machine jumps ahead like that. A thumb did it
          u.prog = p;
        }
        first = false;
      } else {
        u.eve = 1; u.live = 1; u.work = damp(u.work, 1, 4, dt); u.wet = 1; u.sip = 0; u.aim = 0;
        if (tower) u.ang = Math.sin(t * 0.5 + 0.6) * 0.42;
        u.prog = (t * 0.35) % 1;
      }
      u.run += dt * u.work;
      if (P.drink) { show(P.drink, clamp01(u.sip)); P.drink.position.y = P.drink.o.y + Math.abs(Math.sin(t * 5 + u.ph)) * 0.04 * u.sip; P.drink.rotation.y = t * 1.5; }
      animate(st, dt, t, s);
    },
  });
  group.userData.anim(null, 0.016, u.ph, null);
  u.work = 0; u.run = 0; u.prog = 0; u.eve = 0;
  return group;
}

/** Suggested framing for a portrait of the thing: { pos, target, fov }. */
export function iconView(key) {
  const big = STRUCTS[key] && STRUCTS[key].size === 2, [az, el] = SITTINGS[key] || (big ? [0.42, 0.56] : [0.5, 0.5]), y = big ? 0.72 : 0.6, r = big ? 6.2 : 4;
  return { pos: [Math.sin(az) * Math.cos(el) * r, y + Math.sin(el) * r, Math.cos(az) * Math.cos(el) * r], target: [0, y, 0], fov: 26 };
}
// Everybody has a good side: [azimuth, elevation] in radians.
const SITTINGS = { champagne: [1.05, 0.42], typewriter: [0.95, 0.42], fireworks: [0.7, 0.42], moonbeam: [0.85, 0.36], jordan: [0.15, 0.36], eyes: [0.3, 0.42], haberdasher: [0.62, 0.4], garage: [0.36, 0.42], orchestra: [0.35, 0.6], speakeasy: [0.36, 0.42], press: [0.3, 0.5], cellar: [0.5, 0.45] };
export { makeIcons } from './structures/icons.js';
