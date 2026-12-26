// Calling cards: a small portrait of everybody, cut from their own model, for the guest list.
import { THREE } from '../../kit.js';
import { ENEMY_KEYS } from '../../../data/enemies.js';
import { makeEnemy, makeHero } from './index.js';

//            yaw, look-at height, half-height of frame, camera pitch, (en) — a flattering angle for each
const SITTING = {
  crasher: [0.45, 0.62, 0.46], ashman: [0.5, 0.55, 0.46], flapper: [0.5, 0.62, 0.46], bat: [0.35, 1.12, 0.52], oldmoney: [0.4, 0.66, 0.56], polo: [0.75, 0.68, 0.66], wolf: [0.45, 0.6, 0.48], agent: [0.4, 0.6, 0.46], drowned: [0.35, 0.56, 0.47],
  broker: [0.45, 0.58, 0.47], hearse: [0.7, 0.48, 0.66], dowager: [0.45, 0.68, 0.64], klipspringer: [0.45, 1.05, 1.0], fouldust: [0.3, 1.5, 1.15], wolfsheim: [0.4, 1.45, 0.9], biloxi: [0.35, 1.45, 1.34], tom: [0.35, 1.65, 0.85], hero: [0.4, 0.66, 0.46],
};
let done = null;
const breathe = () => new Promise(r => setTimeout(r, 0));

async function sit(size) {
  const out = {}, W = size * 2;
  let R; try { R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return out; }
  try {
    R.setPixelRatio(1); R.setSize(W, W, false); R.setClearColor(0, 0); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.25;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 40);
    scene.add(new THREE.HemisphereLight(0xc8d8ff, 0x4a4468, 1.7));
    const key = new THREE.DirectionalLight(0xfff0d8, 2.4), rim = new THREE.DirectionalLight(0x8fb4ff, 2.6); key.position.set(2.5, 3, 4); rim.position.set(-4, 3, -3); scene.add(key, rim);
    const card = document.createElement('canvas'); card.width = card.height = size; const x = card.getContext('2d'); x.imageSmoothingQuality = 'high';
    for (const k of [...ENEMY_KEYS, 'hero']) {
      const g = k === 'hero' ? makeHero() : makeEnemy(k), big = g.userData.big, pose = SITTING[k] || [0.4, 0.6, 0.5], yaw = pose[0], y = pose[1] * big, half = pose[2] * big;
      g.traverse(o => { o.castShadow = o.receiveShadow = false; });
      scene.add(g); g.userData.memory.off = 0.9; for (let i = 0; i < 16; i++) g.userData.anim(null, 1 / 30, 1.1, null);
      const d = half * 1.08 / Math.tan(cam.fov * Math.PI / 360); cam.position.set(Math.sin(yaw) * d * 0.97, y + d * 0.24, Math.cos(yaw) * d * 0.97); cam.lookAt(0, y, 0); cam.updateMatrixWorld();
      R.render(scene, cam); x.clearRect(0, 0, size, size); x.drawImage(R.domElement, 0, 0, size, size); out[k] = card.toDataURL('image/png');
      scene.remove(g); await breathe();
    }
  } catch (e) { console.warn('portraits: ' + e.message); } finally { R.dispose(); R.forceContextLoss(); }
  return out;
}
/** Resolves to { enemyKey: dataURL } (plus `hero`), 96x96, transparent. Rendered once, then remembered. */
export function portraitIcons() { return (done = done || sit(96)); }
