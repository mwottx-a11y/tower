// Solid little things that fly about: corks, baseballs, coins, badges, lumps of ash, and shirts.
// One InstancedMesh per kind, simulated on the CPU in flat arrays (gravity, a bounce, a tumble, a dignified exit).
import * as THREE from 'three';
import { Builder, C } from '../kit.js';

const N = 18;   // floats per body
const X = 0, Y = 1, Z = 2, VX = 3, VY = 4, VZ = 5, RX = 6, RY = 7, RZ = 8, WX = 9, WY = 10, WZ = 11, AGE = 12, LIFE = 13, SIZE = 14, REST = 15, PH = 16, DROP = 17;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

const bake = b => b.build().children[0].geometry;

function shirtGeometry() {
  // A dress shirt laid out flat in the xz plane, finely enough divided to billow. Vertex colours darken seams and whiten collar and placket.
  const pos = [], col = [], idx = [];
  const grid = (nx, nz, at, tint) => {
    const base = pos.length / 3;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const [x, y, z] = at(i / nx, j / nz); pos.push(x, y, z); const t = tint(i / nx, j / nz); col.push(t, t, t); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i; idx.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); }
  };
  grid(6, 6, (u, v) => { const w = 0.27 + 0.035 * Math.abs(v - 0.55); return [(u - 0.5) * 2 * w, 0.02 * Math.cos((u - 0.5) * 3), v * 0.78 - 0.36 - (v === 0 ? 0.05 * (1 - Math.abs(u - 0.5) * 2) : 0)]; }, (u, v) => (u < 0.01 || u > 0.99 || v > 0.99 ? 0.6 : 0.9));
  for (const s of [-1, 1]) grid(4, 2, (u, v) => { const a = 0.62, L = 0.44 * u; const cx = 0.25 + Math.cos(a) * L - Math.sin(a) * (v - 0.5) * 0.17, cz = -0.27 + Math.sin(a) * L + Math.cos(a) * (v - 0.5) * 0.17; return [s * cx, 0.008, cz]; }, u => (u > 0.8 ? 1.12 : 0.8));
  grid(1, 5, (u, v) => [(u - 0.5) * 0.055, 0.034, v * 0.72 - 0.32], () => 1.12);                                      // placket
  for (const s of [-1, 1]) grid(1, 1, (u, v) => [s * (0.015 + u * 0.13), 0.05, -0.42 + v * (0.12 - u * 0.03) + u * 0.02], () => 1.18);   // collar points
  for (let k = 0; k < 4; k++) { const b = pos.length / 3, z = -0.2 + k * 0.15; pos.push(-0.014, 0.042, z, 0.014, 0.042, z, 0, 0.042, z + 0.024); for (let i = 0; i < 9; i++) col.push(0.12); idx.push(b, b + 2, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const corkGeometry = () => bake(new Builder().cyl('paint', 0.05, 0.042, 0.1, 0xd9a566, { y: 0, seg: 8 }).cyl('paint', 0.062, 0.058, 0.05, 0xe8bf85, { y: 0.07, seg: 8 }).cyl('paint', 0.052, 0.052, 0.012, C.gold, { y: 0.03, seg: 8 }));
const baseballGeometry = () => bake(new Builder().ball('paint', 0.07, 0xfffaf0, { seg: 9 }).torus('paint', 0.06, 0.008, C.blood, { x: 0.035, ry: 1.57, seg: 9, tseg: 3 }).torus('paint', 0.06, 0.008, C.blood, { x: -0.035, ry: 1.57, seg: 9, tseg: 3 }));
const coinGeometry = () => bake(new Builder().cyl('metal', 0.075, 0.075, 0.018, C.gold, { rx: Math.PI / 2, seg: 14 }).cyl('metal', 0.05, 0.05, 0.026, 0xfff0b0, { rx: Math.PI / 2, seg: 10 }));
const badgeGeometry = () => { const p = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.06 : 0.13; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return bake(new Builder().extrude('metal', p, 0.02, C.brass).cyl('metal', 0.045, 0.045, 0.034, C.silver, { rx: Math.PI / 2, seg: 10 })); };
const clodGeometry = () => { const g = new THREE.IcosahedronGeometry(0.07, 0); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const s = 0.75 + ((Math.floor(i / 3) * 37) % 11) / 22; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = s; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const slabGeometry = () => bake(new Builder().box('paint', 0.085, 0.035, 0.34, 0xffffff, {}));            // a piano key, a coffin board, a molar: it depends who is dying
const golfGeometry = () => bake(new Builder().ball('paint', 0.06, 0xffffff, { seg: 10 }));

class Pool {
  constructor(geo, mat, cap, o, instantCap = 0) {
    this.cap = cap; this.o = o; this.a = new Float32Array(cap * N); this.i = 0; this.live = 0;
    this.mesh = new THREE.InstancedMesh(geo, mat, cap + instantCap); this.mesh.frustumCulled = false; this.mesh.castShadow = !!o.shadow; this.mesh.count = 0; this.mesh.visible = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.mesh.setColorAt(0, _c.set(0xffffff)); this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.col = new Float32Array(cap * 3).fill(1); this.max = cap + instantCap; this.n = 0;
    for (let i = 0; i < cap; i++) this.a[i * N + LIFE] = 0;
    if (o.fx) { this.fx = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 3), 3); this.fx.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aFx', this.fx); }
  }
  spawn(x, y, z, vx, vy, vz, life, size = 1, c = null, floor = 0) {
    const i = this.i, k = i * N, a = this.a; this.i = (i + 1) % this.cap;
    a[k + X] = x; a[k + Y] = y; a[k + Z] = z; a[k + VX] = vx; a[k + VY] = vy; a[k + VZ] = vz;
    a[k + RX] = Math.random() * 6.28; a[k + RY] = Math.random() * 6.28; a[k + RZ] = Math.random() * 6.28;
    const w = this.o.spin; a[k + WX] = (Math.random() - 0.5) * w; a[k + WY] = (Math.random() - 0.5) * w; a[k + WZ] = (Math.random() - 0.5) * w;
    a[k + AGE] = 0; a[k + LIFE] = life; a[k + SIZE] = size; a[k + REST] = 0; a[k + PH] = Math.random() * 6.28; a[k + DROP] = floor;
    if (c) { this.col[i * 3] = c.r; this.col[i * 3 + 1] = c.g; this.col[i * 3 + 2] = c.b; } else this.col[i * 3] = this.col[i * 3 + 1] = this.col[i * 3 + 2] = 1;
  }
  begin() { this.n = 0; }
  /** Draw one instance this frame at an explicit pose (corks in flight, shirts draped over somebody). */
  pose(x, y, z, rx, ry, rz, size, c = null, ph = 0, flutter = 0, droop = 0) {
    if (this.n >= this.max) return;
    const n = this.n++;
    _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.setScalar(size)); _m.toArray(this.mesh.instanceMatrix.array, n * 16);
    const ic = this.mesh.instanceColor.array; if (c) { ic[n * 3] = c.r; ic[n * 3 + 1] = c.g; ic[n * 3 + 2] = c.b; } else ic[n * 3] = ic[n * 3 + 1] = ic[n * 3 + 2] = 1;
    if (this.fx) { const f = this.fx.array; f[n * 3] = ph; f[n * 3 + 1] = flutter; f[n * 3 + 2] = droop; }
  }
  /** Step the loose bodies and finish the frame. */
  end(dt) {
    const a = this.a, o = this.o, dt2 = Math.min(dt, 0.05), sh = o.fx;
    for (let i = 0; i < this.cap; i++) {
      const k = i * N; if (a[k + LIFE] <= 0) continue;
      const age = (a[k + AGE] += dt2), left = a[k + LIFE] - age;
      if (left <= 0) { a[k + LIFE] = 0; continue; }
      const floor = o.floor + a[k + DROP];
      if (!a[k + REST]) {
        a[k + VY] += o.grav * dt2;
        if (sh) {     // cloth: terminal velocity and a falling-leaf sway
          const d = Math.exp(-2.6 * dt2); a[k + VX] *= d; a[k + VZ] *= d; if (a[k + VY] < 0) a[k + VY] = Math.max(a[k + VY], -1.5);
          a[k + X] += Math.sin(age * 3.1 + a[k + PH]) * 0.5 * dt2; a[k + Z] += Math.cos(age * 2.6 + a[k + PH]) * 0.4 * dt2;
        }
        a[k + X] += a[k + VX] * dt2; a[k + Y] += a[k + VY] * dt2; a[k + Z] += a[k + VZ] * dt2;
        a[k + RX] += a[k + WX] * dt2; a[k + RY] += a[k + WY] * dt2; a[k + RZ] += a[k + WZ] * dt2;
        if (a[k + Y] < floor && a[k + VY] < 0) {
          a[k + Y] = floor;
          if (sh || a[k + VY] > -0.7) { a[k + REST] = 1; }
          else { a[k + VY] *= -o.bounce; a[k + VX] *= 0.6; a[k + VZ] *= 0.6; a[k + WX] *= 0.6; a[k + WZ] *= 0.6; }
        }
      } else if (sh || o.lie) {   // settle flat
        const e = Math.min(1, dt2 * 9), rx = Math.round(a[k + RX] / Math.PI) * Math.PI + (o.lie ? Math.PI / 2 : 0), rz = Math.round(a[k + RZ] / Math.PI) * Math.PI;
        a[k + RX] += ((o.lie ? 1.5708 : rx) - a[k + RX]) * e; a[k + RZ] += ((o.lie ? 0 : rz) - a[k + RZ]) * e;
      } else { a[k + X] += a[k + VX] * dt2; a[k + Z] += a[k + VZ] * dt2; const d = Math.exp(-5 * dt2); a[k + VX] *= d; a[k + VZ] *= d; }
      const c = this.col, grow = sh ? Math.min(1, age * 7 + 0.25) : 1, size = a[k + SIZE] * grow * Math.min(1, left * 3.5);
      _c.r = c[i * 3]; _c.g = c[i * 3 + 1]; _c.b = c[i * 3 + 2];
      this.pose(a[k + X], a[k + Y], a[k + Z], a[k + RX], a[k + RY], a[k + RZ], size, _c, a[k + PH], a[k + REST] ? 0.12 : 1, a[k + REST] ? 0.25 : 0);
    }
    const m = this.mesh; m.count = this.n; m.visible = this.n > 0;
    if (this.n) {
      const im = m.instanceMatrix, ic = m.instanceColor; im.clearUpdateRanges(); im.addUpdateRange(0, this.n * 16); im.needsUpdate = true; ic.clearUpdateRanges(); ic.addUpdateRange(0, this.n * 3); ic.needsUpdate = true;
      if (this.fx) { this.fx.clearUpdateRanges(); this.fx.addUpdateRange(0, this.n * 3); this.fx.needsUpdate = true; }
    }
  }
  clear() { for (let i = 0; i < this.cap; i++) this.a[i * N + LIFE] = 0; this.n = 0; this.mesh.count = 0; this.mesh.visible = false; }
}

export class Debris {
  constructor(scene) {
    this.time = { value: 0 };
    // Our own materials: sharing the kit's with instanced meshes would make three.js swap shader programs every draw.
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), metal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.8, emissive: 0x6a4410, emissiveIntensity: 0.8 });
    const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide });
    cloth.onBeforeCompile = sh => {
      sh.uniforms.uT = this.time;
      sh.vertexShader = 'attribute vec3 aFx; uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float ph = aFx.x + uT * 9.0;
        transformed.y += aFx.y * (sin(position.x * 6.0 + ph) * 0.045 + sin(position.z * 7.0 + ph * 1.3) * 0.045);
        transformed.y -= aFx.z * (position.x * position.x * 2.6 + position.z * position.z * 1.5);
        transformed.xz *= 1.0 - aFx.z * 0.22 * length(position.xz);`);
      // Silk holds a little of the party's light, so the pastels stay pastel at midnight.
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += min(diffuseColor.rgb, vec3(1.0)) * 0.13;');
    };
    this.corks = new Pool(corkGeometry(), paint, 48, { grav: -9, bounce: 0.45, floor: 0.06, spin: 26 }, 64);
    this.golf = new Pool(golfGeometry(), paint, 8, { grav: -9, bounce: 0.6, floor: 0.06, spin: 10 }, 16);
    this.balls = new Pool(baseballGeometry(), paint, 32, { grav: -8, bounce: 0.6, floor: 0.07, spin: 18, shadow: true });
    this.coins = new Pool(coinGeometry(), metal, 128, { grav: -10, bounce: 0.4, floor: 0.06, spin: 22 });
    this.badges = new Pool(badgeGeometry(), metal, 12, { grav: -8, bounce: 0.35, floor: 0.04, spin: 14, lie: true, shadow: true });
    this.clods = new Pool(clodGeometry(), paint, 128, { grav: -8, bounce: 0.25, floor: 0.04, spin: 12 });
    this.slabs = new Pool(slabGeometry(), paint, 72, { grav: -7.5, bounce: 0.35, floor: 0.03, spin: 15, shadow: true });
    this.shirts = new Pool(shirtGeometry(), cloth, 220, { grav: -5, floor: 0.07, spin: 9, fx: true, shadow: true }, 90);
    this.all = [this.corks, this.golf, this.balls, this.coins, this.badges, this.clods, this.slabs, this.shirts];
    for (const p of this.all) scene.add(p.mesh);
  }
  begin() { for (const p of this.all) p.begin(); }
  end(dt) { this.time.value += dt; for (const p of this.all) p.end(dt); }
  clear() { for (const p of this.all) p.clear(); }
}
