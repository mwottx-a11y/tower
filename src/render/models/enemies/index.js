// The guest list in three dimensions. See docs/CONTRACT.md §6 (enemies owner).
//
//   makeEnemy(key) -> THREE.Group   userData: { anim(en, dt, t, s), height, fly, die(k), dispose() }
//   makeHero(), makeCar(branch), makeGuest(seed), portraitIcons() -> Promise<{key: dataURL}>
//
// Notes for the view:
//   - Set position and rotation.y = en.dir. Everything else (bounce, flight altitude, swelling, turning round when charmed) happens inside.
//   - Hit flashes are built in: do not swap materials on these meshes, their shader reads joints from a shared atlas.
//   - `fly` is the altitude already built into the model; `height` is measured from there.
//   - die(k), k from 0 to 1, is an optional death: topple, flatten, blow away. Keep the group about 0.6 s after the sim forgets it.
import { ENEMIES } from '../../../data/enemies.js';
import { figure, ghostMaterial, toyMaterial } from './rig.js';
import { memory, track, finish, throes } from './poses.js';
import guests from './guests.js';
import bosses from './bosses.js';
import people from './people.js';

const SPECS = { ...guests, ...bosses }, baked = {};
let born = 0;

function geometry(key, spec, v) {
  const id = key + v; if (baked[id]) return baked[id];
  const geo = spec.make(v).bake(spec.bake); geo.name = id;
  return (baked[id] = geo);
}
/** Turn a spec into a living figure. */
function spawn(key, spec, v) {
  const seed = (born * 0.61803) % 1 * 6.28; born++;
  const g = figure(geometry(key, spec, v), spec.rig, spec.size * (spec.big || 1)), r = g.userData.rig, J = spec.rig.J, k = memory(seed), big = spec.big || 1, stride = (spec.stride || 7.4) / big;
  const def = ENEMIES[key], lurks = !!(def && def.hidden), mesh = r.mesh;
  g.name = key; g.userData.height = spec.height * big; g.userData.fly = (spec.fly || 0) * big; g.userData.memory = k; g.userData.big = big;
  g.userData.anim = (en, dt, t, s) => {
    t = t || 0; const step = track(k, en, dt, t, stride);
    if (lurks) {
      const hid = !!en && !(en.revealT > 0) && !(en.weepT > 0);
      if (hid !== (mesh.material !== toyMaterial())) { mesh.material = hid ? ghostMaterial() : toyMaterial(); mesh.castShadow = !hid; mesh.renderOrder = hid ? 3 : 0; if (!hid) k.flash = 0.8; }
    }
    r.reset(); spec.pose(r, J, k, en, step, t, s); finish(r, J, k, t, big);
  };
  g.userData.die = q => throes(r, J, k, q, spec.fly || 0, !!(spec.vehicle || (def && def.boss)), big);
  return g;
}

export function makeEnemy(key) { const spec = SPECS[key] || SPECS.crasher; return spawn(SPECS[key] ? key : 'crasher', spec, born % (spec.variants || 1)); }
export function makeHero() { return spawn('hero', people.hero, 0); }
export function makeCar(branch) { return spawn('car', people.car, branch === 'a' ? 1 : branch === 'b' ? 2 : 0); }
/** A living party guest; twelve in the wardrobe, chosen by seed. Call userData.anim(null, dt, t) to have them dance. */
export function makeGuest(seed = 0) {
  const n = people.guest.variants, g = spawn('guest', people.guest, ((seed | 0) % n + n) % n);
  g.userData.memory.off = ((seed * 0.7548) % 1) * 6.28; g.userData.memory.kind = seed | 0;
  return g;
}

// Bake the whole wardrobe in idle moments after loading, so nobody's entrance costs a frame.
const later = typeof requestIdleCallback === 'function' ? f => requestIdleCallback(f, { timeout: 4000 }) : f => setTimeout(f, 60);
if (typeof document !== 'undefined') {
  const queue = []; for (const [k, sp] of [...Object.entries(SPECS), ...Object.entries(people)]) for (let v = 0; v < (sp.variants || 1); v++) queue.push([k, sp, v]);
  const next = () => { const q = queue.shift(); if (!q) return; try { geometry(...q); } catch (e) { console.warn('enemies: ' + q[0], e); } later(next); };
  later(next);
}
export { portraitIcons } from './icons.js';
