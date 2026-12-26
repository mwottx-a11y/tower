// Every placeable thing. Pure data: the sim reads the numbers, the UI reads the words.
//
// kind 'tower'    fights. kind 'industry' makes, moves, stores or sells goods.
// size            footprint in tiles (1 or 2); x,y is the top-left tile.
// link            tube link radius for relays (tiles, centre to centre). Towers have none: they are leaves.
// lv[i]           stats at level i+1. `cost` is what it takes to REACH that level.
// branch          the two rival level-3 forms of a tower. Industry has a plain lv[2] instead.
//
// Tower stat fields: atk (behaviour), type (damage type), dmg, rate (attacks/s), range, min (dead zone),
// splash (radius), chain (targets), pierce (ignores armour 0..1), crit, critX, speed (projectile tiles/s),
// slow (0..1 fraction removed), slowT, stun, burn {dps,t}, weep (extra damage taken 0..1), weepT, targets,
// ammo {good, per: attacks per unit (beams: seconds per unit)}, dry (multiplier on dmg when out of ammo).

export const STRUCTS = {
  // ─────────────────────────────── Violence ───────────────────────────────
  champagne: {
    kind: 'tower', size: 1, name: 'Champagne Battery', tag: 'Fast, cheap, festive',
    blurb: 'Corks at muzzle velocity. Champagne was served in glasses bigger than finger-bowls, until someone thought of this.',
    lv: [
      { cost: { cash: 90 }, atk: 'bolt', type: 'physical', dmg: 9, rate: 1.7, range: 3.1, speed: 14 },
      { cost: { cash: 90 }, atk: 'bolt', type: 'physical', dmg: 16, rate: 1.9, range: 3.4, speed: 14 },
    ],
    branch: {
      a: { name: 'The Jeroboam', blurb: 'One enormous bottle. Corks burst on arrival.', cost: { cash: 230, silver: 4 }, atk: 'bolt', type: 'physical', dmg: 48, rate: 1.35, range: 3.7, speed: 13, splash: 1.1 },
      b: { name: 'Methuselah Fusillade', blurb: 'Three bottles, three targets, no manners.', cost: { cash: 230, silver: 4 }, atk: 'bolt', type: 'physical', dmg: 19, rate: 2.4, range: 3.8, speed: 16, targets: 3 },
    },
  },
  typewriter: {
    kind: 'tower', size: 1, name: 'Chicago Typewriter', tag: 'Silver bullets', family: 'silver',
    blurb: 'A gentleman in a good hat who corresponds exclusively in silver.',
    lv: [
      { cost: { cash: 170 }, atk: 'bolt', type: 'silver', dmg: 7, rate: 5, range: 3.3, speed: 20, ammo: { good: 'silver', per: 26 }, dry: 0.4 },
      { cost: { cash: 170 }, atk: 'bolt', type: 'silver', dmg: 12, rate: 5.5, range: 3.6, speed: 20, ammo: { good: 'silver', per: 26 }, dry: 0.4 },
    ],
    branch: {
      a: { name: 'The Ghostwriter', blurb: 'Every fifth letter is addressed to the heart.', cost: { cash: 340, silver: 10 }, atk: 'bolt', type: 'silver', dmg: 19, rate: 6, range: 4, speed: 22, pierce: 1, crit: 0.2, critX: 3, ammo: { good: 'silver', per: 26 }, dry: 0.4 },
      b: { name: 'Syndicated Column', blurb: 'Published in three places at once.', cost: { cash: 340, silver: 10 }, atk: 'bolt', type: 'silver', dmg: 16, rate: 5.5, range: 4, speed: 22, targets: 3, ammo: { good: 'silver', per: 40 }, dry: 0.4 },
    },
  },
  orchestra: {
    kind: 'tower', size: 2, name: 'Jazz Orchestra', tag: 'Slows; compels dancing',
    blurb: 'No thin five-piece affair. The dead cannot resist the Charleston, and have terrible knees.',
    lv: [
      { cost: { cash: 180 }, atk: 'aura', type: 'jazz', dmg: 0, rate: 0.18, range: 3.4, slow: 0.28, dance: 1.0 },
      { cost: { cash: 170 }, atk: 'aura', type: 'jazz', dmg: 0, rate: 0.2, range: 3.9, slow: 0.36, dance: 1.3 },
    ],
    branch: {
      a: { name: 'Jazz History of the World', blurb: "Vladimir Tostoff's masterwork. Everybody dances. Everybody.", cost: { cash: 340, silver: 6 }, atk: 'aura', type: 'jazz', dmg: 0, rate: 0.24, range: 4.5, slow: 0.42, dance: 2.1 },
      b: { name: 'The House Band', blurb: 'Plays for the staff. Towers in earshot fire a third faster.', cost: { cash: 340, silver: 6 }, atk: 'aura', type: 'jazz', dmg: 0, rate: 0.2, range: 4.5, slow: 0.38, dance: 1.3, buff: 0.33 },
    },
  },
  jordan: {
    kind: 'tower', size: 1, name: "Jordan's Tee", tag: 'Very long range',
    blurb: 'Miss Baker is a professional. Miss Baker is incurably dishonest. Miss Baker does not miss.',
    lv: [
      { cost: { cash: 230 }, atk: 'bolt', type: 'physical', dmg: 78, rate: 0.4, range: 7.5, min: 1.2, speed: 26, pierce: 0.6 },
      { cost: { cash: 220 }, atk: 'bolt', type: 'physical', dmg: 138, rate: 0.45, range: 8.5, min: 1.2, speed: 28, pierce: 0.7 },
    ],
    branch: {
      a: { name: 'The Mulligan', blurb: 'She moved the ball. Half her shots are taken twice.', cost: { cash: 420, silver: 8 }, atk: 'bolt', type: 'physical', dmg: 215, rate: 0.5, range: 9.5, speed: 30, pierce: 0.8, again: 0.5 },
      b: { name: 'Hole in One', blurb: 'One in ten kills outright, unless it is somebody important.', cost: { cash: 420, silver: 8 }, atk: 'bolt', type: 'physical', dmg: 240, rate: 0.42, range: 10, speed: 32, pierce: 1, crit: 0.1, critX: 8, execute: true },
    },
  },
  moonbeam: {
    kind: 'tower', size: 1, name: 'Moonbeam Projector', tag: 'Burns vampires; runs on moonshine',
    blurb: 'A Broadway searchlight with a quart of moonshine behind it. Old Money finds it unflattering.',
    lv: [
      { cost: { cash: 210 }, atk: 'beam', type: 'moon', dmg: 30, rate: 1, range: 3.9, ramp: 1.6, ammo: { good: 'shine', per: 5 }, dry: 0.3 },
      { cost: { cash: 200 }, atk: 'beam', type: 'moon', dmg: 52, rate: 1, range: 4.3, ramp: 1.8, ammo: { good: 'shine', per: 5 }, dry: 0.3 },
    ],
    branch: {
      a: { name: 'Harvest Moon', blurb: 'Splits into three. Reaps accordingly.', cost: { cash: 380, silver: 6 }, atk: 'beam', type: 'moon', dmg: 58, rate: 1, range: 4.8, ramp: 1.8, targets: 3, ammo: { good: 'shine', per: 4 }, dry: 0.3 },
      b: { name: 'Blue Moon', blurb: 'Rarely changes its mind. Damage climbs fourfold on one target.', cost: { cash: 380, silver: 6 }, atk: 'beam', type: 'moon', dmg: 76, rate: 1, range: 5, ramp: 4, ammo: { good: 'shine', per: 4 }, dry: 0.3 },
    },
  },
  haberdasher: {
    kind: 'tower', size: 1, name: 'The Haberdasher', tag: 'Tangles; makes them weep',
    blurb: 'Fires shirts of sheer linen and thick silk. The dead have never seen such beautiful shirts, and must sit down.',
    lv: [
      { cost: { cash: 160 }, atk: 'lob', type: 'physical', dmg: 8, rate: 0.36, range: 4, splash: 1.1, speed: 7, slow: 0.5, slowT: 2.2, weep: 0.2, weepT: 3 },
      { cost: { cash: 150 }, atk: 'lob', type: 'physical', dmg: 14, rate: 0.42, range: 4.4, splash: 1.3, speed: 7, slow: 0.55, slowT: 2.6, weep: 0.26, weepT: 3.5 },
    ],
    branch: {
      a: { name: 'Monograms of Indian Blue', blurb: 'Inconsolable. Victims take half again as much damage.', cost: { cash: 300, silver: 5 }, atk: 'lob', type: 'physical', dmg: 20, rate: 0.46, range: 4.8, splash: 1.6, speed: 8, slow: 0.55, slowT: 3, weep: 0.5, weepT: 5 },
      b: { name: 'The Stiff Collar', blurb: 'Starched to the point of immobility. Roots them where they stand.', cost: { cash: 300, silver: 5 }, atk: 'lob', type: 'physical', dmg: 34, rate: 0.46, range: 4.8, splash: 1.4, speed: 8, slow: 0.6, slowT: 3, stun: 1.1, weep: 0.28, weepT: 3.5 },
    },
  },
  fireworks: {
    kind: 'tower', size: 1, name: 'Fireworks Mortar', tag: 'Area fire; swats bats',
    blurb: 'Enough coloured lights to make a Christmas tree of the enormous garden. Packed with ash. Half again as cruel to anything that flies.',
    lv: [
      { cost: { cash: 220 }, atk: 'lob', type: 'fire', dmg: 34, rate: 0.5, range: 5.5, min: 1.5, splash: 1.35, speed: 9, flyX: 1.5, ammo: { good: 'ash', per: 2 }, dry: 0.4 },
      { cost: { cash: 210 }, atk: 'lob', type: 'fire', dmg: 58, rate: 0.55, range: 6, min: 1.5, splash: 1.5, speed: 9, flyX: 1.5, ammo: { good: 'ash', per: 2 }, dry: 0.4 },
    ],
    branch: {
      a: { name: 'Grand Finale', blurb: 'Every fifth volley is the last one, and there are eight of it.', cost: { cash: 400, silver: 7 }, atk: 'lob', type: 'fire', dmg: 74, rate: 0.62, range: 6.5, min: 1.5, splash: 1.6, speed: 10, flyX: 1.5, finale: 8, ammo: { good: 'ash', per: 2 }, dry: 0.4 },
      b: { name: 'Catherine Wheel', blurb: 'Leaves the lawn burning. The gardeners are philosophical.', cost: { cash: 400, silver: 7 }, atk: 'lob', type: 'fire', dmg: 70, rate: 0.55, range: 6.5, min: 1.5, splash: 1.6, speed: 10, flyX: 1.5, burn: { dps: 32, t: 4 }, zone: 4, ammo: { good: 'ash', per: 2 }, dry: 0.4 },
    },
  },
  chandelier: {
    kind: 'tower', size: 1, name: 'Tesla Chandelier', tag: 'Chain lightning; ignores armour',
    blurb: 'Four thousand crystals and an unlicensed current. Drinks moonlight neat.',
    lv: [
      { cost: { cash: 260 }, atk: 'chain', type: 'electric', dmg: 26, rate: 0.9, range: 3.2, chain: 4, pierce: 1, ammo: { good: 'moonlight', per: 2 }, dry: 0.35 },
      { cost: { cash: 240 }, atk: 'chain', type: 'electric', dmg: 44, rate: 1, range: 3.5, chain: 5, pierce: 1, ammo: { good: 'moonlight', per: 2 }, dry: 0.35 },
    ],
    branch: {
      a: { name: 'Crystal Palace', blurb: 'The current makes the rounds of everyone, like a good hostess.', cost: { cash: 440, silver: 9 }, atk: 'chain', type: 'electric', dmg: 60, rate: 1.1, range: 4, chain: 10, pierce: 1, ammo: { good: 'moonlight', per: 2 }, dry: 0.35 },
      b: { name: 'Ballroom Blitz', blurb: 'Fewer guests, stunned ones.', cost: { cash: 440, silver: 9 }, atk: 'chain', type: 'electric', dmg: 74, rate: 1, range: 3.8, chain: 5, pierce: 1, stun: 0.45, ammo: { good: 'moonlight', per: 2 }, dry: 0.35 },
    },
  },
  eyes: {
    kind: 'tower', size: 1, name: 'Eyes of Dr. Eckleburg', tag: 'Reveals the hidden; marks prey',
    blurb: 'Blue and gigantic, their retinas one yard high. They see the drowned. They see you, too, but you knew that.',
    lv: [
      { cost: { cash: 190 }, atk: 'gaze', type: 'moon', dmg: 8, rate: 1, range: 5, targets: 2, mark: 0.2 },
      { cost: { cash: 170 }, atk: 'gaze', type: 'moon', dmg: 16, rate: 1, range: 6, targets: 3, mark: 0.28 },
    ],
    branch: {
      a: { name: 'God Sees Everything', blurb: 'And periodically does something about it.', cost: { cash: 380, silver: 8 }, atk: 'gaze', type: 'moon', dmg: 24, rate: 1, range: 6.5, targets: 3, mark: 0.32, smite: { dmg: 420, every: 6 } },
      b: { name: 'The Persistent Stare', blurb: 'Everyone in view is marked. Nobody is comfortable.', cost: { cash: 380, silver: 8 }, atk: 'gaze', type: 'moon', dmg: 10, rate: 1, range: 8, targets: 99, mark: 0.3 },
    },
  },
  garage: {
    kind: 'tower', size: 2, name: 'The Yellow Car', tag: 'Runs down the whole road',
    blurb: 'Rich cream colour, bright with nickel, and terraced with a labyrinth of wind-shields. Build it near the road and look away.',
    lv: [
      { cost: { cash: 300 }, atk: 'car', type: 'physical', dmg: 120, rate: 0.075, range: 3, reach: 22, speed: 7, pierce: 0.5, ammo: { good: 'shine', per: 0.34 }, dry: 0.4 },
      { cost: { cash: 280 }, atk: 'car', type: 'physical', dmg: 210, rate: 0.085, range: 3, reach: 28, speed: 7.5, pierce: 0.6, ammo: { good: 'shine', per: 0.34 }, dry: 0.4 },
    ],
    branch: {
      a: { name: 'The Death Car', blurb: 'As the newspapers called it. It does not stop.', cost: { cash: 480, silver: 8 }, atk: 'car', type: 'physical', dmg: 480, rate: 0.09, range: 3, reach: 99, speed: 8, pierce: 1, knock: 1.6, ammo: { good: 'shine', per: 0.34 }, dry: 0.4 },
      b: { name: 'The Circus Wagon', blurb: 'Two cars, and four dollars shaken loose from everyone they meet.', cost: { cash: 480, silver: 8 }, atk: 'car', type: 'physical', dmg: 220, rate: 0.09, range: 3, reach: 40, speed: 8, pierce: 0.6, cars: 2, coins: 4, ammo: { good: 'shine', per: 0.34 }, dry: 0.4 },
    },
  },

  // ─────────────────────────────── Industry ───────────────────────────────
  // make: {in:{good:n}, out:{good:n}, time}  one batch every `time` seconds.
  moondish: {
    kind: 'industry', size: 1, link: 3.2, name: 'Moon Dish', tag: 'Collects moonlight',
    blurb: 'A silver dish, tilted. Output follows the phase of the moon. Half again as good beside a reflecting pool.',
    lv: [
      { cost: { cash: 70 }, make: { in: {}, out: { moonlight: 1 }, time: 1.9 } },
      { cost: { cash: 80 }, make: { in: {}, out: { moonlight: 1 }, time: 1.15 } },
      { cost: { cash: 160, silver: 3 }, make: { in: {}, out: { moonlight: 1 }, time: 0.72 } },
    ],
  },
  still: {
    kind: 'industry', size: 2, link: 3.4, name: 'Copper Still', tag: 'Moonlight → moonshine',
    blurb: 'Two pails of moonlight in, one quart of moonshine out. Congress has expressed a view.',
    lv: [
      { cost: { cash: 130 }, make: { in: { moonlight: 2 }, out: { shine: 1 }, time: 1.9 } },
      { cost: { cash: 140 }, make: { in: { moonlight: 2 }, out: { shine: 1 }, time: 1.25 } },
      { cost: { cash: 240, silver: 5 }, make: { in: { moonlight: 2 }, out: { shine: 2 }, time: 1.4 } },
    ],
  },
  press: {
    kind: 'industry', size: 2, link: 3.4, name: 'Citrus Press', tag: 'Moonshine → gin rickeys',
    blurb: "Two hundred oranges in half an hour, if a little button is pressed two hundred times by a butler's thumb. You may press it yourself.",
    lv: [
      { cost: { cash: 170 }, make: { in: { shine: 1 }, out: { cocktail: 1 }, time: 2.6 }, thumb: 0.7 },
      { cost: { cash: 160 }, make: { in: { shine: 1 }, out: { cocktail: 1 }, time: 1.8 }, thumb: 0.7 },
      { cost: { cash: 280, silver: 5 }, make: { in: { shine: 1 }, out: { cocktail: 1 }, time: 1.15 }, thumb: 0.8 },
    ],
  },
  dredge: {
    kind: 'industry', size: 1, link: 3.2, on: 'ash', name: 'Ash Dredge', tag: 'Digs ash from ash heaps',
    blurb: 'Leaden spades, an impenetrable cloud, and steady work. Must stand on an ash heap.',
    lv: [
      { cost: { cash: 70 }, make: { in: {}, out: { ash: 1 }, time: 2.0 } },
      { cost: { cash: 80 }, make: { in: {}, out: { ash: 1 }, time: 1.25 } },
      { cost: { cash: 150, silver: 3 }, make: { in: {}, out: { ash: 1 }, time: 0.8 } },
    ],
  },
  foundry: {
    kind: 'industry', size: 2, link: 3.4, name: 'Silver Foundry', tag: 'Ash + moonlight → silver',
    blurb: 'Three scuttles of ash and a pail of moonlight. George Wilson runs it, and finds it soothing.',
    lv: [
      { cost: { cash: 190 }, make: { in: { ash: 3, moonlight: 1 }, out: { silver: 1 }, time: 3.4 } },
      { cost: { cash: 180 }, make: { in: { ash: 3, moonlight: 1 }, out: { silver: 1 }, time: 2.3 } },
      { cost: { cash: 300, silver: 5 }, make: { in: { ash: 3, moonlight: 1 }, out: { silver: 1 }, time: 1.5 } },
    ],
  },
  speakeasy: {
    kind: 'industry', size: 2, link: 3.4, name: 'Speakeasy', tag: 'Sells drinks above market; draws heat',
    blurb: 'A drug-store, for legal purposes. Sells moonshine and gin rickeys at a premium. The law has a nose.',
    lv: [
      { cost: { cash: 160 }, sell: { time: 1.7, premium: 1.3 }, heat: 0.28 },
      { cost: { cash: 170 }, sell: { time: 1.15, premium: 1.42 }, heat: 0.26 },
      { cost: { cash: 300, silver: 4 }, sell: { time: 0.75, premium: 1.55 }, heat: 0.22 },
    ],
  },
  cellar: {
    kind: 'industry', size: 1, link: 3.4, name: 'Wine Cellar', tag: 'More storage',
    blurb: 'Holds more of everything, and says less about it.',
    lv: [
      { cost: { cash: 60 }, store: 40 },
      { cost: { cash: 70 }, store: 90 },
      { cost: { cash: 130, silver: 2 }, store: 180 },
    ],
  },
  junction: {
    kind: 'industry', size: 1, link: 4.6, name: 'Tube Junction', tag: 'Extends the pneumatic tubes',
    blurb: 'Brass, hissing, and never wrong. Carries capsules to places the estate cannot reach.',
    lv: [
      { cost: { cash: 30 } },
      { cost: { cash: 60 }, link: 6 },
      { cost: { cash: 110, silver: 2 }, link: 7.5, warm: 0.12 },   // warm: linked towers fire this much faster
    ],
  },
};

