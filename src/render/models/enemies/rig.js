// Tin figurines on a shoestring: every figure is ONE skinned mesh and ONE draw call (plus one in the shadow pass).
//
//  - Geometry is authored in rest pose, in absolute model space, one tile = 1 unit, forward = +z. Each primitive belongs to one joint.
//  - A Rig holds a small pose array and does its own forward kinematics straight into a texture shared by every figure on the lawn,
//    so ninety guests cost a single texture upload a frame and no scene-graph bones at all.
//  - The first matrix of a figure's slot is not a matrix: it carries (flash, dissolve, time, tint) to the shader.
//
// Paint, metal, lacquer and glow are vertex data (aMat), which is why these figures use their own materials and not mats().
import { THREE, Builder, seeded } from '../../kit.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// ───────────────────────────── The pose atlas ─────────────────────────────
const ROW = 64;            // matrices per texture row (256 texels)
const UNIT = 16;           // slots are handed out in multiples of 16 matrices, never crossing a row
let rows = 48;
let data = new Float32Array(ROW * rows * 16);
let used = new Uint8Array(rows * ROW / UNIT);
const atlas = new THREE.DataTexture(data, ROW * 4, rows, THREE.RGBAFormat, THREE.FloatType);
atlas.needsUpdate = true;
/** What the renderer believes is a skeleton. Shared by all figures. */
const skeleton = { boneTexture: atlas, boneMatrices: data, bones: [], update() {}, computeBoneTexture() {} };

function allot(units) {
  for (let i = 0; i < used.length; i += 1) {
    if ((i % 4) + units > 4) continue;
    let ok = true; for (let k = 0; k < units; k++) if (used[i + k]) { ok = false; break; }
    if (ok) { used.fill(1, i, i + units); return i * UNIT; }
  }
  // Full house: put another leaf in the table.
  rows *= 2;
  const d = new Float32Array(ROW * rows * 16); d.set(data); data = d;
  const u = new Uint8Array(rows * ROW / UNIT); u.set(used); used = u;
  atlas.dispose(); atlas.image = { data, width: ROW * 4, height: rows }; atlas.needsUpdate = true; skeleton.boneMatrices = data;
  return allot(units);
}
function release(slot) { if (slot.at >= 0) { used.fill(0, slot.at / UNIT, slot.at / UNIT + slot.units); slot.at = -1; } }
const lost = typeof FinalizationRegistry === 'function' ? new FinalizationRegistry(release) : null;

// ───────────────────────────── Materials ─────────────────────────────
const VERT_PARS = `#include <common>
attribute vec4 aMat;
varying vec4 vMat; varying vec4 vParam; varying vec3 vRest;`;
const VERT_BASE = `float slotAt = bindMatrix[3][0];
mat4 joint = getBoneMatrix(slotAt + skinIndex.x);
vParam = getBoneMatrix(slotAt)[0]; vMat = aMat; vRest = position;`;
const FRAG_PARS = `#include <common>
varying vec4 vMat; varying vec4 vParam; varying vec3 vRest;
float grit(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }`;
const DISSOLVE = `if (vParam.y > 0. && grit(floor(vRest * 46.) + 7.) < vParam.y) discard;`;

