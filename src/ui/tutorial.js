// Nick's assistance. A light, skippable run of remarks through the first four nights of West Egg.
// Each step watches the state (never the clock), points at the control it is talking about, and retires
// when the player has actually done the thing. Nothing here blocks play or takes a click away from the board.
import { h, set, cls, css, show, clamp } from './hud/dom.js';
import { stored, costOf, forecast } from './hud/facts.js';
import { pourable } from './hud/social.js';
import { NICK } from './icons.js';
import { ABILITIES } from '../data/abilities.js';
import { STRUCTS, HQ_LINK } from '../data/structures.js';
import { pathAt } from '../sim/map.js';
import { canBuild } from '../sim/build.js';

const count = (s, k) => s.structs.filter(q => q.key === k).length;
const lots = (s, k) => s.cash >= costOf(s, k).cash;

/** A good tile for a first tower (most road in reach) or a first industry building (near the house, on a pool if it is a dish). */
function bestSpot(s, map, key) {
  const d = STRUCTS[key], hq = map.hq, half = (d.size - 1) / 2; let best = null, top = -1e9;
  const road = []; for (const p of map.paths) for (let q = 0; q < p.len; q += 0.5) road.push(pathAt(p, q));
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    if (!canBuild({ ...s, cash: 1e6 }, map, key, x, y).ok) continue;
    const cx = x + half, cy = y + half, dx = Math.max(hq.x - 0.5 - cx, 0, cx - (hq.x + hq.w - 0.5)), dy = Math.max(hq.y - 0.5 - cy, 0, cy - (hq.y + hq.h - 0.5)), home = Math.hypot(dx, dy);
    let v = 0;
    if (d.kind === 'tower') { const R = d.lv[0].range - 0.2; for (const p of road) if (Math.hypot(p.x - cx, p.y - cy) < R) v++; v -= home * 0.6; }
    else { v = home > HQ_LINK - 0.6 ? -100 : -Math.abs(home - 3); if (key === 'moondish' && map.tiles[y][x] === 'pool') v += 20; for (const p of road) if (Math.hypot(p.x - cx, p.y - cy) < 1.6) v -= 0.4; }
    if (v > top) { top = v; best = { x: cx, y: cy }; }
  }
  return best;
}

