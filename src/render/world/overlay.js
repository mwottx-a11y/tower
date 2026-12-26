// Everything the player's hand draws on the lawn: the building ghost and its footprint, range rings, the buildable grid, and the lines a new tube would run along.
import { THREE } from '../kit.js';
import { STRUCTS, HQ_LINK, statRow } from '../../data/structures.js';
import * as economy from '../../sim/economy.js';

const FINISH = '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const GOOD = 0x3dffa2, BAD = 0xff6a55, IVORY = 0xfff0cc, plane = () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);

function ring(shared, geo) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, uniforms: { uR: { value: 3 }, uCol: { value: new THREE.Color(GOOD) }, uTime: shared.uTime, uA: { value: 0 }, uFill: { value: 1 } },
    vertexShader: 'varying vec2 vP; uniform float uR; void main() { vP = position.xz * (uR + .3); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP.x, 0., vP.y, 1.); }',
    fragmentShader: `varying vec2 vP; uniform float uR, uTime, uA, uFill; uniform vec3 uCol; void main() { float r = length(vP), w = fwidth(r), a = atan(vP.y, vP.x);
      float line = 1. - smoothstep(.022, .022 + w * 1.4, abs(r - uR)), inner = (1. - smoothstep(.010, .010 + w * 1.4, abs(r - uR + .11))) * .55;
      float n = floor(uR * 9.), tick = smoothstep(.42, .30, abs(fract((a + uTime * .05) / 6.2831853 * n) - .5)) * step(uR - .11, r) * step(r, uR);
      float fill = smoothstep(uR, uR - .02, r) * (.05 + .11 * smoothstep(uR - 1.3, uR, r)) * uFill;
      float al = clamp(line * .95 + inner + tick * .28 + fill, 0., 1.) * uA; if (al < .003) discard; gl_FragColor = vec4(uCol * (1. + line * .35), al);
      ${FINISH} }`,
  });
  const q = new THREE.Mesh(geo, m); q.renderOrder = 8; q.frustumCulled = false; q.visible = false; q.position.y = 0.05; return q;
}
/** A chamfered deco tile: double rule, corner steps. */
function tile(shared, geo) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, uniforms: { uH: { value: new THREE.Vector2(0.5, 0.5) }, uCol: { value: new THREE.Color(GOOD) }, uTime: shared.uTime, uA: { value: 0 }, uFill: { value: 1 }, uBreathe: { value: 0 } },
    vertexShader: 'varying vec2 vP; uniform vec2 uH; void main() { vP = position.xz * (uH + .25); gl_Position = projectionMatrix * modelViewMatrix * vec4(vP.x, 0., vP.y, 1.); }',
    fragmentShader: `varying vec2 vP; uniform vec2 uH; uniform float uTime, uA, uFill, uBreathe; uniform vec3 uCol;
      float bx(vec2 p, vec2 h, float c) { vec2 d = abs(p) - h; return max(max(d.x, d.y), (d.x + d.y + c) * .7071); }
      void main() { float g = uBreathe * (.05 + .035 * sin(uTime * 3.2)), d = bx(vP, uH + g, .14), w = fwidth(d) * 1.2;
      float a = 1. - smoothstep(.024, .024 + w, abs(d + .03)), b = 1. - smoothstep(.008, .008 + w, abs(d + .10)); vec2 k = abs(vP) / uH; float corner = smoothstep(.42, .55, min(k.x, k.y));
      a *= mix(1., corner, uBreathe); float hatch = smoothstep(.3, .5, abs(fract((vP.x + vP.y) * 4. - uTime * .25) - .5) * 1.4);
      float fill = step(d, -.03) * (.16 + .10 * hatch) * uFill, al = clamp(a + b * .6 * (1. - uBreathe) + fill, 0., 1.) * uA; if (al < .003) discard; gl_FragColor = vec4(uCol * (1. + a * .4), al);
      ${FINISH} }`,
  });
  const q = new THREE.Mesh(geo, m); q.renderOrder = 9; q.frustumCulled = false; q.visible = false; q.position.y = 0.055; return q;
}

