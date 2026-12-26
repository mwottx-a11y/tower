// The tape: prices, and what the papers would say if the papers could be told. Also the toasts.
import { h, ico, money, trim, num } from './dom.js';
import { STOCKS, STOCK_KEYS, GOODS, GOOD_KEYS, PARTIES } from '../../data/goods.js';
import { STRUCTS } from '../../data/structures.js';
import { ENEMIES } from '../../data/enemies.js';

/** Dry one-liners by occasion. {x} is filled from the event. */
export const NEWS = {
  dusk: ['Sunset at West Egg. Several residents rise.', 'Ferry service to East Egg suspended after dark, by mutual consent.', 'Gentleman of West Egg reported on his own lawn, arms outstretched. No cause given.', 'Evening trains running to time. Evening passengers running generally.'],
  dawn: ['Eight servants and an extra gardener seen repairing the ravages of the night before.', 'Sun rises over the Sound. East Egg draws its curtains.', 'Unclaimed after last night’s party: one slipper, two fans, a jaw.', 'Lawn at West Egg described as “trodden, chiefly from beneath.”'],
  full: ['Full moon tonight. Broadway tailors report split seams.', 'Moon at its fullest. The Volstead Act is reminded that it cannot reach that high.'],
  dark: ['New moon tonight. Distillers advised to take up reading.'],
  leak: ['A guest has let himself in at the Gatsby house, and gone upstairs.', 'Uninvited caller reaches West Egg drawing-room. Asks for the silver, then regrets it.', 'The green light flickers. Harbour-master blames the bulb.', 'Reports of someone in the pool. It is not the season for it.'],
  bigkill: ['Old family loses its eldest son, again.', 'East Egg estate passes to next of kin, who were there at the time.', 'Shareholder of three hundred years’ standing no longer standing.', 'Vault at Locust Valley reopened to receive its owner, properly this time.'],
  hearse: ['Hearse overturns on the Post Road. Five passengers, all driving.', 'Funeral procession disrupted by its own principal.'],
  wolf: ['White Sox outfielder shot with silver. League considers it a balk.', 'Large dog at large on Forty-second Street. Wears a cap.'],
  crowd: ['{n} seen off at West Egg this evening. The band played on.', 'Gate-crashers down {n}. Hydrangeas down nine.', 'Coroner has stopped counting at {n} and gone home.'],
  padlock: ['Prohibition Agent padlocks premises on Long Island. Premises had been warned.', 'Government seals a drug-store. Drug-store had been selling drugs.'],
  agents: ['Commissioner’s office takes a sudden interest in citrus.'],
  hot: ['Police describe the smell from West Egg as “festive.”', 'Rumour that Mr. Gatsby killed a man once. Rumour that it did not take.'],
  sale: ['Druggist reports brisk trade in cough mixture. No coughs reported.', 'Demand for gin rickeys firm. Demand for limes firmer.'],
  up: ['{co} climbs to {p}. Widows and orphans, being on the board, are pleased.', '{co} firm at {p} on reports of its shareholders arriving safely.', 'Buyers return to {co}. They could not be kept out.'],
  down: ['{co} slips to {p} as several principal shareholders are staked.', '{co} at {p}. The directors could not be reached, or reassembled.', 'Heavy selling in {co}. Heavy breathing in the gallery.'],
  margin: ['Broker closes out Long Island account. Expresses regret, and a fee.'],
  boss: ['A Mr. {boss} has been seen on the road. He was not on the list. He is now.', 'Host advised that {boss} is at the gate, and that the gate is in the pond.'],
  bossdead: ['{boss} has left the party. Several pieces of him have left separately.', 'Obituary, second edition: {boss}.'],
  herodown: ['Mr. Gatsby is lying down. His secretary says he is in conference with the ceiling.'],
  rewind: ['Clocks on Long Island disagree by ten seconds. Clocks blame each other.', 'You cannot repeat the past, says this newspaper. You cannot repeat the past, says this newspaper.'],
  built: ['Workmen seen at West Egg after hours, installing {thing}. Neighbours decline to ask.'],
  party: ['Invitations out for “{party}.” Nobody waits to receive one.', 'Two motor buses of guests expected at West Egg. One of them has windows.'],
  idle: ['Bond salesman of West Egg reserves all judgements; sells four bonds.', 'Miss Jordan Baker denies moving her ball. Ball could not be reached for comment.', 'Eyes over the ash-heaps repainted. Painter reports being watched by them.', 'Wanted: butler, with thumbs. Apply rear entrance, Fridays.', 'Lost, at Manhasset: a dog leash of leather and braided silver. No dog.', 'Yale man bites man.', 'Library at West Egg certified genuine. Expert seen weeping into volume one.', 'Oculist of Queens has moved away and left his eyes.', 'Five-piece band dismissed for thinness. A sixth joined posthumously.', 'Heat to continue. Ice to continue, at a price.', 'Hat check at the Metropole short one head.', 'Moonlight declared a controlled substance. Moon has no comment.'],
};
const CALM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const TICK = { good: '▲', bad: '▼' };

