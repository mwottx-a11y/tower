// The toy workshop. Everything a structure needs so that a machine with a dozen moving parts still costs 2-4 draw calls.
//
// Two tricks:
//   1. One "tin" material carries roughness, metalness and self-light per VERTEX, so paint, brass, lacquer and lamps
//      merge into a single mesh instead of one per material channel.
//   2. Moving parts are bones of one rigidly skinned mesh. A bucket chain, five musicians or a butler's thumb are
//      just transforms; they all go out in the same draw call.
// Geometry is baked once per key/level/branch and shared by every instance; an instance owns only its bones.
import { Builder, THREE, C, mats, lightPool } from '../../kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export { THREE, C };
export const TAU = Math.PI * 2, PI = Math.PI, HALF = Math.PI / 2;

// ───────────────────────────── materials ─────────────────────────────
// [roughness, metalness, self-light] for each channel name the kit's Builder uses, plus cloth.
const PBR = { paint: [0.58, 0.04, 0], cloth: [0.9, 0, 0], metal: [0.27, 0.74, 0], lacquer: [0.16, 0.12, 0], glow: [1, 0, 1], glass: [0.1, 0.1, 0] };

function tinShader(sh) {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec3 aTin;\nvarying vec3 vTin;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTin = aTin;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vTin;')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vTin.x;')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vTin.y;')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vTin.z;\ndiffuseColor.rgb *= 1.0 - vTin.z;');
}
let _tin = null;
/** Shared by every structure. Still and moving meshes get their own twin so three.js never has to flip a program between them. */
export function tinMats() {
  if (_tin) return _tin;
  const make = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true }); m.onBeforeCompile = tinShader; m.customProgramCacheKey = () => 'tin'; return m; };
  _tin = { still: make(), moving: make(), glass: mats().glass, glassMoving: mats().glass.clone(), depth: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }) };
  return _tin;
}

// ───────────────────────────── geometry ─────────────────────────────
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _c2 = new THREE.Color();
const compose = (o, out) => { const s = o.s === undefined ? 1 : o.s; return out.compose(_p.set(o.x || 0, o.y || 0, o.z || 0), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0)), _s.set((o.sx || 1) * s, (o.sy || 1) * s, (o.sz || 1) * s)); };

/** The kit's Builder with the same vocabulary, baking to indexed "tin" geometry, plus deco shapes the kit lacks. */
export class Tin extends Builder {
  constructor() { super(); this.solid = []; this.clear = []; this.frame = null; }

