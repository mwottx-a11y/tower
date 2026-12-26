// Tonight's guest list, on good stationery, and the button that lets night fall. Also the guest of honour's health.
import { h, ico, set, setIcon, cls, attr, css, show, rebuild, disable, off, num, trim, clamp } from './dom.js';
import { forecast, enemyIcon, traits, affinities, tips as stockTips, tipLine, advice, typeIcon, TYPE_NAME } from './facts.js';
import { ENEMIES } from '../../data/enemies.js';
import { PARTIES, STOCK_KEYS, MOON_NAMES } from '../../data/goods.js';

const mul = v => '×' + trim(v, 2);

/** shelf: { out, turn() }, the tray, which a phone puts away after dark. */
export function createGuests(app, tips, shelf) {
  let open = null, folded = null, eve = 0;           // folded: null = decide by screen size and phase
  const wide = () => innerWidth >= 1100 && innerHeight >= 760 && innerWidth * innerHeight >= 1e6;

  const list = h('ol.guests'), tipBox = h('div.stock-tip'), adv = h('p.advice');
  const title = h('h2.display', 'Tonight’s guests'), sub = h('p.sub');
  const paper = h('section.paper.hud-paper', { 'aria-label': 'Tonight’s guests' }, h('header', title, sub, h('button.x', { 'aria-label': 'Fold the list away', on: { click: () => { folded = true; app.emit('ui'); } } }, ico('ui.chevron'))), list, tipBox, adv);

  // The slim strip: always there; opens and closes the paper.
  const faces = h('span.faces'), stripN = h('b.num'), stripT = h('small'), prog = h('i.fill');
  const strip = h('button.guest-strip', { 'aria-expanded': 'false', 'aria-label': 'Tonight’s guest list', on: { click: () => { folded = !isFolded(app.s); app.emit('ui'); } } },
    ico('ui.guests'), h('span.stack', h('span.line', stripN, stripT), h('span.bar', prog)), faces, h('span.chev', ico('ui.chevron')));
  const isFolded = s => (folded === null ? !wide() || (s && s.phase === 'night') : folded);

  const exch = h('button.deck-btn.ex-btn', { 'aria-label': 'The Exchange (Tab)', on: { click: () => app.setPanel('exchange') } }, ico('ui.exchange'), h('span.t', 'Exchange'), h('kbd', 'Tab'));
  const partyT = h('small'), party = h('button.deck-btn.party-btn', { 'aria-label': 'Throw a party (P)', on: { click: () => app.setPanel('party') } }, ico('ui.party'), h('span.t', 'Party', partyT), h('kbd', 'P'));
  tips.on(exch, () => ({ title: 'The Exchange', key: 'Tab', text: 'Sell what you make, buy what you lack, and be short when it counts. Open day and night.' }));
  tips.on(party, () => { const p = PARTIES[app.s.party]; return { title: p.name, key: 'P', text: p.blurb, foot: app.s.phase === 'day' ? 'Louder parties pay better, and draw a hungrier crowd.' : 'The invitations have gone out.' }; });

  // A phone after dark: the tray is folded and this brings it back; and the clock comes down from the top bar to where the thumb is.
  const build = h('button.deck-btn.shelf-btn', { 'aria-label': 'What to build', 'aria-expanded': 'false', on: { click: () => shelf.turn() } }, ico('ui.violence'), h('span.t', 'Build'));
  const paused = h('span'), pace = h('span'), paceN = h('span.t.num');
  let sp0 = 1;       // the pace he will go on at
  const hold = h('button.deck-btn.tc-hold', { 'aria-pressed': 'false', on: { click: () => app.togglePause() } }, paused);
  const step = h('button.deck-btn.tc-pace', { on: { click: () => app.setSpeed(app.ui.speed ? (app.ui.speed % 3) + 1 : sp0) } }, pace, paceN);
  const clockEl = h('div.thumb-clock', { role: 'group', 'aria-label': 'Speed' }, hold, step);

  const nightT = h('span.t'), nightS = h('small');
  const nightBtn = h('button.go.night-btn', { on: { click: () => { if (off(nightBtn)) return; const r = app.do({ type: 'night' }); if (r && r.ok) { folded = null; app.setPanel && app.ui.panel && app.setPanel(null); } } } }, ico('ui.night'), h('span.stack', nightT, nightS));
  const el = h('div.hud-right', paper, strip, h('div.deck', build, exch, party), nightBtn, clockEl);

  function entry(g) {
    const e = ENEMIES[g.key], hp = Math.round(g.hp || e.hp), on = open === g.key, a = affinities(g.key);
    const b = h('button.guest' + (e.boss ? '.boss' : ''), { 'aria-expanded': String(on), on: { click: () => { open = open === g.key ? null : g.key; app.emit('ui'); } } },
      ico(enemyIcon(g.key)), h('b.num.n', e.boss && g.n === 1 ? '' : num(g.n)), h('span.nm', g.n === 1 ? e.name : e.plural), h('span.hp.num', num(hp), ico('stat.hp')));
    if (!on) return h('li', b);
    return h('li.open', b, h('div.dossier', h('p.prose', e.blurb), h('div.chips', a.weak.map(([t, v]) => h('span.chip.weak', ico(typeIcon(t)), `Weak to ${TYPE_NAME[t]} ${mul(v)}`)), a.strong.map(([t, v]) => h('span.chip', ico(typeIcon(t)), `Shrugs off ${TYPE_NAME[t]} ${mul(v)}`)), traits(g.key).map(([i, w]) => h('span.chip', ico(i), w))), h('p.tip', e.tip)));
  }

  // ───────────── the guest of honour ─────────────
  const bossEls = [0, 1].map(() => { const nm = h('b.display'), hp = h('span.num'), fill = h('i.fill'), ghost = h('i.ghost'), marks = h('span.marks'), icn = h('span.bi'); return { el: h('div.bossbar', { role: 'group', hidden: true }, icn, h('div', h('div.line', nm, hp), h('span.bar', ghost, fill, marks))), nm, hp, fill, ghost, marks, icn, id: null }; });
  const boss = h('div.hud-boss', bossEls.map(b => b.el));

  return {
    el, boss, strip, anchors: { night: nightBtn, exchange: exch, party, paper: () => (isFolded(app.s) ? strip : paper) },
    reset() { open = null; folded = null; },
    update(s) {
      if (s.night !== eve) { eve = s.night; open = null; } if (folded === false && app.ui.tool && innerWidth < 560) folded = null;      // a new list is read from the top; and upright it makes way for the lawn as soon as something is to be put there
      const small = innerWidth < 1100, fc = forecast(s), night = s.phase === 'night', fold = isFolded(s), total = fc.reduce((a, g) => a + g.n, 0);
      show(paper, !fold); attr(strip, 'aria-expanded', String(!fold)); cls(el, 'unfolded', !fold); cls(el, 'night', night);
      if (!fold) {
        const pour = small && night && PARTIES[s.party].drinks;       // the plate that says so on a desk has made way for the clock
        set(sub, pour ? `${PARTIES[s.party].name}. ${Math.floor(s.drinks)} of ${pour} drinks poured.` : `Night ${s.night}, ${MOON_NAMES[s.moon].toLowerCase()}. ${total} expected.`);
        const k = s.night + '|' + open + '|' + fc.map(g => g.key + g.n + ':' + Math.round(g.hp)).join();
        rebuild(list, k, () => fc.map(entry));
        // In the first two nights of the first summer there is quite enough to read without the share prices.
        const early = s.chapter === 'westegg' && s.night < 3 && !s.endless;
        const t = stockTips(s, fc), best = early ? [] : STOCK_KEYS.map(sym => [sym, t[sym]]).filter(x => x[1].n).sort((a, b) => b[1].weight - a[1].weight).slice(0, 2);
        show(tipBox, best.length > 0); rebuild(tipBox, best.map(b => b[0] + b[1].n).join(), () => best.map(([sym, q]) => h('button.st', { on: { click: () => { app.ui.sym = sym; if (app.ui.panel !== 'exchange') app.setPanel('exchange'); else app.emit('ui'); } } }, ico('stock.' + sym), h('span', tipLine(s, sym, q)))));
        const a = night ? null : advice(s, fc); set(adv, a || ''); show(adv, !!a);
      }
      rebuild(faces, fc.map(g => g.key).join() + (night ? 'n' : ''), () => (night ? [] : fc.slice(0, 7).map(g => h('span' + (ENEMIES[g.key].boss ? '.b' : ''), ico(enemyIcon(g.key)), h('i.num', num(g.n))))));
      if (night) {
        const all = s.spawns.length, left = Math.max(0, all - s.spawnI), here = s.enemies.length;
        set(stripN, here); set(stripT, left ? `${innerWidth < 380 || (small && innerHeight <= 520) ? ' here' : ' on the lawn'}, ${left} to come` : here && innerWidth >= 380 ? ' left, and no more coming' : ' left'); css(prog, 'width', (all ? clamp((s.spawnI - here) / all, 0, 1) * 100 : 0).toFixed(0) + '%');
      } else { set(stripN, total); set(stripT, innerWidth < 560 ? ' guests' : ' guests expected'); css(prog, 'width', '0%'); }

      set(partyT, PARTIES[s.party].name); cls(party, 'lit', s.party > 0); cls(exch, 'on', app.ui.panel === 'exchange'); cls(party, 'on', app.ui.panel === 'party');
      disable(nightBtn, s.phase !== 'day'); cls(nightBtn, 'running', night);
      set(nightT, night ? (s.party ? PARTIES[s.party].name : 'Night') : 'Let night fall');
      const need = PARTIES[s.party].drinks;
      set(nightS, night ? (need ? `${Math.floor(s.drinks)} of ${need} drinks poured` : clock(s.nightT)) : need ? `${PARTIES[s.party].name}${innerWidth < 1100 ? '' : `, ${need} drinks`}` : `Night ${s.night}`); cls(nightBtn, 'feast', !night && !!need);      // last night’s invitations stand until they are withdrawn, and in the hand there is nowhere else to say so
      attr(nightBtn, 'aria-label', night ? 'The night is under way' : 'Let night fall (N)');

      if (small && night) {
        const sp = app.ui.speed; if (sp) sp0 = sp; setIcon(paused, sp ? 'ui.pause' : 'ui.play'); attr(hold, 'aria-pressed', String(!sp)); attr(hold, 'aria-label', sp ? 'Pause' : 'Go on'); cls(hold, 'held', !sp);
        setIcon(pace, ['ui.play', 'ui.play', 'ui.fast', 'ui.faster'][sp0]); set(paceN, '×' + sp0); cls(step, 'idle', !sp); attr(step, 'aria-label', `Speed ${sp || 'paused'}. Change speed`);
      }
      attr(build, 'aria-expanded', String(shelf.out)); cls(build, 'on', shelf.out);

      const bs = s.enemies.filter(e => e.boss).slice(0, 2);
      bossEls.forEach((b, i) => {
        const e = bs[i]; show(b.el, !!e); if (!e) { b.id = null; return; }
        if (b.id !== e.id) {
          b.id = e.id; const D = ENEMIES[e.key]; set(b.nm, D.name); b.icn.replaceChildren(ico(enemyIcon(e.key))); b.ghost.style.width = '100%';
          b.marks.replaceChildren(...(D.phases || []).map(p => h('i', { style: `left:${p * 100}%` })));
        }
        const f = clamp(e.hp / e.max, 0, 1) * 100; css(b.fill, 'width', f.toFixed(1) + '%'); css(b.ghost, 'width', f.toFixed(1) + '%'); set(b.hp, `${num(Math.max(0, e.hp))} / ${num(e.max)}`); cls(b.el, 'inv', e.invT > 0);
      });
      show(boss, bs.length); cls(boss, 'pair', bs.length > 1);
    },
  };
}
const clock = t => { const m = Math.floor(t / 60), q = Math.floor(t % 60); return `${m}:${String(q).padStart(2, '0')} since dusk`; };