export function createTicker(app, tips) {
  const tape = h('div.tape'), win = h('div.tape-win', tape);
  const el = h('button.hud-tape', { 'aria-label': 'The ticker. Open the Exchange', on: { click: () => app.setPanel('exchange') } }, h('span.tape-head', ico('ui.exchange')), win);
  let x = 0, w = 0, right = 0, queue = [], turn = 0, idle = 6, last = {}, open = {}, said = {}, kills = 0, killsSaid = 0, hist = {};
  const bag = {};
  // Widths are told to us once the page has been laid out. Asking for them (offsetWidth, clientWidth) makes the browser drop everything and lay it out on the spot.
  let blind = 0;      // items on the tape whose length we have not been told
  const rule = new ResizeObserver(es => { for (const e of es) {
    if (e.target === win) { w = e.contentRect.width; continue; } const n = e.target; if (!n.isConnected) continue;
    const q = e.borderBoxSize && e.borderBoxSize[0] ? e.borderBoxSize[0].inlineSize : e.contentRect.width; if (n._w === undefined) { blind--; n._w = 0; } right += q - n._w; n._w = q;
  } });
  rule.observe(win);
  const line = (k, v = {}) => { let b = bag[k]; if (!b || !b.length) b = bag[k] = NEWS[k].slice().sort(() => Math.random() - 0.5); return b.pop().replace(/\{(\w+)\}/g, (_, q) => (v[q] ?? '')); };
  /** Offer a story. Each occasion rests a while before it is news again. */
  function news(k, v, rest = 14) { const t = performance.now() / 1000; if (said[k] && t - said[k] < rest) return; said[k] = t; const n = { text: line(k, v), k }; if (queue.length > 2) queue.splice(1, 1); queue.push(n); }
  function priceItem(s, i) {
    const n = STOCK_KEYS.length + GOOD_KEYS.length, j = ((i % n) + n) % n, stock = j < STOCK_KEYS.length, k = stock ? STOCK_KEYS[j] : GOOD_KEYS[j - STOCK_KEYS.length];
    const p = stock ? s.stock[k].p : s.price[k], was = stock ? s.stock[k].open : GOODS[k].base, d = p - was;
    return h('span.tk', h('b', stock ? k : GOODS[k].name), h('span.num', money(p, 2)), Math.abs(d) < 0.005 ? null : h('span.' + (d > 0 ? 'up' : 'down'), (d > 0 ? TICK.good : TICK.bad) + ' ' + trim(Math.abs(d), 2)));
  }
  function push(n) { tape.append(n); blind++; rule.observe(n); }
  function feed(s) {
    const q = queue.shift();
    if (q) { push(h('span.tk.news.prose', q.text)); return; }
    if (--idle <= 0) { idle = 9; push(h('span.tk.news.prose', line('idle'))); return; }
    push(priceItem(s, turn++));
  }
  return {
    el, news,
    reset() { for (const n of tape.children) rule.unobserve(n); tape.replaceChildren(); x = right = blind = 0; queue = []; last = {}; open = {}; said = {}; kills = killsSaid = 0; },
    handle(e, s) {
      const E = e.key && ENEMIES[e.key];
      switch (e.e) {
        case 'dusk': kills = killsSaid = 0; news(s.moon === 4 ? 'full' : s.moon === 0 ? 'dark' : 'dusk', {}, 0); if (s.party) news('party', { party: PARTIES[s.party].name }, 0); if (s.spawns.some(q => q.key === 'agent')) news('agents'); break;
        case 'dawn': queue = queue.filter(q => !/^(dusk|full|dark|party|agents|boss)$/.test(q.k)); news('dawn', {}, 0); break;
        case 'leak': news('leak', {}, 20); break;
        case 'death':
          kills++;
          if (e.boss) news('bossdead', { boss: E ? E.plural : 'The guest of honour' }, 0);
          else if (e.key === 'oldmoney') news('bigkill', {}, 40); else if (e.key === 'hearse') news('hearse', {}, 60); else if (e.key === 'wolf') news('wolf', {}, 60);
          if (kills - killsSaid >= 25) { killsSaid = kills; news('crowd', { n: num(kills) }, 20); }
          break;
        case 'boss': news('boss', { boss: E ? E.plural : 'guest' }, 0); break;
        case 'padlock': news('padlock', {}, 40); break;
        case 'sale': news('sale', {}, 90); if (s.heat >= 50) news('hot', {}, 90); break;
        case 'margin': news('margin', {}, 5); break;
        case 'herodown': news('herodown', {}, 30); break;
        case 'rewind': news('rewind', {}, 0); break;
        case 'built': { const st = s.structs.find(q => q.id === e.id); if (st) news('built', { thing: article(STRUCTS[st.key].name) }, 50); break; }
      }
    },
    /** Stock moves worth a sentence. */
    update(s) {
      for (const k of STOCK_KEYS) { const p = s.stock[k].p; if (hist[k] === undefined || s.phase !== 'night') { hist[k] = p; continue; } const r = p / hist[k]; if (r > 1.09 || r < 0.91) { hist[k] = p; news(r > 1 ? 'up' : 'down', { co: STOCKS[k].name, p: money(p, 2) }, 16); } }
    },
    frame(dt, s) {
      if (!w || (app.screens && app.screens.open)) return;      // put away, or behind a page
      if (!blind && right + x < w + 160) for (let i = right ? 1 : 8; i > 0; i--) feed(s);
      x -= dt * (CALM ? 14 : 42);
      const first = tape.firstChild, fw = first && first._w; if (fw && x < -fw) { rule.unobserve(first); first.remove(); x += fw; right -= fw; }
      tape.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    },
  };
}
const article = n => (/^the /i.test(n) || /^(Jordan|Eyes)/.test(n) ? n : (/^[aeiou]/i.test(n) ? 'an ' : 'a ') + n);

