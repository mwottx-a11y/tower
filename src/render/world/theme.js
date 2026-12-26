// One entry per chapter theme. `day` is the blue hour (planning); `night` is moonlight. The view lerps between the two.
// Colours are sRGB hex. key/rim/fill are real lights; hemi is sky-over-ground; sky is [zenith, middle, horizon, glow at the horizon].
const NIGHT = {
  key: 0xb9d2ff, keyI: 3.0, rim: 0x6f8dff, rimI: 1.5, hemiSky: 0x5a7fe0, hemiGround: 0x2b2350, hemiI: 1.55, env: 0.55, fog: 0x14285a, exposure: 1.2,
  sky: [0x040c2c, 0x10327a, 0x4a5cb0, 0xb48fc8], glowI: 0.55, stars: 1, cloud: 0x9fb6e6, mist: 0x8fa8dc, mistI: 0.5, water: [0x0a2a60, 0x1c6a98], sat: 1.12,
};
const DUSK = {
  key: 0xffa860, keyI: 4.4, rim: 0xc07cff, rimI: 2.0, hemiSky: 0xa88ae0, hemiGround: 0x7a4452, hemiI: 1.9, env: 0.75, fog: 0x5a4688, exposure: 1.42,
  sky: [0x16205c, 0x5a4596, 0xd9839a, 0xffc27a], glowI: 1.0, stars: 0.3, cloud: 0xffb0a0, mist: 0xd9a8c8, mistI: 0.4, water: [0x24306e, 0x6a5aa4], sat: 1.14,
};
const on = (base, o) => ({ ...base, ...o });

export const THEMES = {
  westegg: {
    style: 0, day: DUSK, night: NIGHT,
    ground: [0x23635a, 0x1b5049], stripe: [0.70710678, 0.70710678, 1.0], sand: 0xc4aa8a, detail: 0xa8e0a0,
    road: 0xc4b2bd, roadDark: 0x8d7a94, kerb: 0xf6e8cd, kerbDark: 0x4a3b5a, trees: ['cypress', 'pompom', 'elm'], forest: 90, treeTint: [0xffffff, 0xd8ffd0, 0xc8e8ff],
    motes: { kind: 'firefly', color: 0xc8ff8a, n: 90 }, beds: [0xff7f66, 0xb79cff, 0xffb46b, 0xfff4dc, 0xff9fc0],
  },
  ashes: {
    style: 1,
    day: on(DUSK, { key: 0xffc488, keyI: 3.7, hemiSky: 0x9c98b0, hemiGround: 0x5c4a40, exposure: 1.25, fog: 0x6e5c60, sky: [0x261f4a, 0x6a4a72, 0xd87f62, 0xffb060], mist: 0xd0b8a4, mistI: 0.75, cloud: 0xd89080 }),
    night: on(NIGHT, { key: 0xc6d2ee, hemiSky: 0x7480a8, hemiGround: 0x3e3230, hemiI: 1.5, fog: 0x2b2c4c, sky: [0x0b0d22, 0x25284c, 0x5a4c66, 0xa87a62], glowI: 0.6, mist: 0xa8a0b8, mistI: 0.85, cloud: 0x8a84a8 }),
    ground: [0x7c746f, 0x68605f], stripe: [0.28, 0.96, 1.7], sand: 0xa89a90, detail: 0xd8c8c0,
    road: 0x4c4252, roadDark: 0x2f2838, kerb: 0xa8947e, kerbDark: 0x2a222c, trees: ['dead', 'dead', 'pole'], forest: 34, treeTint: [0xffffff, 0xd8c8d0, 0xb8a8b0],
    motes: { kind: 'ember', color: 0xff9a50, n: 110 }, beds: [],
  },
  city: {
    style: 2,
    day: on(DUSK, { hemiSky: 0x9088c8, exposure: 1.3, fog: 0x4a3f80, key: 0xffb488, mist: 0xc89ad0, mistI: 0.45, sky: [0x141a4e, 0x4c3c88, 0xc8709a, 0xffa878] }),
    night: on(NIGHT, { hemiSky: 0x6674b8, hemiGround: 0x4a2c4e, hemiI: 1.5, keyI: 2.6, fog: 0x1c1c4e, sky: [0x060a22, 0x1c2358, 0x5a3f86, 0xff8f8a], glowI: 0.55, stars: 0.5, mist: 0xa890e0, mistI: 0.55 }),
    ground: [0x55546a, 0x484a62], stripe: [1, 0, 1], sand: 0x8a88a0, detail: 0xb8b8e0,
    road: 0x24243c, roadDark: 0x181830, kerb: 0xcabfd2, kerbDark: 0x14142a, trees: ['pompom'], forest: 0, treeTint: [0xffffff],
    motes: { kind: 'rain', color: 0xa8c0ff, n: 420 }, beds: [],
  },
  plaza: {
    style: 0,
    day: on(DUSK, { key: 0xffc07a, keyI: 3.4, hemiSky: 0xb088d8, fog: 0x7a5488, sky: [0x24266a, 0x7a4c94, 0xf08a80, 0xffd080] }),
    night: on(NIGHT, { fog: 0x1c2858, sky: [0x060e2a, 0x1c3068, 0x5a5c9e, 0xe0a890], glowI: 0.5 }),
    ground: [0x2e6a4a, 0x24573f], stripe: [1, 0, 1.0], sand: 0xd8c8b0, detail: 0xc8e890,
    road: 0xd6bf9c, roadDark: 0xa98d78, kerb: 0xfff0d8, kerbDark: 0x41364e, trees: ['elm', 'elm', 'pompom'], forest: 90, treeTint: [0xffffff, 0xfff0b0, 0xd0f0c0],
    motes: { kind: 'firefly', color: 0xffd98a, n: 80 }, beds: [0xffd36b, 0xff7f66, 0xfff4dc, 0xff9fc0],
  },
  eastegg: {
    style: 3,
    day: on(DUSK, { key: 0xffa890, hemiSky: 0xa088e0, sky: [0x1a1e5a, 0x6a4698, 0xe07fa0, 0xffc890] }),
    night: on(NIGHT, { key: 0xc8dcff, keyI: 3.2, hemiSky: 0x6a7ee8, fog: 0x18265e, mist: 0xa8b8f0 }),
    ground: [0x2c6b5c, 0x1f534c], stripe: [1, 0, 1.0], sand: 0xb0a294, detail: 0xa0e0c8,
    road: 0xb8adc0, roadDark: 0x8a7c98, kerb: 0x9c4a56, kerbDark: 0x2c2342, trees: ['cypress', 'cypress', 'pompom'], forest: 100, treeTint: [0xffffff, 0xd0f0ff, 0xe0ffe0],
    motes: { kind: 'firefly', color: 0xffc0d8, n: 90 }, beds: [0xd3193c, 0xff6f8a, 0xffd0dc, 0xfff4dc],
  },
};

