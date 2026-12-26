// The night itself: a gradient dome with the moon (in its proper phase), its halo, two thin deco rings, drifting cloud, and stars.
import { THREE, seeded } from '../kit.js';
import { MOON_GLSL, noiseTextures } from './glsl.js';

export function createSky(shared) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,      // painted last, at the far plane, so nobody pays for sky behind the lawn
    uniforms: {
      uNoise: { value: noiseTextures().noise }, uTime: shared.uTime, uMoonDir: shared.uSkyMoonDir, uMoonR: shared.uSkyMoonR, uMoonPhase: shared.uMoonPhase, uMoonCol: shared.uMoonCol,
      uZen: shared.uZen, uMid: shared.uMid, uHor: shared.uHor, uGlow: shared.uGlow, uCloud: shared.uCloud, uGlowI: shared.uGlowI, uFull: shared.uFull,
    },
    vertexShader: /* glsl */`varying vec3 vDir; void main() { vDir = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww; }`,
    fragmentShader: /* glsl */`
      varying vec3 vDir; uniform float uTime, uGlowI, uFull; uniform vec3 uZen, uMid, uHor, uGlow, uCloud;
      ${MOON_GLSL}
      void main() {
        vec3 d = normalize(vDir); float h = max(d.y, 0.);
        vec3 c = mix(uHor, uMid, smoothstep(0., .22, h)); c = mix(c, uZen, smoothstep(.12, .75, h));
        c = mix(c, uGlow, exp(-h * 11.) * uGlowI * .55);
        float ang = acos(clamp(dot(d, uMoonDir), -1., 1.)), m = ang / uMoonR;
        vec3 halo = uMoonCol * uFull * (exp(-(max(m, 1.) - 1.) * 1.5) * .26 * vec3(1., .94, .86) + exp(-(max(m, 1.) - 1.) * .55) * .15 * vec3(.62, .80, 1.25));
        // two hairline rings and a faint fan of rays, as a jeweller would have it
        vec2 mu = moonUV(d); float a = atan(mu.y, mu.x), ray = smoothstep(.25, .75, abs(fract(a * 16. / 6.2831853 + uTime * .004) - .5) * 2.);
        halo += uMoonCol * uFull * (exp(-pow((m - 1.62) * 26., 2.)) * .10 + exp(-pow((m - 2.35) * 26., 2.)) * .05);
        halo += uMoonCol * uFull * ray * smoothstep(1.05, 1.5, m) * exp(-(m - 1.) * .55) * .055;
        vec4 disc = moonDisc(d, .012);
        c = c + halo * step(0., dot(d, uMoonDir)); c = mix(c, disc.rgb * 1.08, disc.a);
        // thin cloud: long horizontal streaks low down, lit where they pass the moon
        vec2 q = vec2(atan(d.x, d.z) * 1.1, h * 3.4);
        float n1 = texture2D(uNoise, q * vec2(.55, 1.) + vec2(uTime * .0021, 0.)).r, n2 = texture2D(uNoise, q * vec2(1.3, 2.6) - vec2(uTime * .0034, .37)).g;
        float cl = smoothstep(.5, .86, n1 * .72 + n2 * .36) * smoothstep(.0, .07, h) * (1. - smoothstep(.28, .6, h));
        vec3 cc = uCloud * (.16 + .30 * uGlowI * exp(-h * 5.)) + uMoonCol * uFull * (.75 * exp(-max(m - .6, 0.) * .8));
        c = mix(c, cc, cl * mix(.62, .5, disc.a));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), mat); dome.renderOrder = 100; dome.frustumCulled = false;

  // stars: crisp points, twinkling, never in front of the moon
  const R = seeded(1922), n = 1100, pos = new Float32Array(n * 3), dat = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const y = Math.pow(R(), 1.25) * 0.98 + 0.015, a = R() * Math.PI * 2, r = Math.sqrt(1 - y * y);
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = y; pos[i * 3 + 2] = Math.sin(a) * r;
    const big = R(); dat[i * 3] = big > 0.985 ? 5.2 : big > 0.9 ? 3 : 1.4 + R() * 0.9; dat[i * 3 + 1] = R() * 6.28; dat[i * 3 + 2] = R();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('dat', new THREE.BufferAttribute(dat, 3));
  const smat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: shared.uTime, uDpr: shared.uDpr, uStars: shared.uStars, uMoonDir: shared.uSkyMoonDir, uMoonR: shared.uSkyMoonR },
    vertexShader: /* glsl */`
      attribute vec3 dat; varying vec3 vC; varying float vS; uniform float uTime, uDpr, uStars, uMoonR; uniform vec3 uMoonDir;
      void main() {
        gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww;
        float a = acos(clamp(dot(position, uMoonDir), -1., 1.)) / uMoonR;
        float k = (.55 + .45 * sin(uTime * (.6 + dat.z * 2.) + dat.y)) * uStars * smoothstep(1.05, 2.6, a) * smoothstep(0., .22, position.y);
        vS = dat.x; vC = mix(vec3(.72, .84, 1.), vec3(1., .86, .66), step(.8, dat.z)) * k * (dat.x > 3. ? 1.7 : .95);
        gl_PointSize = dat.x * uDpr * (dat.x > 5. ? 2.6 : 1.35);
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vC; varying float vS;
      void main() {
        vec2 p = gl_PointCoord * 2. - 1.; float r = length(p), a = smoothstep(1., .1, r);
        if (vS > 5.) { vec2 q = abs(p); a = smoothstep(.3, 0., r) + smoothstep(.09, 0., q.x * q.y * 9. + max(q.x, q.y) * .06) * smoothstep(1., .2, r) * .7; }
        gl_FragColor = vec4(vC * a, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const stars = new THREE.Points(g, smat); stars.renderOrder = -99; stars.frustumCulled = false;
  const group = new THREE.Group(); group.add(dome, stars);
  return { group };
}

/** A little painted room for the metals to reflect: night above, warm lamps low, one big cold moon. Baked once. */
export function bakeEnvironment(renderer) {
  const scene = new THREE.Scene();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 p; void main(){ vec3 d = normalize(p); float h = d.y;
      vec3 c = mix(vec3(.95,.55,.42), vec3(.16,.26,.72), smoothstep(-.02,.38,h)); c = mix(c, vec3(.03,.06,.22), smoothstep(.35,.95,h)); c = mix(c, vec3(.05,.045,.09), smoothstep(.02,-.12,h));
      float a = atan(d.x, d.z); c += vec3(1.,.72,.38) * 5. * smoothstep(.86,1.,sin(a*5.+.7)) * smoothstep(.1,.02,abs(h-.1)); gl_FragColor = vec4(c,1.); }`,
  }));
  scene.add(dome);
  const card = (c, k, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); scene.add(m); };
  card(0xcfe0ff, 11, 7, 7, -9, 11, -5); card(0xffe0b0, 6, 12, 1.6, 6, 8, 12); card(0xb79cff, 5, 2, 9, 13, 5, -5); card(0xffffff, 4, 14, .6, 0, 14, 4);
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(scene, 0.02);
  scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); pm.dispose();
  return rt.texture;
}
