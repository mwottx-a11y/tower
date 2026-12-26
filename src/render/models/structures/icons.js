// Portraits for the build tray, taken from the models themselves in a small studio that is struck afterwards.
import { STRUCTS } from '../../../data/structures.js';
import { THREE } from '../../kit.js';
import { makeStructure, iconView } from '../structures.js';

const SIZE = 128, SHOT = 320;   // shot large, printed small: cheap and very smooth
let album = null;

/** Soft-box reflections so that brass looks like brass: a graded room with a few bright cards in it. */
function studioRoom(renderer) {
  const room = new THREE.Scene(), wall = new THREE.Mesh(new THREE.SphereGeometry(10, 16, 10), new THREE.MeshBasicMaterial({ side: THREE.BackSide, color: 0x33406e })); room.add(wall);
  const card = (c, k, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  card(0xfff0d0, 6, -4, 6, 4, 5, 4); card(0xbfd9ff, 5, 6, 3, -2, 3, 6); card(0xffc0a0, 3, 5, 1, 6, 3, 2); card(0xffffff, 4, 0, 8, 0, 4, 4); card(0x16336e, 1, 0, -8, 0, 14, 14);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(room, 0.03); pm.dispose();
  room.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return rt;
}
/**
 * makeIcons() -> Promise<{ key: dataURL, 'key:a': dataURL, 'key:b': dataURL }>, 128x128 PNG, transparent.
 * Uses its own renderer (any argument is ignored) and gives the page a breath between sittings. Taken once; later calls return the same album.
 * onProgress(done, total) is optional, for a loading bar. As a side effect every level-1 and level-3 tower is baked and ready to build.
 */
export function makeIcons(_renderer, onProgress) { return (album = album || shoot(onProgress).catch(e => { album = null; throw e; })); }

async function shoot(onProgress) {
  const jobs = []; for (const key of Object.keys(STRUCTS)) { jobs.push([key, key, 1, null]); if (STRUCTS[key].branch) for (const br of ['a', 'b']) jobs.push([key + ':' + br, key, 3, br]); }
  const canvas = document.createElement('canvas'), renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(SHOT, SHOT, false); renderer.setClearColor(0, 0); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const print = document.createElement('canvas'); print.width = print.height = SIZE; const ink = print.getContext('2d'); ink.imageSmoothingEnabled = true; ink.imageSmoothingQuality = 'high';
  const scene = new THREE.Scene(), env = studioRoom(renderer); scene.environment = env.texture; scene.environmentIntensity = 0.75;
  const key = new THREE.DirectionalLight(0xfff0d8, 2.6); key.position.set(-3, 6, 5); const rim = new THREE.DirectionalLight(0x9fc4ff, 2.4); rim.position.set(4, 3, -5); scene.add(key, rim, new THREE.HemisphereLight(0xcfe0ff, 0x6a4a78, 0.9));
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 40), box = new THREE.Box3(), v = new THREE.Vector3(), out = {};

  try {
    for (let i = 0; i < jobs.length; i++) {
      const [name, k, lvl, br] = jobs[i], g = makeStructure(k, lvl, br);
      for (let f = 0; f < 12; f++) g.userData.anim(null, 0.05, 4.95 + f * 0.05, null);     // let smoothed parts settle into a working pose
      const pool = g.getObjectByName('pool'); if (pool) g.remove(pool);
      scene.add(g); g.updateMatrixWorld(true);
      frame(cam, iconView(k), g, box, v);
      renderer.render(scene, cam); scene.remove(g); if (g.userData.dispose) g.userData.dispose();
      ink.clearRect(0, 0, SIZE, SIZE); ink.drawImage(canvas, 0, 0, SIZE, SIZE); out[name] = print.toDataURL('image/png');
      if (onProgress) onProgress(i + 1, jobs.length);
      await new Promise(r => setTimeout(r, 0));
    }
  } finally { env.dispose(); renderer.dispose(); renderer.forceContextLoss(); }
  return out;
}
/** Fit the thing to the frame by projecting its actual vertices, so tall towers and wide yards sit equally well. */
function frame(cam, view, g, box, v) {
  cam.fov = view.fov; const dir = v.set(view.pos[0] - view.target[0], view.pos[1] - view.target[1], view.pos[2] - view.target[2]).normalize().clone(); let target = new THREE.Vector3(...view.target), dist = 8;
  for (let pass = 0; pass < 4; pass++) {
    cam.position.copy(target).addScaledVector(dir, dist); cam.lookAt(target); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    g.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld).project(cam); if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y; } });
    const half = Math.max(x1 - x0, y1 - y0) / 2, tan = Math.tan(cam.fov * Math.PI / 360) * dist, right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
    target.addScaledVector(right, (x0 + x1) / 2 * tan).addScaledVector(up, (y0 + y1) / 2 * tan); dist *= half / 0.9;
  }
  cam.position.copy(target).addScaledVector(dir, dist); cam.lookAt(target); cam.updateMatrixWorld(true);
}
