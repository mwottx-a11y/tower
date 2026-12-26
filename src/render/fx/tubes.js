// The pneumatic network: brass-collared glass arcs from every structure to its parent, and the capsules that glide inside them.
// Geometry is rebuilt only when the forest changes; a capsule's height is found from the same arc the glass was bent along.
import * as THREE from 'three';
import { C } from '../kit.js';
import { PREMUL } from './particles.js';

const R = 0.07, SEG = 18, RAD = 7;

const GLASS_VERT = /* glsl */`
  attribute vec2 aK; attribute vec3 aInfo;     // aK: distance along, 0..1 along. aInfo: birth time, live (reaches the house), length
  varying vec3 vN, vV; varying vec2 vK; varying vec3 vI;
  void main() { vec4 mv = viewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; vK = aK; vI = aInfo; gl_Position = projectionMatrix * mv; }`;
const GLASS_FRAG = /* glsl */`
  uniform float uT;
  varying vec3 vN, vV; varying vec2 vK; varying vec3 vI;
  void main() {
    if (vK.y > (uT - vI.x) * 2.6) discard;                          // new glass is drawn out from the house
    vec3 n = normalize(vN), v = normalize(vV); float f = 1.0 - abs(dot(n, v)), rim = f * f;
    float spec = pow(max(dot(n, normalize(v + normalize(vec3(-0.35, 0.8, 0.45)))), 0.0), 60.0);
    float breath = vI.y * pow(0.5 + 0.5 * sin(vK.x * 2.2 + uT * 2.4), 10.0);
    vec3 c = mix(vec3(0.34, 0.62, 0.78), vec3(0.75, 0.93, 1.0), rim) * (0.16 + rim * 0.62) + vec3(0.8) * spec + vec3(0.25, 0.75, 0.66) * breath * 0.12;
    float a = 0.17 + rim * 0.4;
    c *= mix(0.55, 1.0, vI.y); gl_FragColor = vec4(c * 0.8, a);
    #include <colorspace_fragment>
  }`;

