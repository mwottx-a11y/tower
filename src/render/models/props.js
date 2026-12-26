// The set designer's front office. See docs/CONTRACT.md section 6.
//   makeHQ(model, map)          -> Group centred on the HQ footprint, front door toward the road. userData.anim(dt, t, s)
//   makeProp(kind, seed, opts)  -> Group standing on y = 0; static (userData.anim is there, and does nothing)
//   keepOut(map)                -> [{x, z, r}] off-map circles the dressing occupies: plant no trees there
//   dress(map, theme)           -> Group in world (tile) space: everything round the playfield. userData.anim(dt, t, s); userData.keepOut
import { SetBuilder, seeded } from './props/set.js';
import { PROPS, PROP_KINDS, propKey } from './props/small.js';
import { mansion } from './props/mansion.js';
import { garage, speakeasy, plaza, dock } from './props/houses.js';
import { dress as dressMap, keepOut } from './props/dress.js';

export { PROP_KINDS, keepOut };
const HQ = { mansion, garage, speakeasy, plaza, dock };
const FALLBACK = { mansion: [2.5, 0], garage: [-2.5, -0.5], speakeasy: [0.5, 2], plaza: [0, 2], dock: [2, 0] };

/** Where the roads arrive, relative to the footprint's centre: [{x, z}] one tile outside its edge. */
function doors(model, map) {
  const f = FALLBACK[model] || [0, 2];
  if (!map || !map.hq || !map.paths || map.hq.model !== model) return [{ x: f[0], z: f[1] }];
  const q = map.hq, cx = q.x + (q.w - 1) / 2, cz = q.y + (q.h - 1) / 2;
  return map.paths.map(p => { const e = p.pts[p.pts.length - 1]; return { x: e[0] - cx, z: e[1] - cz }; });
}
export function makeHQ(model, map) {
  const d = doors(model, map), g = (HQ[model] || mansion)(d[0], d);
  g.name = 'hq-' + model; g.userData.doors = d; g.userData.anim = g.userData.anim || (() => {});
  return g;
}
export function makeProp(kind, seed = 1, opts = {}) {
  const b = new SetBuilder(), k = propKey(kind);
  PROPS[k](b, seeded(seed + 17), opts || {});
  const g = b.build(); g.name = 'prop-' + k;
  g.userData.anim = () => {};
  return g;
}
export function dress(map, theme) {
  const g = dressMap(map, theme || (map && map.theme)); g.name = 'dressing';
  g.userData.anim = g.userData.anim || (() => {});
  return g;
}
