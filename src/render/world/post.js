// The darkroom: HDR scene -> dual-filter bloom -> miniature (tilt-shift) blur -> grade, ACES, vignette, grain.
// One path at every quality level, so the look never changes, only its cost.
import { THREE } from '../kit.js';

const VS = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const quad = (fs, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vU;\n' + fs, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });

/** thrifty: half the memory and half the traffic for every target but the last (see below). */
export function createPost(renderer, thrifty = false) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'), type = hdr ? THREE.HalfFloatType : THREE.UnsignedByteType;
  // On a telephone, heat is memory traffic. Nothing here keeps anything in alpha, so 11+11+10 bits of float will do for 16×4, and the grain hides the difference.
  const tight = thrifty && renderer.extensions.has('EXT_color_buffer_float') ? { format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F' } : {};
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), mesh = new THREE.Mesh(new THREE.BufferGeometry(), null); mesh.frustumCulled = false; scene.add(mesh);
  mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); mesh.geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const V2 = () => new THREE.Vector2();

  const bright = quad(/* glsl */`uniform sampler2D t; uniform vec2 px; uniform float th;
    vec3 f(vec2 o) { vec3 c = min(texture2D(t, vU + o * px).rgb, vec3(24.)); float l = max(c.r, max(c.g, c.b)), s = clamp(l - th + .35, 0., .7); s = s * s / 1.4; return c * max(s, l - th) / max(l, 1e-4); }
    void main() { vec3 a = f(vec2(-.5)), b = f(vec2(.5, -.5)), c = f(vec2(-.5, .5)), d = f(vec2(.5)); // Karis weights keep single hot pixels from flickering
      float wa = 1. / (1. + max(a.r, max(a.g, a.b))), wb = 1. / (1. + max(b.r, max(b.g, b.b))), wc = 1. / (1. + max(c.r, max(c.g, c.b))), wd = 1. / (1. + max(d.r, max(d.g, d.b)));
      gl_FragColor = vec4((a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd), 1.); }`, { t: { value: null }, px: { value: V2() }, th: { value: hdr ? 1.02 : 0.86 } });
  const down = quad('uniform sampler2D t; uniform vec2 px; void main() { vec3 c = texture2D(t, vU).rgb * 4.; c += texture2D(t, vU + px * vec2(1., 1.)).rgb + texture2D(t, vU + px * vec2(-1., 1.)).rgb + texture2D(t, vU + px * vec2(1., -1.)).rgb + texture2D(t, vU - px).rgb; gl_FragColor = vec4(c / 8., 1.); }', { t: { value: null }, px: { value: V2() } });
  const up = quad(/* glsl */`uniform sampler2D t; uniform vec2 px; uniform float k; void main() { vec3 c = texture2D(t, vU + px * vec2(-1., 0.)).rgb + texture2D(t, vU + px * vec2(1., 0.)).rgb + texture2D(t, vU + px * vec2(0., 1.)).rgb + texture2D(t, vU + px * vec2(0., -1.)).rgb;
      c += 2. * (texture2D(t, vU + px * .5).rgb + texture2D(t, vU - px * .5).rgb + texture2D(t, vU + px * vec2(.5, -.5)).rgb + texture2D(t, vU + px * vec2(-.5, .5)).rgb); gl_FragColor = vec4(c / 12. * k, 1.); }`, { t: { value: null }, px: { value: V2() }, k: { value: 1 } });
  up.blending = THREE.CustomBlending; up.blendEquation = THREE.AddEquation; up.blendSrc = THREE.OneFactor; up.blendDst = THREE.OneFactor; up.transparent = true;

  const U = {
    t: { value: null }, b: { value: null }, s: { value: null }, bloom: { value: 0 }, soft: { value: 0 }, exposure: { value: 1 }, sat: { value: 1.1 }, vig: { value: 1 }, time: { value: 0 }, aspect: { value: 1 },
    fade: { value: 0 }, tint: { value: new THREE.Color(0x02060f) }, warp: { value: 0 }, hurt: { value: 0 }, bliss: { value: 0 }, band: { value: V2() }, grain: { value: 1 },
  };
  const final = quad(/* glsl */`
    uniform sampler2D t, b, s; uniform float bloom, soft, exposure, sat, vig, time, aspect, fade, warp, hurt, bliss, grain; uniform vec3 tint; uniform vec2 band;
    vec3 aces(vec3 c) { c = mat3(.59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777) * c; vec3 a = c * (c + .0245786) - .000090537, d = c * (.983729 * c + .4329510) + .238081; c = a / d; return clamp(mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602) * c, 0., 1.); }
    float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    void main() {
      vec2 u = vU, q = u - .5; float r = length(q * vec2(min(aspect, 1.4), 1.));
      vec3 c;
      #ifdef FULL
      if (warp > .001) { // the past, being repeated: rings running inward, colours coming apart
        vec2 d = q * warp * .055 * sin(r * 34. + time * 16.); u += d; c = vec3(texture2D(t, u + d * .9 + q * warp * .012).r, texture2D(t, u).g, texture2D(t, u - d * .9 - q * warp * .012).b); }
      else c = texture2D(t, u).rgb;
      float k = soft * (smoothstep(band.x, 0., vU.y) + smoothstep(1. - band.y, 1., vU.y)); if (k > .001) c = mix(c, texture2D(s, u).rgb, clamp(k, 0., 1.) * .92);
      c += texture2D(b, u).rgb * bloom;
      #else
      c = texture2D(t, u).rgb;
      #endif
      float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, sat * (1. - .5 * warp)), 0.);
      c = mix(c, l * vec3(.55, 1.25, .95), warp * .45);
      c *= mix(vec3(1.), vec3(.62, .60, .78), vig * smoothstep(.34, .92, r));
      c += vec3(.55, .02, .05) * hurt * smoothstep(.25, .85, r) + vec3(.02, .30, .16) * bliss * smoothstep(.2, .9, r);
      c = aces(c * exposure);
      c = pow(c, vec3(.965, .985, 1.03));                                         // ivory highlights, cobalt shadows
      c = mix(c, tint, fade);
      vec3 e = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, c));
      float g = hash(gl_FragCoord.xy * .0137 + fract(time) * 7.13) - .5; e += g * grain * mix(vec3(.030, .026, .020), vec3(.012), l) ;
      gl_FragColor = vec4(e, 1.); }`, U, {});

  let W = 1, H = 1, main = null, half = [], softA = null, softB = null, opt = { bloom: 2, soft: true, samples: 4 };
  const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type, ...tight, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  function free() { for (const r of [main, softA, softB, ...half]) r && r.dispose(); main = softA = softB = null; half = []; }
  function build() {
    free(); main = rt(W, H, { depthBuffer: true, samples: opt.samples });
    if (opt.bloom) { let w = W / opt.bloom, h = H / opt.bloom;      // bloom is the divisor of its first, dearest pass: 2 is a half, 4 a quarter
      for (let i = 0; i < (opt.bloom > 2 ? 5 : 6) && Math.min(w, h) > 6; i++) { half.push(rt(w, h)); w /= 2; h /= 2; } }
    if (opt.bloom && opt.soft) { softA = rt(W / 2, H / 2); softB = rt(W / 4, H / 4); }
    const full = opt.bloom ? 1 : 0; if ((final.defines.FULL || 0) !== full) { final.defines = full ? { FULL: 1 } : {}; final.needsUpdate = true; }
  }
  const pass = (m, target) => { mesh.material = m; renderer.setRenderTarget(target); renderer.render(scene, cam); };
  return {
    U,
    config(o) { if (main && o.bloom === opt.bloom && o.soft === opt.soft && o.samples === opt.samples) return; opt = o; build(); },
    /** Everything the darkroom will ever need, for compiling ahead of time. */
    materials: [bright, down, up, final], cam,
    size(w, h) { w = Math.max(1, Math.floor(w)); h = Math.max(1, Math.floor(h)); if (w === W && h === H && main) return; W = w; H = h; build(); },
    render(sc, camera, time) {
      renderer.setRenderTarget(main); renderer.render(sc, camera);
      renderer.shadowMap.needsUpdate = false;
      if (opt.bloom) {
        const auto = renderer.autoClear; renderer.autoClear = false;
        bright.uniforms.t.value = main.texture; bright.uniforms.px.value.set(opt.bloom / 2 / W, opt.bloom / 2 / H); pass(bright, half[0]);
        for (let i = 1; i < half.length; i++) { down.uniforms.t.value = half[i - 1].texture; down.uniforms.px.value.set(1 / half[i - 1].width, 1 / half[i - 1].height); pass(down, half[i]); }
        for (let i = half.length - 1; i > 0; i--) { up.uniforms.t.value = half[i].texture; up.uniforms.px.value.set(1 / half[i].width, 1 / half[i].height); up.uniforms.k.value = i > 3 ? 0.95 : 0.8; pass(up, half[i - 1]); }
        if (softA && U.soft.value > 0) { down.uniforms.t.value = main.texture; down.uniforms.px.value.set(1.5 / W, 1.5 / H); pass(down, softA); down.uniforms.t.value = softA.texture; down.uniforms.px.value.set(1.5 / softA.width, 1.5 / softA.height); pass(down, softB); U.s.value = softB.texture; } else U.s.value = main.texture;
        U.b.value = half[0].texture; if (opt.bloom > 2) U.bloom.value *= 1.18;      /* one octave fewer in the sum */ renderer.autoClear = auto;
      }
      U.t.value = main.texture; U.time.value = time % 61; U.aspect.value = W / H; pass(final, null);
    },
    dispose: free,
  };
}
