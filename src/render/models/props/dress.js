// Dresses a chapter's set. Rule: nothing ever stands on a tile you could build on or a road anyone walks on.
// Static scenery is baked into two groups (near: casts shadows; far: does not); what moves is instanced or rides its own small group.
import { SetBuilder, C, THREE, PI, seeded, flock, smoke, own, WATER_Y } from './set.js';
import { PROPS, lump } from './small.js';
import { block, palace, georgian, cottage, marquee, GATES, ripples } from './buildings.js';
import { mansard, windows } from './masonry.js';

const NOBUILD = { tree: 1, block: 1, water: 1 };

/** Off-map circles that belong to the set dressing; plant no trees here. [{x, z, r}] */
export function keepOut(map) {
  const k = [], add = (x, z, r) => k.push({ x, z, r }), row = (x0, x1, z, r) => { for (let x = x0; x <= x1; x += r) add(x, z, r); }, col = (x, z0, z1, r) => { for (let z = z0; z <= z1; z += r) add(x, z, r); };
  if (map.theme === 'westegg') { add(-2.5, 13, 1.7); add(-2.4, 2.6, 1.5); row(4, 15, -1.2, 1.2); }
  if (map.theme === 'ashes') { row(-12, 40, -2.4, 2.4); col(31, -12, 28, 1.6); add(-1.6, 5, 2.6); add(-1.6, 15, 2.6); }
  if (map.theme === 'plaza') { add(-1.85, 12.7, 1.9); add(7.6, -2.4, 2.4); add(20.8, -2.4, 2.4); row(2, 26, -1, 1); }
  if (map.theme === 'eastegg') { col(30, 5, 11, 2); add(17, -2, 1.6); }
  for (const p of map.paths) { const s = p.seg[0]; add(p.pts[0][0] - s.dx * 1.6, p.pts[0][1] - s.dy * 1.6, 2.3); }
  return k;
}

export function dress(map, theme) {
  const near = new SetBuilder(), far = new SetBuilder(), group = new THREE.Group(), anims = [], r = seeded(map.key.length * 97 + 13);
  const put = (b, k, x, y, z, ry = 0, s = 1, o = {}) => b.at(x, y, z, ry, s, () => PROPS[k](b, r, o));
  const D = { map, near, far, group, anims, r, put: (...a) => put(near, ...a), putFar: (...a) => put(far, ...a) };
  (SETS[theme] || SETS.westegg)(D);
  gates(D, theme);
  const a = near.build(), b = far.build({ cast: false }); a.name = 'near'; b.name = 'far'; group.add(a, b);
  group.userData.keepOut = keepOut(map);
  group.userData.anim = (dt, t, s) => { for (const f of anims) f(dt, t, s); };
  group.userData.anim(0, 0, null);
  return group;
}

/** Something suitable at each place the guests arrive, with a slow whirl of light in it that quickens at night. */
function gates(D, theme) {
  const draw = GATES[theme] || GATES.plaza, soft = own().pool;
  D.map.paths.forEach((p, i) => {
    const s = p.seg[0], [x, z] = p.pts[0], back = theme === 'westegg' ? 1.75 : 1.15, ry = Math.atan2(s.dx, s.dy), gx = x - s.dx * back, gz = z - s.dy * back;
    let q, sunk = null, b = D.near;
    if (theme === 'westegg') { b = new SetBuilder(); D.near.at(gx, 0, gz, ry, () => ripples(D.near)); }
    b.at(gx, 0, gz, ry, () => { q = draw(b, D.r); });
    if (b !== D.near) { sunk = b.build(); sunk.name = 'gate'; D.group.add(sunk); }
    let up = q.rises ? 0 : 1;
    const geo = new THREE.BufferGeometry(), P = [], U = [], K = [], c = new THREE.Color(q.color);
    for (let k = 0; k < 5; k++) { const a = k * PI * 0.4, len = q.h * (0.6 + 0.1 * (k % 2)), w = q.h * 0.42, cx = Math.cos(a) * q.h * 0.26, cy = Math.sin(a) * q.h * 0.26, ux = -Math.sin(a), uy = Math.cos(a), v = (e, f) => { P.push(cx + ux * len * e - uy * w * f * -1, cy + uy * len * e + ux * w * f * -1, k * 0.01); U.push((e + 1) / 2, (f + 1) / 2); K.push(c.r * 0.5, c.g * 0.5, c.b * 0.5); }; v(-1, -1); v(1, -1); v(1, 1); v(-1, -1); v(1, 1); v(-1, 1); }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, n) => (n % 3 === 2 ? 1 : 0)), 3));
    if (!gates.mat) { gates.mat = soft.clone(); gates.mat.side = THREE.DoubleSide; gates.mat.polygonOffset = false; }
    const m = new THREE.Mesh(geo, gates.mat); m.name = 'portal'; m.position.set(gx + s.dx * (q.z || 0), q.y, gz + s.dy * (q.z || 0)); m.rotation.order = 'YXZ'; m.rotation.y = ry; m.renderOrder = 2; D.group.add(m);
    let a = i; D.anims.push((dt, t, st) => { const on = !!st && st.phase === 'night' && !!st.hero; a += dt * (on ? 1.5 : 0.35); m.rotation.z = a; const k = (on ? 1.05 : 0.7) + Math.sin(t * 1.7 + i) * 0.07; m.scale.set(k * up, k * up, 1);
      if (sunk) { // by day only the crest shows; at dusk it comes up out of the Sound, streaming. The title screen never sees it
        up += Math.sign((on ? 1 : 0) - up) * Math.min(Math.abs((on ? 1 : 0) - up), dt / (on ? 2.4 : 3.5)); const e = up * up * (3 - 2 * up);
        sunk.position.y = -q.rises * (1 - e) + (up > 0 && up < 1 ? Math.sin(t * 31) * 0.012 : 0); sunk.visible = !st || !!st.hero;
      } });
  });
}

