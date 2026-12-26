// The lawn, for people without a mouse. A thing taken up from the keyboard is moved with the arrows and set down with Enter;
// comma and full stop walk through what has already been built. The first real movement of a mouse hands it back.
import { clamp } from './dom.js';
import { safe } from './facts.js';
import { canBuild } from '../../sim/build.js';
import { STRUCTS } from '../../data/structures.js';
import { ABILITIES } from '../../data/abilities.js';

const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

export function createCursor(app, busy) {
  let byKey = false, live = false, tool = null, at = null;

  function draw() {
    const t = app.ui.tool, v = app.view; if (!t || !at || !v) return;
    app.ui.hover = { x: at.x, y: at.y, tile: { x: Math.round(at.x), y: Math.round(at.y) }, struct: null, enemy: null };
    if (t.build) {
      const o = (STRUCTS[t.build].size - 1) / 2, x = Math.round(at.x - o), y = Math.round(at.y - o);
      v.ghost({ key: t.build, x, y, ok: safe('canBuild', () => canBuild(app.s, app.game.map, t.build, x, y).ok, false) });
    } else v.aim({ x: at.x, y: at.y, r: ABILITIES[t.ability].radius, color: 0x3dffa2 });
    // keep it in view
    const p = v.project && v.project(at.x, at.y, 0); if (!p || p.behind || !v.cam) return;
    const x = clamp(p.x, 120, innerWidth - 120), y = clamp(p.y, 130, innerHeight - 220);
    if (x !== p.x || y !== p.y) v.cam.pan(x - p.x, y - p.y);
  }
  function start() {
    const map = app.game.map, hq = map.hq, foe = app.ui.tool.ability && app.s.enemies.length ? app.s.enemies.reduce((a, b) => (b.d > a.d ? b : a)) : null;
    if (foe) at = { x: foe.x, y: foe.y };
    else if (!at) at = { x: clamp(hq.x + hq.w + 2, 0, map.w - 1), y: Math.round(hq.y + hq.h / 2) };
    live = true; draw();
  }
  function walk(d) {
    const S = app.s.structs.filter(q => q.kind !== 'hq'); if (!S.length) return;
    const i = S.findIndex(q => q.id === app.ui.sel), q = S[i < 0 ? (d > 0 ? 0 : S.length - 1) : (i + d + S.length) % S.length];
    app.select(q.id);
  }

  addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) byKey = live = false; }, true);
  addEventListener('pointerdown', () => { byKey = live = false; }, true);
  addEventListener('keydown', e => {
    byKey = true;
    if (busy() || !app.s || e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'INPUT') return;
    const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (live && app.ui.tool && STEP[e.key]) { const [x, y] = STEP[e.key], n = e.shiftKey ? 4 : 1, m = app.game.map; at = { x: clamp(at.x + x * n, 0, m.w - 1), y: clamp(at.y + y * n, 0, m.h - 1) }; draw(); eat(); return; }
    if (live && app.ui.tool && e.key === 'Enter' && !e.repeat) {
      const f = document.activeElement; if (f && f.tagName === 'BUTTON' && !f.classList.contains('item') && !f.classList.contains('ab')) return;   // that button was meant
      eat();
      const t = app.ui.tool, o = t.build ? (STRUCTS[t.build].size - 1) / 2 : 0;
      const r = t.build ? app.do({ type: 'build', key: t.build, x: Math.round(at.x - o), y: Math.round(at.y - o) }) : app.do({ type: 'ability', key: t.ability, x: at.x, y: at.y });
      if (r.ok && t.ability) app.setTool(null); else draw();
      return;
    }
    if (!app.ui.tool && (e.key === ',' || e.key === '.')) { walk(e.key === '.' ? 1 : -1); eat(); }
  }, true);
  app.on('ui', () => {
    const t = app.ui.tool; if (t === tool) return; tool = t;
    if (!t) live = false; else if (byKey && app.s && app.game) start();
  });
  app.on('start', () => { at = null; live = false; tool = null; });

  return { /** True while the arrows are carrying something. */ get live() { return live; } };
}
