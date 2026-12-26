// Tonight's guest list, on good stationery, and the button that lets night fall. Also the guest of honour's health.
import { h, ico, set, cls, attr, css, show, rebuild, disable, off, num, trim, clamp } from './dom.js';
import { forecast, enemyIcon, traits, affinities, tips as stockTips, tipLine, advice, typeIcon, TYPE_NAME } from './facts.js';
import { ENEMIES } from '../../data/enemies.js';
import { PARTIES, STOCK_KEYS, MOON_NAMES } from '../../data/goods.js';

const mul = v => '×' + trim(v, 2);

export function createGuests(app, tips) {
  let open = null, folded = null;           // folded: null = decide by screen size and phase
  const wide = () => innerWidth >= 1100 && innerHeight >= 760 && innerWidth * innerHeight >= 1e6;

  const list = h('ol.guests'), tipBox = h('div.stock-tip'), adv = h('p.advice');
  const title = h('h2.display', 'Tonight’s guests'), sub = h('p.sub');
  const paper = h('section.paper.hud-paper', { 'aria-label': 'Tonight’s guests' }, h('header', title, sub, h('button.x', { 'aria-label': 'Fold the list away', on: { click: () => { folded = true; app.emit('ui'); } } }, ico('ui.chevron'))), list, tipBox, adv);

  // The slim strip: always there; opens and closes the paper.
  const faces = h('span.faces'), stripN = h('b.num'), stripT = h('small'), prog = h('i.fill');
  const strip = h('button.guest-strip', { 'aria-expanded': 'false', 'aria-label': 'Tonight’s guest list', on: { click: () => { folded = !isFolded(app.s); app.emit('ui'); } } },
    ico('ui.guests'), h('span.stack', h('span.line', stripN, stripT), h('span.bar', prog)), faces, h('span.chev', ico('ui.chevron')));
  const isFolded = s => (folded === null ? !wide() || (s && s.phase === 'night') : folded);

  const exch = h('button.deck-btn', { 'aria-label': 'The Exchange (Tab)', on: { click: () => app.setPanel('exchange') } }, ico('ui.exchange'), h('span.t', 'Exchange'), h('kbd', 'Tab'));
  const partyT = h('small'), party = h('button.deck-btn', { 'aria-label': 'Throw a party (P)', on: { click: () => app.setPanel('party') } }, ico('ui.party'), h('span.t', 'Party', partyT), h('kbd', 'P'));
  tips.on(exch, () => ({ title: 'The Exchange', key: 'Tab', text: 'Sell what you make, buy what you lack, and be short when it counts. Open day and night.' }));
  tips.on(party, () => { const p = PARTIES[app.s.party]; return { title: p.name, key: 'P', text: p.blurb, foot: app.s.phase === 'day' ? 'Louder parties pay better, and draw a hungrier crowd.' : 'The invitations have gone out.' }; });

  const nightT = h('span.t'), nightS = h('small');
  const nightBtn = h('button.go.night-btn', { on: { click: () => { if (off(nightBtn)) return; const r = app.do({ type: 'night' }); if (r && r.ok) { folded = null; app.setPanel && app.ui.panel && app.setPanel(null); } } } }, ico('ui.night'), h('span.stack', nightT, nightS));
  const el = h('div.hud-right', paper, strip, h('div.deck', exch, party), nightBtn);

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
    el, boss, anchors: { night: nightBtn, exchange: exch, party, paper: () => (isFolded(app.s) ? strip : paper) },
    reset() { open = null; folded = null; },
    update(s) {
      const fc = forecast(s), night = s.phase === 'night', fold = isFolded(s), total = fc.reduce((a, g) => a + g.n, 0);
      show(paper, !fold); attr(strip, 'aria-expanded', String(!fold)); cls(el, 'unfolded', !fold); cls(el, 'night', night);
      if (!fold) {
        set(sub, `Night ${s.night}, ${MOON_NAMES[s.moon].toLowerCase()}. ${total} expected.`);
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
        set(stripN, here); set(stripT, left ? ` on the lawn, ${left} to come` : here ? ' left, and no more coming' : ' left'); css(prog, 'width', (all ? clamp((s.spawnI - here) / all, 0, 1) * 100 : 0).toFixed(0) + '%');
      } else { set(stripN, total); set(stripT, ' guests expected'); css(prog, 'width', '0%'); }

      set(partyT, PARTIES[s.party].name); cls(party, 'lit', s.party > 0); cls(exch, 'on', app.ui.panel === 'exchange'); cls(party, 'on', app.ui.panel === 'party');
      disable(nightBtn, s.phase !== 'day'); cls(nightBtn, 'running', night);
      set(nightT, night ? (s.party ? PARTIES[s.party].name : 'Night') : 'Let night fall');
      const need = PARTIES[s.party].drinks;
      set(nightS, night ? (need ? `${Math.floor(s.drinks)} of ${need} drinks poured` : clock(s.nightT)) : need ? `${PARTIES[s.party].name}, ${need} drinks` : `Night ${s.night}`);
      attr(nightBtn, 'aria-label', night ? 'The night is under way' : 'Let night fall (N)');

      const bs = s.enemies.filter(e => e.boss).slice(0, 2);
      bossEls.forEach((b, i) => {
        const e = bs[i]; show(b.el, !!e); if (!e) { b.id = null; return; }
        if (b.id !== e.id) {
          b.id = e.id; const D = ENEMIES[e.key]; set(b.nm, D.name); b.icn.replaceChildren(ico(enemyIcon(e.key))); b.ghost.style.width = '100%';
          b.marks.replaceChildren(...(D.phases || []).map(p => h('i', { style: `left:${p * 100}%` })));
        }
        const f = clamp(e.hp / e.max, 0, 1) * 100; css(b.fill, 'width', f.toFixed(1) + '%'); css(b.ghost, 'width', f.toFixed(1) + '%'); set(b.hp, `${num(Math.max(0, e.hp))} / ${num(e.max)}`); cls(b.el, 'inv', e.invT > 0);
      });
      show(boss, bs.length);
    },
  };
}
const clock = t => { const m = Math.floor(t / 60), q = Math.floor(t % 60); return `${m}:${String(q).padStart(2, '0')} since dusk`; };
