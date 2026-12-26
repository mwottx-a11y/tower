// The set-builder's bench: the shared Builder plus a transform stack, cheap raw quads (windows by the thousand),
// extra window channels that can be switched on by party level, painted and neon signs from one atlas,
// baked light pools, and a crowd of tiny guests.
import { Builder, C, THREE, mats, seeded, softTexture } from '../../kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { signTexture, SIGNS } from './signs.js';

export { C, THREE, seeded };
export const PI = Math.PI;
/** The Sound lies a little below the lawn. Things that float use this; things that stand in it reach below it. */
export const WATER_Y = -0.14;

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _u = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3();
const _c1 = new THREE.Color(), _c2 = new THREE.Color();

/** Moonlit whites must stay below the bloom threshold, or ivory walls glow like lamps. Squeeze bright pigments; leave light alone. */
const _t = new THREE.Color();
function pigment(ch, color, out = _t) {
  out.set(color);
  if (ch === 'paint' || ch === 'lacquer') { const m = Math.max(out.r, out.g, out.b); if (m > 0.42) out.multiplyScalar((0.42 + (m - 0.42) * 0.36) / m); }
  return out;
}

const _o = new THREE.Object3D();
let _own = null;
/** Materials the kit does not have: instanced twins, additive light, signs. Shared by every prop in the game. */
export function own() {
  if (_own) return _own;
  const soft = softTexture();
  return (_own = {
    crowd: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 }),
    pool: new THREE.MeshBasicMaterial({ map: soft, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false }),
    beam: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false }),
    signPaint: new THREE.MeshStandardMaterial({ map: signTexture(), color: 0xb4b0ac, emissive: 0xffe2b8, emissiveMap: signTexture(), emissiveIntensity: 0.42, roughness: 0.85, metalness: 0, transparent: false, alphaTest: 0.5 }),
    signNeon: new THREE.MeshBasicMaterial({ map: signTexture(), color: new THREE.Color(1.7, 1.7, 1.7), toneMapped: false, alphaTest: 0.5 }),
  });
}

export class SetBuilder extends Builder {
  /** mono: paint every solid channel into 'paint', so the drawing can be instanced in one or two calls. */
  constructor(mono = false) {
    super(); this.mono = mono;
    this.m = new THREE.Matrix4(); this.stack = [];
    this.raw = {};               // channel -> {p, n, c}
    this.pools = []; this.signs = { signPaint: [], signNeon: [] };
  }

  /** Draw inside a moved, turned, scaled frame. `at(x, y, z, ry, scale, fn)`; scale and ry may be left out. */
  at(x, y, z, ry, s, fn) {
    if (typeof ry === 'function') { fn = ry; ry = 0; s = 1; } else if (typeof s === 'function') { fn = s; s = 1; }
    this.stack.push(this.m.clone());
    _m.compose(_a.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(s, s, s));
    this.m.multiply(_m); fn(this); this.m = this.stack.pop();
    return this;
  }
  add(ch, geo, color, o) {
    if (this.mono && !ch.startsWith('glow')) ch = 'paint';
    super.add(ch, geo, pigment(ch, color).clone(), o && o.top !== undefined ? { ...o, top: pigment(ch, o.top).clone() } : o);
    if (this.stack.length) { const l = this.parts[ch]; l[l.length - 1].applyMatrix4(this.m); }
    return this;
  }