  add(ch, geo, color, o = {}) {
    const g = geo;
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.morphAttributes = {};
    const pos = g.attributes.position, n = pos.count;
    if (!g.index) { const ix = new Uint16Array(n); for (let i = 0; i < n; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)); }
    const col = new Float32Array(n * 3), tin = new Float32Array(n * 3), boost = o.boost || 1, pbr = PBR[ch];
    _c.set(color).multiplyScalar(boost);
    let y0 = 0, yh = 1;
    if (o.top !== undefined) { _c2.set(o.top).multiplyScalar(boost); g.computeBoundingBox(); y0 = g.boundingBox.min.y; yh = g.boundingBox.max.y - y0 || 1; }
    for (let i = 0; i < n; i++) {
      const k = o.top !== undefined ? (pos.getY(i) - y0) / yh : 0;
      col[i * 3] = _c.r + (_c2.r - _c.r) * k; col[i * 3 + 1] = _c.g + (_c2.g - _c.g) * k; col[i * 3 + 2] = _c.b + (_c2.b - _c.b) * k;
      tin[i * 3] = pbr[0]; tin[i * 3 + 1] = pbr[1]; tin[i * 3 + 2] = pbr[2];
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (ch !== 'glass') g.setAttribute('aTin', new THREE.BufferAttribute(tin, 3));
    compose(o, _m);
    if (this.frame) _m.premultiply(this.frame);
    g.applyMatrix4(_m);
    if (_m.determinant() < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 2]; a[i + 2] = t; } }
    (ch === 'glass' ? this.clear : this.solid).push(g);
    return this;
  }
  /** Everything added inside fn is placed relative to {x,y,z,rx,ry,rz,s}. Nests. */
  at(o, fn) {
    const old = this.frame, f = compose(o, new THREE.Matrix4());
    if (old) f.premultiply(old);
    this.frame = f; fn(this); this.frame = old;
    return this;
  }
  ball(ch, r, c, o = {}) { const n = o.seg || 10; return this.add(ch, new THREE.SphereGeometry(r, n, o.hseg || Math.max(4, Math.round(n * 0.6)), 0, TAU, 0, o.arc || PI), c, o); }
  /** Capped tube cylinder lying along +z from z0 to z1. For barrels. */
  tube(ch, r0, r1, z0, z1, c, o = {}) { return this.add(ch, new THREE.CylinderGeometry(r1, r0, z1 - z0, o.seg || 12, 1, !!o.open).rotateX(HALF).translate(0, 0, (z0 + z1) / 2), c, o); }
  /** The deco workhorse: a chamfered-rectangle footprint swept through [[inset, y], ...] steps, capped on top. */
  loft(ch, w, d, cut, prof, c, o = {}) {
    const k = o.round || 1, ring = inset => {
      const hw = w / 2 - inset, hd = d / 2 - inset, q = Math.max(0.001, Math.min(cut - inset * 0.4, hw, hd)), out = [];
      for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= k; i++) {
        const a = (a0 + i / k) * HALF;
        out.push([sx * (hw - q) + Math.cos(a) * q, sz * (hd - q) + Math.sin(a) * q]);
      }
      return out;
    };
    const v = [], tri = (a, b, c2) => v.push(...a, ...b, ...c2);
    const rings = prof.map(([ins, y]) => ring(ins).map(([x, z]) => [x, y, z])), n = rings[0].length;
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
      const a0 = rings[j][i], b0 = rings[j][(i + 1) % n], a1 = rings[j + 1][i], b1 = rings[j + 1][(i + 1) % n];
      tri(a0, a1, b1); tri(a0, b1, b0);
    }
    const top = rings[rings.length - 1];
    if (!o.open) for (let i = 1; i < n - 1; i++) tri(top[0], top[i + 1], top[i]);
    return this.add(ch, soup(v), c, o);
  }
  /** Parametric sheet. f(u, v) -> [x,y,z] with u,v in 0..1. `both` adds the reverse side. */
  sheet(ch, nu, nv, f, c, o = {}) {
    const pos = [], ix = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv));
    const w = nu + 1, m = (nu + 1) * (nv + 1);
    const face = flip => { for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, d = a + w, e = d + 1; if (flip) ix.push(a + m, d + m, b + m, b + m, d + m, e + m); else ix.push(a, b, d, b, e, d); } };
    face(false);
    if (o.both) { pos.push(...pos); face(true); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
    return this.add(ch, g, c, o);
  }
  /** Solid ring sector in the xy plane: arches, rims, crescents. */
  arch(ch, r0, r1, depth, c, o = {}) {
    const a0 = o.a0 === undefined ? 0 : o.a0, a1 = o.a1 === undefined ? PI : o.a1, n = o.seg || 12, pts = [];
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([Math.cos(a) * r1, Math.sin(a) * r1]); }
    if (r0 > 0) for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; pts.push([Math.cos(a) * r0, Math.sin(a) * r0]); } else if (a1 - a0 < TAU - 0.01) pts.push([0, 0]);
    return this.extrude(ch, pts, depth, c, o);
  }
  /** Brass rod between two points. Open-ended unless `capped`: nobody looks down the end of a table leg. */
  rod(ch, a, b, r, c, o = {}) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
    const g = new THREE.CylinderGeometry(o.r1 || r, r, len, o.seg || 6, 1, !o.capped);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return this.add(ch, g, c);
  }
  /** A round, sans-serif, unmistakable G, radius 1 before scaling. */
  gee(ch, c, o = {}) { return this.at(o, q => { q.arch(ch, 0.62, 1, 0.1, c, { a0: 0.75, a1: TAU - 0.12, seg: 13 }); q.box(ch, 0.62, 0.36, 0.1, c, { x: 0.62, y: -0.1 }); }); }
  /** Sign writing: flat strokes, two triangles each, facing +z. Height 1 before scaling. */
  letters(ch, str, c, o = {}) {
    const th = o.weight || 0.17, adv = o.advance || 0.86; const x0 = -((str.length - 1) * adv) / 2;
    const v = [];
    [...str].forEach((l, i) => { for (const line of FONT[l] || []) for (let j = 0; j < line.length - 1; j++) {
      const [ax, ay] = line[j], [bx, by] = line[j + 1], len = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / len * th / 2, uy = (by - ay) / len * th / 2;
      const P = (x, y) => [x0 + i * adv + x * 0.3, y * 0.5, 0];
      const q = (x, y, sx, sy) => { const p = P(x, y); p[0] += sx; p[1] += sy; return p; };
      const a = q(ax, ay, -ux + uy, -uy - ux), b = q(bx, by, ux + uy, uy - ux), d = q(bx, by, ux - uy, uy + ux), e = q(ax, ay, -ux - uy, -uy + ux);
      v.push(...a, ...b, ...d, ...a, ...d, ...e);
    } });
    return this.add(ch, soup(v), c, o);
  }
}
// stroke font on a -1..1 grid
const FONT = {
  D: [[[-1, -1], [-1, 1], [0.4, 1], [1, 0.4], [1, -0.4], [0.4, -1], [-1, -1]]], R: [[[-1, -1], [-1, 1], [1, 1], [1, 0], [-1, 0]], [[0, 0], [1, -1]]],
  U: [[[-1, 1], [-1, -1], [1, -1], [1, 1]]], G: [[[1, 1], [-1, 1], [-1, -1], [1, -1], [1, 0], [0.2, 0]]], S: [[[1, 1], [-1, 1], [-1, 0], [1, 0], [1, -1], [-1, -1]]],
  J: [[[1, 1], [1, -1], [-1, -1], [-1, -0.3]]], B: [[[-1, -1], [-1, 1], [0.7, 1], [0.7, 0], [-1, 0]], [[0.7, 0], [1, 0], [1, -1], [-1, -1]]], A: [[[-1, -1], [-0.2, 1], [0.2, 1], [1, -1]], [[-0.7, -0.3], [0.7, -0.3]]],
  I: [[[0, -1], [0, 1]]], N: [[[-1, -1], [-1, 1], [1, -1], [1, 1]]], 1: [[[-0.6, 0.5], [0, 1], [0, -1]], [[-0.7, -1], [0.7, -1]]], O: [[[-1, -1], [-1, 1], [1, 1], [1, -1], [-1, -1]]],
};
function soup(v) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; }

