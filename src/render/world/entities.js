// Keeps the toys on the table in step with the state. Everything is looked up by id, afresh, every frame: after a rewind or a load the state is a different object.
import { THREE } from '../kit.js';
import { makeStructure } from '../models/structures.js';
import { makeEnemy, makeHero, makeCar } from '../models/enemies.js';
import { blobs } from './trees.js';
import { createTroupe } from './troupe.js';

const back = k => { const c = 1.9, q = k - 1; return 1 + (c + 1) * q * q * q + c * q * q; };            // ease-out with a little overshoot
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const POP = 0.38, DIE = 0.6, EXIT = 1.0, FOLD = 0.24, LEAVE = 0.28, BLOBS = 260;

export function createEntities(scene, map0) {
  const root = new THREE.Group(); scene.add(root);
  const structs = new Map(), foes = new Map(), cars = new Map(), leaving = [], slain = new Set(), shade = blobs(BLOBS), troupe = createTroupe(root); root.add(shade.mesh);
  let hero = null, stamp = 0, fresh = true, quiet = false, map = map0, warned = 0;
  const guard = (fn, what) => { try { return fn(); } catch (e) { if (warned++ < 12) console.warn('view:', what, e); return null; } };
  const enter = g => { root.add(g); troupe.adopt(g); };
  const drop = g => { troupe.dismiss(g); root.remove(g); const d = g.userData.dispose; if (d) guard(() => d(), 'dispose'); };
  const stand = () => { const g = new THREE.Group(); g.userData = {}; return g; };                      // if a model fails, an empty plinth is better than a crash
  const anim = (g, a, dt, t, s) => { const f = g.userData.anim; if (f) { try { f(a, dt, t, s); } catch (e) { if (warned++ < 12) console.warn('view: anim', g.name || g.userData.key, e); } } };

  function sync(s, dt, alpha, t) {
    stamp++; let b = 0; const lerp = (p, q) => p + (q - p) * alpha;
    // ── buildings
    for (const st of s.structs) {
      if (st.kind === 'hq') continue;
      let r = structs.get(st.id);
      if (!r || r.key !== st.key || r.lvl !== st.lvl || r.branch !== (st.branch || null)) {
        const g = guard(() => makeStructure(st.key, st.lvl, st.branch), st.key) || stand();
        const pop = r ? 0.55 : fresh || quiet ? 1 : 0; if (r) drop(r.g);
        r = { g, key: st.key, lvl: st.lvl, branch: st.branch || null, k: pop, stamp: 0, size: st.size, cx: st.cx, cy: st.cy, id: st.id, sunk: st.size === 1 && map.tiles[st.y] && map.tiles[st.y][st.x] === 'pool' };
        structs.set(st.id, r); enter(g);
      }
      r.stamp = stamp; const g = r.g; r.cx = st.cx; r.cy = st.cy; g.position.set(st.cx, r.sunk ? 0.045 : 0, st.cy);
      if (r.k < 1) { r.k = Math.min(1, r.k + dt / POP); const e = back(r.k); g.scale.set(0.6 + 0.4 * e, Math.max(0.05, e), 0.6 + 0.4 * e); } else if (g.scale.x !== 1) g.scale.setScalar(1);
      anim(g, st, dt, t, s);
      if (b < BLOBS) shade.set(b++, st.cx, st.cy, st.size * 0.72);
    }
    for (const [id, r] of structs) if (r.stamp !== stamp) { structs.delete(id); if (quiet) drop(r.g); else leaving.push({ g: r.g, t: 0, how: 'fold', d: FOLD }); }
    // ── the uninvited
    for (const en of s.enemies) {
      let r = foes.get(en.id);
      if (!r || r.key !== en.key) { if (r) drop(r.g); const g = guard(() => makeEnemy(en.key), en.key) || stand(); r = { g, key: en.key, k: fresh || quiet ? 1 : 0, stamp: 0, dir: en.dir || 0, x: 0, y: 0, id: en.id, fly: !!en.fly, boss: !!en.boss }; foes.set(en.id, r); enter(g); }
      r.stamp = stamp; const g = r.g; r.x = lerp(en.px === undefined ? en.x : en.px, en.x); r.y = lerp(en.py === undefined ? en.y : en.py, en.y);
      if (Math.abs(en.x - r.x) + Math.abs(en.y - r.y) > 2) { r.x = en.x; r.y = en.y; }
      if (Number.isFinite(en.dir)) r.dir = turnTo(r.dir, en.dir, 1 - Math.exp(-12 * dt));
      g.position.set(r.x, 0, r.y); g.rotation.y = r.dir;
      if (r.k < 1) { r.k = Math.min(1, r.k + dt / 0.3); g.scale.setScalar(0.3 + 0.7 * r.k); } else if (g.scale.x !== 1) g.scale.setScalar(1);
      anim(g, en, dt, t, s);
      if (b < BLOBS) shade.set(b++, r.x, r.y, (r.fly ? 0.26 : en.boss ? 0.95 : 0.42) * g.scale.x);
    }
    for (const [id, r] of foes) if (r.stamp !== stamp) { foes.delete(id); if (quiet) drop(r.g); else leaving.push(slain.has(id) ? { g: r.g, t: 0, how: 'die', d: r.boss ? EXIT : DIE } : { g: r.g, t: 0, how: 'in', d: LEAVE }); }
    slain.clear();
    // ── Mr. Gatsby, in person, unless he is lying down
    const h = s.hero;
    if (h) {
      if (!hero) { const g = guard(makeHero, 'hero') || stand(); hero = { g, dir: h.dir || 0, k: 1 }; enter(g); }
      const up = !(h.rest > 0), g = hero.g; hero.k = Math.max(0, Math.min(1, hero.k + (up ? dt : -dt) / 0.3)); g.visible = hero.k > 0.01;
      if (g.visible) {
        hero.dir = turnTo(hero.dir, h.dir || 0, 1 - Math.exp(-14 * dt)); let x = lerp(h.px, h.x), y = lerp(h.py, h.y); if (Math.abs(h.x - x) + Math.abs(h.y - y) > 2) { x = h.x; y = h.y; }
        hero.x = x; hero.y = y; g.position.set(x, 0, y); g.rotation.y = hero.dir; g.scale.setScalar(Math.max(0.02, hero.k)); anim(g, h, dt, t, s); if (b < BLOBS) shade.set(b++, x, y, 0.4 * hero.k);
      }
    }
    // ── the car, which nobody was driving
    if (s.cars) for (const c of s.cars) {
      let r = cars.get(c.id); if (!r) { const g = guard(() => makeCar(c.branch), 'car') || stand(); r = { g, dir: c.dir || 0, stamp: 0 }; cars.set(c.id, r); enter(g); }
      r.stamp = stamp; r.dir = turnTo(r.dir, c.dir || 0, 1 - Math.exp(-10 * dt)); const x = lerp(c.px === undefined ? c.x : c.px, c.x), y = lerp(c.py === undefined ? c.y : c.py, c.y);
      r.g.position.set(x, 0, y); r.g.rotation.y = r.dir; anim(r.g, c, dt, t, s); if (b < BLOBS) shade.set(b++, x, y, 0.75);
    }
    for (const [id, r] of cars) if (r.stamp !== stamp) { cars.delete(id); if (quiet) drop(r.g); else leaving.push({ g: r.g, t: 0, how: 'fold', d: FOLD }); }
    // ── departures
    let w = 0;
    for (let i = 0; i < leaving.length; i++) {
      const q = leaving[i], g = q.g; q.t += dt; const k = q.t / q.d; if (k >= 1 || quiet) { drop(g); continue; }
      if (q.how === 'die') { const d = g.userData.die; if (d) { try { d(k); } catch { /* it is dead either way */ } } else { g.scale.set(1 + k * 0.5, Math.max(0.02, 1 - k), 1 + k * 0.5); g.position.y = -k * 0.15; } }
      else if (q.how === 'fold') { const e = 1 - k * k; g.scale.set(0.5 + 0.5 * e, Math.max(0.02, e), 0.5 + 0.5 * e); } else { g.scale.setScalar(Math.max(0.02, 1 - k)); g.position.y = k * 0.3; }
      leaving[w++] = q;
    }
    leaving.length = w;
    shade.mesh.count = b; shade.mesh.instanceMatrix.needsUpdate = true;
    fresh = quiet = false;
  }
  function clear() {
    for (const m of [structs, foes, cars]) { for (const r of m.values()) drop(r.g); m.clear(); } for (const q of leaving) drop(q.g); leaving.length = 0; slain.clear();
    if (hero) { drop(hero.g); hero = null; } fresh = true; shade.mesh.count = 0;
  }
  return {
    root, troupe, sync, clear, slay(id) { slain.add(id); }, rewound() { quiet = true; }, setMap(m) { map = m; },
    struct: id => { const r = structs.get(id); return r ? r.g : null; }, enemy: id => { const r = foes.get(id); return r ? r.g : null; }, hero: () => (hero ? hero.g : null), structs, foes,
  };
}
