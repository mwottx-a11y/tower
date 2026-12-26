// Stateless particles. Each particle is 28 floats written once at birth into a ring buffer; the vertex shader works out where it
// has got to. So a thousand sparks cost the CPU nothing per frame, a birth may be scheduled in the future (that is how firework
// stars get their trails: the same star, launched again a few hundredths late), and Repeat the Past can simply run the clock backwards.
import * as THREE from 'three';
import { atlas, ATLAS_GLSL } from './atlas.js';

const STRIDE = 28;
export const BILL = 0, FLAT = 1, RING = 2, TEXT = 3, FLAP = 4;   // orientation / shape modes

const VERT = /* glsl */`
  attribute vec4 aP, aV, aA, aB, aS, aM, aX;
  uniform float uT;
  varying vec2 vUv; varying vec4 vCol; varying float vAdd, vTile, vMode, vW;
  void main() {
    float t = uT - aP.w, k = t / aV.w;
    if (t < 0.0 || k >= 1.0) { gl_Position = vec4(3.0, 3.0, 3.0, 1.0); return; }
    float mode = aX.x, seed = fract(aP.x * 7.13 + aP.w * 3.7 + aV.x * 1.9 + aV.z * 5.3) * 6.2832;
    float d = max(aM.z, 0.02), ex = exp(-d * t), e = (1.0 - ex) / d;
    vec3 g = vec3(0.0, aM.y, 0.0);
    vec3 p = aP.xyz + aV.xyz * e + g * (t - e) / d;
    vec3 v = aV.xyz * ex + g * e;
    p.xz += aX.w * k * vec2(sin(seed + t * 2.7), cos(seed * 1.7 + t * 2.1));
    if (mode < 0.5 && p.y < 0.05) { p.y = 0.05; v *= 0.05; }
    float ease = k * (2.0 - k), size = mix(aS.x, aS.y, ease);
    float fade = (1.0 - k * k) * (aX.z > 0.0 ? smoothstep(0.0, aX.z, k) : 1.0);
    float tw = aX.y; if (tw > 0.0) fade *= mix(1.0, step(0.45, fract(sin(floor(uT * 24.0) + seed * 91.7) * 437.5)) * 1.9, tw * smoothstep(0.15, 0.5, k));
    vCol = vec4(mix(aA.rgb, aB.rgb, smoothstep(0.0, 0.75, k)), aB.w * fade); vAdd = aA.w; vTile = aM.x; vMode = mode;
    vUv = vec2(position.x + 0.5, 0.5 - position.y); vW = mix(0.24, 0.045, ease);
    vec4 mv;
    if (mode > 0.5 && mode < 2.5) {            // lying on the ground
      float a = aS.z + aS.w * t, c = cos(a), s = sin(a);
      mv = viewMatrix * vec4(p + vec3(position.x * c - position.y * s, 0.0, position.x * s + position.y * c) * size, 1.0);
    } else {
      mv = viewMatrix * vec4(p, 1.0);
      vec2 q = position.xy;
      if (mode > 2.5 && mode < 3.5) {          // lettering: a pop, then a drift
        float pop = size * (1.0 + 0.75 * exp(-t * 13.0) * cos(t * 22.0));
        q = (q + vec2(aS.z, 0.0)) * pop;
      } else if (aM.w > 0.0) {                 // stretched along its own flight
        vec3 vv = mat3(viewMatrix) * v; vec2 dir = vv.xy; float sp = length(dir);
        dir = sp > 1e-4 ? dir / sp : vec2(1.0, 0.0);
        q = dir * q.x * (size + sp * aM.w) + vec2(-dir.y, dir.x) * q.y * size;
      } else {
        float a = aS.z + aS.w * t, c = cos(a), s = sin(a);
        if (mode > 3.5) { q.x *= 0.45 + 0.55 * abs(sin(t * 17.0 + seed)); a = sin(t * 5.0 + seed) * 0.35; c = cos(a); s = sin(a); }
        q = vec2(q.x * c - q.y * s, q.x * s + q.y * c) * size;
      }
      mv.xy += q;
    }
    gl_Position = projectionMatrix * mv;
  }`;