function stitch(sh) {
  sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_PARS).replace('#include <skinbase_vertex>', VERT_BASE)
    .replace('#include <skinnormal_vertex>', 'objectNormal = mat3(joint) * objectNormal;')
    .replace('#include <skinning_vertex>', 'transformed = (joint * vec4(transformed, 1.)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', FRAG_PARS);
}
let _toy, _ghost, _depth;
/** The enamel every figurine is dipped in. Adds a moonlit rim so nobody sinks into the lawn. */
export function toyMaterial() {
  if (_toy) return _toy;
  _toy = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
  _toy.name = 'toy';
  _toy.onBeforeCompile = sh => {
    stitch(sh);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', DISSOLVE)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMat.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.y;')
      .replace('#include <opaque_fragment>', `
        float fres = 1. - saturate(dot(normal, normalize(vViewPosition)));
        float sky = saturate((vec4(normal, 0.) * viewMatrix).y * .6 + .5);
        outgoingLight += diffuseColor.rgb * .27 + vec3(.46, .6, 1.) * (fres * fres * sky * .62);
        outgoingLight /= max(1., max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) / .92);   // enamel never blooms; only eyes, lamps and jewels do
        if (vMat.z > .004) outgoingLight = vColor.rgb * vMat.z * 4.;
        if (vParam.y > 0.) { float e = grit(floor(vRest * 46.) + 7.); if (e < vParam.y + .12) outgoingLight = vec3(2.4, 1.1, .45); }
        outgoingLight = mix(outgoingLight, vec3(1.12, 1.04, .9), vParam.x * .85);
        #include <opaque_fragment>`);
  };
  _toy.customProgramCacheKey = () => 'omnd-toy';
  return _toy;
}
/** Something is there; the lawn is merely wrong. For the drowned before anybody has seen them. */
export function ghostMaterial() {
  if (_ghost) return _ghost;
  _ghost = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  _ghost.name = 'ghost';
  _ghost.onBeforeCompile = sh => {
    stitch(sh);
    // MeshBasicMaterial has no normal unless asked: carry our own.
    sh.vertexShader = sh.vertexShader.replace('varying vec3 vRest;', 'varying vec3 vRest; varying vec3 vN; varying vec3 vE;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvN = normalMatrix * mat3(joint) * normal; vE = -mvPosition.xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vRest;', 'varying vec3 vRest; varying vec3 vN; varying vec3 vE;')
      .replace('#include <opaque_fragment>', `
        float fres = 1. - abs(dot(normalize(vN), normalize(vE)));
        float ripple = .5 + .5 * sin(vRest.y * 34. - vParam.z * 3.2 + sin(vRest.x * 18. + vParam.z) * 1.4);
        outgoingLight = mix(vec3(.22, .62, .66), vec3(.75, 1., .98), fres);
        diffuseColor.a = fres * fres * .34 + ripple * ripple * .07;
        #include <opaque_fragment>`);
  };
  _ghost.customProgramCacheKey = () => 'omnd-ghost';
  return _ghost;
}
function depthMaterial() {
  if (_depth) return _depth;
  _depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  _depth.onBeforeCompile = sh => {
    stitch(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', DISSOLVE);
  };
  _depth.customProgramCacheKey = () => 'omnd-depth';
  return _depth;
}

// ───────────────────────────── The mesh ─────────────────────────────
const _sph = new THREE.Sphere(), _hit = new THREE.Vector3();
/** Quacks like a SkinnedMesh so the renderer binds the atlas; the slot offset rides in bindMatrix. */
class FigureMesh extends THREE.Mesh {
  constructor(geo, r) {
    super(geo, toyMaterial());
    this.isSkinnedMesh = true; this.skeleton = skeleton;
    this.bindMatrix = new THREE.Matrix4(); this.bindMatrixInverse = new THREE.Matrix4();
    this.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, r * 0.7, 0), r * 1.35);
    this.boundingBox = new THREE.Box3(new THREE.Vector3(-r * .5, 0, -r * .5), new THREE.Vector3(r * .5, r, r * .5));
    this.customDepthMaterial = depthMaterial();
    this.castShadow = this.receiveShadow = true; this.name = 'figure';
  }
  computeBoundingSphere() {} computeBoundingBox() {}
  raycast(rc, out) {        // picking wants a generous toy, not its exact triangles
    _sph.copy(this.boundingSphere); _sph.radius *= 0.55; _sph.applyMatrix4(this.matrixWorld);
    if (rc.ray.intersectSphere(_sph, _hit)) { const distance = rc.ray.origin.distanceTo(_hit); if (distance >= rc.near && distance <= rc.far) out.push({ distance, point: _hit.clone(), object: this }); }
  }
}

// ───────────────────────────── Rigs ─────────────────────────────
/** joints: [[name, parentName|null, x, y, z], ...] parents first. Pivots are in absolute rest space. */
export function defineRig(joints) {
  const n = joints.length, J = {}, parent = new Int16Array(n), pivot = new Float32Array(n * 3);
  joints.forEach(([name, par, x, y, z], i) => { J[name] = i; parent[i] = par === null ? -1 : J[par]; pivot[i * 3] = x; pivot[i * 3 + 1] = y; pivot[i * 3 + 2] = z; });
  return { n, J, parent, pivot, units: Math.ceil((n + 1) / UNIT) };
}