// ───────────────────────────── the rig ─────────────────────────────
/** A machine: `still` is everything that never moves; part() adds a bone and returns the Tin that rides on it (in the bone's own space). */
export class Rig {
  constructor() { this.still = new Tin(); this.parts = []; }
  part(name, o = {}, parent = null) {
    const b = new Tin();
    b.spec = { name, o, parent: parent ? this.parts.indexOf(parent) : -1 };
    this.parts.push(b);
    return b;
  }
  bake() {
    const M = list => { if (!list.length) return null; const g = mergeGeometries(list, false); list.length = 0; return g; };
    const skin = (list, i) => { for (const g of list) {
      const n = g.attributes.position.count, si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
      for (let k = 0; k < n; k++) { si[k * 4] = i; sw[k * 4] = 255; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
    } return list; };
    const mv = [], mg = [];
    this.parts.forEach((p, i) => { mv.push(...skin(p.solid, i)); mg.push(...skin(p.clear, i)); });
    const out = { still: M(this.still.solid), glass: M(this.still.clear), moving: M(mv), glassMoving: M(mg), bones: this.parts.map(p => p.spec) };
    for (const k of ['still', 'glass', 'moving', 'glassMoving']) if (out[k]) out[k].computeBoundingSphere();
    this.parts = this.still = null;
    return out;
  }
}
const IDENT = new THREE.Matrix4();

/** New instance of a baked machine: shared geometry, its own bones. Returns { group, P:{name: Bone} }. Bones remember their rest pose in .o */
export function instance(baked, size) {
  const T = tinMats(), group = new THREE.Group(), P = {};
  const mesh = (g, m, shadow) => { const k = new THREE.Mesh(g, m); k.castShadow = k.receiveShadow = shadow; if (!shadow) k.renderOrder = 2; group.add(k); };
  if (baked.still) mesh(baked.still, T.still, true);
  if (baked.glass) mesh(baked.glass, T.glass, false);
  if (baked.bones.length) {
    const bones = baked.bones.map(({ name, o }) => {
      const b = new THREE.Bone(); b.name = name;
      b.position.set(o.x || 0, o.y || 0, o.z || 0); b.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); b.scale.setScalar(o.s === undefined ? 1 : o.s);
      b.o = { x: o.x || 0, y: o.y || 0, z: o.z || 0, rx: o.rx || 0, ry: o.ry || 0, rz: o.rz || 0 };
      return (P[name] = b);
    });
    baked.bones.forEach((s, i) => (s.parent < 0 ? group : bones[s.parent]).add(bones[i]));
    const skel = new THREE.Skeleton(bones, bones.map(() => IDENT)), ball = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), size * 0.75 + 1);
    const skinned = (g, m, shadow) => {
      const k = new THREE.SkinnedMesh(g, m); k.bind(skel, IDENT); k.boundingSphere = ball;
      k.castShadow = k.receiveShadow = shadow; if (shadow) k.customDepthMaterial = T.depth; else k.renderOrder = 2;
      group.add(k);
    };
    if (baked.moving) skinned(baked.moving, T.moving, true);
    if (baked.glassMoving) skinned(baked.glassMoving, T.glassMoving, false);
    group.userData.dispose = () => skel.dispose();
  }
  return { group, P };
}
export { lightPool };