  /** One flat quad a-b-c-d (anticlockwise from outside; a,b are the low edge) straight into the channel's buffers. */
  quad(ch, a, b, c, d, color, top, boost = 1) {
    if (this.mono && !ch.startsWith('glow')) ch = 'paint';
    const r = this.raw[ch] || (this.raw[ch] = { p: [], n: [], c: [] });
    _a.set(...a).applyMatrix4(this.m); _b.set(...b).applyMatrix4(this.m); _c.set(...c).applyMatrix4(this.m); _d.set(...d).applyMatrix4(this.m);
    _n.subVectors(_c, _a).cross(_u.subVectors(_d, _b)).normalize();
    r.p.push(_a.x, _a.y, _a.z, _b.x, _b.y, _b.z, _c.x, _c.y, _c.z, _a.x, _a.y, _a.z, _c.x, _c.y, _c.z, _d.x, _d.y, _d.z);
    for (let i = 0; i < 6; i++) r.n.push(_n.x, _n.y, _n.z);
    pigment(ch, color, _c1).multiplyScalar(boost); if (top === undefined) _c2.copy(_c1); else pigment(ch, top, _c2).multiplyScalar(boost);
    const lo = [_c1.r, _c1.g, _c1.b], hi = [_c2.r, _c2.g, _c2.b];
    r.c.push(...lo, ...lo, ...hi, ...lo, ...hi, ...hi);
    return this;
  }
  /** Upright pane facing +z, centred at (x, y, z). */
  pane(ch, w, h, color, { x = 0, y = 0, z = 0, top, boost } = {}) {
    const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2;
    return this.quad(ch, [l, b, z], [r, b, z], [r, t, z], [l, t, z], color, top, boost);
  }
  /** Flat patch lying on the ground, facing up. */
  mat(ch, w, d, color, { x = 0, y = 0.01, z = 0, boost } = {}) {
    return this.quad(ch, [x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], color, undefined, boost);
  }
  /** Tapered block standing on y: base w0*d0, top w1*d1. The workhorse for walls, cornices and mansard roofs. */
  frus(ch, w0, d0, w1, d1, h, color, { x = 0, y = 0, z = 0, top, dx = 0, dz = 0, lid = true, boost, lidColor } = {}) {
    const a = w0 / 2, b = d0 / 2, c = w1 / 2, d = d1 / 2, Y = y + h, X = x + dx, Z = z + dz;
    const p = [[x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b]], q = [[X - c, Y, Z + d], [X + c, Y, Z + d], [X + c, Y, Z - d], [X - c, Y, Z - d]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(ch, p[i], p[j], q[j], q[i], color, top, boost); }
    if (lid && w1 > 0 && d1 > 0) this.quad(ch, q[0], q[1], q[2], q[3], lidColor === undefined ? (top === undefined ? color : top) : lidColor, undefined, boost);
    return this;
  }
  /** Straight block standing on y. Cheaper than box() and takes a vertical gradient. */
  block(ch, w, h, d, color, o) { return this.frus(ch, w, d, w, d, h, color, o); }
  /** A moulding that steps out: small flare then a flat lip. */
  cornice(ch, w, d, color, { x = 0, y = 0, z = 0, out = 0.05, h = 0.07 } = {}) {
    this.frus(ch, w, d, w + out * 2, d + out * 2, h * 0.55, color, { x, y, z });
    return this.block(ch, w + out * 2.4, h * 0.45, d + out * 2.4, color, { x, y: y + h * 0.55, z });
  }
  /** Gabled roof, ridge along x. */
  gable(ch, w, d, h, color, { x = 0, y = 0, z = 0, top, wall } = {}) {
    const a = w / 2, b = d / 2;
    this.quad(ch, [x - a, y, z + b], [x + a, y, z + b], [x + a, y + h, z], [x - a, y + h, z], color, top);
    this.quad(ch, [x + a, y, z - b], [x - a, y, z - b], [x - a, y + h, z], [x + a, y + h, z], color, top);
    const e = wall === undefined ? color : wall;
    this.quad('paint', [x + a, y, z + b], [x + a, y, z - b], [x + a, y + h, z], [x + a, y + h, z], e);
    return this.quad('paint', [x - a, y, z - b], [x - a, y, z + b], [x - a, y + h, z], [x - a, y + h, z], e);
  }