/** The same rig, bigger. Pair with Fig.bake({ scale }). */
export function scaleRig(def, s) { return { ...def, pivot: def.pivot.map(v => v * s) }; }

const F = 9;   // floats per joint in a pose: tx ty tz rx ry rz sx sy sz
export class Rig {
  constructor(def) {
    this.def = def; this.p = new Float32Array(def.n * F); this.slot = { at: -1, units: def.units };
    this.flash = 0; this.dissolve = 0; this.time = 0; this.mesh = null; this.reset();
  }
  reset() { const p = this.p; for (let i = 0; i < p.length; i += F) { p[i] = p[i + 1] = p[i + 2] = p[i + 3] = p[i + 4] = p[i + 5] = 0; p[i + 6] = p[i + 7] = p[i + 8] = 1; } }
  /** Set rotation. */
  rot(b, x, y, z) { const p = this.p, i = b * F; p[i + 3] = x; p[i + 4] = y; p[i + 5] = z; }
  /** Add rotation. */
  turn(b, x, y, z) { const p = this.p, i = b * F; p[i + 3] += x; p[i + 4] += y; p[i + 5] += z; }
  /** Blend rotation toward a pose by w. */
  mix(b, x, y, z, w) { const p = this.p, i = b * F; p[i + 3] += (x - p[i + 3]) * w; p[i + 4] += (y - p[i + 4]) * w; p[i + 5] += (z - p[i + 5]) * w; }
  move(b, x, y, z) { const p = this.p, i = b * F; p[i] += x; p[i + 1] += y; p[i + 2] += z; }
  scale(b, x, y, z) { const p = this.p, i = b * F; p[i + 6] *= x; p[i + 7] *= y; p[i + 8] *= z; }
  free() { release(this.slot); }
  /** Forward kinematics, straight into the atlas. */
  flush() {
    if (this.slot.at < 0) { this.slot.at = allot(this.slot.units); this.mesh.bindMatrix.elements[12] = this.slot.at; }
    const { n, parent, pivot } = this.def, p = this.p, m = data, at = this.slot.at * 16;
    m[at] = this.flash; m[at + 1] = this.dissolve; m[at + 2] = this.time;
    for (let b = 0; b < n; b++) {
      const i = b * F, k = at + (b + 1) * 16, px = pivot[b * 3], py = pivot[b * 3 + 1], pz = pivot[b * 3 + 2];
      const rx = p[i + 3], ry = p[i + 4], rz = p[i + 5], sx = p[i + 6], sy = p[i + 7], sz = p[i + 8];
      let a = 1, B = 0, c = 1, d = 0, e = 1, f = 0;
      if (rx) { a = Math.cos(rx); B = Math.sin(rx); } if (ry) { c = Math.cos(ry); d = Math.sin(ry); } if (rz) { e = Math.cos(rz); f = Math.sin(rz); }
      const m0 = c * e * sx, m1 = (a * f + B * e * d) * sx, m2 = (B * f - a * e * d) * sx;
      const m4 = -c * f * sy, m5 = (a * e - B * f * d) * sy, m6 = (B * e + a * f * d) * sy;
      const m8 = d * sz, m9 = -B * c * sz, m10 = a * c * sz;
      const x = px + p[i] - (m0 * px + m4 * py + m8 * pz), y = py + p[i + 1] - (m1 * px + m5 * py + m9 * pz), z = pz + p[i + 2] - (m2 * px + m6 * py + m10 * pz);
      const par = parent[b];
      if (par < 0) {
        m[k] = m0; m[k + 1] = m1; m[k + 2] = m2; m[k + 3] = 0; m[k + 4] = m4; m[k + 5] = m5; m[k + 6] = m6; m[k + 7] = 0;
        m[k + 8] = m8; m[k + 9] = m9; m[k + 10] = m10; m[k + 11] = 0; m[k + 12] = x; m[k + 13] = y; m[k + 14] = z; m[k + 15] = 1;
      } else {
        const q = at + (par + 1) * 16;
        const q0 = m[q], q1 = m[q + 1], q2 = m[q + 2], q4 = m[q + 4], q5 = m[q + 5], q6 = m[q + 6], q8 = m[q + 8], q9 = m[q + 9], q10 = m[q + 10];
        m[k] = q0 * m0 + q4 * m1 + q8 * m2; m[k + 1] = q1 * m0 + q5 * m1 + q9 * m2; m[k + 2] = q2 * m0 + q6 * m1 + q10 * m2; m[k + 3] = 0;
        m[k + 4] = q0 * m4 + q4 * m5 + q8 * m6; m[k + 5] = q1 * m4 + q5 * m5 + q9 * m6; m[k + 6] = q2 * m4 + q6 * m5 + q10 * m6; m[k + 7] = 0;
        m[k + 8] = q0 * m8 + q4 * m9 + q8 * m10; m[k + 9] = q1 * m8 + q5 * m9 + q9 * m10; m[k + 10] = q2 * m8 + q6 * m9 + q10 * m10; m[k + 11] = 0;
        m[k + 12] = q0 * x + q4 * y + q8 * z + m[q + 12]; m[k + 13] = q1 * x + q5 * y + q9 * z + m[q + 13]; m[k + 14] = q2 * x + q6 * y + q10 * z + m[q + 14]; m[k + 15] = 1;
      }
    }
    atlas.needsUpdate = true;
  }
}

