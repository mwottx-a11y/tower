// Repeat the Past: a great clock face laid over the lawn, its hands going the wrong way, a ribbon of light winding back to the middle.
import * as THREE from 'three';
import { PREMUL } from './particles.js';

function face(x, S) {
  x.clearRect(0, 0, S, S); x.save(); x.translate(S / 2, S / 2); x.strokeStyle = x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const R = S / 2 - 8, circle = (r, w, a = 1) => { x.globalAlpha = a; x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); x.globalAlpha = 1; };
  circle(R - 4, 7); circle(R - 18, 2.5, 0.8); circle(R * 0.70, 2.5, 0.8); circle(R * 0.675, 6); circle(R * 0.2, 4, 0.8); circle(R * 0.17, 2, 0.6);
  const N = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  x.font = `${Math.round(S * 0.088)}px Limelight, 'Goudy Bookletter 1911', serif`;
  for (let i = 0; i < 12; i++) { x.save(); x.rotate(i * Math.PI / 6); x.fillText(N[i], 0, -R * 0.825); x.restore(); }
  for (let i = 0; i < 60; i++) { x.save(); x.rotate(i * Math.PI / 30); x.globalAlpha = i % 5 ? 0.6 : 1; if (i % 5) x.fillRect(-1.5, -R * 0.965, 3, R * 0.03); else { x.beginPath(); x.moveTo(0, -R * 0.99); x.lineTo(7, -R * 0.955); x.lineTo(0, -R * 0.92); x.lineTo(-7, -R * 0.955); x.fill(); } x.restore(); }
  for (let i = 0; i < 48; i++) { x.save(); x.rotate((i + 0.5) * Math.PI / 24); x.globalAlpha = i % 2 ? 0.16 : 0.34; x.beginPath(); x.moveTo(-1.5, -R * 0.21); x.lineTo(-R * 0.018, -R * 0.655); x.lineTo(R * 0.018, -R * 0.655); x.lineTo(1.5, -R * 0.21); x.fill(); x.restore(); }
  x.restore();
}
const FRAG = /* glsl */`
  uniform sampler2D uFace; uniform float uAge, uDur; varying vec2 vP;
  float hand(vec2 p, float a, float len, float w) { float c = cos(a), s = sin(a); p = vec2(p.x * c - p.y * s, p.x * s + p.y * c);
    float y = p.y / len, prof = w * (y < 0.72 ? mix(0.55, 1.0, y / 0.72) : (1.0 - y) / 0.28); return y > -0.12 && y < 1.0 ? smoothstep(0.008, -0.004, abs(p.x) - max(prof, 0.0)) : 0.0; }
  void main() {
    float r = length(vP); if (r > 1.0) discard;
    float in_ = smoothstep(0.0, 0.16, uAge), out_ = smoothstep(uDur, uDur - 0.4, uAge), th = atan(vP.x, vP.y);
    // the hands run backwards, fast and then slower, and the face turns a little with them
    float e = 1.0 - pow(1.0 - clamp(uAge / uDur, 0.0, 1.0), 2.6), turn = -e * 25.13;
    float ca = cos(e * 0.5), sa = sin(e * 0.5); vec2 q = vec2(vP.x * ca - vP.y * sa, vP.x * sa + vP.y * ca);
    float f = texture2D(uFace, q * 0.5 + 0.5).a;
    vec3 gold = vec3(1.0, 0.52, 0.13), green = vec3(0.05, 1.0, 0.36);
    vec3 c = gold * f * 1.15;
    float big = hand(vP, turn, 0.80, 0.032), small = hand(vP, turn / 12.0 + 0.9, 0.52, 0.045);
    float wake = pow(1.0 - fract((turn - th) / 6.28318 + 1.0), 3.0);       // light the minute hand has just passed through
    c += green * wake * smoothstep(0.82, 0.2, r) * 0.38 * out_;
    float sp = fract(th / 6.28318 * 2.0 + log(max(r, 0.02)) * 1.6 + uAge * 2.6);
    c += mix(green, gold, r) * smoothstep(0.35, 0.0, abs(sp - 0.5)) * smoothstep(1.0, 0.75, r) * 0.3;
    c = mix(c, vec3(1.35, 1.2, 0.8), max(big, small)); c += gold * smoothstep(0.045, 0.03, r) * 2.0;
    c += green * smoothstep(0.05, 0.0, abs(r - (1.0 - e) )) * 1.2;              // and a ring drawn in to the centre
    float a = in_ * out_; float dark = 0.42 * smoothstep(1.0, 0.8, r);
    gl_FragColor = vec4(c * a, a * max(dark, max(f, max(big, small)) * 0.7));
    #include <colorspace_fragment>
  }`;

export class Clock {
  constructor(scene) {
    this.t = 0; this.dur = 1.45; const S = 1024;
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); face(x, S);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4;
    if (document.fonts && document.fonts.load) document.fonts.load('90px Limelight', 'XVI').then(() => { face(x, S); tex.needsUpdate = true; }).catch(() => {});
    this.u = { uFace: { value: tex }, uAge: { value: 0 }, uDur: { value: this.dur } };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, fragmentShader: FRAG, ...PREMUL, depthTest: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }' }));
    this.mesh.renderOrder = 30; this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.matrixAutoUpdate = false; this.mesh.name = 'fx-clock';
    // Lay it wherever the player is looking, sized to fill the view, twelve o'clock away from them.
    const o = new THREE.Vector3(), d = new THREE.Vector3(), r = new THREE.Vector3(), f = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    this.mesh.onBeforeRender = (_, __, cam) => {
      o.setFromMatrixPosition(cam.matrixWorld); d.set(0, 0, -1).transformDirection(cam.matrixWorld);
      const k = d.y < -0.05 ? Math.min((o.y - 0.4) / -d.y, 80) : 30, half = cam.isPerspectiveCamera ? Math.tan(cam.fov * Math.PI / 360) * k * 1.12 : 9;
      o.addScaledVector(d, k); r.setFromMatrixColumn(cam.matrixWorld, 0); r.y = 0; r.normalize(); f.crossVectors(up, r).normalize();
      this.mesh.matrixWorld.makeBasis(r, f, up).scale(d.set(half, half, half)).setPosition(o);
    };
    scene.add(this.mesh);
  }
  start() { this.t = this.dur; }
  update(dt) { if (this.t <= 0) return; this.t -= dt; this.mesh.visible = this.t > 0; this.u.uAge.value = this.dur - this.t; }
  clear() { this.t = 0; this.mesh.visible = false; }
}