  /**
   * A window on the wall plane z = 0 of the current frame, facing +z.
   * lit: null (dark) or a channel: 'glow' always lit, 'glow1'..'glow3' lit from that party level up.
   */
  win(w, h, x, y, { lit = 'glow', color = C.lamp, boost = 1.25, frame = C.ivory, bars = false, arch = false, fw = 0.018, z = 0 } = {}) {
    if (frame !== null) this.pane('paint', w + fw * 2, h + fw * 2, frame, { x, y, z: z + 0.006 });
    if (lit !== 'glow') this.pane('lacquer', w, h, 0x101c3c, { x, y, z: z + 0.012, top: 0x22386c });
    if (lit) this.pane(lit, w, h, color, { x, y, z: z + 0.018, boost: boost * 0.8, top: color });
    if (arch) {
      this.half('paint', w / 2 + fw, frame === null ? C.ivory : frame, x, y + h / 2, z + 0.006);
      if (lit !== 'glow') this.half('lacquer', w / 2, 0x22386c, x, y + h / 2, z + 0.012);
      if (lit) this.half(lit, w / 2, color, x, y + h / 2, z + 0.018, boost);
    }
    if (bars) {
      this.pane('paint', 0.01, h, frame ?? C.ivory, { x, y, z: z + 0.024 });
      this.pane('paint', w, 0.01, frame ?? C.ivory, { x, y: y + h * 0.12, z: z + 0.024 });
    }
    return this;
  }
  /** Upright half disc facing +z. */
  half(ch, r, color, x, y, z, boost = 1, n = 5) {
    for (let i = 0; i < n; i++) {
      const a = PI * i / n, b = PI * (i + 1) / n;
      this.quad(ch, [x, y, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], [x + Math.cos(b) * r, y + Math.sin(b) * r, z], [x, y, z], color, undefined, boost);
    }
    return this;
  }
  /** Draw on each wall of a w*d block: fn(faceWidth, i) with i 0 south, 1 east, 2 north, 3 west; +z faces out. */
  faces(w, d, fn, { x = 0, y = 0, z = 0, only } = {}) {
    const f = [[0, d / 2, 0, w], [w / 2, 0, PI / 2, d], [0, -d / 2, PI, w], [-w / 2, 0, -PI / 2, d]];
    f.forEach(([fx, fz, ry, fw], i) => { if (!only || only.includes(i)) this.at(x + fx, y, z + fz, ry, () => fn(fw, i)); });
    return this;
  }

  /** Remember a soft pool of light on the ground here (baked with the rest into one additive mesh). */
  light(x, z, r, color, k = 0.5, { y = 0.035, rz } = {}) {
    const p = new THREE.Vector3(x, y, z).applyMatrix4(this.m), sc = Math.hypot(this.m.elements[0], this.m.elements[2]);
    const ang = Math.atan2(this.m.elements[8], this.m.elements[10]);
    this.pools.push({ x: p.x, y: p.y, z: p.z, r: r * sc, rz: (rz || r) * sc, ang, color, k });
    return this;
  }
  /** Floodlight on the current wall plane: a warm wash, brightest at the foot, w wide and h high, centred on x and starting at y. */
  wash(w, h, color = 0xffa850, k = 0.4, { x = 0, y = 0, z = 0.03 } = {}) {
    const P = (a, b) => { const v = new THREE.Vector3(x + a * w * 0.62, y + b * h, z).applyMatrix4(this.m); return [v.x, v.y, v.z]; };
    this.pools.push({ quad: [P(-1, 0), P(1, 0), P(1, 1), P(-1, 1)], color, k }); return this;
  }
  /** Bright little bulb. */
  bulb(x, y, z, r, color, boost = 2) { return this.add('glow', new THREE.OctahedronGeometry(r, r > 0.05 ? 1 : 0), color, { x, y, z, boost }); }
  /** Neon tube through points. */
  neon(pts, color, { r = 0.018, boost = 2.2, seg, ch = 'glow' } = {}) { return this.pipe(ch, pts, r, color, { boost, seg, rseg: 5 }); }
  /** Sign from the atlas, upright, facing +z, w wide (height follows the art). kind 'signPaint' | 'signNeon'. */
  sign(name, w, { x = 0, y = 0, z = 0, ry = 0, rx = 0, h, kind = 'signNeon' } = {}) {
    const [u0, v0, u1, v1, asp] = SIGNS[name], g = new THREE.PlaneGeometry(w, h || w / asp).toNonIndexed(), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i));
    g.applyMatrix4(_m.compose(_a.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, 0, 'YXZ')), _s.set(1, 1, 1))).applyMatrix4(this.m);
    this.signs[kind].push(g);
    return this;
  }

  /** The static group. Named meshes; at most one draw call per channel, sign kind and light bake. */
  build({ cast = true, receive = true } = {}) {
    const g = new THREE.Group(), M = mats(), O = own();
    for (const ch of Object.keys(this.raw)) {
      const r = this.raw[ch], q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(r.p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(r.n, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(r.c, 3));
      (this.parts[ch] = this.parts[ch] || []).push(q);
    }
    this.raw = {};
    for (const ch of Object.keys(this.parts)) {
      const glow = ch.startsWith('glow'), solid = !glow && ch !== 'glass';
      const m = new THREE.Mesh(mergeGeometries(this.parts[ch], false), glow ? M.glow : M[ch]);
      m.name = ch; m.castShadow = cast && solid; m.receiveShadow = receive && solid;
      if (ch === 'glass') m.renderOrder = 2;
      g.add(m);
    }
    for (const k of Object.keys(this.signs)) if (this.signs[k].length) {
      const m = new THREE.Mesh(mergeGeometries(this.signs[k], false), O[k]); m.name = k; g.add(m);
    }
    if (this.pools.length) g.add(poolMesh(this.pools));
    return g;
  }
}