/** Assemble a Group from shared geometry and a rig definition. */
export function figure(geo, def, size) {
  const g = new THREE.Group(), rig = new Rig(def), mesh = new FigureMesh(geo, size);
  rig.mesh = mesh; g.add(mesh); rig.flush();
  if (lost) lost.register(g, rig.slot);
  g.addEventListener('removed', () => rig.free());       // hand the slot back as soon as the view lets go
  g.addEventListener('added', () => rig.flush());
  g.userData.rig = rig; g.userData.dispose = () => rig.free();
  return g;
}

// ───────────────────────────── The workbench ─────────────────────────────
//                 rough metal
const FINISH = { paint: [0.55, 0.05], cloth: [0.86, 0], skin: [0.5, 0], metal: [0.3, 0.72], lacquer: [0.2, 0.12], glow: [1, 0] };
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _u = new THREE.Vector3(0, 1, 0), _quat = new THREE.Quaternion(), _col = new THREE.Color();

/** Drop triangles with no area (the poles of lathes) so they cost nothing. */
function trim(g) {
  const p = g.attributes.position, keep = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a);
    if (b.cross(c).lengthSq() > 1e-13) keep.push(i, i + 1, i + 2);
  }
  const out = new THREE.BufferGeometry();
  for (const k in g.attributes) {
    const A = g.attributes[k], n = A.itemSize, arr = new A.array.constructor(keep.length * n);
    for (let j = 0; j < keep.length; j++) for (let q = 0; q < n; q++) arr[j * n + q] = A.array[keep[j] * n + q];
    out.setAttribute(k, new THREE.BufferAttribute(arr, n, A.normalized));
  }
  return out;
}