export function createToasts() {
  const el = h('div.hud-toasts', { role: 'status', 'aria-live': 'polite' }), seen = new Map(), live = [];
  const ICON = { good: 'ui.check', bad: 'ui.warn', info: 'ui.info' };
  function drop(t) { const i = live.indexOf(t); if (i >= 0) live.splice(i, 1); t.n.classList.add('out'); setTimeout(() => t.n.remove(), 260); }
  function toast(text, tone = 'info', icon) {
    if (!text) return;
    const now = performance.now(), dup = live.find(t => t.text === text);
    if (dup) { dup.until = now + 3200; if (!CALM) dup.n.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)', offset: 0.35 }, { transform: 'scale(1)' }], 260); return; }
    if (now - (seen.get(text) || -1e9) < 1200) return; seen.set(text, now); if (seen.size > 40) seen.clear();
    const n = h('div.toast.' + tone, ico(icon || ICON[tone] || ICON.info), h('span', text)), t = { n, text, until: now + 2600 + text.length * 38 };
    n.addEventListener('click', () => drop(t)); el.append(n); live.push(t); if (live.length > 3) drop(live[0]);
  }
  return { el, toast, update() { const now = performance.now(); for (const t of live.slice()) if (now > t.until) drop(t); }, clear() { live.splice(0); el.replaceChildren(); } };
}