export function createTutorial(app, hud) {
  const A = hud.anchors;
  // Placing something takes two pointers: first the tray, then the lawn.
  const place = key => s => {
    const t = app.ui.tool;
    if (t && t.build === key) { const at = spot(s, key); if (at) return { world: at }; }
    return { el: A.item(key) };
  };
  let spots = {};
  const spot = (s, key) => { const k = key + s.structs.length; return k in spots ? spots[k] : (spots = { [k]: bestSpot(s, app.game.map, key) })[k]; };
  const inExchange = (tab, el) => () => (app.ui.panel !== 'exchange' ? { el: A.exchange } : A.ex.narrow && A.ex.tabNow !== tab ? { el: A.ex.tab(tab) } : { el: el() });

  // when: is it time?  done: has it been done?  at: where to point.  note: a remark with a button, for things there is nothing to do about.
  const STEPS = [
    { id: 'cork', when: s => s.phase === 'day' && lots(s, 'champagne'), done: s => count(s, 'champagne') > 0, at: place('champagne'),
      text: 'They will come up that road after dark. Gatsby suggests a Champagne Battery beside it. Choose one, then choose the lawn, somewhere it can see two stretches of road at once.' },
    { id: 'corks', when: s => s.night === 1 && s.phase === 'day' && lots(s, 'champagne'), done: s => count(s, 'champagne') > 1 || s.phase === 'night', at: place('champagne'),
      text: 'One battery is a gesture. Two or three is a policy. Anything built by day may be sold back that same day for the full price.' },
    { id: 'night', when: s => s.phase === 'day' && s.night === 1, done: s => s.phase === 'night' || s.night > 1, at: () => ({ el: A.night }),
      text: 'Tonight’s guests are on the list above, or behind the little strip. When you are ready, let night fall. There is no hurry. They have been dead for years.' },
    { id: 'smile', when: s => s.phase === 'night' && s.enemies.length >= 3 && s.charm >= ABILITIES.smile.cost && s.abil.smile.cd <= 0, done: s => s.abil.smile.cd > 0, at: s => (app.ui.tool && app.ui.tool.ability === 'smile' ? { world: crowd(s) } : { el: A.ability('smile') }),
      text: 'Now would be a moment for the smile. Press Q, or touch it, and cast it over the thick of them. They turn round and walk the other way. I have felt it myself.' },
    { id: 'dish', when: s => s.phase === 'day' && s.night >= 2 && lots(s, 'moondish'), done: s => count(s, 'moondish') > 0, at: place('moondish'),
      text: 'Corks will not stop Old Money. Moonlight will, once it is bottled. Under Industry you will find a Moon Dish. Put it near the house; beside the pool it gathers half as much again.' },
    { id: 'still', when: s => s.phase === 'day' && s.night >= 2 && count(s, 'moondish') > 0 && lots(s, 'still'), done: s => count(s, 'still') > 0, at: place('still'),
      text: 'And a Copper Still to turn it into moonshine. The brass tubes find their own way between things that stand close enough. A still can drink from two dishes and ask for a third.' },
    { id: 'bar', when: s => s.phase === 'day' && s.night >= 2 && count(s, 'still') > 0 && lots(s, 'speakeasy'), done: s => count(s, 'speakeasy') > 0, at: place('speakeasy'),
      text: 'A Speakeasy sells what you make for a third more than the Exchange will give. It is a drug-store, if anybody asks.' },
    { id: 'heat', when: s => s.heat >= 2, done: () => false, note: true, at: () => ({ el: A.heat }),
      text: 'Somebody has asked. Every sale adds a little heat. Every thirty degrees sends an Agent up the road with a padlock. The Commissioner can be soothed, at the Exchange, for a price.' },
    { id: 'band', when: s => s.phase === 'day' && s.night >= 3 && lots(s, 'orchestra'), done: s => count(s, 'orchestra') > 0, at: place('orchestra'),
      text: 'An orchestra has arrived. The dead cannot hear a saxophone without dancing to it, and while they dance they stand still. Put it where your batteries already look.' },
    { id: 'sell', when: s => s.night >= 3 && !s.event && s.phase === 'day' && stored(s, 'shine') >= 5, done: s => !!(s.ledger.sold && s.ledger.sold.shine > 0 && app.ui.panel === 'exchange'), at: inExchange('goods', () => A.ex.sell('shine')),
      text: 'The Exchange buys anything you make, day or night. Sell five quarts and watch the price dip. It comes back if you leave it alone. It will sell you silver, too, which the best improvements want.' },
    { id: 'party', when: s => s.phase === 'day' && s.night >= 4 && !s.event && pourable(s) >= 4, done: s => s.party > 0, at: () => (app.ui.panel === 'party' ? { el: A.card(1) } : { el: A.party }),
      text: 'You might give a party. The tips are handsome, provided there is something to pour. It also brings more of them, in better health. That is rather the idea.' },
    { id: 'short', when: s => s.phase === 'day' && s.night >= 4 && !s.event && s.cash >= 30 && forecast(s).some(g => g.key === 'oldmoney' || g.key === 'flapper'), done: s => s.stock.EGG.pos < 0, at: inExchange('shares', () => (app.ui.sym && app.ui.sym !== 'EGG' ? A.ex.sym('EGG') : A.ex.short())),
      text: 'I am in the bond business, so take this as advice. Half of tonight’s list are East Egg shareholders. If you mean to stake them, sell East Egg short first. Then buy it back after the funeral.' },
    { id: 'bye', when: s => s.phase === 'day' && s.night >= 4, done: () => false, note: true, last: true, at: () => null,
      text: 'That is everything I know, and some of it I only suspect. You will manage. If you want me I shall be over here, reserving judgement.' },
  ];
  const crowd = s => { const e = s.enemies.slice().sort((a, b) => (b.d || 0) - (a.d || 0))[Math.min(2, s.enemies.length - 1)]; return e ? { x: e.x, y: e.y } : null; };

  // ───────────── Nick, and a brass hand ─────────────
  const face = h('span.face'); face.innerHTML = NICK;
  const text = h('p.prose'), ok = h('button', { on: { click: () => { finish(cur); } } }, 'Very well');
  const skip = h('button.quiet', { on: { click: () => stop() } }, 'I can manage, Nick');
  const el = h('aside.hud-nick.lacq', { 'aria-label': 'Nick Carraway advises', 'aria-live': 'polite', hidden: true }, face, h('div', h('b.who', 'Nick Carraway'), text, h('div.nb', ok, skip)));
  const hand = h('div.hud-hand', { 'aria-hidden': 'true', hidden: true });
  hand.innerHTML = '<svg viewBox="0 0 40 56"><path d="M9 1h22v15H9z" fill="#141a2e" stroke="#e0b25a" stroke-width="1.5"/><path d="M8 14h24v6H8z" fill="#e0b25a"/><path d="M10 20h20c2.5 4 3.5 8 2.5 13-.6 3-2.5 4-4.5 4h-3.5v13.5a3.6 3.6 0 0 1-7.2 0V37c-4 0-7.3-2-7.8-6-.3-4-.3-8 .5-11z" fill="#fff4dc" stroke="#8d6227" stroke-width="1.3"/><path d="M24.5 37c0-4 .3-6-.5-8M28.5 36c0-3 0-5-.8-7M17.3 38c-.3-3 .2-6 1.7-8" fill="none" stroke="#b98d4a" stroke-width="1.2" stroke-linecap="round"/><circle cx="20" cy="17" r="1.3" fill="#7a1f3d"/></svg>';

  let cur = null, target = null, ring = null, since = 0;
  const memo = () => app.profile.nick || (app.profile.nick = {});
  const enabled = () => app.profile.tutorial !== false && app.s && app.s.chapter === 'westegg' && !app.s.endless;
  function finish(st) { if (!st) return; memo()[st.id] = true; app.saveProfile && app.saveProfile(); cur = null; if (st.last) stop(); }
  function stop() { app.profile.tutorial = false; app.profile.nick = {}; app.saveProfile && app.saveProfile(); cur = null; hide(); }
  function hide() { show(el, false); show(hand, false); if (ring) { ring.classList.remove('nicked'); ring = null; } target = null; }

  return {
    el, hand,
    /** The step on show, for tests. */
    get step() { return cur && cur.id; },
    reset() { cur = null; spots = {}; hide(); if (app.s && app.s.chapter === 'westegg' && app.s.night === 1 && app.profile.tutorial !== false) app.profile.nick = {}; },
    update(s) {
      if (!enabled() || (app.screens && app.screens.open)) { if (!el.hidden) hide(); return; }
      const m = memo(), now = performance.now();
      if (s.night > 5) { stop(); return; }
      if (cur && cur.done(s)) { finish(cur); if (!cur && app.profile.tutorial === false) return; }
      for (const q of STEPS) if (!m[q.id] && q !== cur && q.done(s)) m[q.id] = true;      // done without being asked
      if (cur && !cur.when(s) && now - since > 600) cur = null;
      if (!cur) { const n = STEPS.find(q => !m[q.id] && q.when(s)); if (n) { cur = n; since = now; set(text, n.text); show(ok, !!n.note); el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); } }
      if (!cur) { hide(); return; }
      show(el, true);
      let a = null; try { a = cur.at(s); } catch { a = null; }
      target = a;
      const r = a && a.el ? a.el : null; if (ring !== r) { if (ring) ring.classList.remove('nicked'); ring = r; if (r) r.classList.add('nicked'); }
    },
    frame() {
      if (!cur || el.hidden || !target) { show(hand, false); return; }
      let x, y, up = false;
      if (target.el) {
        const b = target.el.getBoundingClientRect(); if (!b.width || (target.el.checkVisibility && !target.el.checkVisibility({ visibilityProperty: true }))) { show(hand, false); return; }
        x = clamp(b.left + b.width / 2, 24, innerWidth - 24); up = b.top < 90; y = up ? b.bottom + 6 : b.top - 6;
        const host = target.el.closest('.tray-row'); if (host) { const q = host.getBoundingClientRect(); x = clamp(x, q.left + 16, q.right - 16); }
      } else if (target.world && app.view && app.view.project) {
        const p = app.view.project(target.world.x, target.world.y, 0.4); if (!p || p.behind) { show(hand, false); return; } x = p.x; y = p.y - 6;
      } else { show(hand, false); return; }
      show(hand, true); cls(hand, 'up', up); css(hand, 'transform', `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)`);
    },
  };
}
