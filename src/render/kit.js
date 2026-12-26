// Shared art kit: palette, materials, and a geometry builder that bakes everything into a few vertex-coloured meshes.
// Style: a lacquered Art Deco tin-toy diorama under moonlight. Bold silhouettes, stepped forms, sunbursts, brass edges.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const C = {
  // night and ground
  midnight: 0x0a1836, cobalt: 0x16336e, sound: 0x0c2a4d, lawn: 0x1d4a45, lawnLit: 0x2c6a5b, hedge: 0x14403a, road: 0x8d7f9c, gravel: 0xb5a6b8, stone: 0xcfc8d6, slate: 0x3a4566,
  // the house
  ivory: 0xfff4dc, cream: 0xf3dfae, brass: 0xe0b25a, gold: 0xffd36b, copper: 0xd07a4a, lacquer: 0x141a2e, burgundy: 0x7a1f3d, wood: 0x6a3f2c, felt: 0x1f6b52,
  // lights and accents
  green: 0x3dffa2, moon: 0xbfd9ff, shine: 0x8ff0e0, coral: 0xff7f66, lavender: 0xb79cff, orange: 0xffb46b, apple: 0xa6e36e, blood: 0xd3193c, lamp: 0xffd99a,
  // the dead
  pallor: 0xc9d6d0, ash: 0x8d8882, ashDark: 0x55524f, soot: 0x26242a, bone: 0xe8e0c8, drowned: 0x5fb0a8, wolf: 0x6e5a4e, white: 0xffffff, black: 0x0b0d16, silver: 0xdfe6ef, pink: 0xffb3c7,
};

let _mats = null;
/** Shared materials. NEVER clone per instance except via tinted(); never dispose. */
export function mats() {
  if (_mats) return _mats;
  _mats = {
    paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.04 }),
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.92 }),
    lacquer: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.15 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),       // blooms; colours may exceed 1 via `boost`
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.42, depthWrite: false }),
  };
  return _mats;
}

const _understudies = new WeakMap(), _depths = [];
/**
 * three.js keeps one compiled program per material, and rebuilds its whole description each time the same material is used now for a plain mesh,
 * now for an instanced one, now for an instanced one with colours. Give each habit its own copy. Call on a finished group; harmless to repeat.
 */
export function untangle(root) {
  const habit = o => (o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : 0);
  root.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh || Array.isArray(o.material)) return; const m = o.material, h = habit(o); let u = _understudies.get(m);
    if (!u) { _understudies.set(m, (u = Object.values(mats()).includes(m) ? { 0: m } : { [h]: m })); m.addEventListener('dispose', () => { for (const k in u) if (u[k] !== m) u[k].dispose(); _understudies.delete(m); }); }
    if (!u[h]) { const c = (u[h] = m.clone()); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; _understudies.set(c, u); }
    o.material = u[h];
    if (h && o.castShadow && !o.customDepthMaterial && !(m.alphaTest > 0)) o.customDepthMaterial = _depths[h] = _depths[h] || new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  });
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

/**
 * Bakes primitives into at most one Mesh per material channel.
 *   const b = new Builder();
 *   b.cyl('metal', 0.2, 0.25, 0.4, C.brass, { y: 0.2, seg: 12 });
 *   b.box('paint', 0.5, 0.1, 0.5, C.ivory, { y: 0.05, ry: Math.PI/4 });
 *   const group = b.build();          // THREE.Group, castShadow on, 1 draw call per channel used
 * opts for every primitive: x,y,z, rx,ry,rz, sx,sy,sz (or s), boost (glow channel: colour multiplier, 1..4),
 *   top (hex: vertical gradient to this colour), seg.
 * Sit things on y = 0. One tile is 1 unit. Forward is +z.
 */