/** All the light pools of a set as one additive mesh. */
export function poolMesh(list) {
  const p = [], uv = [], col = [], n = [], c = new THREE.Color();
  for (const l of list) {
    c.set(l.color).multiplyScalar(l.k);
    if (l.quad) { // a wash uses the upper half of the soft disc
      const [A, B, D, E] = l.quad; p.push(...A, ...B, ...D, ...A, ...D, ...E); uv.push(0, 0.5, 1, 0.5, 1, 1, 0, 0.5, 1, 1, 0, 1); for (let i = 0; i < 6; i++) { col.push(c.r, c.g, c.b); n.push(0, 1, 0); } continue;
    }
    const cs = Math.cos(l.ang || 0), sn = Math.sin(l.ang || 0), v = (sx, sz) => { const a = sx * l.r, b = sz * l.rz; return [l.x + a * cs + b * sn, l.y, l.z - a * sn + b * cs]; };
    const A = v(-1, 1), B = v(1, 1), D = v(1, -1), E = v(-1, -1);
    p.push(...A, ...B, ...D, ...A, ...D, ...E); uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    for (let i = 0; i < 6; i++) { col.push(c.r, c.g, c.b); n.push(0, 1, 0); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, own().pool); m.name = 'pool'; m.renderOrder = 1;
  return m;
}

/** Searchlight shafts: soft cones along +z that fade to nothing. rays: [{ang, len, r, color, k, tilt}] */
export function beamMesh(rays) {
  // three blades crossed on the axis, bright along the middle and dark at the edges, so the shaft has no outline
  const p = [], col = [], c = new THREE.Color();
  for (const { ang = 0, len = 6, r0 = 0.05, r = 0.7, color = C.lamp, k = 0.35, tilt = 0 } of rays) {
    c.set(color).multiplyScalar(k);
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-tilt, ang, 0, 'YXZ')), v = new THREE.Vector3();
    const pt = (a, rad, q, f) => { v.set(Math.cos(a) * rad, Math.sin(a) * rad, q * len).applyMatrix4(m); p.push(v.x, v.y, v.z); col.push(c.r * f, c.g * f, c.b * f); };
    for (let i = 0; i < 6; i++) { const a = PI * i / 3; for (const [q0, q1, f0, f1] of [[0, 0.4, 1, 0.42], [0.4, 1, 0.42, 0]]) { const R = q => r0 + (r - r0) * q; pt(a, 0, q0, f0); pt(a, R(q0), q0, 0); pt(a, R(q1), q1, 0); pt(a, 0, q0, f0); pt(a, R(q1), q1, 0); pt(a, 0, q1, f1); } }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(g, own().beam); mesh.name = 'beam'; mesh.renderOrder = 3;
  return mesh;
}

