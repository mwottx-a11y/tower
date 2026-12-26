// Nick's assistance. A light, skippable run of remarks through the first four nights of West Egg.
// Each step watches the state (never the clock), points at the control it is talking about, and retires
// when the player has actually done the thing. Nothing here blocks play or takes a click away from the board.
import { h, ico, set, cls, css, show, clamp, money } from './hud/dom.js';
import { TOUCH } from './hud/placing.js';
import { stored, costOf, forecast } from './hud/facts.js';
import { pourable } from './hud/social.js';
import { NICK } from './icons.js';
import { ABILITIES, HERO } from '../data/abilities.js';
import { STRUCTS } from '../data/structures.js';
import { pathAt } from '../sim/map.js';
import { canBuild } from '../sim/build.js';
import { heroHome } from '../sim/combat.js';

const count = (s, k) => s.structs.filter(q => q.key === k).length;
const lots = (s, k) => s.cash >= costOf(s, k).cash;

/**
 * A good tile for something new. For a gun, a bend with plenty of road in reach (and tubes, if it needs feeding);
 * for works, near the house and off the road.
 */
export function bestSpot(s, map, key) {
  const d = STRUCTS[key], hq = map.hq, half = (d.size - 1) / 2, ammo = !!d.lv[0].ammo, rich = { ...s, cash: 1e6 }, road = roadPoints(map); let best = null, top = -1e9;
  // a band is wasted where nobody is shooting: count only the road some gun can already see
  const guns = s.structs.filter(q => q.kind === 'tower'), seen = road.filter(p => guns.some(q => Math.hypot(p.x - q.cx, p.y - q.cy) < 3.2)), heard = seen.length ? seen : road;
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    const can = canBuild(rich, map, key, x, y); if (!can.ok) continue;
    const cx = x + half, cy = y + half, dx = Math.max(hq.x - 0.5 - cx, 0, cx - (hq.x + hq.w - 0.5)), dy = Math.max(hq.y - 0.5 - cy, 0, cy - (hq.y + hq.h - 0.5)), home = Math.hypot(dx, dy);
    const near = R => road.filter(p => Math.hypot(p.x - cx, p.y - cy) < R).length, pool = map.tiles[y][x] === 'pool', cut = can.link === null;
    let v;
    if (d.lv[0].atk === 'aura') v = heard.filter(p => Math.hypot(p.x - cx, p.y - cy) < d.lv[0].range).length - home * 0.15;
    else if (d.kind === 'tower') v = near(d.lv[0].range) - home * 0.15 - (ammo && cut ? 60 : 0) - (pool ? 4 : 0);
    else v = (cut ? -100 : 0) - Math.abs(home - 2.5) - near(1.6) * 0.4 + (pool ? (key === 'moondish' ? 20 : -20) : 0);
    if (v > top) { top = v; best = { x: cx, y: cy }; }
  }
  return best;
}
/** Where Gatsby does most good: on the grass, a pace from the road, with as many guns as possible in earshot. */
export function goodPost(s, map) {
  const guns = s.structs.filter(q => q.kind === 'tower'), road = roadPoints(map); let best = null, top = -1e9;
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) {
    if (map.tiles[y][x] !== 'lawn' || s.structs.some(q => q.kind !== 'hq' && Math.abs(q.cx - x) < 1 && Math.abs(q.cy - y) < 1)) continue;
    const away = road.map(p => Math.hypot(p.x - x, p.y - y)); if (Math.min(...away) < 0.9) continue;
    const v = guns.filter(q => Math.hypot(q.cx - x, q.cy - y) < HERO.aura.range).length * 10 + away.filter(q => q < HERO.range).length;
    if (v > top) { top = v; best = { x, y }; }
  }
  return best;
}
function roadPoints(map) { const out = []; for (const p of map.paths) for (let q = 0; q < p.len; q += 0.5) out.push(pathAt(p, q)); return out; }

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

  const day = (s, n = 1) => s.phase === 'day' && s.night >= n && !s.event, has = k => s => count(s, k) > 0;
  const strolled = s => { const H = s.hero, o = heroHome(app.game.map); return H.tx !== null || Math.hypot(H.x - o.x, H.y - o.y) > 1.5; };
  let postKey = '', post = null;
  const stand = s => { const k = s.structs.length + '/' + s.night; if (k !== postKey) { postKey = k; post = goodPost(s, app.game.map); } return post; };
  const plain = s => s.structs.find(q => q.key === 'champagne' && q.lvl === 1);
  const improving = s => { const q = s.structs.find(x => x.id === app.ui.sel); return q && q.kind === 'tower' && q.lvl === 1 ? { el: A.insp.upgrade() } : { world: { x: plain(s).cx, y: plain(s).cy, h: 0.8 } }; };      // the top of it: its foot may be behind something else, which would answer instead

  // How a thing is done, by finger or by mouse. (src/input.js is the authority on both.)
  const by = (touch, mouse) => (TOUCH ? touch : mouse);

  // gist: the same in half a dozen words, for the slip he leaves on a small screen when he has finished talking.
  // when: is it time?  done: has it been done?  at: where to point.  note: a remark with a button, for things there is nothing to do about.
  // The order is the order in which a sensible person would spend the money; dev/first/nick.mjs plays it to the letter, and wins.
  const STEPS = [
    { id: 'cork', when: s => day(s) && lots(s, 'champagne'), done: has('champagne'), at: place('champagne'),
      gist: 'A Champagne Battery, by a bend',
      text: by('They walk up that road from the jetty, and they must not reach the house. Drag a Champagne Battery out of the tray, and let go beside a bend.', 'They come ashore at the jetty and walk up that road, and they must not reach the house. Take a Champagne Battery from the tray, and set it by a bend, where it can see two stretches of road at once.') },
    { id: 'corks', note: true, when: s => day(s) && s.night === 1 && lots(s, 'champagne'), done: s => count(s, 'champagne') > 2 || s.phase === 'night', at: place('champagne'),
      gist: 'Two more, within sight of the first',
      text: 'One battery is a gesture. Three is a policy. Keep them within sight of one another. ' + by('What is built by day sells back that day for the full price.', 'Anything built by day may be sold back that same day for the full price.') },
    { id: 'walk', note: true, start: () => { if (app.ui.tool) app.setTool(null); }, when: s => day(s) && s.night === 1, done: s => strolled(s) || s.night > 1, at: s => ({ world: stand(s) }),
      gist: by('Tap the lawn to send Mr. Gatsby', 'Right-click the lawn to send Mr. Gatsby'),
      text: 'Mr. Gatsby will help, if he is told where to stand. ' + by('Tap the lawn beside your batteries: they fire faster when he is looking. Tap twice to look closer.', 'Right-click the lawn beside your batteries. He carries a silver revolver, and they fire faster when he is looking.') },
    { id: 'night', when: s => s.phase === 'day' && s.night === 1, done: s => s.phase === 'night' || s.night > 1, at: () => ({ el: A.night }),
      gist: 'Read the list, then let night fall',
      text: by('The guest list says who is coming, and what they dislike. When you are ready, let night fall. There is no hurry. They have been dead for years.', 'The guest list says who is coming. Choose a name, and it will tell you what they dislike. When you are ready, let night fall. There is no hurry. They have been dead for years.') },
    { id: 'smile', when: s => s.phase === 'night' && s.charm >= ABILITIES.smile.cost && s.abil.smile.cd <= 0 && s.enemies.filter(e => !e.boss && e.d > 16).length >= 3, done: s => s.abil.smile.cd > 0, at: s => (app.ui.tool && app.ui.tool.ability === 'smile' ? { world: crowd(s) } : { el: A.ability('smile') }),
      gist: 'The smile, where they are thickest',
      text: 'Now would be a moment for the smile. ' + by('Drag it onto the thick of them, and they turn round and walk the other way.', 'Press Q, or click it, then choose the thick of them. They turn round and walk the other way. I have felt it myself.') },
    { id: 'leak', note: true, when: s => s.dream < s.dreamMax, done: () => false, at: () => ({ el: A.dream }),
      gist: 'One got in. More guns.',
      text: 'One of them has got in. Everyone who does puts out a little of the green light, and when it is dark the summer is over. ' + by('More guns, I think.', 'It does not come back by itself. More guns, I think, before more of anything else.') },
    { id: 'dish', when: s => day(s, 2) && lots(s, 'moondish'), done: has('moondish'), at: place('moondish'),
      gist: 'A Moon Dish, near the house',
      text: 'Corks amuse them. Moonlight kills them, once it is bottled. ' + by('A Moon Dish catches it. Put one by the pool near the house, where it gathers half as much again.', 'Under Industry there is a Moon Dish, to catch it. Put it near the house; beside the pool it gathers half as much again.') },
    { id: 'still', when: s => day(s, 2) && count(s, 'moondish') > 0 && lots(s, 'still'), done: has('still'), at: place('still'),
      gist: 'A Copper Still, beside the dish',
      text: 'Now a Copper Still, to make the moonlight into moonshine. The brass tubes find their own way between things that stand close enough' + by('.', ', and carry the quarts down to our cellar.') },
    { id: 'watch', note: true, when: s => s.phase === 'night' && s.ledger.made && s.ledger.made.shine >= 2, done: () => false, at: () => ({ el: A.good('shine') }),
      gist: 'Moonlight in, moonshine out',
      text: by('There. Moonlight in, moonshine out, and the quarts are ours: for the guns, for guests, or for sale. If the still stands idle, it wants another dish.', 'There. Moonlight in, moonshine out, and the quarts are ours. The whole business is what one does with them: feed them to the guns, pour them for guests, or sell them. If the still stands idle, it wants another dish.') },
    { id: 'sell', when: s => day(s, 3) && stored(s, 'shine') >= 12, done: s => !!(s.ledger.sold && s.ledger.sold.shine > 0), at: inExchange('goods', () => A.ex.sell('shine')),
      gist: 'Sell a few quarts at the Exchange',
      text: 'Those quarts are money. ' + by('Sell a few at the Exchange and the price dips; leave it alone and it comes back. Keep ten or so. You will see why.', 'The Exchange buys anything you make, day or night. Sell a few and watch the price dip; it comes back if you leave it alone. Keep ten or so. You will see why.') },
    { id: 'beam', when: s => day(s, 2) && count(s, 'still') > 0 && lots(s, 'moonbeam'), done: has('moonbeam'), at: place('moonbeam'),
      gist: 'A Moonbeam Projector, in sight of the road',
      text: 'This is why. A Moonbeam Projector burns moonshine, and moonshine burns Old Money, who otherwise grow richer with every step. Put it ' + by('by the road, within reach of the tubes.', 'in sight of the road, where the brass tubes can reach it.') },
    { id: 'improve', when: s => day(s, 3) && !!plain(s) && lots(s, 'champagne') && count(s, 'moonbeam') > 0, done: s => s.structs.some(q => q.kind === 'tower' && q.lvl > 1), at: improving,
      gist: by('Tap a battery, and improve it', 'Choose a battery, and improve it'),
      text: 'A thing need not stay as it was built. ' + by('Tap a battery and improve it. It tells you what you will get before it takes the money.', 'Choose a battery on the lawn and improve it. It takes no more room, and it tells you what you will get before it takes the money.') },
    { id: 'band', when: s => day(s, 3) && lots(s, 'orchestra'), done: has('orchestra'), at: place('orchestra'),
      gist: 'An orchestra, where your batteries look',
      text: by('The dead cannot hear a saxophone without dancing to it, and while they dance they do not walk. Put an orchestra where your batteries already look.', 'An orchestra has arrived. The dead cannot hear a saxophone without dancing to it, and while they dance they do not walk. Put it where your batteries already look.') },
    { id: 'bar', when: s => day(s, 3) && count(s, 'still') > 0 && (count(s, 'moonbeam') > 0 || s.night >= 4) && lots(s, 'speakeasy'), done: has('speakeasy'), at: place('speakeasy'),
      gist: 'A Speakeasy, to sell by night',
      text: 'You need not sell by hand. A Speakeasy takes quarts from the cellar all night, at a third more than the Exchange will give. It is a drug-store, if anybody asks.' },
    { id: 'heat', note: true, when: s => s.heat >= 2, done: () => false, at: () => ({ el: A.heat }),
      gist: 'Heat brings Agents',
      text: 'Somebody has asked. Every sale at the bar adds a little heat, and every thirty degrees of it sends an Agent up the road with a padlock. The Commissioner can be soothed, at the Exchange, for a price.' },
    { id: 'party', when: s => day(s, 4) && pourable(s) >= 4, done: s => s.party > 0, at: () => (app.ui.panel === 'party' ? { el: A.card(1) } : { el: A.party }),
      gist: 'Perhaps a party',
      text: 'You might give a party. The tips are handsome, provided there is something to pour. It also brings more of them, in better health. That is rather the idea.' },
    { id: 'short', when: s => day(s, 4) && s.cash >= 30 && forecast(s).some(g => g.key === 'oldmoney' || g.key === 'flapper'), done: s => s.stock.EGG.pos < 0, at: inExchange('shares', () => (app.ui.sym && app.ui.sym !== 'EGG' ? A.ex.sym('EGG') : A.ex.short())),
      gist: 'Sell East Egg short',
      text: by('', 'I am in the bond business, so take this as advice. ') + 'Many on tonight’s list are shareholders in East Egg, and the shares generally fall when the shareholders do. Sell it short now. Buy it back after the funeral.' },
    { id: 'cover', when: s => day(s, 5) && s.stock.EGG.pos < 0, done: s => s.night >= 5 && s.stock.EGG.pos >= 0, at: inExchange('shares', () => (app.ui.sym && app.ui.sym !== 'EGG' ? A.ex.sym('EGG') : A.ex.cover())),
      gist: 'Buy East Egg back', text: s => { const q = s.stock.EGG, at = Math.abs(q.cost / q.pos); return `You sold East Egg at ${money(at, 2)}, and this morning it stands at ${money(q.p, 2)}. ${q.p < at ? 'Buy it back, and the difference is yours. That is the whole of the art.' : 'One does not always win. Buy it back before it climbs, or hold your nerve until tomorrow.'}`; } },
    { id: 'bye', note: true, last: true, when: s => day(s, 4) && (s.night > 4 || s.stock.EGG.pos >= 0), done: () => false, at: () => null,
      gist: 'That is everything I know',
      text: 'That is everything I know, and some of it I only suspect. You will manage.' + by('', ' If you want me I shall be over here, reserving judgement.') },
  ];
  const crowd = s => { const e = s.enemies.slice().sort((a, b) => (b.d || 0) - (a.d || 0))[Math.min(2, s.enemies.length - 1)]; return e ? { x: e.x, y: e.y } : null; };

  // ───────────── Nick, and a brass hand ─────────────
  const face = h('span.face'); face.innerHTML = NICK;
  const gist = h('span.gist'), text = h('p.prose'), ok = h('button', { on: { click: () => { finish(cur); } } }, 'Very well');
  const skip = h('button.quiet', { on: { click: () => stop() } }, 'I can manage, Nick');
  const el = h('aside.hud-nick.lacq', { 'aria-label': 'Nick Carraway advises', 'aria-live': 'polite', hidden: true }, face, h('div', h('b.who', 'Nick Carraway'), text, h('div.nb', ok, skip)), gist);
  const hand = h('div.hud-hand', { 'aria-hidden': 'true', hidden: true });
  hand.innerHTML = '<svg viewBox="0 0 40 56"><path d="M9 1h22v15H9z" fill="#141a2e" stroke="#e0b25a" stroke-width="1.5"/><path d="M8 14h24v6H8z" fill="#e0b25a"/><path d="M10 20h20c2.5 4 3.5 8 2.5 13-.6 3-2.5 4-4.5 4h-3.5v13.5a3.6 3.6 0 0 1-7.2 0V37c-4 0-7.3-2-7.8-6-.3-4-.3-8 .5-11z" fill="#fff4dc" stroke="#8d6227" stroke-width="1.3"/><path d="M24.5 37c0-4 .3-6-.5-8M28.5 36c0-3 0-5-.8-7M17.3 38c-.3-3 .2-6 1.7-8" fill="none" stroke="#b98d4a" stroke-width="1.2" stroke-linecap="round"/><circle cx="20" cy="17" r="1.3" fill="#7a1f3d"/></svg>';

  let cur = null, target = null, ring = null, since = 0, said = '', slim = false, until = 0;
  // On a small screen he covers the lawn he is talking about. So he says his piece, and then leaves his card; and he leaves it at once if the lawn is touched.
  const small = () => innerWidth < 1100, upright = () => innerWidth < 560;      // upright he stands at the foot of the lawn, which in West Egg is water, and leaves the house and the road alone
  let seen = 0; const unread = () => !!app.ui.tool || !!app.ui.panel || (app.ui.sel !== null && app.ui.sel !== undefined) || !!document.querySelector('#hud.hand .hud-right.unfolded');      // css/hud.css puts him out of sight for all of these
  function fold(on) { slim = on; cls(el, 'slim', on); el.setAttribute('role', on ? 'button' : 'complementary'); if (on) { el.tabIndex = 0; el.setAttribute('aria-expanded', 'false'); } else { el.removeAttribute('tabindex'); el.removeAttribute('aria-expanded'); } }
  const speak = extra => { fold(false); until = performance.now() + 4200 + text.textContent.length * 48 + extra; };
  el.addEventListener('click', e => { if (!small()) return; if (slim) speak(6000); else if (!e.target.closest('button')) fold(true); });
  el.addEventListener('keydown', e => { if (slim && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); speak(6000); } });
  document.addEventListener('pointerdown', e => { if (cur && !slim && small() && !unread() && e.target.id === 'stage' && performance.now() - since > 700) fold(true); }, true);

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
      // a remark nobody acknowledged is not repeated the next morning, nor allowed to stand in front of a better one
      if (cur && cur.note && said !== s.night + s.phase) { finish(cur); if (app.profile.tutorial === false) return; }
      for (const q of STEPS) if (!m[q.id] && q !== cur && q.done(s)) m[q.id] = true;      // done without being asked
      if (cur && !cur.when(s) && now - since > 600) cur = null;
      if (!cur) { const n = STEPS.find(q => !m[q.id] && q.when(s)); if (n) { cur = n; since = seen = now; said = s.night + s.phase; if (n.start) n.start(); set(text, typeof n.text === 'function' ? n.text(s) : n.text); set(gist, n.gist); show(ok, !!n.note); speak(0); el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); } }
      if (!cur) { hide(); return; }
      if (small() && unread()) until += now - seen; seen = now;      // what he says while something else is on top of him has not been said
      show(el, true); if (slim ? !small() : small() && now > until) fold(!slim);
      let a = null; try { a = cur.at(s); } catch { a = null; }
      target = a;
      const r = a && a.el ? a.el : null; if (ring !== r) { if (ring) ring.classList.remove('nicked'); ring = r; if (r) r.classList.add('nicked'); }
      cls(el, 'aside', !!r && slim && !!r.closest('.hud-right'));      // room for the hand between his card and what it points at
    },
    frame() {
      // With the Exchange or the invitations open, he points at something in them or at nothing.
      if (!cur || el.hidden || !target || (app.ui.panel && !(target.el && target.el.closest('.hud-panel')))) { show(hand, false); return; }
      let x, y, up = false, side = false, back = false;
      if (target.el) {
        const b = target.el.getBoundingClientRect(); if (!b.width || (target.el.checkVisibility && !target.el.checkVisibility({ visibilityProperty: true }))) { show(hand, false); return; }
        if (small() && target.el.closest('.invites')) { show(hand, false); return; }      // from above a card he would be pointing across the heading; the ring will do
        if (upright() && !slim && target.el.closest('.hud-right')) { show(hand, false); return; }
        up = b.top < 90; if (up && small()) { show(hand, false); return; }      // there he would be pointing across his own remarks, or the figures under them; the ring will have to do
        x = clamp(b.left + b.width / 2, 24, innerWidth - 24); y = up ? b.bottom + 6 : b.top - 6;
        if (target.el.classList.contains('tray-tab')) { up = false; y = b.top + b.height / 2; if (b.left > 64) { side = true; x = b.left - 5; } else { back = true; x = b.right + 5; } }      // the tabs are stacked: from above, one would seem to mean the other
        else if (small() && !upright() && target.el === A.night) { side = true; up = false; x = b.left - 5; y = b.top + b.height / 2; }      // the Exchange and the invitations sit just above it
        else if (target.el.closest('.hud-insp') && b.right + 64 < innerWidth) { back = true; up = false; x = b.right + 5; y = b.top + b.height / 2; }                      // and here it would cover the very figures he is recommending
        const host = target.el.closest('.tray-row'); if (host) { const q = host.getBoundingClientRect(); x = clamp(x, q.left + 16, q.right - 16); if (innerWidth < 1100) y = b.top + b.height * 0.36; }      // in a narrow pane other buttons sit just above the tray
      } else if (target.world && app.view && app.view.project) {
        if (app.hand && app.hand.touch && app.ui.hover) { show(hand, false); return; }      // the thing is being aimed, and two hands on it is one too many
        const p = app.view.project(target.world.x, target.world.y, target.world.h || 0); if (!p || p.behind) { show(hand, false); return; } x = p.x; y = p.y - 2;
      } else { show(hand, false); return; }
      show(hand, true); cls(hand, 'up', up); cls(hand, 'side', side); cls(hand, 'back', back); css(hand, 'translate', `${x.toFixed(0)}px ${y.toFixed(0)}px`);      // not transform, which `rotate` would turn along with him
    },
  };
}
