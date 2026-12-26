// The Sound: gentle swell, analytic reflections of sky, moon, lanterns and one green light, foam where it meets the sand.
import { THREE } from '../kit.js';
import { MOON_GLSL, LIGHTS_GLSL, noiseTextures, stretchedGrid } from './glsl.js';

export const WATER_Y = -0.14;

export function createWater(shared, lights, shore, map, sand) {
  const [x0, z0, w, h] = shore.rect, tex = noiseTextures();
  const sea = map.theme !== 'plaza';
  const geo = sea ? stretchedGrid(-300, 330, -300, 300, 0.5, -6, map.w + 6, -4, map.h + 4) : stretchedGrid(-6, map.w + 6, -4, map.h + 4, 0.5, 6, 18, 3, 14);
  const mat = new THREE.ShaderMaterial({
    transparent: true, fog: true, defines: { NL: Math.max(1, lights.length) },
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uNoise: { value: tex.noise }, uRipple: { value: tex.ripple }, uShore: { value: shore.tex }, uRect: { value: new THREE.Vector4(x0, z0, w, h) },
      uTime: shared.uTime, uMoonDir: shared.uWaterMoonDir, uMoonR: shared.uWaterMoonR, uMoonPhase: shared.uMoonPhase, uMoonCol: shared.uMoonCol, uFull: shared.uFull,
      uDeep: shared.uDeep, uShallow: shared.uShallow, uZen: shared.uZen, uMid: shared.uMid, uHor: shared.uHor, uGlow: shared.uGlow, uGlowI: shared.uGlowI,
      uGreen: shared.uGreen, uGreenZ: { value: 0 }, uLight: shared.uLight, uLightCol: shared.uLightCol, uSand: { value: new THREE.Color(sand) }, uSwell: { value: sea ? 1 : 0.25 },
    },
    vertexShader: /* glsl */`
      varying vec3 vP; uniform float uTime, uSwell; 
      #include <fog_pars_vertex>
      void main() {
        vec3 p = position; float k = exp(-length(cameraPosition.xz - p.xz) * .02) * uSwell;
        p.y += (sin(p.x * .55 + uTime * .8) * .03 + sin(p.z * .8 - p.x * .3 + uTime * .62) * .025) * k;
        vec4 wp = modelMatrix * vec4(p, 1.); vP = wp.xyz; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vP; uniform sampler2D uRipple, uShore; uniform vec4 uRect; uniform float uTime, uFull, uGreenZ, uGlowI, uSwell; uniform vec4 uGreen;
      uniform vec3 uDeep, uShallow, uZen, uMid, uHor, uGlow, uSand;
      ${MOON_GLSL} ${LIGHTS_GLSL}
      #include <fog_pars_fragment>
      vec3 sky(float h) { vec3 c = mix(uHor, uMid, smoothstep(0., .22, h)); c = mix(c, uZen, smoothstep(.12, .75, h)); return mix(c, uGlow, exp(-h * 11.) * uGlowI * .5); }
      void main() {
        vec3 P = vP, V = cameraPosition - P; float dist = length(V); V /= dist;
        float sd = texture2D(uShore, (P.xz - uRect.xy) / uRect.zw).r;
        vec2 a = texture2D(uRipple, P.xz * .055 + uTime * vec2(.006, .0045)).rg - .5, b = texture2D(uRipple, P.xz * .17 - uTime * vec2(.011, -.008)).rg - .5, c3 = texture2D(uRipple, P.zx * .48 + uTime * vec2(.016, .02)).rg - .5;
        float far = 1. / (1. + dist * .012);
        vec2 slope = (a * .30 + b * .26 + c3 * .16) * mix(.55, 1., far) * mix(.55, 1., uSwell);
        vec3 n = normalize(vec3(-slope.x, 1., -slope.y));
        float fr = .035 + .965 * pow(1. - max(dot(n, V), 0.), 5.); fr = max(fr, .16);
        vec3 R = reflect(-V, n); R.y = abs(R.y);
        vec3 col = mix(uShallow, uDeep, smoothstep(.1, 5.5, sd));
        col += uShallow * .22 * (a.x + b.y) ;                                        // slow light and dark patches
        col = mix(col, sky(R.y) * 1.05, fr);
        // the moon: a broken mirror image, then a wide path of glitter
        vec2 ms = slope * uMoonR * 1.0; vec4 disc = moonDisc(reflect(-V, normalize(vec3(-ms.x, 1., -ms.y))), .10);
        float spark = texture2D(uRipple, P.xz * vec2(.47, .97) + uTime * vec2(.017, .012)).b * .5 + texture2D(uRipple, P.zx * vec2(1.33, .72) - uTime * vec2(.013, -.022)).b * .5, md = max(dot(R, uMoonDir), 0.);
        float glit = (pow(md, 420.) * .9 + pow(md, 60.) * .20) * mix(.55, .62, smoothstep(.45, .8, V.y));
        col += disc.rgb * disc.a * mix(.42, .8, smoothstep(.45, .8, V.y)) + uMoonCol * uFull * glit * (.10 + 2.2 * smoothstep(.64, .80, spark));
        col += wetGlints(P, n, V, 210.) * 1.25 + lightSpill(P) * .055;
        // Daisy's light, laid across the bay whichever way you look at it
        float gz = (P.z - uGreenZ) + (a.y + b.x) * 5., reach = clamp((P.x - uGreen.x) / (uGreen.y - uGreen.x), 0., 1.); reach *= reach;
        col += uLightGreen(gz, spark) * uGreen.z * reach;
        // foam: a lace edge, and two slow bands that follow each other in
        float nn = texture2D(uNoise, P.xz * .33 + uTime * .006).g, d = sd + (nn - .5) * .5;
        float band = smoothstep(.72, 1., sin(d * 5.2 + uTime * .75 + nn * 2.)) * smoothstep(1.7, .2, d) * smoothstep(.42, .62, nn + .18 * smoothstep(1., 0., d));
        float edge = smoothstep(.26, .10, d);
        vec3 fc = mix(uMoonCol, uHor, .35) * (.42 + .3 * uFull);
        col = mix(col, fc, clamp(band * .5 + edge * .75, 0., 1.) * step(sd, 3.));
        float alpha = mix(.55, 1., smoothstep(-.05, 1.3, sd)); alpha = max(alpha, edge * .9) * smoothstep(-.42, -.12, sd + (nn - .5) * .3);
        gl_FragColor = vec4(col, alpha);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace('void main() {\n        vec3 P', `vec3 uLightGreen(float z, float s) { return vec3(.10, 1.15, .55) * (exp(-z * z * 1.2) * (.18 + 1.3 * smoothstep(.55, .72, s)) + exp(-z * z * .10) * .09); }
      void main() {\n        vec3 P`),
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.position.y = WATER_Y; mesh.renderOrder = -5; mesh.frustumCulled = false; mesh.name = 'water';
  return { mesh, mat };
}
