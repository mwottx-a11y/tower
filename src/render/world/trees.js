// Deco topiary, instanced: stepped cypresses, pompoms in tubs, round elms, and for the valley, dead things and telegraph poles.
import { THREE, Builder, C, mats, seeded, softTexture } from '../kit.js';
import { instanced, setInst } from './ground.js';

let _foliage = null;
function foliage(shared) {
  if (_foliage) return _foliage;
  const m = (_foliage = mats().paint.clone()); m.roughness = 0.85; m.envMapIntensity = 0.4;
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = shared.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec2 o = vec2(instanceMatrix[3][0], instanceMatrix[3][2]); float k = max(0., transformed.y - .25); k = k * k * .012;
          transformed.x += sin(uTime * 1.1 + o.x * .7 + o.y * .4) * k + sin(uTime * 2.7 + o.x * 2.) * k * .3; transformed.z += cos(uTime * .9 + o.y * .8) * k * .7; }`);
  };
  return m;
}

const dark = 0x0f3a3c, mid = 0x1c5a4c, lit = 0x4a9a6c;
const KINDS = {
  far(b) { b.cyl('paint', 0.05, 0.1, 0.9, 0x3a2c38, { y: 0.45, seg: 4 }); b.ball('paint', 0.8, 0x24606a, { y: 1.35, seg: 8, sy: 0.9, top: 0x4c9278 }); b.ball('paint', 0.5, 0x24606a, { x: 0.45, y: 1.95, seg: 7, top: 0x4c9278 }); },
  cypress(b) {
    b.cyl('paint', 0.16, 0.2, 0.16, C.ivory, { y: 0.08, seg: 8 }); b.torus('metal', 0.165, 0.014, C.brass, { y: 0.15, rx: Math.PI / 2, seg: 16, tseg: 4 });
    const t = [[0.33, 0.24, 0.42], [0.27, 0.185, 0.4], [0.21, 0.13, 0.38], [0.15, 0.03, 0.46]]; let y = 0.16;
    for (const [r0, r1, h] of t) { b.cyl('paint', r1, r0, h, dark, { y: y + h / 2, seg: 10, top: lit }); b.cyl('paint', r0 * 0.99, r0 * 0.8, 0.05, 0x0b2c32, { y: y - 0.01, seg: 10 }); y += h * 0.9; }
    b.ball('metal', 0.035, C.brass, { y: y + 0.09, seg: 8 });
  },
  pompom(b) {
    b.cyl('paint', 0.2, 0.15, 0.24, C.ivory, { y: 0.12, seg: 8 }); b.cyl('metal', 0.215, 0.205, 0.03, C.brass, { y: 0.235, seg: 8 });
    b.cyl('paint', 0.03, 0.04, 1.2, C.wood, { y: 0.8, seg: 6 });
    b.ball('paint', 0.36, dark, { y: 0.66, seg: 14, top: lit, sy: 0.86 }); b.ball('paint', 0.25, mid, { y: 1.16, seg: 12, top: lit, sy: 0.9 }); b.ball('paint', 0.15, mid, { y: 1.52, seg: 10, top: 0x6ab87c });
  },
  elm(b) {
    b.cyl('paint', 0.06, 0.11, 0.8, C.wood, { y: 0.4, seg: 7 }); b.cyl('paint', 0.03, 0.05, 0.5, C.wood, { x: 0.16, y: 0.72, rz: -0.6, seg: 5 }); b.cyl('paint', 0.03, 0.05, 0.5, C.wood, { x: -0.15, y: 0.72, z: 0.06, rz: 0.55, seg: 5 });
    for (const [x, y, z, r] of [[0, 1.35, 0, 0.52], [0.34, 1.08, 0.1, 0.38], [-0.33, 1.1, 0.12, 0.4], [0.05, 1.05, 0.36, 0.34], [-0.05, 1.08, -0.34, 0.36], [0.12, 1.72, -0.02, 0.32]]) b.ball('paint', r, dark, { x, y, z, seg: 11, sy: 0.82, top: lit });
  },
  dead(b) {
    const w = 0x4a3e4c, w2 = 0x8a7a84; b.cyl('paint', 0.05, 0.11, 0.8, w, { y: 0.4, seg: 6, top: w2 });
    for (const [x0, y0, z0, x1, y1, z1, r] of [[0, 0.75, 0, 0.34, 1.35, 0.1, 0.04], [0, 0.7, 0, -0.36, 1.2, -0.08, 0.04], [0, 0.78, 0, 0.02, 1.6, -0.2, 0.036], [0.22, 1.12, 0.06, 0.5, 1.3, 0.24, 0.022], [-0.24, 1.02, -0.05, -0.3, 1.48, 0.12, 0.022], [0.02, 1.28, -0.12, 0.26, 1.72, -0.26, 0.02], [-0.3, 1.1, -0.06, -0.58, 1.26, -0.2, 0.018]]) b.pipe('paint', [[x0, y0, z0], [(x0 + x1) / 2 + 0.03, (y0 + y1) / 2 - 0.05, (z0 + z1) / 2], [x1, y1, z1]], r, w, { rseg: 5, seg: 4, top: w2 });
  },
  pole(b) {
    b.cyl('paint', 0.035, 0.05, 2.3, 0x5a4440, { y: 1.15, seg: 6 }); for (const [y, l] of [[2.1, 0.9], [1.86, 0.66]]) { b.box('paint', l, 0.05, 0.05, 0x6a4e46, { y }); for (const x of [-0.42, -0.22, 0.22, 0.42]) b.cyl('metal', 0.022, 0.03, 0.06, C.shine, { x: x * l / 0.9, y: y + 0.05, seg: 6 }); }
  },
  bush(b) { for (const [x, z, r] of [[0, 0, 0.2], [0.2, 0.06, 0.14], [-0.18, 0.08, 0.15]]) b.ball('paint', r, dark, { x, z, y: r * 0.55, seg: 9, sy: 0.8, top: lit }); },
};

/** The same drawings with fewer facets and no trimmings: what a tree looks like to its own shadow. */
class Lean extends Builder {
  box(ch, w, h, d, c, o) { return ch === 'paint' ? super.box(ch, w, h, d, c, o) : this; }
  cyl(ch, rt, rb, h, c, o = {}) { return ch === 'paint' && h > 0.06 ? super.cyl(ch, rt, rb, h, c, { ...o, seg: Math.min(6, o.seg || 6), open: true, top: undefined }) : this; }
  ball(ch, r, c, o = {}) { return ch === 'paint' ? super.ball(ch, r * 1.03, c, { ...o, seg: 7, top: undefined }) : this; }
  torus() { return this; }
  pipe(ch, pts, r, c, o = {}) { return super.pipe(ch, pts, r, c, { ...o, rseg: 3, seg: 2, top: undefined }); }
}
let _phantom = null;
/** Casts for its originals and never appears itself. */
function shadowOf(k, places) {
  const b = new Lean(); KINDS[k](b); const src = b.build().children[0], n = places.count, im = new THREE.InstancedMesh(src.geometry, (_phantom = _phantom || new THREE.MeshBasicMaterial()), n);
  im.instanceMatrix = places.instanceMatrix; im.name = 'tree-shadow'; im.castShadow = true; im.frustumCulled = false; im.onBeforeRender = () => { im.count = 0; }; im.onBeforeShadow = () => { im.count = n; }; return im;
}

/** keep: circles the set dresser has claimed, [{x, z, r}] */
export function createTrees(shared, map, T, shore, keep = []) {
  const R = seeded(map.w * 7 + map.key.length * 131), put = {}, group = new THREE.Group(); const add = (k, x, z, s, y = 0) => (put[k] = put[k] || []).push([x, y, z, R() * 6.28, s]);
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (map.tiles[y][x] === 'tree') {
    const k = T.trees[(R() * T.trees.length) | 0]; add(k, x + (R() - 0.5) * 0.12, y + (R() - 0.5) * 0.12, 0.92 + R() * 0.26);
    if (T.style !== 1 && R() > 0.4) add('bush', x + (R() > 0.5 ? 0.34 : -0.34), y + 0.3, 0.7 + R() * 0.3);
  }
  // the woods beyond the lawn: thick at the margins, clear of roads and water, drawn a little darker by the ground's vignette
  const roads = map.paths.map(p => ({ x: p.pts[0][0], y: p.pts[0][1], dx: p.seg[0].dx, dy: p.seg[0].dy }));
  for (let i = 0, tries = 0; i < T.forest && tries < T.forest * 12; tries++) {
    const x = -13 + R() * (map.w + 26), z = -12 + R() * (map.h + 22), out = Math.max(-0.5 - x, x - map.w + 0.5, -0.5 - z, z - map.h + 0.5);
    if (out < 1.1 || R() > 0.25 + out * 0.12) continue;
    if (shore.any && shore.at(x, z) > -1.3) continue;
    if (roads.some(r => (r.dx ? Math.abs(z - r.y) < 1.4 && (x - r.x) * r.dx < 1 : Math.abs(x - r.x) < 1.4 && (z - r.y) * r.dy < 1))) continue;
    if (keep.some(k => Math.hypot(k.x - x, k.z - z) < k.r + 0.5)) continue;
    if (map.theme === 'ashes' && z < -1 && z > -5) continue;
    if (z > map.h && out < 2.2) continue;                                         // keep the footlights clear
    const k = T.trees[(R() * T.trees.length) | 0]; add(k, x, z, 1 + R() * 0.55); i++;
  }
  // and a dark treeline further out, so that a low camera never meets a bare horizon
  if (T.forest && T.style !== 1) for (let i = 0, tries = 0; i < 170 && tries < 2000; tries++) {
    const a = R() * 6.283, d = 30 + R() * R() * 58, x = map.w / 2 + Math.cos(a) * d * 1.15, z = map.h / 2 + Math.sin(a) * d; if (z > map.h + 6 || (shore.any && shore.at(x, z) > -2) || (x > 58 || x < -40)) continue;
    add('far', x, z, 1 + R() * 0.9); i++;
  }
  const c = new THREE.Color(), spots = [];
  for (const k of Object.keys(put)) {
    const b = new Builder(); KINDS[k](b); const list = instanced(b, put[k].length, { material: foliage(shared) });
    put[k].forEach(([x, y, z, ry, s], i) => {
      setInst(list, i, x, y, z, ry, s); if (k !== 'far') spots.push([x, z, s * (k === 'elm' ? 1.0 : k === 'pole' ? 0.3 : 0.62)]);
      c.set(T.treeTint[(R() * T.treeTint.length) | 0]).multiplyScalar(0.82 + R() * 0.36); for (const im of list) if (im.name === 'paint') im.setColorAt(i, c);
    });
    for (const im of list) { im.castShadow = false; im.computeBoundingSphere(); group.add(im); }
    if (k !== 'far') group.add(shadowOf(k, list[0]));                                 // the far woods stand beyond the lamp
  }
  // one draw call of soft contact shade under everything planted
  if (spots.length) { const s = blobs(spots.length); spots.forEach(([x, z, r], i) => s.set(i, x, z, r)); s.mesh.instanceMatrix.needsUpdate = true; group.add(s.mesh); }
  return { group, dispose() { group.traverse(o => { if (o.isInstancedMesh) { if (o.name !== 'blob') o.geometry.dispose(); o.dispose(); } }); } };
}

let _blobGeo = null, _blobMat = null;
/** Soft dark discs that seat things on the ground at every quality level. */
export function blobs(n) {
  _blobGeo = _blobGeo || new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  _blobMat = _blobMat || new THREE.MeshBasicMaterial({ map: softTexture(), color: 0x050a1e, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const mesh = new THREE.InstancedMesh(_blobGeo, _blobMat, n); mesh.frustumCulled = false; mesh.renderOrder = -2; mesh.name = 'blob'; const m = new THREE.Matrix4(); m.elements[13] = 0.018;
  return { mesh, set(i, x, z, r) { const e = m.elements; e[0] = r; e[10] = r; e[5] = 1; e[12] = x; e[14] = z; mesh.setMatrixAt(i, m); } };
}