export const TOWER_KEYS = Object.keys(STRUCTS).filter(k => STRUCTS[k].kind === 'tower');
export const INDUSTRY_KEYS = Object.keys(STRUCTS).filter(k => STRUCTS[k].kind === 'industry');

/** Stat row for a structure at its level/branch. Works on {key,lvl,branch}. */
export function statRow(s) {
  const d = STRUCTS[s.key];
  if (!d) return null;
  return s.lvl >= 3 && d.branch ? d.branch[s.branch || 'a'] : d.lv[Math.min(s.lvl, d.lv.length) - 1];
}
/** Cost row of the next level: {cash,silver?} or null at max. For a tower at level 2 pass branch 'a'|'b'. */
export function nextCost(s, branch) {
  const d = STRUCTS[s.key];
  if (!d || s.lvl >= 3) return null;
  if (s.lvl === 2 && d.branch) return d.branch[branch || 'a'].cost;
  return d.lv[s.lvl] ? d.lv[s.lvl].cost : null;
}
export const structName = s => (s.lvl >= 3 && STRUCTS[s.key].branch ? STRUCTS[s.key].branch[s.branch || 'a'].name : STRUCTS[s.key].name);

export const HQ_STORE = 60;      // capacity per good at the house itself
export const HQ_LINK = 5.2;      // tube radius of the house, measured from the edge of its footprint
export const SELL_BACK = 0.7;    // fraction of cash refunded on demolition (100% if built today and no night has begun)