/** Tiles of one kind gathered into rectangles no larger than mw*mh: [{x, y, w, h}] */
function rects(map, kind, mw, mh) {
  const seen = new Set(), out = [], ok = (x, y) => x < map.w && y < map.h && map.tiles[y][x] === kind && !seen.has(y * map.w + x);
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (ok(x, y)) {
    let w = 1, h = 1; while (w < mw && ok(x + w, y)) w++;
    for (; h < mh; h++) { let all = true; for (let i = 0; i < w; i++) if (!ok(x + i, y + h)) all = false; if (!all) break; }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) seen.add((y + j) * map.w + x + i);
    out.push({ x, y, w, h });
  }
  return out;
}
/** How tall something on row y may be before it hides the lawn behind it from the usual camera. */
function headroom(map, q) {
  let k = 0; for (let y = q.y - 1; y >= 0; y--) { let free = true; for (let x = q.x; x < q.x + q.w; x++) if (!NOBUILD[map.tiles[y][x]]) free = false; if (!free) return Math.min(2.1, 0.8 + 0.7 * k + (q.h - 1) * 0.5); k++; }
  return q.y > 8 ? 2.2 : 4.2;
}
/** A lane of moving things along x. cars: [{x0, z, dir, v}] */
function traffic(D, list, x0, x1, draw) {
  const f = flock(list.length, draw), L = x1 - x0; D.group.add(...f.meshes);
  D.anims.push((dt, t) => { list.forEach((c, i) => { const u = ((c.at + t * c.v / L) % 1 + 1) % 1, x = c.dir > 0 ? x0 + u * L : x1 - u * L; f.set(i, x, c.y || 0, c.z, c.dir * PI / 2, 0, 0, c.s || 1); }); f.flush(); });
}
/** Boats that ride at anchor. list: [x, z, ry] */
function anchored(D, kind, list, s = 1) {
  const f = flock(list.length, b => PROPS[kind](b, D.r, {})); D.group.add(...f.meshes);
  D.anims.push((dt, t) => { list.forEach(([x, z, ry, k], i) => f.set(i, x + Math.sin(t * 0.21 + i) * 0.06, WATER_Y + 0.02 + Math.sin(t * 1.1 + i * 1.7) * 0.018, z, ry + Math.sin(t * 0.27 + i * 2) * 0.09, Math.sin(t * 0.9 + i) * 0.03, Math.sin(t * 1.2 + i * 2.3) * 0.06, s * (k || 1))); f.flush(); });
}
/** A train of carriages, nose toward +x, as one group. */
function train(D, cars, s, o = {}) {
  const b = new SetBuilder(); let z = 0; b.at(0, 0, 0, PI / 2, s, () => { for (let i = 0; i < cars; i++) { const eng = !i && o.engine; b.at(0, 0, z, () => PROPS.railcar(b, D.r, { engine: eng, color: o.color, len: 2 })); z -= eng ? 2.3 : 2.1; } });
  const g = b.build({ cast: false }); D.group.add(g); return g;
}

/** A low stone balustrade along the front of the stage from x0 to x1, with something on every pedestal. */
function parapet(D, x0, x1, gap, on) {
  const n = Math.max(1, Math.round((x1 - x0) / gap)), L = (x1 - x0) / n, z = 18.05, c = 0xb9a8b4, b = D.near;
  for (let i = 0; i <= n; i++) { const x = x0 + i * L; b.block('paint', 0.3, 0.2, 0.3, c, { x, z, top: C.ivory }); b.at(0, 0.15, 0, () => on(x, i)); if (i === n) break; b.block('paint', L - 0.3, 0.045, 0.16, c, { x: x + L / 2, z }); b.block('paint', L - 0.3, 0.035, 0.15, C.ivory, { x: x + L / 2, y: 0.17, z }); for (let k = 0, m = Math.round((L - 0.3) / 0.14); k < m; k++) b.block('paint', 0.05, 0.13, 0.05, 0xd9c9c4, { x: x + 0.15 + (k + 0.5) * (L - 0.3) / m, y: 0.045, z }); }
}