export class Tubes {
  constructor(scene, view) {
    this.view = view; this.hash = null; this.ends = new Map(); this.edges = new Map(); this.uT = { value: 0 };
    this.glass = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { uT: this.uT }, vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, ...PREMUL }));
    this.brass = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: C.brass, roughness: 0.3, metalness: 0.75, emissive: 0x3a2408, emissiveIntensity: 0.55 }));
    this.brass.castShadow = true; this.glass.renderOrder = 4; this.glass.frustumCulled = this.brass.frustumCulled = false; this.glass.visible = this.brass.visible = false;
    this.glass.name = 'fx-tube-glass'; this.brass.name = 'fx-tube-brass';
    scene.add(this.glass, this.brass);
  }
  clear() { this.hash = null; this.edges.clear(); this.ends.clear(); this.glass.visible = this.brass.visible = false; }

  /** Cheap per-frame check; rebuilds when anything was built, sold, moved or re-parented (or its model has only now appeared). */
  sync(s, dt) {
    this.uT.value += dt;
    let h = s.structs.length | 0;
    for (let i = 0; i < s.structs.length; i++) {
      const st = s.structs[i];
      h = (Math.imul(h, 31) + st.id * 7 + (st.parent === null || st.parent === undefined ? -1 : st.parent) * 131 + st.x * 17 + st.y * 1009 + st.comp * 3 + st.lvl * 5 + (this.view && this.view.structObject && this.view.structObject(st.id) ? 65537 : 0)) | 0;
    }
    if (h !== this.hash) { const first = this.hash === null; this.hash = h; this.build(s, first); }
  }

  /** Where the tube plugs into a structure: its port, or a sensible spot above it. The house is met at its edge. */
  port(st, toward) {
    if (st.kind === 'hq') {
      const hw = st.w / 2 - 0.55, hh = st.h / 2 - 0.55, dx = toward.cx - st.cx, dy = toward.cy - st.cy;
      const k = Math.min(1, Math.min(hw / Math.max(1e-3, Math.abs(dx)), hh / Math.max(1e-3, Math.abs(dy))));
      return [st.cx + dx * k, 0.75, st.cy + dy * k];
    }
    const o = this.view && this.view.structObject ? this.view.structObject(st.id) : null, p = o && o.userData ? o.userData.port : null;
    if (Array.isArray(p) && p.length === 3) return [st.cx + p[0], (o.position.y || 0) + p[1], st.cy + p[2]];
    return [st.cx, st.size > 1 ? 0.8 : 0.55, st.cy];
  }

  build(s, first) {
    const by = new Map(); for (const st of s.structs) by.set(st.id, st);
    const old = this.edges; this.edges = new Map();
    const pos = [], nor = [], k2 = [], info = [], idx = [], bp = [], bn = [], bi = [];
    for (const st of s.structs) {
      if (st.parent === null || st.parent === undefined) continue;
      const pa = by.get(st.parent); if (!pa) continue;
      const a = this.port(pa, st), b = this.port(st, pa), dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz) || 0.01;
      const e = { ax: a[0], ay: a[1], az: a[2], bx: b[0], by: b[1], bz: b[2], h: 0.16 + 0.085 * len, len, kid: st.id, dad: pa.id, x0: pa.cx, y0: pa.cy, x1: st.cx, y1: st.cy };
      const prev = old.get(st.id); e.born = prev && prev.dad === e.dad && prev.x1 === e.x1 && prev.y1 === e.y1 ? prev.born : first ? -9 : this.uT.value;
      this.edges.set(st.id, e);
      const live = st.comp === 0 ? 1 : 0, arc = (k, o) => { o[0] = e.ax + dx * k; o[1] = e.ay + (e.by - e.ay) * k + e.h * 4 * k * (1 - k); o[2] = e.az + dz * k; };
      // Frame along the arc: `side` is constant (the arc lies in a vertical plane), `up` follows the bend.
      const sx = -dz / len, sz = dx / len, p = [0, 0, 0];
      const frame = k => { const sl = ((e.by - e.ay) + e.h * 4 * (1 - 2 * k)) / len, n = 1 / Math.hypot(1, sl); return [dx / len * n, sl * n, dz / len * n]; };
      const sweep = (P, Nn, I, extra, k0, k1, n, rad, r0, r1) => {
        const base = P.length / 3;
        for (let j = 0; j <= n; j++) {
          const k = k0 + (k1 - k0) * j / n, r = r0 + (r1 - r0) * j / n, t = frame(k); arc(k, p);
          const ux = -t[1] * dx / len, uy = Math.hypot(t[0], t[2]), uz = -t[1] * dz / len;
          for (let i = 0; i <= rad; i++) { const th = i / rad * 6.28318, c = Math.cos(th), q = Math.sin(th), nx = sx * c + ux * q, ny = uy * q, nz = sz * c + uz * q; P.push(p[0] + nx * r, p[1] + ny * r, p[2] + nz * r); Nn.push(nx, ny, nz); if (extra) { k2.push(k * len, k); info.push(e.born, live, len); } }
        }
        for (let j = 0; j < n; j++) for (let i = 0; i < rad; i++) { const v = base + j * (rad + 1) + i, w = v + rad + 1; I.push(v, w, v + 1, v + 1, w, w + 1); }
      };
      sweep(pos, nor, idx, true, 0, 1, Math.max(8, Math.round(SEG * Math.min(1, len / 4))), RAD, R, R);
      // brass: a bell at either end and slim collars between, each a flat-topped ring
      const collar = (k, half, r) => { const d = half / len; sweep(bp, bn, bi, false, k - d, k + d, 1, 9, r, r); sweep(bp, bn, bi, false, k - d * 1.35, k - d, 1, 9, R * 0.9, r); sweep(bp, bn, bi, false, k + d, k + d * 1.35, 1, 9, r, R * 0.9); };
      const n = Math.max(1, Math.round(len / 1.15));
      for (let i = 1; i < n; i++) collar(i / n, 0.028, R + 0.02);
      collar(0.06 / len + 0.012, 0.07, R + 0.028); collar(1 - 0.06 / len - 0.012, 0.07, R + 0.028);
    }
    const put = (mesh, P, Nn, I) => { mesh.geometry.dispose(); const g = mesh.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setIndex(I); mesh.visible = I.length > 0; return g; };
    const g = put(this.glass, pos, nor, idx); g.setAttribute('aK', new THREE.Float32BufferAttribute(k2, 2)); g.setAttribute('aInfo', new THREE.Float32BufferAttribute(info, 3));
    put(this.brass, bp, bn, bi);
  }

  /** Position in the glass of a capsule at sim position (x, y) on the leg between structures a and b. Writes into `out` {x,y,z,tx,ty,tz}. */
  locate(a, b, x, y, out) {
    let e = this.edges.get(b), rev = false;
    if (!e || e.dad !== a) { e = this.edges.get(a); rev = true; if (!e || e.dad !== b) return false; }
    const dx = e.x1 - e.x0, dy = e.y1 - e.y0, l2 = dx * dx + dy * dy || 1;
    const k = Math.max(0, Math.min(1, ((x - e.x0) * dx + (y - e.y0) * dy) / l2)), sg = rev ? -1 : 1;
    out.x = e.ax + (e.bx - e.ax) * k; out.y = e.ay + (e.by - e.ay) * k + e.h * 4 * k * (1 - k); out.z = e.az + (e.bz - e.az) * k;
    const sl = (e.by - e.ay) + e.h * 4 * (1 - 2 * k), n = sg / Math.hypot(e.len, sl);
    out.tx = (e.bx - e.ax) * n; out.ty = sl * n; out.tz = (e.bz - e.az) * n;
    return true;
  }
}
