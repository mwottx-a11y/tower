// Entrances and exits of the five principals. Each arrives in his own weather, and goes out in it: a breath drawn in, a burst,
// and then two or three seconds in which something of him hangs in the air over the lawn and the money comes down.
//
//   createStagecraft(tools) -> { enter(key, x, z), exit(key, x, z, cash), hue(key), daisy(dt, beacon) }
//
// tools are the particle phrases of fx.js; nothing here allocates per particle, and everything scheduled goes through tools.soon,
// so that Repeat the Past can call it all off.
import { ENEMIES } from '../../data/enemies.js';
import { T } from './atlas.js';
import { style, RING, FLAP, FLAT } from './particles.js';
import { B } from './batches.js';
import { burst } from './fireworks.js';
import { K } from './palette.js';

const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];
const DRAWN = style({ tile: T.soft, s0: 0.17, s1: 0.05, life: 0.55, hdr: 2.6, drag: 0.02, stretch: 0.09, vary: 0.05 });          // light going in
const LINGER = style({ tile: T.soft, s0: 0.21, s1: 0.07, life: 3.4, hdr: 2.1, drag: 1.5, grav: 0.42, turb: 0.9, twinkle: 0.45, fadeIn: 0.05 });
const HAZE = style({ tile: T.puffA, s0: 0.7, s1: 2.7, life: 2.8, add: 0, alpha: 0.5, drag: 1.5, grav: 0.28, turb: 0.5, fadeIn: 0.12, spin: 0.7 });
const HALO = style({ s0: 0.2, s1: 2, life: 1.5, hdr: 1.2, mode: RING, vary: 0 });
const POOL = style({ tile: T.soft, s0: 2, s1: 2.3, life: 3, hdr: 0.55, mode: FLAT, vary: 0, fadeIn: 0.05 });
const NOTE = style({ tile: T.note, s0: 0.5, s1: 0.66, life: 3, add: 0.25, hdr: 1.35, grav: 0.5, drag: 1.1, turb: 0.5, fadeIn: 0.06, rot: 0 }), NOTES = { ...NOTE, tile: T.notes }, CLEF = { ...NOTE, tile: T.clef };
const BAT = style({ tile: T.bat, s0: 0.78, s1: 0.55, life: 2.6, add: 0, grav: 1.3, drag: 0.7, turb: 1.1, mode: FLAP, rot: 0 });
const PETAL = style({ tile: T.petal, s0: 0.33, s1: 0.27, life: 3.2, add: 0, hdr: 1.2, grav: -0.85, drag: 1.8, turb: 0.9, spin: 5 });
const FLAME = style({ tile: T.flame, s0: 0.5, s1: 0.16, life: 0.8, hdr: 1.8, drag: 1, grav: 1.5, turb: 0.2, rot: 0, fadeIn: 0.12 });
const FUR = style({ tile: T.fur, s0: 0.28, s1: 0.2, life: 2, add: 0, grav: -1.1, drag: 2.2, turb: 0.7, spin: 4 });
const MOON = style({ tile: T.disc, s0: 1.5, s1: 2.7, life: 3.2, add: 0.35, alpha: 0.85, hdr: 1.25, drag: 0.7, fadeIn: 0.12, rot: 0, vary: 0 }), MOONLIT = style({ tile: T.soft, s0: 4, s1: 7, life: 3.2, hdr: 0.5, drag: 0.7, fadeIn: 0.12, vary: 0 });
const RAYS = style({ tile: T.rays, s0: 2.6, s1: 5.2, life: 1.1, hdr: 1.5, spin: 0.4, vary: 0 });

const HUES = { klipspringer: K.violet, fouldust: K.orange, wolfsheim: K.moon, biloxi: K.coral, tom: K.blood };
const DUETS = {
  klipspringer: [{ r: 0.36, g: 0.12, b: 1 }, { r: 1, g: 0.5, b: 0.8 }], fouldust: [{ r: 1, g: 0.32, b: 0.05 }, { r: 1, g: 0.6, b: 0.2 }], wolfsheim: [{ r: 0.35, g: 0.6, b: 1 }, { r: 0.9, g: 0.95, b: 1 }],
  biloxi: [{ r: 1, g: 0.22, b: 0.03 }, { r: 1, g: 0.8, b: 0.55 }], tom: [{ r: 1, g: 0.03, b: 0.06 }, { r: 1, g: 0.5, b: 0.1 }],
};
const PINE = [{ r: 0.42, g: 0.2, b: 0.07 }, { r: 0.55, g: 0.3, b: 0.12 }, { r: 0.3, g: 0.13, b: 0.05 }], IVORY = [K.ivory, K.ivory, { r: 0.02, g: 0.02, b: 0.035 }];

