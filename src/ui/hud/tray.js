// The bottom of the screen: Gatsby and what he can do, and the tray of things money can buy.
import { h, ico, set, cls, attr, css, disable, off, num, money, trim, clamp, pct, cap, sure } from './dom.js';
import { SHORT, arrivals, phantom, towerStats, towerFigures, towerNotes, ammoLine, makeRates, costOf, affordable, TYPE_NAME } from './facts.js';
import { GATSBY } from '../icons.js';
import { STRUCTS, TOWER_KEYS, INDUSTRY_KEYS } from '../../data/structures.js';
import { GOODS } from '../../data/goods.js';
import { ABILITIES, ABILITY_KEYS, CHARM, HERO } from '../../data/abilities.js';
import { perk } from '../../sim/state.js';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

/** Model portraits { key: url, 'key:a': url }, if the structures module can take them; until then, and otherwise, icons. */
async function modelIcons() {
  try {
    const m = await import('../../render/models/structures.js');
    if (!m.makeIcons) return null;
    return await m.makeIcons();
  } catch { return null; }
}
let thumbs = null;
const thumbListeners = [];
export function thumb(key, branch) {
  const box = h('span.thumb');
  const fill = () => {
    const t = thumbs && ((branch && thumbs[key + ':' + branch]) || thumbs[key]);
    let n = null;
    if (typeof t === 'string') n = h('img', { src: t, alt: '', draggable: 'false' });
    cls(box, 'model', !!n); box.replaceChildren(n || ico('struct.' + key));
  };
  fill(); if (!thumbs) thumbListeners.push(fill);
  return box;
}

/**
 * Dragged out of the HUD by a finger. go(e) is called once, when it is plain that the thing is being picked up and not merely touched.
 * up: only a pull upwards counts, because sideways the row is being scrolled (where it can be, the browser has first refusal: see touch-action).
 */