// ───────────────────────────── shared furniture ─────────────────────────────
export const OPAL = 0x2fdcbc;      // moonshine behind glass: likewise deeper than C.shine, which it becomes once lit
export const LAMP = 0xffb95c;      // lit bulbs: deeper than the palette's lamplight, because bloom will bleach them
export const INK = 0x20305e, INK2 = 0x121c3c, TAN = 0xc79a63, SKIN = 0xf2c9a0, STEEL = 0x9fb0c8;

/** Flat brass rays let into a deck, like the lid of a compact. */
export function inlay(b, y, r0, r1, n, c, o = {}) {
  const v = []; for (let i = 0; i < n; i++) { const a = (i + 0.5) * TAU / n, w = o.w || 0.16; if (o.front && Math.sin(a) < 0.2) continue; const f = k => Math.min(r1, (o.half || 9) / Math.max(Math.abs(Math.cos(k)), Math.abs(Math.sin(k)))), p = (k, r) => [Math.cos(k) * r, y, Math.sin(k) * r]; v.push(...p(a, r0), ...p(a + w, f(a + w)), ...p(a - w, f(a - w))); }
  return b.add('metal', soup(v), c, o);
}
/** Every other square of an n x m floor. */
export function checks(b, y, w, d, n, m, c, o = {}) {
  const v = [], tw = w / n, td = d / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j) % 2) { const x = -w / 2 + i * tw, z = -d / 2 + j * td; v.push(x, y, z, x, y, z + td, x + tw, y, z + td, x, y, z, x + tw, y, z + td, x + tw, y, z); }
  return b.add('lacquer', soup(v), c, o);
}
const deep = (c, k = 0.5) => new THREE.Color(c).lerp(new THREE.Color(INK2), k).getHex();