export function createStagecraft({ P, DB, BM, GS, column, flash, wash, soon, coins, figure, shake, density }) {
  const hue = key => HUES[key] || K.blood;
  const n = v => Math.max(1, Math.round(v * density()));
  const rings = (x, z, c, c2, from, step, k, gap) => { for (let i = 0; i < k; i++) P.put(HALO, x, 0.09 + i * 0.01, z, 0, 0, 0, c, c2, from + step * i, 1 + i * 0.16, i * gap); };
  const slabs = (x, y, z, k, out, up, tints, size, life) => { for (let i = 0; i < k; i++) { const a = Math.random() * TAU, v = rand(0.35, 1) * out; DB.slabs.spawn(x + Math.cos(a) * 0.3, y + rand(-0.3, 0.4), z + Math.sin(a) * 0.3, Math.cos(a) * v, rand(0.6, 1) * up, Math.sin(a) * v, life * rand(0.8, 1.15), size * rand(0.8, 1.2), pick(tints)); } };

  // What each of them leaves in the air. x, z: where. w: 1 for an exit, less for an entrance.
  const WEATHER = {
    klipspringer(x, z, w) {                             // the last chord: a stave of five rings, the keyboard in pieces, and the tune going up without him
      rings(x, z, K.lavender, K.violet, 1.5 * w + 0.5, 0.75 * w, 5, 0.09);
      for (let s = 0; s < 2; s++) for (let i = 0; i < n(26 * w); i++) { const a = s * Math.PI + i * 0.5, r = 0.35 + i * 0.035; P.put(i % 7 === 0 ? CLEF : i % 2 ? NOTE : NOTES, x + Math.cos(a) * r, 0.4 + i * 0.05, z + Math.sin(a) * r, -Math.sin(a) * 1.5 + Math.cos(a) * 0.5, 1.0, Math.cos(a) * 1.5 + Math.sin(a) * 0.5, s ? K.lavender : K.pink, s ? K.violet : K.gold, 1.1, 1, i * 0.045); }
      slabs(x, 1, z, 34 * w, 3.6, 5.6, IVORY, 1.15, 3);
    },
    fouldust(x, z, w) {                                 // the wake settles, and for a moment the air is quite clear
      for (let i = 0; i < n(46 * w); i++) { const a = i / 46 * TAU * 3, r = rand(0.2, 0.9), v = rand(1.6, 4.2); P.put(HAZE, x + Math.cos(a) * r, rand(0.2, 1.8), z + Math.sin(a) * r, Math.cos(a) * v - Math.sin(a) * 2, rand(0.1, 0.8), Math.sin(a) * v + Math.cos(a) * 2, i % 3 ? K.ash : K.dust, K.ashDark, rand(0.7, 1.2), 1, rand(0, 0.35)); }
      for (let i = 0; i < 44 * w; i++) DB.clods.spawn(x, rand(0.6, 2.2), z, rand(-4, 4), rand(1.5, 6.5), rand(-4, 4), rand(1.4, 2.6), rand(0.9, 2.3), i % 3 ? K.ash : K.ashDark);
      for (let i = 0; i < n(50 * w); i++) { const a = Math.random() * TAU, v = rand(0.6, 3.4); P.put(LINGER, x, rand(0.4, 1.6), z, Math.cos(a) * v, rand(0.4, 2.4), Math.sin(a) * v, K.warm, K.ember, rand(0.7, 1.2), 1, rand(0, 0.3)); }
      if (w >= 1) soon(1.1, o => { rings(o.a, o.b, K.white, K.apple, 3.6, 1.9, 3, 0.14); for (let i = 0; i < n(36); i++) { const a = Math.random() * TAU, r = rand(0.3, 3); P.put(PETAL, o.a + Math.cos(a) * r, rand(1.6, 3), o.b + Math.sin(a) * r, 0, 0, 0, i % 2 ? K.apple : K.ivory, K.apple, 0.8, 1, rand(0, 0.5)); } }, x, z);
    },
    wolfsheim(x, z, w) {                                // what was borrowed from the moon goes back to it; the cuff buttons do not
      if (w >= 1) { P.put(MOONLIT, x, 1.6, z, 0, 1.5, 0, K.moon, K.moon); P.put(MOON, x, 1.6, z, 0, 1.5, 0, K.ice, K.moon); }
      for (let i = 0; i < 6 * w + 1; i++) P.put(HALO, x, 0.1 + i * 0.42, z, 0, 0.5, 0, K.ice, K.moon, 2.7 - i * 0.32, 1, i * 0.12);
      for (let i = 0; i < n(40 * w); i++) { const a = Math.random() * TAU, v = rand(0.8, 3.6); P.put(FUR, x, rand(0.4, 1.8), z, Math.cos(a) * v, rand(0.8, 3.4), Math.sin(a) * v, K.fur, i % 3 ? K.fur : K.steel, rand(0.8, 1.5)); }
      for (let i = 0; i < 12 * w; i++) DB.balls.spawn(x, 1, z, rand(-3.2, 3.2), rand(3, 6), rand(-3.2, 3.2), rand(2.2, 3.4), 1.25);
      if (w >= 1) slabs(x, 1.2, z, 14, 2.6, 5, [K.ivory], 0.55, 3);          // finest specimens of human molars
      for (let i = 0; i < n(44 * w); i++) { const a = i * 2.4, r = rand(0.1, 1.5); P.put(LINGER, x + Math.cos(a) * r, rand(0.1, 0.6), z + Math.sin(a) * r, -Math.sin(a) * 0.8, rand(1, 3.2), Math.cos(a) * 0.8, K.white, K.moon, rand(0.7, 1.3), 0.9, rand(0, 0.5)); }
    },
    biloxi(x, z, w) {                                   // boxes, every one of them opened, and enough lilies for everybody
      slabs(x, 0.8, z, 46 * w, 3.8, 6, PINE, 1.75, 3.2);
      for (let i = 0; i < n(30 * w); i++) { const a = Math.random() * TAU, r = rand(0.1, 1.1); P.put(FLAME, x + Math.cos(a) * r, 0.2, z + Math.sin(a) * r, Math.cos(a) * 0.5, rand(0.8, 2.4), Math.sin(a) * 0.5, K.warm, K.ember, rand(0.8, 1.6), 1, rand(0, 0.9)); }
      if (w >= 1) for (let i = 0; i < n(80); i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 3; P.put(PETAL, x + Math.cos(a) * r, rand(2.2, 4), z + Math.sin(a) * r, 0, 0, 0, i % 4 ? K.white : K.pink, K.ivory, rand(0.8, 1.2), 1, rand(0.1, 1.2)); }
      rings(x, z, K.gold, K.coral, 2.2 * w + 0.4, 1.2 * w, 3, 0.12);
    },
    tom(x, z, w) {                                      // three centuries of bats leave at once; the principal is finally touched
      for (let wave = 0; wave < (w >= 1 ? 3 : 1); wave++) for (let i = 0; i < n(34 * w + 4); i++) { const a = i / 34 * TAU * 2 + wave, r = rand(0.1, 0.7), v = rand(1.4, 3.4); P.put(BAT, x + Math.cos(a) * r, rand(0.4, 2), z + Math.sin(a) * r, Math.cos(a) * v - Math.sin(a) * 2.2, rand(0.7, 2.6), Math.sin(a) * v + Math.cos(a) * 2.2, K.bat, K.bat, rand(0.8, 1.5), 1, wave * 0.32 + rand(0, 0.25)); }
      rings(x, z, K.blood, K.red, 2.4 * w + 0.6, 1.5 * w, w >= 1 ? 4 : 2, 0.12);
      for (let i = 0; i < n(40 * w); i++) { const a = Math.random() * TAU, v = rand(0.5, 3); P.put(LINGER, x, rand(0.5, 2), z, Math.cos(a) * v, rand(0.4, 2.4), Math.sin(a) * v, K.gold, K.blood, rand(0.8, 1.4)); }
      if (w >= 1) { soon(0.75, o => { hers.t = hers.life = 3; hers.x = o.a; hers.z = o.b; }, x, z); soon(1.15, o => { column(o.a, o.b, 1.7, K.green, 1.9, 12, 0.85); rings(o.a, o.b, K.white, K.green, 2.4, 1.8, 4, 0.13); for (let i = 0; i < n(60); i++) { const a = i * 2.4, r = rand(0.1, 1.6); P.put(LINGER, o.a + Math.cos(a) * r, rand(0, 0.5), o.b + Math.sin(a) * r, 0, rand(1.4, 4), 0, K.white, K.green, rand(0.9, 1.5), 0.9, rand(0, 0.5)); } }, x, z); }
    },
  };
  const weather = (key, x, z, w) => (WEATHER[key] || WEATHER.tom)(x, z, w);

  function enter(key, x, z) { weather(key, x, z, 0.5); P.put(POOL, x, 0.06, z, 0, 0, 0, hue(key), hue(key), 1.5); }

  function exit(key, x, z, cash) {
    const c = hue(key), duet = DUETS[key] || DUETS.tom; shake(0.4);
    // the breath in
    P.put(POOL, x, 0.05, z, 0, 0, 0, c, c, 2.4, 1.3); flash(x, 1.1, z, 1.8, c, 1.4);
    for (let i = 0; i < n(56); i++) { const a = i * 2.39996, r = rand(2.2, 3.6), y = rand(0.1, 3), d = rand(0, 0.12); P.put(DRAWN, x + Math.cos(a) * r, y, z + Math.sin(a) * r, -Math.cos(a) * r / 0.55, (1.1 - y) / 0.55, -Math.sin(a) * r / 0.55, c, K.white, rand(0.8, 1.5), 1, d); }
    // and out again
    soon(0.5, o => {
      shake(0.75); column(o.a, o.b, 1.9, c, 1.8, 12, 0.8); flash(o.a, 1.1, o.b, 4.4, c, 2.2); P.put(RAYS, o.a, 1.2, o.b, 0, 0, 0, K.white, c, 1); wash(o.a, o.b, 5, c, 3);
      rings(o.a, o.b, c, c, 3, 1.4, 3, 0.1); weather(key, o.a, o.b, 1); coins(o.a, 1.2, o.b, 22);
    }, x, z);
    soon(0.95, o => figure(o.a, 2.4, o.b, cash, K.gold, 2.5, T.plus, true, false, 2.6), x, z);
    for (let i = 0; i < 3; i++) soon(0.95 + i * 0.4, o => { coins(o.a + rand(-0.8, 0.8), 1.4, o.b + rand(-0.8, 0.8), 12); burst(P, o.a + rand(-1.9, 1.9), rand(2.6, 3.8), o.b + rand(-1.4, 0.6), 1.8, { density: 0.65 * density(), duet }); }, x, z);
  }

  // Tom Buchanan goes out by the green light. It has been pointed at him for five years.
  const hers = { t: 0, life: 3, x: 0, z: 0 };
  function daisy(dt, b, time) {
    if (hers.t <= 0) return; hers.t -= dt; if (hers.t <= 0) return;
    const age = hers.life - hers.t, k = Math.min(1, age / 0.4), e = 1 - Math.pow(1 - k, 3), out = Math.min(1, hers.t / 0.8), y = 0.5 + (1 - e) * 5;
    BM.add(B.volume, b.x, b.y, b.z, 0.22, b.x + (hers.x - b.x) * e, y, b.z + (hers.z - b.z) * e, 2.2, K.green, 0.9, 0.7 * out, 0.4, 7);
    GS.add(T.soft, b.x, b.y, b.z, 3.4, K.green, 2 * out); GS.add(T.star, b.x, b.y, b.z, 3.4, K.white, 1.4 * out, 1, 1, time * 0.5);
  }
  return { enter, exit, hue, daisy, clear() { hers.t = 0; } };
}
export const isPrincipal = key => !!(ENEMIES[key] && ENEMIES[key].boss);
