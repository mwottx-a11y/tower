// While something is in hand: what it is, whether it may go here, and if not, why not. On a touch screen, which has no
// right button and no Escape, it is also where one signs for the thing or sends it back; and while a finger is carrying
// something it retires to whichever end of the lawn the finger is not at.
import { h, ico, set, cls, show, setIcon, disable, money } from './dom.js';
import { costOf, safe, roadSeen } from './facts.js';
import { canBuild } from '../../sim/build.js';
import { STRUCTS } from '../../data/structures.js';
import { ABILITIES } from '../../data/abilities.js';

/** A first guess, for wording. What the player is actually using, from one moment to the next, is app.hand.touch. */
export const TOUCH = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;

export function createPlacing(app, cursor) {
  const mark = h('span.mk'), head = h('b'), text = h('span.t'), price = h('b.num'), verb = h('span', 'Build');
  const el = h('div.hud-placing.lacq', { role: 'status', hidden: true }, mark, h('div', head, text), h('button.x', { 'aria-label': 'Put it back', on: { click: () => app.setTool(null) } }, ico('ui.close')), h('button.go', { on: { click: () => app.hand.build() } }, verb, price));
  const go = el.lastChild;
  let high = null, fresh = null;                       // what has just been built, so that success is not reported as an obstruction
  app.on('event', e => { if (e.e === 'built') { const q = app.ui.tool && app.s && app.s.structs.find(x => x.id === e.id); fresh = q ? { id: q.id, x: q.cx, y: q.cy } : null; } });
  app.on('ui', () => { if (!app.ui.tool) fresh = null; });
  return {
    el,
    update(s) {
      const t = app.ui.tool; show(el, !!t); if (!t) return;
      let tone = '', say; const keys = cursor && cursor.live, touch = !!(app.hand && app.hand.touch) && !keys, held = app.hand && app.hand.carrying;
      if (t.build) {
        const d = STRUCTS[t.build], o = (d.size - 1) / 2, at = app.ui.hover;
        setIcon(mark, 'struct.' + t.build); set(head, touch && !held ? d.name : `${d.name}, ${money(costOf(s, t.build).cash)}`); set(price, money(costOf(s, t.build).cash));
        const can = at && app.game ? safe('canBuild', () => canBuild(s, app.game.map, t.build, Math.round(at.x - o), Math.round(at.y - o)), null) : null;
        const own = touch ? !at && fresh : at && fresh && Math.round(at.x - o) + o === fresh.x && Math.round(at.y - o) + o === fresh.y && s.structs.some(q => q.id === fresh.id);
        const wants = d.kind === 'industry' || d.lv[0].ammo, cut = can && can.link === null, click = held ? (held === 'yes' ? 'Let go to build.' : 'Let go to leave it here.') : touch ? 'Drag it to adjust.' : keys ? 'Enter builds it.' : 'Click to build.';
        disable(go, !can || !can.ok);
        if (held === 'home') say = 'Let go to put it back.';
        else if (own) { say = s.cash >= costOf(s, t.build).cash ? `Built. ${touch ? 'Tap' : 'Choose'} another spot, or put it away.` : 'Built, and that is the last of the money.'; tone = 'good'; }
        else if (can && !can.ok) { say = can.why; tone = 'bad'; }
        else if (cut && wants) { say = 'The tubes will not reach here. A Junction nearer the house would mend that.'; tone = 'warn'; }
        else if (can) {
          // A gun is only as good as the road it can see, so say how much that is before the money is spent.
          const seen = d.kind === 'tower' && t.build !== 'garage' ? Math.round(roadSeen(app.game.map, Math.round(at.x - o) + o, Math.round(at.y - o) + o, d.lv[0].range, d.lv[0].min)) : null;
          if (seen === 0) { say = 'It can see no road from here.'; tone = 'warn'; }
          else { say = (seen !== null ? `Sees ${seen} ${seen === 1 ? 'tile' : 'tiles'} of road. ` : wants ? 'The tubes will reach. ' : '') + click; tone = 'good'; }
        }
        else say = d.on === 'ash' ? 'Choose an ash heap.' : t.build === 'garage' ? 'Choose a place beside the road.' : touch ? 'Tap the lawn to try a spot.' : 'Choose a place on the lawn. Right-click to think better of it.';
      } else {
        const A = ABILITIES[t.ability]; setIcon(mark, 'abil.' + t.ability); set(head, A.name); say = held === 'home' ? 'Let go to think better of it.' : held ? 'Let go where they are thickest.' : touch ? 'Tap where they are thickest, or press and slide.' : keys ? 'Arrows to move it, Enter to let go.' : 'Choose where. Right-click to think better of it.'; tone = held === 'home' ? '' : 'good';
      }
      show(go, touch && !!t.build && !held);
      set(text, say); cls(el, 'bad', tone === 'bad'); cls(el, 'warn', tone === 'warn'); cls(el, 'good', tone === 'good');
    },
    /** Out from under the finger, and not so eagerly that it flaps about in the middle. */
    frame() {
      const p = app.hand && app.hand.carrying && app.hand.tip; cls(el, 'aloft', !!p); if (!p) { high = null; return; }
      const k = p.y / innerHeight; if (high === null || (high ? k < 0.4 : k > 0.5)) high = high === null ? k > 0.45 : !high; cls(el, 'high', high);
    },
  };
}
