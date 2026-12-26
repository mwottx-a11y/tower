// The chorus line. Sixty machines and a hundred guests are built, posed and looked up one at a time, as before, but they are drawn by
// the rank: every mesh that shares a geometry goes out in one instanced call, in the main pass and again in the shadow pass.
//
//   adopt(group)    take over the drawing of whatever in the group we know how to drill; the originals stay in the scene graph, unseen
//   dismiss(group)  forget them again
//   muster(camera, shadows)   once a frame, after matrices are up to date: gather places and poses (called from scene.onBeforeRender)
//
// Machines pose with real bones; their world matrices are copied into one texture for everybody. Figurines already share a pose atlas
// (models/enemies/rig.js), so they bring only the number of their slot. Anything with an unfamiliar material simply draws itself.
import { THREE, mats } from '../kit.js';
import { tinMats } from '../models/structures/tin.js';
import { toyMaterial } from '../models/enemies/rig.js';

const ROW = 64, IDENT = new THREE.Matrix4();

/** A copy of a material whose vertices find their bones by instance (aSlot) instead of by mesh. Its own shader edits, if any, come along. */
function seated(src, skinned) {
  const m = src.clone(), before = src.onBeforeCompile, key = src.customProgramCacheKey();
  m.name = src.name + ' (rank)';
  if (skinned) {
    m.onBeforeCompile = (sh, r) => {
      before.call(src, sh, r); let v = sh.vertexShader;
      if (v.includes('bindMatrix[3][0]')) v = v.replace('bindMatrix[3][0]', 'aSlot');
      else v = v.replace('#include <skinbase_vertex>', 'mat4 joint = getBoneMatrix(aSlot + skinIndex.x);').replace('#include <skinnormal_vertex>', 'objectNormal = mat3(joint) * objectNormal;').replace('#include <skinning_vertex>', 'transformed = (joint * vec4(transformed, 1.)).xyz;');
      sh.vertexShader = 'attribute float aSlot;\n' + v;
    };
    m.customProgramCacheKey = () => key + '|rank';
  } else { m.onBeforeCompile = before; m.customProgramCacheKey = () => key; }
  return m;
}
const twins = new Map();
const twin = (src, skinned) => { let m = twins.get(src); if (!m) twins.set(src, (m = seated(src, skinned))); return m; };
let _depth = null; const plainDepth = () => (_depth = _depth || new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));

/** One geometry, many places. Counts differ between passes: only those in view are drawn, but all of them cast. */
class Rank extends THREE.InstancedMesh {
  constructor(geo, mat, cap, skeleton) {
    super(geo, mat, cap); this.frustumCulled = false; this.matrixAutoUpdate = false; this.cap = cap; this.front = this.all = 0; this.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (skeleton) { this.isSkinnedMesh = true; this.skeleton = skeleton; this.bindMatrix = IDENT; this.bindMatrixInverse = IDENT; }
  }
  onBeforeRender() { this.count = this.front; }
  onBeforeShadow() { this.count = this.all; }
}