/** A chevron over the place Mr. Gatsby has been sent, the same size however far off one is standing. */
function pointer(shared, geo) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uTime: shared.uTime, uDpr: shared.uDpr, uPx: shared.uPx, uCol: { value: new THREE.Color(GOOD) }, uA: { value: 0 } },
    vertexShader: 'varying vec2 vP; uniform float uTime, uDpr, uPx; void main() { vP = vec2(position.x, -position.z); vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xy += (vP * 13. + vec2(0., 19. + 4. * sin(uTime * 6.))) * uDpr * -p.z / uPx; gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec2 vP; uniform float uA; uniform vec3 uCol; void main() { float e = max(abs(vP.x) * 1.7 - vP.y - .9, vP.y - .55), w = fwidth(e) * 1.2, a = 1. - smoothstep(-w, w, e), in1 = 1. - smoothstep(-w, w, e + .26); if (a < .01) discard; gl_FragColor = vec4(mix(vec3(.01, .06, .08), uCol * 1.2, in1), a * uA);
      ${FINISH} }` });
  const q = new THREE.Mesh(geo, m); q.renderOrder = 11; q.frustumCulled = false; q.visible = false; q.position.y = 0.1; return q;
}

export function createOverlay(shared, makeStructure) {
  const group = new THREE.Group(), geo = plane();
  const range = ring(shared, geo), link = ring(shared, geo), dead = ring(shared, geo), selRing = ring(shared, geo), aimRing = ring(shared, geo), walkRing = ring(shared, geo), walkMark = pointer(shared, geo), foot = tile(shared, geo), sel = tile(shared, geo);
  sel.material.uniforms.uBreathe.value = 1; sel.material.uniforms.uFill.value = 0; link.material.uniforms.uFill.value = 0.4; dead.material.uniforms.uFill.value = 0;
  group.add(range, link, dead, selRing, aimRing, walkRing, walkMark, foot, sel);

  // ── buildable grid, from a one-texel-per-tile map
  let data = null, tex = null, gridMat = null, grid = null, map = null, gridSig = '';
  function load(m) {
    map = m; gridSig = ''; if (grid) { group.remove(grid); grid.geometry.dispose(); gridMat.dispose(); tex.dispose(); }
    data = new Uint8Array(m.w * m.h * 4); tex = new THREE.DataTexture(data, m.w, m.h, THREE.RGBAFormat); tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.needsUpdate = true;
    gridMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { t: { value: tex }, uS: { value: new THREE.Vector2(m.w, m.h) }, uA: { value: 0 }, uTime: shared.uTime, uAt: { value: new THREE.Vector2(-99, -99) } },
      vertexShader: 'varying vec2 vP; uniform vec2 uS; void main() { vP = uv * uS; vP.y = uS.y - vP.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 vP; uniform sampler2D t; uniform vec2 uS, uAt; uniform float uA, uTime; void main() { vec2 c = floor(vP), f = vP - c - .5; vec4 q = texture2D(t, (c + .5) / uS); if (q.r < .5) discard;
        vec2 e = .5 - abs(f); float w = fwidth(vP.x) + fwidth(vP.y), d = min(e.x, e.y), line = 1. - smoothstep(.012, .012 + w * .75, d); float tick = line * smoothstep(.34, .22, max(e.x, e.y)) ;
        float near = exp(-dot(vP - uAt, vP - uAt) * .045); vec3 col = vec3(1., .94, .80); float a = line * (.035 + .16 * near) + tick * (.10 + .42 * near) + .012 + .035 * near;
        if (q.g > .5) { float p = .5 + .5 * sin(uTime * 3. + (c.x + c.y) * .6), ins = 1. - smoothstep(.02, .02 + w, abs(d - .07)); col = vec3(.30, 1., .66); a = max(a, .16 + .16 * p + ins * .7); }
        gl_FragColor = vec4(col, a * uA);
        ${FINISH} }`,
    });
    grid = new THREE.Mesh(new THREE.PlaneGeometry(m.w, m.h).rotateX(-Math.PI / 2), gridMat); grid.position.set((m.w - 1) / 2, 0.035, (m.h - 1) / 2); grid.renderOrder = 2; grid.visible = false; group.add(grid);
  }
  function fillGrid(s, key) {
    const sig = key + s.structs.length + '/' + s.nextId; if (sig === gridSig) return; gridSig = sig;
    const on = STRUCTS[key] && STRUCTS[key].on, best = key === 'dredge' ? 'ash' : key === 'moondish' ? 'pool' : null;
    for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) { const t = map.tiles[y][x], i = (y * map.w + x) * 4; data[i] = (on ? t === on : t === 'lawn' || t === 'ash' || t === 'pool') ? 255 : 0; data[i + 1] = t === best ? 255 : 0; data[i + 3] = 255; }
    for (const st of s.structs) { const w = st.size || st.w || 1, h = st.size || st.h || 1; for (let y = st.y; y < st.y + h; y++) for (let x = st.x; x < st.x + w; x++) if (x >= 0 && y >= 0 && x < map.w && y < map.h) data[(y * map.w + x) * 4] = 0; }
    tex.needsUpdate = true;
  }

  // ── preview tubes: arcs of light, dashes running toward the new building
  const LN = 14, SEG = 18, lineGeo = new THREE.BufferGeometry(), lp = new Float32Array((SEG + 1) * 2 * 3), li = [];
  for (let i = 0; i <= SEG; i++) { lp.set([i / SEG, -1, 0, i / SEG, 1, 0], i * 6); if (i < SEG) { const a = i * 2; li.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
  lineGeo.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lineGeo.setIndex(li);
  const lines = [];
  for (let i = 0; i < LN; i++) {
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, uniforms: { uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color(GOOD) }, uTime: shared.uTime, uA: { value: 0 } },
      vertexShader: 'uniform vec3 uFrom, uTo; varying vec2 vU; varying float vL; void main() { vec3 d = uTo - uFrom; float k = position.x, L = length(d); vec3 p = uFrom + d * k; p.y += sin(k * 3.14159) * (.25 + L * .06); vec3 s = normalize(vec3(-d.z, 0., d.x) + 1e-5); p += s * position.y * .055; vU = vec2(k * L, position.y); vL = L; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
      fragmentShader: `varying vec2 vU; varying float vL; uniform float uTime, uA; uniform vec3 uCol; void main() { float d = smoothstep(.30, .22, abs(fract(vU.x * 2.6 - uTime * 1.6) - .5)), e = smoothstep(1., .5, abs(vU.y)); float a = e * (.28 + .72 * d) * uA * smoothstep(0., .25, vU.x) * smoothstep(0., .25, vL - vU.x); gl_FragColor = vec4(uCol * 1.3, a);
        ${FINISH} }` });
    const q = new THREE.Mesh(lineGeo, m); q.frustumCulled = false; q.renderOrder = 10; q.visible = false; lines.push(q); group.add(q);
  }

  // ── the ghost: any model, in tinted glass
  // (a standard material underneath, because the structures' moving parts are skinned)
  const glass = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25, metalness: 0, transparent: true, opacity: 0.7 }), uCol = { value: new THREE.Color(GOOD) };
  glass.onBeforeCompile = sh => {
    sh.uniforms.uCol = uCol; sh.uniforms.uTime = shared.uTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWy;').replace('#include <project_vertex>', '#include <project_vertex>\nvWy = (modelMatrix * vec4(transformed, 1.)).y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uCol; uniform float uTime; varying float vWy;').replace('#include <opaque_fragment>', `
      float f = 1. - abs(dot(normal, normalize(vViewPosition))), sc = smoothstep(.80, 1., fract(vWy * 1.1 - uTime * .35));
      outgoingLight = mix(outgoingLight, vec3(dot(outgoingLight, vec3(.33))) * uCol * 1.6, .62) + uCol * (.10 + f * f * .9 + sc * .22); diffuseColor.a = .52 + f * .4;
      #include <opaque_fragment>`);
  };
  const ghosts = {}; let gh = null, ghostKey = null, ghostT = 0;
  const model = key => {
    if (ghosts[key]) return ghosts[key]; const g = new THREE.Group(); let m = null; try { m = makeStructure(key, 1, null); } catch (e) { console.warn('ghost', key, e); }
    if (m) { const drop = []; m.traverse(o => { if (o.name === 'pool' || o.isPoints || o.isLight || o.isSprite) drop.push(o); else if (o.isMesh) { o.material = glass; o.castShadow = o.receiveShadow = false; o.renderOrder = 7; } }); for (const o of drop) o.parent && o.parent.remove(o); g.add(m); }
    g.visible = false; group.add(g); return (ghosts[key] = g);
  };

  const hqGap = (hq, x, y) => Math.hypot(Math.max(hq.x - 0.5 - x, 0, x - (hq.x + hq.w - 0.5)), Math.max(hq.y - 0.5 - y, 0, y - (hq.y + hq.h - 0.5)));
  const relay = st => (st.kind === 'hq' ? HQ_LINK : st.kind === 'industry' ? (statRow(st) || {}).link || STRUCTS[st.key].link || 0 : 0);
  const gapTo = (st, x, y) => (st.kind === 'hq' ? hqGap(st, x, y) : Math.hypot(st.cx - x, st.cy - y));
  /** What relink() would do with a building here: the parent it would hang from first, then (for relays) every other neighbour in reach. */
  function links(s, key, x, y) {
    const o = (STRUCTS[key].size - 1) / 2, cx = x + o, cy = y + o, mine = STRUCTS[key].link || 0, best = economy.linkAt ? economy.linkAt(s, key, x, y) : null, out = [];
    for (const st of s.structs) { const r = relay(st), d = gapTo(st, cx, cy); if (d > Math.max(r, mine) + 1e-6 || (!r && !mine)) continue; if (st.id === best || mine) out.push({ st, d, best: st.id === best }); }
    return out.sort((a, b) => b.best - a.best || a.d - b.d).slice(0, LN);
  }

  const fade = (o, on, dt, k = 10) => { const u = o.material.uniforms.uA; u.value += ((on ? 1 : 0) - u.value) * (1 - Math.exp(-k * dt)); if (!on && u.value < 0.01) u.value = 0; o.visible = u.value > 0; };
  let aimed = null, selected = null, lineSig = '', L = [];
  const _t = new THREE.Vector3();
  return {
    group, load, links,
    ghost(g) { gh = g; }, aim(a) { aimed = a; }, select(id) { selected = id; },
    get active() { return !!gh; },
    /** range: (structure) => tiles, for the selected building */
    update(dt, s, tool, rangeOf) {
      ghostT += dt; const on = !!(gh && s && STRUCTS[gh.key]), at = on && gh.x !== null && gh.x !== undefined, key = on ? gh.key : tool;
      if (grid) { if (s && key && STRUCTS[key]) fillGrid(s, key); fade(grid, !!(s && key && STRUCTS[key]), dt, 7); }
      if (ghostKey && (!at || ghostKey !== gh.key)) { ghosts[ghostKey].visible = false; ghostKey = null; }
      let row = null, cx = 0, cy = 0;
      if (at) {
        const d = STRUCTS[gh.key], o = (d.size - 1) / 2, m = model(gh.key), first = ghostKey !== gh.key; cx = gh.x + o; cy = gh.y + o; ghostKey = gh.key; m.visible = true; row = d.lv[0];
        const k = first ? 1 : 1 - Math.exp(-26 * dt); m.position.x += (cx - m.position.x) * k; m.position.z += (cy - m.position.z) * k; m.position.y = 0.05 + Math.sin(ghostT * 3) * 0.025;
        const c = gh.ok ? GOOD : BAD; uCol.value.set(c); foot.material.uniforms.uCol.value.set(c); range.material.uniforms.uCol.value.set(gh.ok ? 0xc8ffe2 : BAD); link.material.uniforms.uCol.value.set(gh.ok ? IVORY : BAD);
        foot.material.uniforms.uH.value.set(d.size / 2, d.size / 2); foot.position.x = m.position.x; foot.position.z = m.position.z; range.position.x = link.position.x = dead.position.x = m.position.x; range.position.z = link.position.z = dead.position.z = m.position.z;
        if (row.range) range.material.uniforms.uR.value = row.range; if (d.link) link.material.uniforms.uR.value = d.link; if (row.min) { dead.material.uniforms.uR.value = row.min; dead.material.uniforms.uCol.value.set(BAD); }
        gridMat.uniforms.uAt.value.set(cx + 0.5, cy + 0.5);
      } else if (gridMat) gridMat.uniforms.uAt.value.set(-99, -99);
      fade(foot, at, dt, 16); fade(range, at && !!row.range, dt, 12); fade(link, at && !!STRUCTS[gh.key].link, dt, 12); fade(dead, at && !!row.min, dt, 12);

      const sig = at ? `${gh.key} ${gh.x} ${gh.y} ${s.structs.length} ${s.nextId}` : ''; if (sig !== lineSig) { lineSig = sig; L = at ? links(s, gh.key, gh.x, gh.y) : []; }
      for (let i = 0; i < LN; i++) {
        const q = lines[i], o = L[i]; if (o) {
          const u = q.material.uniforms, st = o.st; if (st.kind === 'hq') _t.set(Math.max(st.x, Math.min(st.x + st.w - 1, cx)), 0.8, Math.max(st.y, Math.min(st.y + st.h - 1, cy))); else _t.set(st.cx, 0.55, st.cy);
          u.uFrom.value.copy(_t); u.uTo.value.set(cx, 0.55, cy); u.uCol.value.set(!gh.ok ? BAD : o.best ? GOOD : IVORY); u.uA.value = o.best ? 1 : 0.5; q.visible = true;
        } else q.visible = false;
      }

      let st = null; if (s && selected !== null && selected !== undefined) for (const q of s.structs) if (q.id === selected) { st = q; break; }
      if (st) {
        const w = st.size || st.w, h = st.size || st.h; sel.material.uniforms.uH.value.set(w / 2, h / 2); sel.position.x = selRing.position.x = st.cx; sel.position.z = selRing.position.z = st.cy; sel.material.uniforms.uCol.value.set(0xffe2a0);
        const r = st.kind === 'tower' ? rangeOf(st) : st.kind === 'industry' ? relay(st) : 0; selRing.userData.r = r; if (r) { const u = selRing.material.uniforms; u.uR.value = r; u.uCol.value.set(st.kind === 'tower' ? 0xc8ffe2 : IVORY); }
      }
      fade(sel, !!st, dt, 14); fade(selRing, !!st && selRing.userData.r > 0, dt, 12);
      if (aimed) { aimRing.position.x = aimed.x; aimRing.position.z = aimed.y; const u = aimRing.material.uniforms; u.uR.value = aimed.r || 1; u.uCol.value.set(aimed.color === undefined ? GOOD : aimed.color); }
      fade(aimRing, !!aimed, dt, 18);

      const H = s && s.hero, off = !!H && !(H.rest > 0) && H.tx !== null && H.tx !== undefined && Math.hypot(H.tx - H.x, H.ty - H.y) > 0.5;      // "over there, old sport": rings closing on the spot until he reaches it
      if (off) { for (const q of [walkRing, walkMark]) { q.position.x = H.tx; q.position.z = H.ty; } walkRing.material.uniforms.uR.value = 0.42 + 0.75 * (1 - (ghostT * 1.3) % 1); }
      fade(walkRing, off, dt, 14); fade(walkMark, off, dt, 14);
    },
  };
}
