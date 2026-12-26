// The brass strip along the top: the Dream, the money, the five goods, the law, the moon, the clock.
import { h, ico, set, cls, attr, css, sure, setIcon, num, money, clamp, signed, pct, plural } from './dom.js';
import { stored, capacity, arrivals } from './facts.js';
import { moonMarkup } from '../icons.js';
import { GOODS, GOOD_KEYS, MOON_NAMES, MOON_YIELD, ECON } from '../../data/goods.js';
import { CHAPTERS } from '../../data/chapters.js';

const TAU_R = 2 * Math.PI * 20;   // circumference of the Dream's ring
/** What is in hand, in whole dollars. Never more than there is: $209.69 does not buy a $210 thing. */
const purse = v => money(Math.floor(v + 1e-6));

export function createTopbar(app, tips) {
  // ── the Dream ──
  const dreamN = h('b.num'), dreamMax = h('span.of');
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ring.setAttribute('viewBox', '0 0 48 48'); ring.setAttribute('aria-hidden', 'true'); ring.classList.add('dream-ring');
  ring.innerHTML = `<circle cx="24" cy="24" r="23" fill="#0b1c30"/><circle cx="24" cy="24" r="20" fill="none" stroke="#123a37" stroke-width="4"/>
    <circle class="arc" cx="24" cy="24" r="20" fill="none" stroke="#3dffa2" stroke-width="4" stroke-linecap="butt" stroke-dasharray="${TAU_R}" transform="rotate(-90 24 24)"/>
    <g stroke="#e0b25a" stroke-width="1">${[0, 90, 180, 270].map(a => `<path d="M24 .8v4" transform="rotate(${a} 24 24)"/>`).join('')}</g>
    <circle class="halo" cx="24" cy="21" r="11" fill="#3dffa2" opacity=".18"/><circle class="bulb" cx="24" cy="21" r="6.500" fill="#3dffa2"/><circle cx="22" cy="19" r="2" fill="#e8fff4"/>
    <path d="M20 28h8l1.500 8h-11z" fill="#f3dfae"/><path d="M18.500 27h11v2h-11z" fill="#e0b25a"/>`;
  const arc = ring.querySelector('.arc');
  const dream = h('div.tb-cell.tb-dream', { role: 'group', 'aria-label': 'The Dream' }, ring, h('span.stack', h('span.line', dreamN, dreamMax), h('small', 'The Dream')));
  tips.on(dream, () => { const s = app.s; return { title: 'The Dream', text: 'The green light at the end of the dock. Every guest who reaches the house puts out a little of it. When it goes dark, the summer is over.', rows: [['Remaining', `${s.dream} of ${s.dreamMax}`, s.dream < s.dreamMax * 0.35 ? 'bad' : 'good'], ['Guests got in tonight', num(s.ledger.leaks)]] }; });

  // ── cash ──
  const cashN = h('b.num'), cashD = h('small.delta');
  const cash = h('div.tb-cell.tb-cash', { role: 'group', 'aria-label': 'Cash' }, ico('ui.cash'), h('span.stack', cashN, cashD));
  tips.on(cash, () => { const s = app.s, l = s.ledger; return { title: 'Cash in hand', text: 'Everything a gentleman needs, and most of what he is.', rows: [['Bounties tonight', signed(l.bounty), 'good'], ['Speakeasies', signed(l.speakeasy), 'good'], ['Goods sold', signed(l.sales)], ['Party tips', signed(l.tips)], ['Spent on building', signed(-Math.abs(l.built))]].filter((r, i) => i < 1 || !/\$0$/.test(r[1])) }; });

  // ── goods ──
  const goods = {};
  const goodsRow = h('div.tb-goods', { role: 'group', 'aria-label': 'Goods in storage' }, GOOD_KEYS.map(g => {
    const n = h('b.num'), of = h('span.of'), bar = h('i.fill'), flow = h('small.flow.num');
    const el = h('div.tb-good', { style: `--g:${GOODS[g].css}` }, ico('good.' + g), h('span.stack', h('span.line', n, of, flow), h('span.bar', bar)));
    goods[g] = { el, n, of, bar, flow, hist: [], rate: 0 };
    tips.on(el, () => {
      const s = app.s, c = capacity(s, g), v = stored(s, g), G = goods[g];
      return { title: GOODS[g].name, text: GOODS[g].blurb, rows: [
        ['In storage', `${num(v)} of ${plural(c, GOODS[g].unit)}`, v >= c - 0.5 ? 'bad' : null],
        ['Going', s.phase === 'night' ? `${G.rate >= 0 ? '+' : '−'}${num(Math.abs(G.rate))} a minute` : 'Nothing moves by day'],
        ['Made tonight', num(s.ledger.made[g] || 0)], ['Used tonight', num(s.ledger.used[g] || 0)], ['Exchange price', money(s.price[g], 2)]],
        foot: v >= c - 0.5 ? 'Full. Sell some on the Exchange, or build a Wine Cellar.' : null };
    });
    return el;
  }));

  // ── heat ──
  const heatFill = h('i.fill'), heatN = h('b.num');
  const heat = h('div.tb-cell.tb-heat', { role: 'group', 'aria-label': 'Heat' }, h('span.bulb', ico('ui.heat')), h('span.stack', h('span.line', heatN, h('small', 'Heat')), h('span.tube', heatFill, h('i.tick', { style: 'left:30%' }), h('i.tick', { style: 'left:60%' }), h('i.tick', { style: 'left:90%' }))));
  const agents = s => Math.floor(s.heat / ECON.heatAgents);
  tips.on(heat, () => { const s = app.s, a = agents(s); return { title: 'Heat', text: 'What the law has heard about you. Speakeasies raise it with every sale; it cools a little each dawn.', rows: [['Now', `${Math.round(s.heat)} of 100`], ['Agents it will send', a ? num(a) : 'None', a ? 'bad' : 'good'], ['Next agent at', a < 3 ? num((a + 1) * ECON.heatAgents) : 'Enough']], foot: a ? 'The Commissioner takes a Christmas card. See the Exchange.' : null }; });

  // ── night and moon ──
  const moon = h('span.moon'), nightW = h('span.w', 'Night '), nightV = h('span'), nightN = h('b.num', nightW, nightV), nightSub = h('small');
  const night = h('div.tb-cell.tb-night', { role: 'group', 'aria-label': 'The night' }, moon, h('span.stack', nightN, nightSub));
  tips.on(night, () => {
    const s = app.s, y = MOON_YIELD[s.moon], nx = (s.moon + 1) % 8;
    return { title: MOON_NAMES[s.moon], tag: `${CHAPTERS[s.chapter].title}, night ${s.night}${s.endless ? '' : ' of ' + s.nights}`, text: s.moon === 4 ? 'Dishes brim over, and every werewolf on Broadway has brought a friend.' : 'Moon dishes gather by the phase of the moon. So do werewolves.', rows: [
      ['Moonlight gathered', pct(y), y >= 1 ? 'good' : 'bad'], ['Tomorrow', `${MOON_NAMES[nx]}, ${pct(MOON_YIELD[nx])}`],
      ...s.mods.map(m => [m.name || 'In effect', `${m.nights > 1 ? m.nights + ' nights' : 'tonight'}`])] };
  });

  // ── clock ──
  const speeds = [['ui.pause', 'Pause (Space)'], ['ui.play', 'Normal speed'], ['ui.fast', 'Double speed'], ['ui.faster', 'Triple speed']].map(([i, t], n) =>
    h('button.tb-btn', { 'aria-label': t, title: t, 'aria-pressed': 'false', on: { click: () => (n === 0 ? app.togglePause ? app.togglePause() : app.setSpeed(app.ui.speed ? 0 : 1) : app.setSpeed(n)) } }, ico(i)));
  // A phone gets pause, and one button that steps through the speeds.
  const stepIcon = h('span'), step = h('button.tb-btn.tb-step', { 'aria-label': 'Change speed', on: { click: () => app.setSpeed(app.ui.speed >= 3 || !app.ui.speed ? 1 : app.ui.speed + 1) } }, stepIcon);
  const clock = h('div.tb-speed', { role: 'group', 'aria-label': 'Speed' }, speeds, step);

  // ── menu ──
  const screens = name => { menuOpen(false); if (app.screens && app.screens[name]) app.screens[name](); else app.emit('screen', name); };
  const item = (i, label, fn) => h('button.menu-item', { role: 'menuitem', on: { click: fn } }, ico(i), label);
  const retry = item('ui.retry', 'Begin this night again', () => { if (!sure(app, retry, 'Tap again to go back to dusk')) return; menuOpen(false); if (app.s.phase === 'night') { const r = app.do({ type: 'retry' }); if (r && r.ok) { app.view && app.view.load && app.view.load(app.s); app.emit('start'); } } });
  const menu = h('div.hud-menu.lacq', { role: 'menu', hidden: true },
    item('ui.ledger', 'The accounts', () => { menuOpen(false); app.setPanel('ledger'); }), item('ui.help', 'How to play', () => screens('help')), item('ui.settings', 'Settings', () => screens('settings')), retry, item('ui.exit', 'Save and leave', () => { menuOpen(false); app.quitToTitle(); }));
  const menuBtn = h('button.tb-btn.tb-menu', { 'aria-label': 'Menu', 'aria-haspopup': 'menu', 'aria-expanded': 'false', on: { click: e => { e.stopPropagation(); menuOpen(menu.hidden); } } }, ico('ui.menu'));
  function menuOpen(on) { menu.hidden = !on; attr(menuBtn, 'aria-expanded', String(on)); if (on) { retry.hidden = !app.s || app.s.phase !== 'night'; if (menuBtn.matches(':focus-visible')) menu.querySelector('button').focus(); } }
  addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target) && !menuBtn.contains(e.target)) menuOpen(false); }, true);
  menu.addEventListener('keydown', e => {
    const items = [...menu.querySelectorAll('button:not([hidden])')], i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
    if (e.key === 'Escape') { e.stopPropagation(); menuOpen(false); menuBtn.focus(); }
  });

  const el = h('header.hud-top', h('div.tb.lacq', dream, cash, goodsRow, heat, night, clock, menuBtn));

  // ── patching ──
  let shown = null, lastCash = null, deltaT = 0, delta = 0, sampleT = 0, usable = '', lastDream = null;
  // Struck: red, and a shudder, unless the player has asked for stillness. animate() starts afresh each time without having the page measured in between.
  const RED = 'rgba(232, 69, 95, .75)', still = matchMedia('(prefers-reduced-motion: reduce)');
  const struck = n => { n.animate([{ background: RED }, { background: RED, offset: 0.6 }, {}], 550); if (!still.matches) n.animate({ transform: ['none', 'translateX(-4px)', 'translateX(4px)', 'translateX(-4px)', 'translateX(4px)', 'none'] }, 550); };
  return {
    el, menu, anchors: { dream, cash, goods: goodsRow, good: g => goods[g].el, heat, night, clock },
    reset() { shown = lastCash = lastDream = null; delta = 0; for (const g of GOOD_KEYS) { goods[g].hist = []; goods[g].rate = 0; } usable = ''; },
    /** A trade the player made by hand is not "flow": shift the past so that it does not show up as such. */
    traded(g, n) { goods[g].hist.forEach(p => { p[1] += n; }); },
    update(s) {
      set(dreamN, Math.max(0, Math.round(s.dream))); set(dreamMax, '/' + s.dreamMax);
      css(arc, 'stroke-dashoffset', (TAU_R * (1 - clamp(s.dream / s.dreamMax, 0, 1))).toFixed(1));
      cls(dream, 'low', s.dream <= s.dreamMax * 0.35);
      if (lastDream !== null && s.dream < lastDream) struck(dream); lastDream = s.dream;

      if (!usable || usable !== s.chapter + s.night) {
        usable = s.chapter + s.night;
        const a = arrivals(s.chapter), can = k => k in a && a[k] <= s.night;
        const made = { moonlight: can('moondish'), shine: true, cocktail: can('press'), ash: can('dredge'), silver: can('foundry') };
        for (const g of GOOD_KEYS) goods[g].soon = !made[g];
      }
      const now = performance.now(), sample = now - sampleT > 900 && s.phase === 'night';
      if (sample) sampleT = now;
      for (const g of GOOD_KEYS) {
        const G = goods[g], v = stored(s, g), c = capacity(s, g);
        set(G.n, num(Math.floor(v + 1e-6))); set(G.of, '/' + num(c)); css(G.bar, 'width', Math.round(clamp(v / c, 0, 1) * 100) + '%');
        cls(G.el, 'full', v >= c - 0.5); cls(G.el, 'nil', G.soon && v < 0.5);
        if (sample) {
          if (G.hist.length && s.t < G.hist[G.hist.length - 1][0]) G.hist = [];   // the past was repeated
          G.hist.push([s.t, v]); if (G.hist.length > 16) G.hist.shift();
          const a = G.hist[0], dt = s.t - a[0]; G.rate = dt > 2 ? ((v - a[1]) / dt) * 60 : 0;
        } else if (s.phase !== 'night') { G.hist = []; G.rate = 0; }
        const R = Math.round(G.rate); set(G.flow, R ? (R > 0 ? '+' : '−') + num(Math.abs(R)) : ''); cls(G.flow, 'down', R < 0);
      }
      const H = Math.round(s.heat); set(heatN, H); css(heatFill, 'width', clamp(H, 0, 100) + '%'); cls(heat, 'hot', H >= ECON.heatAgents); cls(heat, 'boil', H >= 60);

      if (moon._p !== s.moon) { moon._p = s.moon; moon.innerHTML = moonMarkup(s.moon, 34); }
      set(nightV, s.endless ? s.night : `${s.night}/${s.nights}`); set(nightSub, MOON_NAMES[s.moon]);
      cls(night, 'live', s.phase === 'night');

      speeds.forEach((b, i) => { const on = app.ui.speed === i; attr(b, 'aria-pressed', String(on)); });
      setIcon(stepIcon, ['ui.play', 'ui.play', 'ui.fast', 'ui.faster'][app.ui.speed] || 'ui.play');
      attr(step, 'aria-label', `Speed ${app.ui.speed || 'paused'}. Change speed`);
      cls(clock, 'paused', app.ui.speed === 0 && s.phase === 'night');
    },
    /** Every frame: the till rolls. */
    frame(dt, s) {
      if (shown === null) { shown = lastCash = s.cash; set(cashN, purse(shown)); set(cashD, 'Cash'); return; }
      if (Math.abs(s.cash - lastCash) >= 0.5) { delta = (deltaT > 0 ? delta : 0) + s.cash - lastCash; deltaT = 1.8; lastCash = s.cash; cls(cashD, 'up', delta > 0); cls(cashD, 'down', delta < 0); set(cashD, signed(delta)); }
      else if (deltaT > 0 && (deltaT -= dt) <= 0) { delta = 0; cls(cashD, 'up', false); cls(cashD, 'down', false); set(cashD, 'Cash'); }
      if (shown !== s.cash) {
        const gap = s.cash - shown; shown = Math.abs(gap) < 0.6 ? s.cash : shown + gap * Math.min(1, dt * 9) + Math.sign(gap) * Math.min(Math.abs(gap), dt * 12);
        set(cashN, purse(shown)); cls(cash, 'debt', s.cash < 1);
      }
    },
  };
}