/** The house style for guns: a stepped ziggurat that gains a tier per level, and one lit pip per level on its front. Returns the deck height. */
export function plinth(b, lvl, acc, w = 0.94) {
  b.loft('lacquer', w, w, 0.13, [[0, 0], [0, 0.07], [0.02, 0.09]], INK);
  b.loft('metal', w - 0.06, w - 0.06, 0.12, [[0, 0.09], [0, 0.115], [0.015, 0.13]], C.brass);
  let y = 0.13, r = w - 0.13;
  if (lvl >= 2) {
    b.loft('paint', r, r, 0.12, [[0, y], [0, y + 0.075]], acc); y += 0.075;
    b.loft('metal', r + 0.03, r + 0.03, 0.13, [[0, y], [0, y + 0.02], [0.015, y + 0.03]], C.brass); y += 0.03; r -= 0.07;
  }
  if (lvl >= 3) {
    b.loft('paint', r, r, 0.12, [[0, y], [0, y + 0.08]], C.ivory);
    for (let i = 0; i < 4; i++) for (let j = -1; j <= 1; j++) b.at({ ry: i * HALF }, q => q.box('metal', 0.045, 0.07, 0.02, C.gold, { x: j * 0.17, y: y + 0.04, z: r / 2 }));
    y += 0.08;
    b.loft('metal', r + 0.03, r + 0.03, 0.13, [[0, y], [0, y + 0.02], [0.015, y + 0.03]], C.gold); y += 0.03;
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) cornerLamp(b, sx * (w / 2 - 0.075), sz * (w / 2 - 0.075), 0.12, 0.13);
  }
  b.loft('lacquer', r - (lvl >= 3 ? 0.03 : 0.05), r - (lvl >= 3 ? 0.03 : 0.05), 0.12, [[0, y - 0.01], [0, y + 0.006]], deep(acc)); y += 0.006;
  inlay(b, y + 0.002, 0.2, 0.6, 8, lvl >= 3 ? C.gold : C.brass, { half: r / 2 - 0.08 });
  pips(b, lvl, w / 2 + 0.003, 0.043);
  return y;
}
export function cornerLamp(b, x, z, y, h) {
  b.cyl('metal', 0.018, 0.03, h, C.gold, { x, y: y + h / 2, z, seg: 5, open: true });
  b.add('glow', new THREE.OctahedronGeometry(0.043, 0), LAMP, { x, y: y + h + 0.03, z, sy: 1.25, boost: 1.4 });
}
export function pips(b, n, z, y, s = 0.05) {
  for (let i = 0; i < n; i++) b.box('glow', s, s, 0.02, LAMP, { x: (i - (n - 1) / 2) * s * 2.3, y, z, rz: PI / 4, boost: 1.6 });
}
/** Works yard for industry: lower, broader, a kerb in the trade's own colour. Returns deck height. */
export function yard(b, lvl, acc, w, deck = 0x2f4680, tile = null) {
  const big = w > 1.2, t = 0.03 * (lvl - 1);
  b.loft('paint', w, w, big ? 0.2 : 0.14, [[0, 0], [0, 0.055 + t], [0.02, 0.075 + t]], acc);
  if (lvl >= 2) b.loft('metal', w - 0.05, w - 0.05, big ? 0.19 : 0.13, [[0, 0.075 + t], [0, 0.095 + t], [0.012, 0.105 + t]], lvl >= 3 ? C.gold : C.brass);
  const y = 0.075 + t + (lvl >= 2 ? 0.03 : 0);
  b.loft('paint', w - 0.11, w - 0.11, big ? 0.18 : 0.12, [[0, y], [0, y + 0.02]], deck); if (tile !== null) checks(b, y + 0.022, w - 0.3, w - 0.3, big ? 7 : 5, big ? 7 : 5, tile);
  if (lvl >= 3) for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) cornerLamp(b, sx * (w / 2 - 0.08), sz * (w / 2 - 0.08), y, 0.14);
  pips(b, lvl, w / 2 + 0.003, 0.04 + t / 2, 0.05);
  return y + 0.02;
}
/** Where the pneumatic tube plugs in: a brass standpipe with a bell flange. Returns the mouth position for userData.port. */
export function port(b, x, z, h) {
  b.lathe('metal', [[0.05, 0], [0.05, 0.03], [0.034, 0.05], [0.034, h - 0.09], [0.062, h - 0.06], [0.07, h - 0.02], [0.07, h], [0.045, h], [0.04, h - 0.05]], C.copper, { x, z, seg: 9 });
  return [x, h, z];
}
/** Open-bar glass that pops up on a tower's plinth while the crew has a drink in them. */
export function drink(R, y, w = 0.94) {
  const d = R.part('drink', { x: w / 2 - 0.13, y, z: w / 2 - 0.13, s: 0.0001 });
  d.lathe('metal', [[0.05, 0], [0.01, 0.015], [0.01, 0.09], [0.075, 0.15], [0.08, 0.18]], C.silver, { seg: 8 });
  d.cyl('glow', 0.07, 0.05, 0.035, 0xff9a5a, { y: 0.16, seg: 8, boost: 1.3 });
  d.ball('paint', 0.03, C.apple, { x: 0.075, y: 0.19, seg: 6 });
}
/** Champagne bottle standing on y=0, length L, radius r. */
export function bottle(b, L, r, o = {}, glass = 0x1d8a55, foil = C.gold, label = C.cream) {
  const seg = o.seg || 9;
  b.at(o, q => {
    q.lathe('lacquer', [[0, 0], [r * 0.92, 0], [r, L * 0.06], [r, L * 0.46], [r * 0.72, L * 0.58], [r * 0.4, L * 0.68], [r * 0.36, L * 0.74]], glass, { seg });
    q.cyl('paint', r * 1.03, r * 1.03, L * 0.2, label, { y: L * 0.28, seg, open: true });
    q.lathe('metal', [[r * 0.42, L * 0.66], [r * 0.4, L * 0.84], [r * 0.52, L * 0.85], [r * 0.52, L * 0.9]], foil, { seg });
    q.lathe('paint', [[r * 0.36, L * 0.9], [r * 0.5, L * 0.95], [r * 0.5, L], [r * 0.3, L * 1.03], [0, L * 1.03]], 0xe2b482, { seg: Math.min(seg, 7) });
  });
}
/** A gentleman, feet at y=0, facing +z, about 0.62 tall. */
export function gent(b, o = {}) {
  const coat = o.coat || TAN, hat = o.hat || 0x4a4f66, band = o.band || C.burgundy, skin = o.skin || SKIN, ch = o.ch || 'cloth', seg = o.seg || 9;
  b.lathe(ch, [[0.15, 0.03], [0.165, 0.05], [0.13, 0.2], [0.115, 0.26], [0.14, 0.38], [0.12, 0.42], [0.05, 0.45]], coat, { seg });
  if (!o.ghost) for (const s of [-1, 1]) b.box('lacquer', 0.07, 0.05, 0.14, 0x20202c, { x: s * 0.06, y: 0.025, z: 0.05 });
  b.cyl('lacquer', 0.128, 0.13, 0.035, o.belt || C.wood, { y: 0.245, seg });
  b.box('metal', 0.045, 0.045, 0.02, C.gold, { y: 0.245, z: 0.125 });
  b.cone(ch, 0.1, 0.09, coat, { y: 0.43, seg: 7, sz: 0.9 });
  b.box('paint', 0.05, 0.11, 0.02, C.ivory, { y: 0.375, z: 0.12, rx: -0.12 }); b.box('paint', 0.022, 0.1, 0.02, band, { y: 0.37, z: 0.128, rx: -0.12 });
  b.ball('paint', 0.078, skin, { y: 0.505, seg: 8 });
  // the good hat
  b.lathe(ch, [[0.075, 0.535], [0.155, 0.54], [0.165, 0.555], [0.09, 0.56], [0.09, 0.61], [0.07, 0.66], [0.03, 0.64], [0, 0.635]], hat, { seg: o.seg || 11, sx: 0.94, sz: 1.08, rx: -0.03 });
  b.cyl('paint', 0.093, 0.094, 0.03, band, { y: 0.578, seg: o.seg || 11, sx: 0.94, sz: 1.08, open: true });
}
/** A run of awning stripes hanging off y=0 at z=0, out toward +z. */
export function awning(b, w, d, drop, n, c1, c2, o = {}) {
  const sw = w / n, len = Math.hypot(d, drop), a = Math.atan2(drop, d);
  b.at(o, q => { for (let i = 0; i < n; i++) {
    const x = -w / 2 + sw * (i + 0.5), c = i % 2 ? c2 : c1;
    q.box('cloth', sw, 0.025, len, c, { x, y: -drop / 2, z: d / 2, rx: a });
    q.arch('cloth', 0, sw / 2, 0.02, c, { x, y: -drop, z: d, a0: PI, a1: TAU, seg: 4 });
  } });
}

// ───────────────────────────── small maths, no garbage ─────────────────────────────
export const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
export const ease = v => { v = clamp01(v); return v * v * (3 - 2 * v); };
export const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
export const turn = (a, b, rate, dt) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; else if (d < -PI) d += TAU; return a + d * (1 - Math.exp(-rate * dt)); };
/** Cheap repeatable noise in 0..1 for flickers. */
export const flick = v => { const x = Math.sin(v * 127.1) * 43758.5453; return x - Math.floor(x); };
/** Bones may not be scaled to nothing (singular matrices shade as garbage), so "gone" is very small. */
export const show = (bone, k) => bone.scale.setScalar(k < 0.0001 ? 0.0001 : k);