/** Up to ten fake lights per theme that tint the ground and streak across water and wet streets: {x, y (height), z, color, i}. */
export function themeLights(map) {
  const hq = map.hq, cx = hq.x + (hq.w - 1) / 2, cz = hq.y + (hq.h - 1) / 2, L = [];
  const add = (x, y, z, color, i) => { if (L.length < 10) L.push({ x, y, z, color, i }); };
  const coral = 0xff7f66, lav = 0xb79cff, lamp = 0xffc274, orange = 0xffa050, green = 0x3dffa2, pink = 0xff7fae, moon = 0x9fd0ff;
  if (map.theme === 'westegg') {
    add(cx + hq.w / 2 + 0.6, 1.6, cz, lamp, 1.5); add(cx, 1.6, hq.y + hq.h + 0.3, lamp, 1.1);
    const c = [coral, lav, orange, pink, 0x8ff0e0, coral, lav, orange];
    lanterns(map).slice(0, 8).forEach((p, i) => add(p.x, 0.45, p.z, c[i % c.length], 0.9));
  } else if (map.theme === 'ashes') {
    add(cx - 0.4, 1.6, hq.y + hq.h, orange, 1.4); add(cx, 1.4, hq.y - 1, lamp, 0.9);
    let n = 0; for (let y = 0; y < map.h; y += 1) for (let x = 0; x < map.w; x++) if (map.tiles[y][x] === 'ash' && (x * 7 + y * 13) % 5 === 0 && n++ < 7) add(x, 0.3, y, 0xff7a38, 0.5);
  } else if (map.theme === 'city') {
    add(cx, 1.6, hq.y + hq.h + 0.2, green, 1.2); add(cx - 1, 1.6, hq.y - 1, coral, 1.2);
    for (const [x, y, z, c] of [[2, 2.2, 1.6, pink], [8.4, 2, 1.8, lav], [19, 2, 1.8, coral], [25.6, 2.2, 2, 0x6fd8ff], [4.5, 2, 6, orange], [22.6, 2, 6, pink], [4.5, 2, 10.6, lav], [22.5, 2, 13, 0x6fd8ff]]) add(x, y, z, c, 1.35);
  } else if (map.theme === 'plaza') {
    add(cx, 1.8, hq.y + hq.h + 0.3, lamp, 1.7); add(cx - 2.6, 1.4, hq.y + hq.h, coral, 0.8); add(cx + 2.6, 1.4, hq.y + hq.h, coral, 0.8);
    lanterns(map).slice(0, 6).forEach((p, i) => add(p.x, 0.4, p.z, [lamp, coral, lav][i % 3], 0.8));
  } else {
    add(cx, 1.8, cz, green, 2.0);
    lanterns(map).slice(0, 5).forEach((p, i) => add(p.x, 0.4, p.z, [moon, pink, lamp][i % 3], 0.8));
    add(26.5, 2, 8, lamp, 1.2);
  }
  return L;
}

/** Floating paper lanterns, just off whatever shore the map has. */
export function lanterns(map) {
  const out = [];
  if (map.theme === 'westegg') for (const [x, z] of [[24.6, 1.2], [26.2, 3.6], [24.4, 5.9], [26.6, 7.4], [24.2, 9.4], [25.9, 10.9], [24.7, 15.4], [26.9, 16.6], [29.4, 5.2], [30.2, 9.8], [28.8, 14.6], [29, 0.4]]) out.push({ x, z });
  else if (map.theme === 'plaza') for (const [x, z] of [[11.4, 6.6], [13.6, 7.8], [10.6, 8.6], [12.2, 9.4], [13.2, 6.4], [11.8, 8]]) out.push({ x, z });
  else if (map.theme === 'eastegg') for (const [x, z] of [[2.6, 1.8], [0.6, 4.2], [-1.6, 6], [2, 13.2], [-0.8, 12], [3.4, 15.8], [-3, 9.8], [0.4, 16]]) out.push({ x, z });
  return out;
}