/** Boat hull along +z, keel at y=0. Returns {hull, deck} geometries. */
export function hullGeo(len, beam, depth, { n = 9, sheer = 0.25, stern = 0.55, flat = 0.5 } = {}) {
  const prof = t => (t < 0.5 ? stern + (1 - stern) * Math.sin(PI * t) : Math.pow(Math.max(0, Math.cos((t - 0.5) * PI)), 0.75));
  const hull = [], deck = [], tri = (o, ...v) => { for (const a of v) o.push(...a); };
  const sec = i => { const t = i / n, w = beam / 2 * prof(t), z = (t - 0.5) * len, y = depth * (1 + sheer * Math.pow(2 * t - 1, 2)); return { l: [-w, y, z], r: [w, y, z], bl: [-w * flat, 0, z * 0.9], br: [w * flat, 0, z * 0.9] }; };
  for (let i = 0; i < n; i++) {
    const a = sec(i), b = sec(i + 1);
    tri(hull, a.r, a.br, b.br, a.r, b.br, b.r, a.l, b.l, b.bl, a.l, b.bl, a.bl, a.bl, b.bl, b.br, a.bl, b.br, a.br);
    const f = v => [v[0] * 0.9, v[1] - depth * 0.12, v[2] * 0.97];
    tri(deck, f(a.l), f(a.r), f(b.r), f(a.l), f(b.r), f(b.l));
  }
  const s = sec(0); tri(hull, s.l, s.bl, s.br, s.l, s.br, s.r);
  // triangles above are listed clockwise; turn them outward here
  const mk = p => { for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const q = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = q; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
  return { hull: mk(hull), deck: mk(deck) };
}

/** Merge a one-channel drawing into a single vertex-coloured geometry (for instancing). */
export function bakeGeo(draw, ch = 'paint') {
  const b = new SetBuilder(); draw(b);
  const g = b.build(); return g.children.find(c => c.name === ch).geometry;
}

/** n copies of a little drawing on one or two draw calls. set(i, x, y, z, ry, rx, rz, s) then flush(). */
export function flock(n, draw) {
  const b = new SetBuilder(true); draw(b);
  const g = b.build({ cast: false }), list = g.children.filter(m => m.name !== 'pool').map(m => { const im = new THREE.InstancedMesh(m.geometry, m.name.startsWith('glow') ? m.material : own().crowd, n); im.name = 'flock-' + m.name; im.frustumCulled = false; return im; });
  return {
    meshes: list,
    set(i, x, y, z, ry = 0, rx = 0, rz = 0, s = 1) { _o.position.set(x, y, z); _o.rotation.set(rx, ry, rz, 'YXZ'); _o.scale.setScalar(s); _o.updateMatrix(); for (const m of list) m.setMatrixAt(i, _o.matrix); },
    flush() { for (const m of list) m.instanceMatrix.needsUpdate = true; },
  };
}

// ─────────────────────────────── guests ───────────────────────────────
let _guest = null;
function guestGeos() {
  if (_guest) return _guest;
  const man = bakeGeo(b => {
    b.cyl('paint', 0.022, 0.026, 0.1, C.black, { y: 0.05, seg: 6 });
    b.cyl('paint', 0.04, 0.024, 0.095, 0x10142a, { y: 0.145, seg: 7 });
    b.box('paint', 0.024, 0.06, 0.01, C.white, { y: 0.158, z: 0.032 });
    b.box('paint', 0.015, 0.085, 0.018, 0x10142a, { x: 0.046, y: 0.14, rz: 0.18 }); b.box('paint', 0.015, 0.07, 0.018, 0x10142a, { x: -0.045, y: 0.165, z: 0.02, rx: -1.1 });
    b.box('paint', 0.016, 0.03, 0.016, 0xffe9a8, { x: -0.045, y: 0.19, z: 0.055 });
    b.ball('paint', 0.027, 0xe9b28e, { y: 0.222, seg: 7 }); b.ball('paint', 0.029, 0x1a1210, { y: 0.23, z: -0.005, seg: 7, arc: 1.5 });
  });
  const lady = bakeGeo(b => {
    b.cyl('paint', 0.008, 0.008, 0.06, 0xe9b28e, { x: 0.012, y: 0.03, seg: 4 }); b.cyl('paint', 0.008, 0.008, 0.06, 0xe9b28e, { x: -0.012, y: 0.03, seg: 4 });
    b.lathe('paint', [[0.045, 0.05], [0.036, 0.075], [0.028, 0.12], [0.032, 0.17], [0.012, 0.19]], C.white, { seg: 8 });
    b.cyl('paint', 0.046, 0.05, 0.014, 0xd8c8a0, { y: 0.055, seg: 8 });
    b.box('paint', 0.01, 0.075, 0.01, 0xe9b28e, { x: 0.044, y: 0.165, rz: 0.7 }); b.box('paint', 0.01, 0.07, 0.01, 0xe9b28e, { x: -0.038, y: 0.145, rz: -0.35 });
    b.ball('paint', 0.024, 0xf0bd9b, { y: 0.212, seg: 7 }); b.ball('paint', 0.028, 0x2a1512, { y: 0.217, z: -0.004, seg: 7, arc: 1.7 });
    b.cyl('paint', 0.0285, 0.0285, 0.007, C.gold, { y: 0.222, z: -0.003, seg: 8 }); b.cone('paint', 0.007, 0.045, C.white, { x: 0.022, y: 0.25, seg: 4 });
  });
  return (_guest = { man, lady });
}
export const DRESSES = [C.coral, C.lavender, C.ivory, C.gold, 0x7fe0d0, C.pink, 0xff9f5a, C.green, 0xe85a8a, C.moon];

const _col = new THREE.Color();
/**
 * Tiny guests. spots: [{x, y, z, ry, who:'man'|'lady', dance:0..1, lvl:0..3 party level at which they turn up, s}]
 * Returns {meshes, anim(dt, t, level)}.
 */
export function crowd(spots, seed = 7) {
  const r = seeded(seed), G = guestGeos(), sets = [];
  for (const who of ['man', 'lady']) {
    const list = spots.filter(p => p.who === who).sort((a, b) => (a.lvl || 0) - (b.lvl || 0));
    if (!list.length) continue;
    const mesh = new THREE.InstancedMesh(G[who], own().crowd, list.length); mesh.name = who; mesh.castShadow = false; mesh.frustumCulled = false;
    list.forEach((p, i) => { p.ph = r() * 6.28; p.w = 2.6 + r() * 1.6; mesh.setColorAt(i, _col.set(who === 'lady' ? DRESSES[Math.floor(r() * DRESSES.length)] : r() < 0.2 ? 0xfff0d8 : 0xffffff)); });
    const upTo = [0, 1, 2, 3].map(l => list.filter(p => (p.lvl || 0) <= l).length);
    sets.push({ mesh, list, upTo });
  }
  const anim = (dt, t, level = 3) => {
    for (const { mesh, list, upTo } of sets) {
      const n = level < 0 ? 0 : upTo[Math.min(3, level)];
      mesh.count = n; mesh.visible = n > 0;
      for (let i = 0; i < n; i++) {
        const p = list[i], d = p.dance === undefined ? 0.4 : p.dance, a = t * p.w + p.ph;
        _o.position.set(p.x + Math.sin(a * 0.5) * 0.03 * d, p.y + Math.abs(Math.sin(a)) * 0.022 * d, p.z + Math.cos(a * 0.37) * 0.02 * d);
        _o.rotation.order = 'YXZ'; _o.rotation.set(0, (p.ry || 0) + Math.sin(a * 0.5) * (0.2 + d * 0.9), Math.sin(a) * 0.1 * (0.3 + d)); _o.scale.setScalar(p.s || 1);
        _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  anim(0, 0, 3);
  return { meshes: sets.map(s => s.mesh), anim };
}

/** Rising, fading-by-shrinking puffs (chimneys, funnels). One draw call. */
export function smoke({ n = 9, x = 0, y = 0, z = 0, rise = 2, drift = 0.6, size = 0.2, color = 0x7d7a90, speed = 0.22 } = {}) {
  const mesh = new THREE.InstancedMesh(bakeGeo(b => b.add('paint', new THREE.IcosahedronGeometry(1, 1), color, { top: 0xb9b2c8 })), own().crowd, n);
  mesh.frustumCulled = false; mesh.name = 'smoke';
  mesh.userData.anim = (dt, t) => {
    for (let i = 0; i < n; i++) {
      const k = (t * speed + i / n) % 1, s = size * Math.sin(Math.min(1, k * 1.25 + 0.12) * PI) * (0.6 + k * 0.9) + 0.0001;
      _o.position.set(x + drift * k * k + Math.sin(i * 9 + t * 0.6) * 0.06 * k, y + rise * k, z + Math.sin(i * 5) * 0.1 * k);
      _o.rotation.set(i, i * 2 + t * 0.2, 0); _o.scale.setScalar(Math.max(0.0001, s)); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  mesh.userData.anim(0, 0);
  return mesh;
}