/** kit's Builder, but every primitive is pinned to a joint and everything bakes to one geometry. */
export class Fig extends Builder {
  constructor(def) { super(); this.J = def.J; this.list = []; this.bone = 0; }
  on(name) { const b = this.J[name]; if (b === undefined) throw new Error('no joint ' + name); this.bone = b; return this; }
  add(ch, geo, color, o = {}) {
    const boost = ch === 'glow' ? (o.boost || 1.6) : 0;
    super.add('paint', geo, color, boost ? { ...o, boost: 1 } : o);
    const g = this.parts.paint.pop(), n = g.attributes.position.count, f = FINISH[ch] || FINISH.paint;
    const bone = new Uint8Array(n).fill(this.bone + 1), mat = new Uint8Array(n * 4), R = Math.round(f[0] * 255), M = Math.round(f[1] * 255), G = Math.round(Math.min(4, boost) / 4 * 255);
    for (let i = 0; i < n; i++) { mat[i * 4] = R; mat[i * 4 + 1] = M; mat[i * 4 + 2] = G; mat[i * 4 + 3] = 255; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 1)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4, true));
    if (Fig.log) Fig.log.push([this.bone, geo.type, n / 3]);
    this.list.push(g);
    return this;
  }
  /** Sphere with honest control of its triangle count. sweep/from in radians cut it like an orange (0 = +z). */
  orb(ch, r, c, o = {}) {
    const w = o.seg || 8, h = o.rings || Math.max(3, Math.round(w * .65));
    return this.add(ch, new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, o.from || 0, o.arc || Math.PI), c, o);
  }
  /** Front half of a sphere, bulging toward +z: eyes, sockets, buttons, shirt fronts. */
  dome(ch, r, c, o = {}) {
    const g = new THREE.SphereGeometry(r, o.seg || 7, o.rings || 2, 0, Math.PI * 2, 0, Math.PI / 2); g.rotateX(Math.PI / 2);
    return this.add(ch, g, c, o);
  }
  /** Flat cut-out in the xy plane, seen from both sides. A few triangles instead of an extrusion's dozens. */
  leaf(ch, pts, c, o) { return this.add(ch, new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])))), c, o); }
  /** Open surface of revolution between two angles (0 = front), for capes, hoods and lapels. */
  shell(ch, pts, c, o = {}) {
    const gap = o.gap || 0;
    return this.add(ch, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.seg || 12, (o.at || 0) + gap, (o.len || Math.PI * 2) - gap * 2), c, o);
  }
  /** Tapered rod between two points. Open-ended unless `cap`. */
  rod(ch, a, b, r0, r1, c, o = {}) {
    _v.set(a[0], a[1], a[2]); _d.set(b[0], b[1], b[2]).sub(_v); const len = _d.length();
    const g = new THREE.CylinderGeometry(r1, r0, len, o.seg || 6, 1, !o.cap); g.translate(0, len / 2, 0);
    g.applyQuaternion(_quat.setFromUnitVectors(_u, _d.normalize())); g.translate(a[0], a[1], a[2]);
    return this.add(ch, g, c, o);
  }
  /** Lumpy, faceted clod. */
  clod(ch, r, c, o = {}) {
    const g = new THREE.IcosahedronGeometry(r, o.detail || 0), p = g.attributes.position, rnd = seeded(o.seed || 1), seen = {};
    for (let i = 0; i < p.count; i++) {
      const k = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3), f = (seen[k] = seen[k] || 0.78 + rnd() * 0.44);
      p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
    }
    g.computeVertexNormals();
    return this.add(ch, g, c, o);
  }
  /** Flat strip through points, `w` wide along x: ribbons, tape, straps. */
  strip(ch, pts, w, c, o) { return this.ribbon(ch, pts.map(p => [p[0] - w / 2, p[1], p[2]]), pts.map(p => [p[0] + w / 2, p[1], p[2]]), c, o); }
  /** Surface between two polylines of equal length. */
  ribbon(ch, A, B, c, o) {
    const pos = []; for (let i = 0; i < A.length - 1; i++) pos.push(...A[i], ...B[i], ...A[i + 1], ...B[i], ...B[i + 1], ...A[i + 1]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    return this.add(ch, g, c, o);
  }
  /** One indexed geometry, with a little grounding shade baked toward the feet. */
  bake(o = {}) {
    const g = trim(mergeGeometries(this.list, false)), c = g.attributes.color, p = g.attributes.position, nn = g.attributes.normal, mt = g.attributes.aMat;
    const lo = o.shade === undefined ? 0.62 : o.shade, h = o.shadeTo || 0.3;
    for (let i = 0; i < c.count; i++) {
      if (mt.getZ(i) > 0) continue;
      let k = lo + (1 - lo) * Math.min(1, Math.max(0, p.getY(i) / h)); if (nn.getY(i) < -0.3) k *= 0.82;
      _col.setRGB(c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k, THREE.LinearSRGBColorSpace); c.setXYZ(i, _col.r, _col.g, _col.b);
    }
    if (o.scale) for (let i = 0; i < p.count * 3; i++) p.array[i] *= o.scale;
    const out = mergeVertices(g, 1e-4);
    out.userData.tris = out.index.count / 3; this.list = [];
    return out;
  }
}
export { THREE, seeded };
export const TAU = Math.PI * 2;