const SETS = {
  // ───────── West Egg: the bay, the cars from New York, Nick's eyesore, and the near point of fashionable East Egg ─────────
  westegg(D) {
    const { near: n, far: f, put, r } = D;
    // a point of East Egg runs out across the water to the north-east: a row of white palaces, each with its own dock
    f.at(33.5, WATER_Y, -5.2, -0.16, () => {
      f.add('paint', new THREE.CylinderGeometry(1, 1.04, 0.5, 30), 0xb79f8c, { sx: 9.4, sz: 2.5, y: -0.17 }); f.add('paint', new THREE.CylinderGeometry(1, 1.03, 0.4, 30), 0x1d5a4c, { sx: 9.0, sz: 2.15, y: 0.02, top: 0x2f7d62 });
      [[-6.3, 0.1, 0, 2.3, 0.1], [-3.1, -0.35, 1, 2.6, 0], [0.4, -0.2, 2, 2.8, -0.05], [3.7, -0.3, 0, 2.5, 0], [6.8, 0.0, 1, 2.0, -0.12]].forEach(([x, z, v, w, ry]) => f.at(x, 0.22, z, ry, () => palace(f, r, v, w)));
      for (let i = 0; i < 17; i++) { const x = -8 + i + (r() - 0.5) * 0.4, back = -1.1 - r() * 0.6; f.cone('paint', 0.17 + r() * 0.08, 0.9 + r() * 0.5, 0x174c40, { x, y: 0.7, z: back + Math.abs(x) * 0.07, seg: 7, top: 0x3f8f70 }); }
      for (let i = 0; i < 12; i++) { const x = -7.4 + i * 1.35, z = 1.95 * Math.sqrt(Math.max(0, 1 - (x / 9) ** 2)); f.bulb(x, 0.42, z, 0.045, i % 4 ? 0xffc060 : 0xff8a66, 2); f.light(x, z + 0.85, 0.35, i % 4 ? 0xffb050 : 0xff7f66, 0.6, { y: 0.035, rz: 1.3 }); }
      for (const [x, L] of [[-4.6, 1.5], [2.1, 1.7], [5.4, 1.2]]) { f.block('paint', 0.26, 0.05, L, 0x8a6a58, { x, y: 0.14, z: 2.1 + L / 2 }); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) f.cyl('paint', 0.025, 0.025, 0.5, 0x5a4038, { x: x + s * 0.13, y: 0.05, z: 2.2 + k * L * 0.45, seg: 5 }); f.bulb(x, 0.42, 2.05 + L, 0.04, 0xffc060, 2); f.cyl('paint', 0.012, 0.012, 0.24, C.ivory, { x, y: 0.3, z: 2.05 + L, seg: 4 }); }
      for (const [x, w] of [[-6.3, 1.1], [-3.1, 1.3], [0.4, 1.4], [3.7, 1.2]]) f.light(x, 3.0, w, 0xffb060, 0.42, { y: 0.03, rz: 1.9 });
    });
    anchored(D, 'sailboat', [[28.6, 0.9, 0.5], [32.6, 0.2, -0.7, 1.15], [25.2, 16.3, 1.0, 0.9], [30.4, 17.2, -0.4, 1.1], [27.6, 18.6, 2.2, 1]], 1.05);
    anchored(D, 'rowboat', [[24.1, 3.4, 0.4], [24.0, 6.4, 2.3], [23.9, 10.9, -0.5], [24.9, 14.9, 1.2], [27.3, 5.4, 0.9]], 0.95);
    anchored(D, 'buoy', [[24.2, 9.2, 0], [26.6, 2.0, 0], [30.6, 10.6, 0], [28.9, 7.6, 0]], 1);
    put('launch', 25.1, WATER_Y + 0.02, 12.05, PI / 2 + 0.05, 0.85);
    // north drive: the cars from New York, parked where they stopped
    n.mat('paint', 11.4, 0.95, 0x9a86a0, { x: 9.6, y: 0.012, z: -1.15 }); n.mat('paint', 11.0, 0.8, 0xc0aab4, { x: 9.6, y: 0.016, z: -1.15 });
    const cars = [0xf0cf62, 0x21468f, C.burgundy, C.cream, 0x1f6b52, 0xb79cff, 0x8a2c34, 0x3a4566]; for (let i = 0; i < 8; i++) put('car', 5.0 + i * 1.3, 0.016, -1.15 + (r() - 0.5) * 0.12, 0.5 + (r() - 0.5) * 0.25, 0.92, { color: cars[i], open: i % 3 === 0, beam: i % 2 === 0 });
    for (const x of [3.7, 15.6]) put('streetlamp', x, 0, -0.85, 0, 1.05, { twin: true }); for (const x of [17.2, 19, 20.8]) { put('statue', x, 0, -1.0, 0, 1); if (x < 20) put('hedge', x + 0.9, 0, -1.0, 0, 1, { len: 1.1 }); }
    // west: a tent for the overflow, and next door the eyesore
    n.at(-2.4, 0, 2.6, 0.2, () => marquee(n, r, 0.95)); n.at(-2.5, 0, 13.1, PI / 2 - 0.35, 1.05, () => cottage(n, r));
    for (const z of [0.3, 5.0, 15.2]) put('hedge', -0.9, 0, z, PI / 2, 1, { len: 1.7 }); for (const z of [-0.8, 16.4]) put('urn', -0.9, 0, z, 0, 1.1); put('streetlamp', -1.0, 0, 11.3, 0, 1);
    // footlights: the garden balustrade along the front, with urns
    parapet(D, -0.6, 21, 3, (x, i) => put(i % 2 ? 'urn' : 'topiary', x, 0.05, 18.05, 0, i % 2 ? 0.9 : 0.8, { form: 'balls' }));
  },

  // ───────── The Valley of Ashes ─────────
  ashes(D) {
    const { map, near: n, far: f, put, putFar, r, group, anims } = D;
    // the motor road that hastily joins the railroad and runs beside it for a quarter of a mile
    n.mat('paint', 54, 1.0, 0x2a2434, { x: 13, y: 0.012, z: -1.75 }); n.mat('paint', 54, 0.86, 0x443a4a, { x: 13, y: 0.016, z: -1.75 }); for (let x = -13; x < 40; x += 0.8) n.mat('paint', 0.36, 0.035, 0xe0c890, { x, y: 0.02, z: -1.75 });
    for (let x = -13; x < 40; x += 0.42) n.block('paint', 0.13, 0.03, 0.98, 0x4a3a3c, { x, y: 0, z: -3.1 });
    traffic(D, [{ at: 0.1, z: -1.53, dir: 1, v: 1.5 }, { at: 0.45, z: -1.53, dir: 1, v: 1.5 }, { at: 0.75, z: -1.53, dir: 1, v: 1.5 }, { at: 0.2, z: -1.97, dir: -1, v: 1.8 }, { at: 0.62, z: -1.97, dir: -1, v: 1.8 }].map(c => ({ ...c, y: 0.02, s: 0.9 })), -14, 29.2, b => PROPS.car(b, r, { color: 0x3f6aa8 }));
    // the commuter train, which stops for the drawbridge while the passengers stare at the dismal scene
    const T = train(D, 5, 1.32, { engine: true, color: 0x5a2c3c }), S = smoke({ n: 11, rise: 1.7, drift: -2.4, size: 0.24, color: 0x8a7a90, speed: 0.3 }); T.position.set(0, 0.075, -3.1); group.add(S);
    const LOOP = 46, X = u => { const a = u * LOOP; return a < 15 ? -14 + a * 2 * (1 - a / 60) : a < 23 ? 8.5 : 8.5 + (a - 23) * (a - 23) * 0.13; };
    anims.push((dt, t) => { const u = (t / LOOP + 0.24) % 1; T.position.x = X(u); T.visible = T.position.x < 60; S.position.set(T.position.x + 0.95, 1.15, -3.1); S.visible = T.visible; S.userData.anim(dt, t); });
    // the small foul river and its drawbridge
    f.mat('paint', 1.7, 46, 0x121a30, { x: 31, y: 0.014, z: 6 }); for (const s of [-1, 1]) f.block('paint', 0.16, 0.1, 46, 0x3a3244, { x: 31 + s * 0.92, z: 6 }); f.mat('glow', 0.5, 30, 0x2a4a7a, { x: 30.9, y: 0.018, z: 4, boost: 0.12 });
    for (const z of [2.5, 9.5, 14]) f.at(30.9, 0.02, z, 0.1, () => { f.block('paint', 0.8, 0.2, 2.0, 0x3a2c34, { top: 0x5a4650 }); for (let k = 0; k < 3; k++) f.add('paint', lump(r, 0.34, 0.3), 0x6a646a, { y: 0.18, z: (k - 1) * 0.6, top: 0xb0a8a4 }); f.bulb(0, 0.34, 1.0, 0.03, 0xffa040, 2); });
    for (const s of [-1, 1]) f.at(31 + s * 1.2, 0, -1.75, () => { for (const z of [-0.62, 0.62]) { f.block('paint', 0.3, 1.7, 0.24, 0x4a4658, { z, top: 0x8a84a0 }); f.cone('metal', 0.09, 0.26, C.brass, { y: 1.83, z, seg: 4 }); f.bulb(0, 1.5, z + 0.14, 0.04, 0xff4a3a, 2); } f.block('paint', 0.34, 0.2, 1.5, 0x6a6480, { y: 1.45 }); });
    const leaf = s => { const b = new SetBuilder(); b.block('metal', 1.05, 0.06, 1.0, 0x5a6478, { x: -s * 0.52 }); for (const z of [-0.48, 0.48]) { b.box('metal', 1.05, 0.03, 0.03, 0x8a94a8, { x: -s * 0.52, y: 0.24, z }); for (let i = 0; i < 4; i++) b.box('metal', 0.02, 0.26, 0.02, 0x8a94a8, { x: -s * (0.12 + i * 0.27), y: 0.12, z, rz: 0.5 }); } const g = b.build({ cast: false }); g.position.set(31 + s * 1.05, 0.05, -1.75); group.add(g); return g; }, LL = leaf(1), LR = leaf(-1);
    anims.push((dt, t) => { const u = ((t / LOOP + 0.24) % 1) * LOOP, k = Math.max(0, Math.min(1, (u - 11) / 3, (25 - u) / 3)), e = k * k * (3 - 2 * k); LL.rotation.z = -e * 1.1; LR.rotation.z = e * 1.1; });
    // Doctor T. J. Eckleburg, brooding on over the solemn dumping ground
    n.at(16.6, 0, -1.08, () => { const w = 4.6, h = 2.05, y = 0.34; for (const x of [-0.44, -0.15, 0.15, 0.44]) { n.box('paint', 0.09, y + h, 0.09, 0x4a3a3c, { x: x * w, y: (y + h) / 2, z: -0.2, rx: -0.12 }); n.box('paint', 0.06, 1.7, 0.06, 0x4a3a3c, { x: x * w, y: 0.76, z: -0.62, rx: 0.5 }); } n.box('paint', w + 0.16, h + 0.16, 0.06, 0x3a2f38, { y: y + h / 2 + 0.06, z: -0.12, rx: -0.12 }); n.box('metal', w + 0.22, 0.06, 0.08, C.brass, { y: y + h + 0.12, z: -0.22 }); n.sign('eyes', w, { y: y + h / 2 + 0.06, z: -0.08, h, rx: -0.12, kind: 'signPaint' }); n.box('paint', w + 0.1, 0.05, 0.24, 0x5a463e, { y: y - 0.06, z: 0.1 }); for (const x of [-0.4, -0.14, 0.14, 0.4]) { n.pipe('metal', [[x * w, y - 0.05, 0.16], [x * w, y - 0.12, 0.42], [x * w, y + 0.02, 0.5]], 0.012, C.brass, { seg: 4, rseg: 4 }); n.bulb(x * w, y + 0.04, 0.49, 0.045, 0xffc878, 2); } n.light(0, 0.6, 2.4, 0xffb060, 0.32, { rz: 0.8 }); });
    // ridges and hills of ash, with chimneys rising, and houses that are also ash
    for (let i = 0; i < 26; i++) { const x = -11 + i * 1.75 + r(), z = -5.2 - r() * 2.6, s = 1.1 + r() * 1.3; if (Math.abs(x - 31) < 2) continue; f.add('paint', lump(r, s * 1.35, s * (0.75 + r() * 0.5), 24), 0x4a3f48, { x, z, y: -0.05, top: 0x93858a }); if (r() < 0.4) f.bulb(x + (r() - 0.5) * s, s * 0.25, z + s * 0.7, 0.035, 0xff7a30, 2); }
    [[-4, -6.4, 3.4], [2.6, -6.8, 3.9], [9.4, -6.1, 3.0], [12, -6.9, 4.1], [22.4, -6.4, 3.6], [27.6, -6.6, 3.1]].forEach(([x, z, h]) => putFar('chimney', x, 0, z, 0, 1, { h, w: 0.26 }));
    const S2 = smoke({ n: 9, x: 12, y: 4.3, z: -6.9, rise: 2.2, drift: 1.6, size: 0.34, color: 0x6a6076, speed: 0.12 }); group.add(S2); anims.push(S2.userData.anim);
    for (const [x, z, s] of [[-2.6, 1.4, 1], [-2.8, 9.8, 1.2], [-2.4, 11.2, 0.8], [28.9, 1.4, 0.9], [28.8, 13.4, 1], [29, 16.6, 0.8]]) f.add('paint', lump(r, s * 1.35, s * 0.8, 24), 0x5a4f58, { x, z, y: -0.05, top: 0x93858a });
    for (let i = 0; i < 18; i++) { const x = -1.8 + Math.floor(i / 3) * 5.4 + r() * 3, s = 0.3 + r() * r() * 0.5, z = 18.6 + r() * 1.1; f.add('paint', lump(r, s * 1.35, s * 0.85, 22), 0x5a4f58, { x, z, y: -0.04, top: 0x9a8c90 }); if (i % 2) f.bulb(x + 0.1, s * 0.22, z + s * 0.72, 0.022, 0xff7a30, 2); }
    const shack = (x, y, z, ry, s = 1) => n.at(x, y, z, ry, s, () => { n.block('paint', 0.7, 0.42, 0.55, 0x4e4656, { top: 0x8a7e86 }); n.gable('paint', 0.86, 0.72, 0.24, 0x3a3444, { y: 0.42, top: 0x7a7080, wall: 0x7a6e78 }); n.at(0, 0, 0.275, () => { n.win(0.13, 0.15, 0.17, 0.24, { color: 0xffa040, boost: 1.5, frame: 0x6a5e6a }); n.win(0.14, 0.3, -0.14, 0.16, { lit: null, frame: 0x6a5e6a }); }); n.cyl('metal', 0.03, 0.03, 0.3, 0x3a3444, { x: 0.22, y: 0.68, z: -0.1, seg: 6 }); n.light(0.1, 0.5, 0.5, 0xffa040, 0.35); });
    for (const q of rects(map, 'block', 1, 1)) { if (q.y === 0) { shack(q.x, 0, q.y - 0.05, 0, 0.98); } else { shack(q.x - 0.03, 0, q.y - 0.12, 0, 0.9); put('crates', q.x + 0.18, 0, q.y + 0.26, 0.2, 0.42); } }
    put('billboard', 4.6, 0, -0.95, 0, 1, { art: 'coffins', w: 2.2, y: 0.28 }); put('crates', 6.4, 0, -1.0, 0.3, 0.9); put('barrels', 7.1, 0, -0.95, 0, 1); shack(8.6, 0, -0.95, 0); n.sign('station', 1.6, { x: 10.4, y: 0.72, z: -0.8, kind: 'signPaint' }); n.block('paint', 2.0, 0.12, 0.5, 0x6a6070, { x: 10.4, z: -0.95, lidColor: 0x9a8e98 }); for (const x of [-0.7, 0.7]) n.cyl('paint', 0.02, 0.025, 0.85, C.ivory, { x: 10.4 + x, y: 0.42, z: -0.82, seg: 5 }); put('bench', 10.4, 0.12, -0.95); put('streetlamp', 11.7, 0, -0.9, 0, 1, { color: C.orange }); put('streetlamp', 20.4, 0, -0.9, 0, 1, { color: C.orange });
    put('car', 22.2, 0, -0.95, 1.2, 1, { wreck: true, color: 0x7a4a3a }); put('car', 23.4, 0, -0.9, 1.9, 1, { wreck: true, color: 0x4a5a7a }); put('tyres', 24.3, 0, -0.85); put('billboard', 26.2, 0, -0.95, 0, 0.9, { art: 'bonds', w: 2.0, y: 0.28 });
  },

  // ───────── Below Forty-Second Street ─────────
  city(D) {
    const { map, near: n, far: f, put, r, anims } = D;
    for (const q of rects(map, 'block', 3, 2)) {
      const lim = headroom(map, q), w = q.w - 0.14, d = q.h - 0.36, x = q.x + (q.w - 1) / 2, z = q.y + (q.h - 1) / 2 - 0.13, back = q.y === 0;
      n.at(x, 0, z + 0.13, () => { n.block('paint', q.w - 0.02, 0.06, q.h - 0.02, 0x5a567a, { lidColor: 0x8a86a8 }); });
      if (lim < 1.35 && q.h === 2) { n.at(x, 0.06, z - 0.03, () => block(n, r, w, d - 0.14, lim + 0.35, { style: r() < 0.5 ? 'theatre' : 'loft' })); }
      else if (q.w === 3) { const a = 0.95 + r() * 0.9, h = () => Math.min(lim, lim * (0.62 + r() * 0.38)); n.at(q.x - 0.5 + 0.07 + a / 2, 0.06, z, () => block(n, r, a, d, h(), { style: back ? 'deco' : undefined })); n.at(q.x + 2.5 - 0.07 - (w - a) / 2, 0.06, z, () => block(n, r, w - a - 0.04, d, h(), {})); }
      else n.at(x, 0.06, z, () => block(n, r, w, d, lim * (0.75 + r() * 0.25), {}));
    }
    // the elevated, along the north side of the board
    const EY = 1.42, EZ = -1.7; f.block('paint', 56, 0.1, 0.95, 0x2c3a5a, { x: 13.5, y: EY, z: EZ, lidColor: 0x4a5a80 }); for (const s of [-1, 1]) { f.block('metal', 56, 0.16, 0.04, 0x3f7a70, { x: 13.5, y: EY - 0.03, z: EZ + s * 0.48 }); f.block('metal', 56, 0.03, 0.03, 0x9aa4b8, { x: 13.5, y: EY + 0.1, z: EZ + s * 0.2 }); }
    for (let x = -13; x < 41; x += 1.8) { for (const s of [-1, 1]) { f.box('metal', 0.09, EY, 0.09, 0x2f6a64, { x, y: EY / 2, z: EZ + s * 0.4 }); f.pipe('metal', [[x, EY - 0.42, EZ + s * 0.4], [x + 0.25, EY - 0.12, EZ + s * 0.4], [x + 0.55, EY - 0.03, EZ + s * 0.4]], 0.018, 0x2f6a64, { seg: 4, rseg: 4 }); } if ((x * 5 | 0) % 2) { f.bulb(x + 0.9, EY - 0.1, EZ + 0.5, 0.045, 0xffb050, 2); f.light(x + 0.9, EZ + 0.5, 0.9, 0xffb050, 0.35); } }
    n.at(13.5, EY + 0.1, EZ + 0.72, () => { n.block('paint', 3.2, 0.06, 0.5, 0x6a5a78, { lidColor: 0x9a8aa8 }); n.block('paint', 1.7, 0.42, 0.34, 0x2f6a64, { y: 0.06, z: 0.02, top: 0x5aa090 }); n.at(0, 0.06, 0.2, () => { for (let i = 0; i < 5; i++) n.win(0.2, 0.2, -0.64 + i * 0.32, 0.23, { color: 0xffb050, frame: C.brass, boost: 1.5 }); }); n.gable('paint', 2.1, 0.62, 0.24, 0x7a2c3c, { y: 0.48, top: 0xb0505a, wall: 0x5aa090 }); n.sign('elevated', 1.5, { y: 0.54, z: 0.33, rx: -0.2 }); for (const x of [-1.4, 1.4]) n.at(x, 0.06, 0.05, 0, 0.55, () => PROPS.streetlamp(n, r, { pool: 0.01 })); });
    const A = train(D, 4, 1.05, { color: 0x7a3a2c }), Lp = 26; A.position.set(0, EY + 0.13, EZ); anims.push((dt, t) => { const a = t % Lp; A.position.x = a < 9 ? -16 + 30 * (1 - Math.pow(1 - a / 9, 2)) + 3.1 : a < 13 ? 17.1 : 17.1 + Math.pow(a - 13, 2) * 0.8; A.visible = A.position.x < 58; });
    // Broadway behind it, taller and brighter; side streets east and west; low roofs along the front
    let x = -9; while (x < 36) { const w = 1.5 + r() * 1.3; f.at(x + w / 2, 0, -3.7 - r() * 0.3, () => block(f, r, w - 0.1, 1.7, 2.3 + r() * 2.7, { faces: [0, 1, 3], detail: r() < 0.5 })); x += w; }
    for (const sx of [-1, 1]) { const X = sx < 0 ? -2.4 : 29.4; for (const z of sx < 0 ? [0.4, 6.4, 8.6, 10.8, 13.0, 15.6] : [1.0, 3.4, 5.8, 8.2, 10.4, 15.6]) f.at(X, 0, z, () => block(f, r, 1.7, 1.9, 1.5 + r() * 1.5, { faces: [0, 1, 3], detail: false })); for (const z of [5.6, 9.4, 14.6]) put('streetlamp', sx < 0 ? -1.0 : 28.0, 0, z, 0, 1.15); }
    for (let k = 0; k < 9; k++) f.at(-0.5 + k * 3.4 + r() * 0.5, 0, 20.2 + r() * 0.5, () => block(f, r, 2.2 + r() * 0.7, 1.5, 0.45 + r() * 0.4, { style: 'loft', detail: true, sign: false, clutter: 3 }));
    // neon standing over the gaps in the north side
    for (const [sx, s, w, y] of [[4.6, 'palace', 2.0, 2.75], [18.4, 'rialto', 2.0, 2.75], [9.8, 'dance', 1.7, 4.4], [23.0, 'bijou', 1.8, 4.2]]) f.at(sx, y, -2.62, () => { for (const k of [-0.4, 0.4]) f.box('metal', 0.03, 0.8, 0.03, 0x39415c, { x: k * w, y: -0.2, z: -0.08 }); f.sign(s, w, { rx: -0.2 }); });
    for (const [cx, cz, ry] of [[4.6, -0.85, 1.57], [16.3, -0.85, 1.5], [24.2, -0.85, -1.57], [-0.95, 6.8, 0], [27.95, 9.8, 3.1]]) put('car', cx, 0, cz, ry, 1, { color: 0xf0b83c }); for (const cx of [5.8, 10.9, 15, 21.3]) put('streetlamp', cx, 0, -0.75, 0, 1.1, { twin: true }); put('hydrant', 11.7, 0, -0.72); put('crates', 22.4, 0, -1.0, 0.3, 0.9); put('barrels', 3.4, 0, -1.0);
  },

  // ───────── The Plaza and the Park ─────────
  plaza(D) {
    const { map, near: n, far: f, put, r, group, anims } = D;
    const hotel = (b, w, d, h, roof, cu) => { palaceBlock(b, r, w, d, h, roof, cu); };
    for (const q of rects(map, 'block', 3, 2)) { const lim = headroom(map, q), w = q.w - 0.4, d = q.h - 0.4, tall = q.y < 4; n.at(q.x + (q.w - 1) / 2, 0, q.y + (q.h - 1) / 2, () => { n.block('paint', q.w - 0.04, 0.06, q.h - 0.04, 0x8a7a90, { lidColor: 0xb6a2ac }); n.at(0, 0.06, 0, () => hotel(n, w, d, tall ? Math.min(2.5, lim * 0.62) : Math.max(0.6, lim * 0.62), tall ? 0.6 : 0.36, r() < 0.5)); }); }
    f.at(7.6, 0, -2.3, () => hotel(f, 3.4, 1.5, 2.0, 0.65, false)); f.at(20.8, 0, -2.3, () => hotel(f, 3.4, 1.5, 2.2, 0.65, true));
    // the pond belongs to the moon; swans keep it company
    const sw = flock(6, b => PROPS.swan(b)); group.add(...sw.meshes); anims.push((dt, t) => { for (let i = 0; i < 6; i++) { const a = t * (0.05 + (i % 3) * 0.012) * (i % 2 ? 1 : -1) + i * 1.05, R = 1.5 + (i % 3) * 0.17; sw.set(i, 12 + Math.cos(a) * R, WATER_Y + 0.015 + Math.sin(t + i) * 0.006, 8 + Math.sin(a) * R * 0.92, i % 2 ? -a : -a + PI, 0, 0, 1.25); } sw.flush(); });
    // the carousel, still turning
    const cx = -1.85, cz = 12.7; n.at(cx, 0, cz, () => { n.cyl('paint', 1.05, 1.12, 0.12, 0x8a2c34, { y: 0.06, seg: 20, top: 0xc8524a }); n.cyl('metal', 1.07, 1.07, 0.02, C.gold, { y: 0.125, seg: 20 }); n.cyl('paint', 0.24, 0.26, 1.0, C.ivory, { y: 0.6, seg: 10 }); for (let i = 0; i < 5; i++) n.pane('glow', 0.1, 0.5, 0xffb84a, { x: 0, y: 0.6, z: 0.262, boost: 1.2 }); n.light(0, 0, 1.7, 0xffa850, 0.5); });
    const top = new SetBuilder(); { const N = 14, P = (q, k, y) => [Math.sin(q) * k, y, Math.cos(q) * k]; for (let i = 0; i < N; i++) { const a = i / N * 2 * PI, d = (i + 1) / N * 2 * PI, c = i % 2 ? C.coral : C.ivory; top.quad('paint', P(a, 1.12, 1.08), P(d, 1.12, 1.08), P(d, 0.5, 1.34), P(a, 0.5, 1.34), c); top.quad('paint', P(a, 0.5, 1.34), P(d, 0.5, 1.34), P(d, 0.02, 1.72), P(a, 0.02, 1.72), c); top.quad('paint', P(a, 1.12, 0.94), P(d, 1.12, 0.94), P(d, 1.12, 1.08), P(a, 1.12, 1.08), i % 2 ? C.ivory : 0x2c7a63); top.bulb(Math.sin(a) * 1.14, 1.0, Math.cos(a) * 1.14, 0.026, C.gold, 2); } for (let i = 0; i < 8; i++) { const a = i * PI / 4; top.cyl('metal', 0.011, 0.011, 0.9, C.gold, { x: Math.sin(a) * 0.76, z: Math.cos(a) * 0.76, y: 0.56, seg: 4 }); } top.ball('metal', 0.05, C.gold, { y: 1.75, seg: 7 }); }
    const canopy = top.build(); canopy.position.set(cx, 0, cz); group.add(canopy);
    const ponies = flock(8, b => { const h = 0xf4e8da; b.box('paint', 0.08, 0.1, 0.24, h, { y: 0.2 }); b.box('paint', 0.045, 0.15, 0.06, h, { y: 0.3, z: 0.12, rx: 0.5 }); b.box('paint', 0.045, 0.055, 0.12, h, { y: 0.37, z: 0.18, rx: 0.35 }); for (const [z, k] of [[0.1, -0.7], [-0.1, 0.6]]) for (const s of [-1, 1]) b.box('paint', 0.02, 0.13, 0.02, h, { x: s * 0.03, y: 0.1, z, rx: k * s * 0.6 + k * 0.3 }); b.box('paint', 0.09, 0.03, 0.09, C.coral, { y: 0.26 }); b.cone('paint', 0.016, 0.1, C.gold, { y: 0.44, z: 0.14, seg: 5 }); }); group.add(...ponies.meshes);
    anims.push((dt, t) => { const a = t * 0.35; canopy.rotation.y = a; for (let i = 0; i < 8; i++) { const q = a + i * PI / 4; ponies.set(i, cx + Math.sin(q) * 0.76, 0.16 + Math.sin(t * 1.8 + i * 1.6) * 0.07, cz + Math.cos(q) * 0.76, q + PI / 2, 0, 0, 1.05); } ponies.flush(); });
    // hansoms at the kerb, lamps, benches, hedges
    for (const [x, z, ry] of [[-1.1, 4.4, 0.1], [-1.1, 6.4, 0], [28.0, 10.2, PI], [28.0, 4.6, PI]]) put('carriage', x, 0, z, ry, 1); for (const [x, z] of [[-0.95, 3], [-0.95, 11.2], [-0.95, 14.8], [28, 3.2], [28, 9.2], [28, 14.2]]) put('streetlamp', x, 0, z, 0, 1.1, { twin: true });
    for (const [x, z, ry] of [[-0.95, 14.1, PI / 2], [28, 12.4, -PI / 2], [28, 13.3, -PI / 2]]) put('bench', x, 0, z, ry, 1.1); for (const x of [3.6, 5.2, 9.2, 19.2, 22.8, 24.2]) put(x > 9 && x < 20 ? 'statue' : 'topiary', x, 0, -0.9, 0, 1, { gold: true }); put('streetlamp', 10.4, 0, -0.9, 0, 1, { twin: true }); put('streetlamp', 18.0, 0, -0.9, 0, 1, { twin: true });
    parapet(D, -0.6, 7.2, 2.6, (x) => put('urn', x, 0.05, 18.05, 0, 0.9)); parapet(D, 12.8, 28, 2.9, (x) => put('urn', x, 0.05, 18.05, 0, 0.9));
  },

  // ───────── East Egg: the Buchanans at home ─────────
  eastegg(D) {
    const { near: n, put, r } = D;
    n.at(29.95, 0, 8, -PI / 2, () => georgian(n, r));
    // the lawn ran toward the front door, jumping over sun-dials and brick walks and burning gardens
    n.mat('paint', 0.62, 5.6, 0x7a3a42, { x: 27.95, y: 0.011, z: 8 }); for (let i = 0; i < 48; i++) n.mat('paint', 0.17, 0.07, 0xb0585a, { x: 27.76 + (i % 3) * 0.19, y: 0.016, z: 5.3 + Math.floor(i / 3) * 0.36 + (i % 3 === 1 ? 0.18 : 0) });
    for (const s of [-1, 1]) { put('sundial', 27.8, 0, 8 + s * 1.02, 0, 1.05); put('streetlamp', 27.95, 0, 8 + s * 0.72, 0, 1, { color: 0xffb060 }); put('topiary', 28.2, 0, 8 + s * 1.3, 0, 1.0, { form: 'spiral' }); put('rosebed', 28.15, 0, 8 + s * 2.72, PI / 2, 1, { w: 0.8, d: 0.3, color: C.blood }); }
    put('car', 28.0, 0.016, 5.95, 0.08, 1, { color: 0x141a2e }); put('car', 28.0, 0.016, 10.05, PI, 1, { color: C.burgundy, open: true });
    // north border: clipped cypress walk, marble ancestors, the family vault
    n.at(17, 0, -2.0, () => PROPS.mausoleum(n, r, { glow: 0xc02a4a })); for (let x = 9; x < 27; x += 2.4) { if (Math.abs(x - 17) < 1.3) continue; put('hedge', x, 0, -1.0, 0, 1, { len: 1.5, h: 0.32 }); put(x % 3 < 1.5 ? 'statue' : 'urn', x + 1.2, 0, -1.0, 0, 1, { color: C.blood }); } for (const x of [15.7, 18.3]) put('streetlamp', x, 0, -1.0, 0, 1.1, { color: 0xff8a7a });
    for (let i = 0; i < 6; i++) put('tombstone', 14.2 + (i % 3) * 0.55, 0, -1.75 - Math.floor(i / 3) * 0.7, 0, 1); for (let i = 0; i < 6; i++) put('tombstone', 18.7 + (i % 3) * 0.55, 0, -1.75 - Math.floor(i / 3) * 0.7, 0, 1);
    parapet(D, 9.4, 28, 3.1, (x) => put('urn', x, 0.05, 18.05, 0, 0.9, { color: C.blood }));
    // the bay to the west: boats, buoys, and the long way home
    anchored(D, 'sailboat', [[-3.4, 5.2, 0.6, 1.2], [1.2, 2.2, -0.6, 0.95], [-2.6, 13.6, 2.4, 1.1], [3.2, 0.6, 1.2, 0.85]], 1.05); anchored(D, 'rowboat', [[1.7, 5.1, 0.7], [-2.0, 11.4, -0.5], [3.3, 15.9, 1.5], [3.4, 2.4, 0.2]], 0.95); anchored(D, 'buoy', [[-0.6, 3.4, 0], [-1.4, 15.4, 0], [-4.4, 9.4, 0]], 1);
    put('launch', 1.2, WATER_Y + 0.02, 10.7, 1.3, 0.9);
  },
};