export function createTroupe(parent) {
  const box = new THREE.Group(); box.name = 'troupe'; box.matrixAutoUpdate = false; parent.add(box);
  const T = tinMats(), K = mats(), bins = new Map(), seats = new Map();
  // everybody's bones, one after another, rewritten from the top each frame
  let bones = 0, data = new Float32Array(ROW * 8 * 16), tex = null;
  const skeleton = { boneTexture: null, boneMatrices: null, bones: [], update() {}, computeBoneTexture() {} };
  function table(n) {
    if (tex && n * 16 <= data.length) return;
    const rows = Math.max(8, Math.ceil(n * 1.25 / ROW)); data = new Float32Array(ROW * rows * 16); if (tex) tex.dispose();
    tex = new THREE.DataTexture(data, ROW * 4, rows, THREE.RGBAFormat, THREE.FloatType); skeleton.boneTexture = tex; skeleton.boneMatrices = data;
  }
  table(1);

  function kind(m) {
    if (!m.isMesh || m.isInstancedMesh || Array.isArray(m.material)) return null;
    if (m.material === toyMaterial()) return 'toy';
    if (m.isSkinnedMesh) return m.material === T.moving || m.material === T.glassMoving ? 'bones' : null;
    return m.material === T.still || m.material === K.glass || m.name === 'pool' ? 'still' : null;
  }
  function room(bin, n) {
    const k = bin.rank; if (n <= k.cap) return; let cap = k.cap; while (cap < n) cap *= 2; k.dispose(); k.cap = cap;
    k.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16).setUsage(THREE.DynamicDrawUsage); if (bin.slot) seatAttr(bin, cap); if (bin.how === 'bones') still(k);
  }
  function seatAttr(bin, cap) { bin.slot = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1).setUsage(THREE.DynamicDrawUsage); bin.rank.geometry.setAttribute('aSlot', bin.slot); }
  const still = k => { for (let i = 0; i < k.cap; i++) IDENT.toArray(k.instanceMatrix.array, i * 16); k.instanceMatrix.needsUpdate = true; };      // bones carry the whole transform already
  function binFor(m, how) {
    const id = m.geometry.uuid + m.material.uuid; let bin = bins.get(id); if (bin) return bin;
    let geo = m.geometry; if (how !== 'still') { geo = new THREE.BufferGeometry(); geo.setIndex(m.geometry.index); for (const k in m.geometry.attributes) geo.setAttribute(k, m.geometry.attributes[k]); geo.name = m.geometry.name; }
    const k = new Rank(geo, twin(m.material, how !== 'still'), 8, how === 'still' ? null : how === 'toy' ? m.skeleton : skeleton);
    k.name = 'rank-' + (m.geometry.name || m.name || how); k.castShadow = m.castShadow; k.receiveShadow = m.receiveShadow; k.renderOrder = m.renderOrder; k.visible = false;
    if (k.castShadow) k.customDepthMaterial = m.customDepthMaterial ? twin(m.customDepthMaterial, true) : plainDepth();
    let ball = m.boundingSphere; if (!ball) { if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); ball = m.geometry.boundingSphere; }
    bin = { id, how, rank: k, src: m.material, list: [], slot: null, moved: false, reseated: false, c: ball.center, r: ball.radius }; if (how !== 'still') seatAttr(bin, 8); if (how === 'bones') still(k);
    bins.set(id, bin); shelf(k).add(k); return bin;
  }
  /** Ranks stand together by costume, so the shadow pass (which draws in scene order) seldom changes program. */
  function shelf(k) { const d = k.customDepthMaterial, n = d ? d.uuid : ''; let g = box.children.find(q => q.name === n); if (!g) { g = new THREE.Group(); g.name = n; g.matrixAutoUpdate = false; box.add(g); } return g; }
  function adopt(g) {
    if (seats.has(g)) return; const mine = []; seats.set(g, mine);
    g.traverse(m => { const how = kind(m); if (!how) return; const bin = binFor(m, how), e = { bin, mesh: m, root: g, bones: how === 'bones' ? m.skeleton.bones : null, on: false, seen: false }; bin.list.push(e); mine.push(e); if (e.bones) bones += e.bones.length; m.layers.disableAll(); if (m.name !== 'pool') { m.updateMatrix(); m.matrixAutoUpdate = false; } });      // the group moves, and the bones; the mesh itself never does
    table(bones);
  }
  function dismiss(g) {
    const mine = seats.get(g); if (!mine) return; seats.delete(g);
    for (const e of mine) { const l = e.bin.list, i = l.indexOf(e); if (i >= 0) { l[i] = l[l.length - 1]; l.pop(); } if (e.bones) bones -= e.bones.length; e.mesh.layers.set(0); e.mesh.matrixAutoUpdate = true; }
  }

  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), ball = new THREE.Sphere(); let at = 0;
  /** Give member e place i in the rank. Most of the board stands still most of the time, so note whether anything actually changed. */
  function put(bin, e, i) {
    let slot = 0;
    if (bin.how === 'bones') { if (!e.placed) { e.placed = true; e.at = at; for (const b of e.bones) { data.set(b.matrixWorld.elements, at * 16); at++; } } slot = e.at; }
    else {
      const a = bin.rank.instanceMatrix.array, m = e.mesh.matrixWorld.elements, o = i * 16; let same = !bin.moved;
      if (same) for (let k = 0; k < 15; k++) if (a[o + k] !== Math.fround(m[k])) { same = false; break; }
      if (!same) { a.set(m, o); bin.moved = true; } if (bin.slot) slot = e.mesh.bindMatrix.elements[12];
    }
    if (bin.slot && bin.slot.array[i] !== slot) { bin.slot.array[i] = slot; bin.reseated = true; }
  }
  function muster(camera, shadows) {
    fr.setFromProjectionMatrix(pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); at = 0;
    for (const bin of bins.values()) {
      const L = bin.list, k = bin.rank; if (!L.length) { k.visible = false; continue; } room(bin, L.length); let n = 0, rest = 0;
      for (let i = 0; i < L.length; i++) {
        const e = L[i], m = e.mesh, ours = m.material === bin.src; m.layers.mask = ours ? 0 : 1; e.on = ours && m.visible && e.root.visible; e.seen = e.placed = false; if (!e.on) continue;
        ball.center.copy(bin.c).applyMatrix4(m.matrixWorld); ball.radius = bin.r * 1.2; e.seen = fr.intersectsSphere(ball); if (e.seen) put(bin, e, n++); else rest++;
      }
      k.front = n; if (rest && shadows && k.castShadow) for (let i = 0; i < L.length; i++) { const e = L[i]; if (e.on && !e.seen) put(bin, e, n++); }
      k.all = n; k.visible = n > 0; if (bin.moved) { k.instanceMatrix.needsUpdate = true; bin.moved = false; } if (bin.reseated) { bin.slot.needsUpdate = true; bin.reseated = false; }
    }
    if (at) tex.needsUpdate = true;
  }
  return { adopt, dismiss, muster, bins };
}