export class Builder {
  constructor() { this.parts = {}; }
  add(ch, geo, color, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const n = g.attributes.position.count, col = new Float32Array(n * 3), boost = o.boost || 1;
    _c.set(color); const r = _c.r * boost, gg = _c.g * boost, b = _c.b * boost;
    if (o.top !== undefined) {
      g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y || 1; const pos = g.attributes.position;
      _c.set(o.top); const r2 = _c.r * boost, g2 = _c.g * boost, b2 = _c.b * boost;
      for (let i = 0; i < n; i++) { const k = (pos.getY(i) - y0) / (y1 - y0 || 1); col[i * 3] = r + (r2 - r) * k; col[i * 3 + 1] = gg + (g2 - gg) * k; col[i * 3 + 2] = b + (b2 - b) * k; }
    } else for (let i = 0; i < n; i++) { col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const s = o.s === undefined ? 1 : o.s;
    _m.compose(_p.set(o.x || 0, o.y || 0, o.z || 0), _q.setFromEuler(_e.set(o.rx || 0, o.ry || 0, o.rz || 0)), _s.set((o.sx || 1) * s, (o.sy || 1) * s, (o.sz || 1) * s));
    g.applyMatrix4(_m);
    (this.parts[ch] = this.parts[ch] || []).push(g);
    return this;
  }
  box(ch, w, h, d, c, o) { return this.add(ch, new THREE.BoxGeometry(w, h, d), c, o); }
  cyl(ch, rt, rb, h, c, o = {}) { return this.add(ch, new THREE.CylinderGeometry(rt, rb, h, o.seg || 14, 1, !!o.open), c, o); }
  cone(ch, r, h, c, o = {}) { return this.add(ch, new THREE.ConeGeometry(r, h, o.seg || 14), c, o); }
  ball(ch, r, c, o = {}) { return this.add(ch, new THREE.SphereGeometry(r, o.seg || 14, Math.max(6, Math.round((o.seg || 14) * 0.7)), 0, Math.PI * 2, 0, o.arc || Math.PI), c, o); }
  torus(ch, r, t, c, o = {}) { return this.add(ch, new THREE.TorusGeometry(r, t, o.tseg || 6, o.seg || 20, o.arc || Math.PI * 2), c, o); }
  disc(ch, r, c, o = {}) { return this.add(ch, new THREE.CircleGeometry(r, o.seg || 20), c, { rx: -Math.PI / 2, ...o }); }
  /** pts: [[radius, y], ...] revolved round Y. Good for bottles, urns, hats, bells. */
  lathe(ch, pts, c, o = {}) { return this.add(ch, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.seg || 16), c, o); }
  /** pts: [[x,y], ...] outline extruded along z by `depth` (centred). Good for wings, fans, sunbursts, gables. */
  extrude(ch, pts, depth, c, o = {}) {
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2);
    return this.add(ch, g, c, o);
  }
  /** pts: [[x,y,z], ...] smooth tube. */
  pipe(ch, pts, r, c, o = {}) { return this.add(ch, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), o.seg || pts.length * 5, r, o.rseg || 7), c, o); }
  /** Deco sunburst fan: n rays in a half circle, in the xy plane. */
  fan(ch, r, n, c, c2, depth = 0.03, o = {}) {
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n;
      this.extrude(ch, [[0, 0], [Math.cos(a0) * r, Math.sin(a0) * r], [Math.cos(a1) * r, Math.sin(a1) * r]], depth, i % 2 ? c2 : c, o);
    }
    return this;
  }
  /** One Group; children named by channel. */
  build({ cast = true, receive = true } = {}) {
    const g = new THREE.Group(), M = mats();
    for (const ch of Object.keys(this.parts)) {
      const m = new THREE.Mesh(mergeGeometries(this.parts[ch], false), M[ch]);
      m.name = ch; m.castShadow = cast && ch !== 'glow' && ch !== 'glass'; m.receiveShadow = receive && ch !== 'glow' && ch !== 'glass';
      if (ch === 'glass') m.renderOrder = 2;
      g.add(m);
    }
    return g;
  }
}

/** Swap a mesh/group to a one-off basic material for hit flashes, ghosts, etc. Cached by colour+opacity. */
const _tints = {};
export function tintMaterial(color, opacity = 1) {
  const k = color + '/' + opacity;
  return (_tints[k] = _tints[k] || new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
}

let _soft = null;
/** Soft round sprite texture for light pools, sparks, halos. */
export function softTexture() {
  if (_soft) return _soft;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(0.6, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  _soft = new THREE.CanvasTexture(c); _soft.colorSpace = THREE.SRGBColorSpace;
  return _soft;
}
const _pools = {};
/** Fake light: an additive soft disc lying on the ground. Cheap; use instead of PointLights. */
export function lightPool(color, radius, strength = 0.5) {
  const k = color + '/' + strength;
  const m = (_pools[k] = _pools[k] || new THREE.MeshBasicMaterial({ map: softTexture(), color, transparent: true, opacity: strength, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  const mesh = new THREE.Mesh(lightPool.geo || (lightPool.geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), m);
  mesh.scale.setScalar(radius); mesh.position.y = 0.03; mesh.renderOrder = 1; mesh.name = 'pool';
  return mesh;
}
/** Deterministic little random for decoration. */
export function seeded(n) { let a = (n * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export { THREE };