/** A limestone hotel or apartment house of the better sort, mansard in slate or copper. */
function palaceBlock(b, r, w, d, h, roof, copper) {
  const lo = copper ? 0xb08a70 : 0xa8907c, hi = 0xffe2b4;
  b.block('paint', w, h, d, lo, { top: hi }); b.block('paint', w + 0.03, 0.3, d + 0.03, 0x9a7e74, { top: 0xd0b090 }); b.block('metal', w + 0.05, 0.02, d + 0.05, C.brass, { y: 0.3 });
  b.faces(w, d, f => { const n = Math.max(2, Math.round(f / 0.3)), rows = Math.max(1, Math.floor((h - 0.38) / 0.34)); windowsOf(b, r, f, n, rows); for (let k = 0; k < n; k++) if (k % 2 === 0) { const x = ((k + 0.5) / n - 0.5) * (f - 0.06); b.win(0.18, 0.16, x, 0.14, { frame: null, color: 0xffb050, boost: 1.4, z: 0.02 }); b.quad('paint', [x - 0.13, 0.22, 0.16], [x + 0.13, 0.22, 0.16], [x + 0.13, 0.3, 0.02], [x - 0.13, 0.3, 0.02], copper ? 0x2c7a63 : C.coral); } }, { only: [0, 1, 3] });
  mansardOf(b, r, w, d, h, roof, copper);
}
const LITW = r => (r() < 0.68 ? 'glow' : null);
function windowsOf(b, r, f, n, rows) { windows(b, r, f - 0.06, { y0: 0.38, rows, dy: 0.34, cols: n, ww: 0.13, wh: 0.22, lit: LITW, sill: true }); }
function mansardOf(b, r, w, d, h, roof, copper) { mansard(b, w, d, roof, r, { y: h, c: copper ? 0x2c7f74 : 0x2c4f8c, hi: copper ? 0x7fd6b8 : 0x6d93d6, dorm: { s: Math.max(1, Math.round(w / 0.6)), e: 1, w: 1 }, lit: LITW, inset: Math.min(0.24, d * 0.2) }); }