function liftable(app, el, up, go) {
  let at = null, lost = null, led = false, held = null, steep = 0.6;
  el.addEventListener('pointerdown', e => { lost = held = null; led = false; if (up) steep = el.parentNode.scrollWidth > el.parentNode.clientWidth + 4 ? 1 : 0.6; at = e.pointerType === 'mouse' ? null : { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointermove', e => {
    if (!at || e.pointerId !== at.id) return; const dx = e.clientX - at.x, dy = e.clientY - at.y;
    if (Math.hypot(dx, dy) < 9 || (up && -dy < Math.abs(dx) * steep)) return; held = at; at = null; go(e);
  });
  el.addEventListener('pointerup', () => { at = null; });
  // The browser may decide a slanting pull is a scroll just after we have decided it is not, and before the lawn has been given the finger. Then it tells
  // us and nobody else, so the thing has to be put back from here.
  el.addEventListener('pointercancel', e => { if (held && held.id === e.pointerId) { at = held; app.hand.lead({ type: 'pointercancel', pointerId: held.id }); } lost = up && at; at = held = null; });
  if (!up) return;
  // A pull across and then up begins as a scroll, and the browser stops sending pointer events. It still sends touches, so if
  // the finger leaves by the top of the tray after all, the card goes with it. On its side a phone is mostly such pulls. (By a good margin: a thumb flicks in arcs.)
  const as = (t, e, type) => ({ type, pointerId: 'led', clientX: t.clientX, clientY: t.clientY, timeStamp: e.timeStamp });
  el.addEventListener('touchmove', e => {
    const t = e.targetTouches[0]; if (!t) return;
    if (led) app.hand.lead(as(t, e, 'pointermove')); else if (lost && t.clientY < el.parentNode.getBoundingClientRect().top - 28) { lost = null; led = true; go(as(t, e, 'pointermove')); }
  }, { passive: true });
  for (const n of ['touchend', 'touchcancel']) el.addEventListener(n, e => { lost = null; if (!led || e.targetTouches.length) return; led = false; app.hand.lead(as(e.changedTouches[0], e, n === 'touchend' ? 'pointerup' : 'pointercancel')); });
}

/** The full card for something not yet built. */
function card(app, key) {
  const s = app.s, d = STRUCTS[key], row = d.lv[0], cost = costOf(s, key), kids = [];
  kids.push(h('div.card-h', thumb(key), h('div', h('b.display', d.name), h('div.tip-tag', d.tag)), h('span.card-price.num' + (s.cash < cost.cash ? '.bad' : ''), money(cost.cash))));
  kids.push(h('p', d.blurb));
  if (d.kind === 'tower') {
    const st = towerStats(s, phantom(key));
    kids.push(h('div.fig-grid', st.dps ? h('span.fig.big', ico('stat.dps'), h('b.num', trim(st.dps, 0)), h('small', 'damage a second')) : null,
      towerFigures(st, row).map(f => h('span.fig', ico(f.icon), h('b.num', f.text), h('small', f.label)))));
    kids.push(h('div.chips', h('span.chip', ico('type.' + row.type), cap(TYPE_NAME[row.type])), row.ammo ? h('span.chip', { style: `--g:${GOODS[row.ammo.good].css}` }, ico('good.' + row.ammo.good), 'Uses ' + GOODS[row.ammo.good].name.toLowerCase()) : h('span.chip', ico('ui.check'), 'Needs no supply')));
    const extra = [ammoLine(row), ...towerNotes(row)].filter(Boolean);
    if (extra.length) kids.push(h('p.tip-foot', extra.join(' ')));
  } else {
    const m = makeRates(s, key, 1);
    if (m) kids.push(recipe(m));
    if (row.sell) kids.push(h('div.chips', h('span.chip', ico('good.shine'), 'or', ico('good.cocktail'), ico('ui.arrow'), ico('ui.cash'), `${pct(row.sell.premium - 1)} above market`), h('span.chip.bad', ico('ui.heat'), `+${trim(row.heat, 2)} heat a sale`)));
    if (row.store) kids.push(h('div.chips', h('span.chip', ico('stat.store'), `+${row.store} room for every good`)));
    kids.push(h('p.tip-foot', `Tubes reach ${trim(row.link || d.link)} tiles.` + (d.on === 'ash' ? ' Must stand on an ash heap.' : key === 'moondish' ? ' Rates are for tonight’s moon.' : '')));
  }
  if (d.branch) kids.push(h('p.tip-foot.paths', 'Becomes ', h('em', d.branch.a.name), ' or ', h('em', d.branch.b.name), '.'));
  return h('div.build-card', kids);
}
/** "2 moonlight → 1 moonshine", per minute, in icons. */
export function recipe(m) {
  const side = o => Object.entries(o).map(([g, n]) => h('span.rc', { style: `--g:${GOODS[g].css}` }, ico('good.' + g, { title: GOODS[g].name }), h('b.num', trim(n, n < 10 ? 1 : 0))));
  const ins = side(m.in);
  return h('div.recipe', ins.length ? ins : h('span.rc.free', 'From the air'), ico('ui.arrow'), side(m.out), h('small', 'a minute'));
}

export function createTray(app, tips) {
  // ───────────── the tray ─────────────
  let tab = 'tower', items = {}, order = { tower: [], industry: [] }, built = '';
  const tabBtn = (k, i, label) => h('button.tray-tab', { role: 'tab', 'aria-selected': 'false', on: { click: () => { setTab(k); } } }, ico(i), h('span', label));
  const tabs = { tower: tabBtn('tower', 'ui.violence', 'Violence'), industry: tabBtn('industry', 'ui.industry', 'Industry') };
  const row = h('div.tray-row', { role: 'group' });
  const tray = h('div.hud-tray.lacq', h('div.tray-tabs', { role: 'tablist', 'aria-label': 'What to build' }, tabs.tower, tabs.industry), row);
  function setTab(k) { if (tab === k) return; tab = k; layout(); }
  function layout() {
    for (const k in tabs) attr(tabs[k], 'aria-selected', String(k === tab));
    attr(row, 'aria-label', tab === 'tower' ? 'Violence' : 'Industry'); row.replaceChildren(...order[tab].map(k => items[k].el)); row.scrollLeft = 0;
    rule.disconnect(); for (const n of [row, ...row.children]) rule.observe(n);      // which answers once at once, when the page has been laid out
  }
  // Asked for only when the row has been scrolled, refilled or resized: a width asked for every tick is a page laid out every tick.
  const swell = () => { const w = row.clientWidth, all = row.scrollWidth; css(row, 'touch-action', all > w + 4 ? 'pan-x' : 'none'); cls(row, 'more', all > w + row.scrollLeft + 4); };
  const rule = new ResizeObserver(swell); rule.observe(row);
  row.addEventListener('scroll', swell, { passive: true });
  row.addEventListener('wheel', e => { if (row.scrollWidth > row.clientWidth && !e.deltaX) { row.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });

  const early = key => { if (!items[key]) return true; const n = items[key].night; if (n > app.s.night) app.emit('event', { e: 'toast', text: `${STRUCTS[key].name} arrives on night ${n}.`, tone: 'info' }); return n > app.s.night; };
  function pick(key) {
    if (!items[key] || early(key)) return;
    const t = app.ui.tool; app.setTool(t && t.build === key ? null : { build: key });
  }
  function make(s) {
    const a = arrivals(s.chapter); items = {}; order = { tower: TOWER_KEYS.filter(k => k in a), industry: INDUSTRY_KEYS.filter(k => k in a) };
    for (const kind in order) {
      order[kind].sort((x, y) => a[x] - a[y] || 0);
      order[kind].forEach((key, i) => {
        const price = h('span.price.num'), d = STRUCTS[key];
        const el = h('button.item', { 'aria-label': d.name, on: { click: () => pick(key) } }, h('kbd', KEYS[i] || ''), thumb(key), h('span.nm', SHORT[key]), price);
        tips.on(el, () => (items[key].night > app.s.night ? { title: d.name, tag: d.tag, text: d.blurb, foot: `Arrives on night ${items[key].night}.` } : { node: card(app, key) }));
        liftable(app, el, true, e => { tips.hide(); if (!early(key)) app.hand.take(e, { build: key }, el); });
        items[key] = { el, price, night: a[key] };
      });
    }
    layout();
  }

  // ───────────── the hero ─────────────
  const face = h('span.face'); face.innerHTML = GATSBY;
  const hpRing = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); hpRing.setAttribute('viewBox', '0 0 48 48'); hpRing.setAttribute('aria-hidden', 'true'); hpRing.classList.add('hp-ring');
  hpRing.innerHTML = '<circle cx="24" cy="24" r="22" fill="none" stroke="#3a1f33" stroke-width="4"/><circle class="arc" cx="24" cy="24" r="22" fill="none" stroke="#ff8a72" stroke-width="4" stroke-dasharray="138.230" transform="rotate(-90 24 24)"/>';
  const hpArc = hpRing.querySelector('.arc'), rest = h('span.rest.num');
  const portrait = h('button.portrait', { 'aria-label': 'Find Gatsby', on: { click: () => { const v = app.view, H = app.s.hero; if (v && v.cam) v.cam.focus(H.x, H.y); } } }, face, hpRing, rest);
  liftable(app, portrait, false, e => { tips.hide(); app.hand.take(e, { walk: true }, portrait); });      // or taken by the elbow and shown where to stand
  tips.on(portrait, () => { const H = app.s.hero; return { title: HERO.name, text: H.rest > 0 ? 'Lying down indoors with a cold compress. He will be out directly.' : 'Right-click the lawn, or tap it, to send him walking. He shoots straight, sees the hidden, and towers near him fire faster.', rows: [['In himself', `${Math.max(0, Math.ceil(H.hp))} of ${HERO.hp}`, H.hp < 35 ? 'bad' : 'good'], ['Silver revolver', `${trim(HERO.dmg * HERO.rate, 0)} a second`], ['Towers beside him', '+' + pct(HERO.aura.rate)]] }; });

  const charmFill = h('i.fill'), charmN = h('b.num');
  const charm = h('div.charm', { role: 'group', 'aria-label': 'Charm' }, h('span.bar', charmFill, [...new Set(ABILITY_KEYS.map(k => ABILITIES[k].cost).filter(Boolean))].map(c => h('i.tick', { style: `left:${c}%` }))), h('span.lbl', 'Charm ', charmN));
  tips.on(charm, () => ({ title: 'Charm', text: 'Returns by itself after dark, and a little with every guest seen off. Spend it on Q, W and E.', rows: [['Now', `${Math.floor(app.s.charm)} of ${CHARM.max}`], ['Returns', trim(CHARM.regen * 60 * (1 + perk(app.s, 'charm')), 0) + ' a minute'], ['Per guest', '+' + CHARM.perKill]] }));

  const abil = {};
  const bar = h('div.abil', { role: 'group', 'aria-label': 'Abilities' }, ABILITY_KEYS.map(k => {
    const A = ABILITIES[k], left = h('span.left.num'), cost = h('span.cost.num', A.cost || '');
    const el = h('button.ab.ab-' + k, { 'aria-label': `${A.name} (${A.key})`, on: { click: () => { if (off(el)) { deny(k); return; } if (k === 'repeat' && !sure(app, el, 'Again?')) { app.emit('event', { e: 'toast', text: `Tap again to go back ${A.back + perk(app.s, 'back')} seconds.`, tone: 'info' }); return; } if (app.cast) app.cast(k); else if (A.target === 'none') app.do({ type: 'ability', key: k }); else app.setTool({ ability: k }); } } }, ico('abil.' + k), h('i.sweep'), left, h('kbd', A.key), cost);
    tips.on(el, () => { const s = app.s, uses = 1 + perk(s, 'rewind'); return { title: A.name, key: A.key, text: A.blurb, rows: [A.cost ? ['Charm', num(A.cost), s.charm < A.cost ? 'bad' : null] : ['Left tonight', num(Math.max(0, uses - s.abil[k].uses))], A.cd ? ['Then rests', A.cd + 's'] : ['Goes back', A.back + perk(s, 'back') + 's'], A.radius && ['Reach', trim(A.radius) + ' tiles'], A.t && ['Lasts', A.t + 's'], A.dps && ['Damage a second', num(A.dps)]].filter(Boolean), foot: why(k) }; });
    if (A.target === 'point') liftable(app, el, false, e => { tips.hide(); if (off(el)) deny(k); else app.hand.take(e, { ability: k }, el); });
    abil[k] = { el, left, A };
    return el;
  }));
  /** Seconds until he can do it again. The count is only kept after dark; what was left of it at dawn means nothing by day. */
  const rests = (s, k) => (s.phase === 'night' ? s.abil[k].cd : 0);
  function why(k) {
    const s = app.s, a = s.abil[k], A = ABILITIES[k];
    if (s.phase !== 'night') return 'He saves it for company. Wait for nightfall.';
    if (a.cd > 0) return null;
    if (s.charm < A.cost) return `Needs ${A.cost - Math.floor(s.charm)} more Charm.`;
    if (k === 'repeat' && a.uses >= 1 + perk(s, 'rewind')) return 'You have repeated the past already tonight.';
    if (k !== 'repeat' && s.hero.rest > 0) return null;
    return null;
  }
  function deny(k) { const t = why(k) || (app.s.abil[k].cd > 0 ? `${ABILITIES[k].name} is ready in ${Math.ceil(app.s.abil[k].cd)} seconds.` : null); if (t) app.emit('event', { e: 'toast', text: t, tone: 'info' }); }
  const hero = h('section.hud-hero.lacq', { 'aria-label': 'Jay Gatsby' }, portrait, h('div.hero-r', charm, bar));

  modelIcons().then(t => { if (t) { thumbs = t; thumbListeners.splice(0).forEach(f => f()); } });

  return {
    tray, hero, tips, setTab,
    get tab() { return tab; },
    anchors: { item: k => items[k] && (items[k].el.isConnected ? items[k].el : tabs[STRUCTS[k].kind]), tab: k => tabs[k], ability: k => abil[k].el, portrait },
    /** A digit from the keyboard. Returns true if the tray used it. */
    digit(n) { const k = order[tab][n === 0 ? 9 : n - 1]; if (!k) return false; pick(k); return true; },
    reset(s) { tab = 'tower'; built = ''; if (s) { built = s.chapter; make(s); } },
    update(s) {
      if (built !== s.chapter) { built = s.chapter; make(s); }
      const t = app.ui.tool && app.ui.tool.build;
      for (const kind in order) for (const k of order[kind]) {
        const it = items[k], locked = it.night > s.night, c = costOf(s, k);
        cls(it.el, 'locked', locked); cls(it.el, 'on', t === k); cls(it.el, 'poor', !locked && !affordable(s, c)); cls(it.el, 'fresh', it.night === s.night && s.night > 1 && s.phase === 'day' && !s.structs.some(q => q.key === k));
        attr(it.el, 'aria-pressed', String(t === k)); set(it.price, locked ? 'Night ' + it.night : money(c.cash));
        attr(it.el, 'aria-label', locked ? `${STRUCTS[k].name}, arrives on night ${it.night}` : `${STRUCTS[k].name}, ${money(c.cash)}`);
      }
      const H = s.hero; css(hpArc, 'stroke-dashoffset', (138.23 * (1 - clamp(H.hp / HERO.hp, 0, 1))).toFixed(1)); cls(portrait, 'down', H.rest > 0); set(rest, H.rest > 0 ? Math.ceil(H.rest) : '');
      css(charmFill, 'width', clamp(s.charm, 0, 100).toFixed(0) + '%'); set(charmN, Math.floor(s.charm));
      for (const k of ABILITY_KEYS) {
        const a = s.abil[k], cd = rests(s, k), A = abil[k].A, uses = 1 + perk(s, 'rewind'), spent = k === 'repeat' && a.uses >= uses;
        const ready = s.phase === 'night' && cd <= 0 && s.charm >= A.cost && !spent;
        disable(abil[k].el, !ready); cls(abil[k].el, 'on', !!app.ui.tool && app.ui.tool.ability === k); cls(abil[k].el, 'cooling', cd > 0); set(abil[k].left, cd > 0 ? Math.ceil(cd) : '');
      }
    },
    frame(dt, s) { for (const k in abil) { const cd = rests(s, k), c = abil[k].A.cd; css(abil[k].el, '--cd', cd > 0 && c ? (cd / c).toFixed(3) : '0'); } },
  };
}