const FRAG = /* glsl */`
  varying vec2 vUv; varying vec4 vCol; varying float vAdd, vTile, vMode, vW;
  ${ATLAS_GLSL}
  void main() {
    vec4 c;
    if (vMode > 1.5 && vMode < 2.5) {          // a ring drawn exactly, thinning as it spreads
      float r = length(vUv - 0.5) * 2.0, x = (r - (1.0 - vW)) / vW;
      float a = r > 1.0 ? 0.0 : (x > 0.0 ? 1.0 - x * x : exp(x * 2.2) * 0.8);
      c = vec4(vec3(1.0), max(a - 0.02, 0.0));
    } else c = atlasTexel(vUv, floor(vTile + 0.5));
    float a = c.a * vCol.a;
    if (a < 0.003) discard;
    gl_FragColor = vec4(c.rgb * vCol.rgb * a, a * (1.0 - vAdd));
    #include <colorspace_fragment>
  }`;

/** Premultiplied blending lets additive sparks and opaque smoke share one draw call. */
export const PREMUL = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, toneMapped: false };

export function quadGeometry() {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

/** Fill in a particle style. Colours are given at birth; everything else lives here. */
export const style = o => ({ tile: 0, s0: 0.1, s1: 0.05, life: 0.6, add: 1, alpha: 1, grav: 0, drag: 0.02, stretch: 0, mode: BILL, twinkle: 0, fadeIn: 0, turb: 0, spin: 0, rot: 'any', hdr: 1, vary: 0.25, ...o });

export class Particles {
  constructor(cap, { overlay = false, order = 7 } = {}) {
    this.cap = cap; this.i = 0; this.time = 0; this.dirtyFrom = -1; this.dirtyN = 0; this.top = 0;
    this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * STRIDE), STRIDE); this.buf.setUsage(THREE.DynamicDrawUsage);
    const g = this.geo = quadGeometry();
    ['aP', 'aV', 'aA', 'aB', 'aS', 'aM', 'aX'].forEach((n, k) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, k * 4)));
    g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uTex: { value: atlas() } }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, ...PREMUL, depthTest: !overlay });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.name = 'fx-particles';
  }
  /** st: a style. a -> b: colours {r,g,b} (linear). size, life: multipliers. delay: seconds until it is born. off: lettering offset. */
  put(st, x, y, z, vx, vy, vz, a, b, size = 1, life = 1, delay = 0, off = 0) {
    const i = this.i, o = i * STRIDE, f = this.buf.array, h = st.hdr, r = 1 + (Math.random() - 0.5) * 2 * st.vary;
    f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = this.time + delay;
    f[o + 4] = vx; f[o + 5] = vy; f[o + 6] = vz; f[o + 7] = st.life * life * r;
    f[o + 8] = a.r * h; f[o + 9] = a.g * h; f[o + 10] = a.b * h; f[o + 11] = st.add;
    f[o + 12] = b.r * h; f[o + 13] = b.g * h; f[o + 14] = b.b * h; f[o + 15] = st.alpha;
    f[o + 16] = st.s0 * size; f[o + 17] = st.s1 * size; f[o + 18] = st.mode === TEXT ? off : st.rot === 'any' ? Math.random() * 6.283 : st.rot; f[o + 19] = st.spin ? st.spin * (Math.random() * 2 - 1) : 0;
    f[o + 20] = st.tile; f[o + 21] = st.grav; f[o + 22] = st.drag; f[o + 23] = st.stretch;
    f[o + 24] = st.mode; f[o + 25] = st.twinkle; f[o + 26] = st.fadeIn; f[o + 27] = st.turb;
    if (this.dirtyFrom < 0) this.dirtyFrom = i;
    this.dirtyN++;
    this.i = (i + 1) % this.cap; if (i + 1 > this.top) this.top = i + 1;
  }
  /** Advance the clock and send new births to the GPU. */
  flush(dt) {
    this.time += dt; this.mat.uniforms.uT.value = this.time;
    if (this.dirtyFrom < 0) return;
    const b = this.buf, n = Math.min(this.dirtyN, this.cap), a = this.dirtyFrom, first = Math.min(n, this.cap - a);
    b.addUpdateRange(a * STRIDE, first * STRIDE);
    if (n > first) b.addUpdateRange(0, (n - first) * STRIDE);
    b.needsUpdate = true; this.geo.instanceCount = this.top; this.dirtyFrom = -1; this.dirtyN = 0;
  }
  clear() { this.i = this.top = this.dirtyN = 0; this.dirtyFrom = -1; this.time = 0; this.buf.array.fill(0); this.geo.instanceCount = 0; this.buf.clearUpdateRanges(); this.buf.needsUpdate = true; }
}
