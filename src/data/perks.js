// Owl-Eyes' library. "Absolutely real—have pages and everything." Bought with Pages, kept between chapters.
// fx keys are read by the sim (see docs/CONTRACT.md, "Perks").
export const SHELVES = [
  { key: 'industry', name: 'Practical Distillation' },
  { key: 'finance', name: 'Bonds and Bondage' },
  { key: 'violence', name: 'Manners for the Hunter' },
];
export const PERKS = {
  tilt: { shelf: 'industry', cost: 1, name: 'On the Tilting of Dishes', blurb: 'Moon dishes and ash dredges work 15% faster.', fx: { gather: 0.15 } },
  bottle: { shelf: 'industry', cost: 1, name: 'The Deeper Cellar', blurb: 'The house stores 40 more of every good.', fx: { store: 40 } },
  tubes: { shelf: 'industry', cost: 2, name: 'Pneumatica', blurb: 'Capsules travel 60% faster and carry half again as much. Stills, presses and foundries, kept so well supplied, work 10% faster.', fx: { tube: 0.6, capsule: 0.5, craft: 0.1 } },
  volume: { shelf: 'industry', cost: 3, name: 'The Thumb of the Butler', blurb: 'Stills, presses and foundries work 25% faster.', fx: { craft: 0.25 } },

  coupon: { shelf: 'finance', cost: 1, name: 'Mr. Carraway’s Prospectus', blurb: 'Bonds pay $8 more each at dawn.', fx: { coupon: 8 } },
  card: { shelf: 'finance', cost: 1, name: 'The Commissioner’s Christmas List', blurb: 'Bribes cost 40% less, and speakeasies draw half the heat.', fx: { bribe: 0.4, heat: 0.5 } },
  seed: { shelf: 'finance', cost: 2, name: 'Dan Cody’s Legacy', blurb: 'Begin every chapter with $200 more.', fx: { cash: 200 } },
  margin: { shelf: 'finance', cost: 3, name: 'The Bucket Shop', blurb: 'No brokerage fees, and goods sell for 20% more.', fx: { nofee: 1, sell: 0.2 } },

  cork: { shelf: 'violence', cost: 1, name: 'Trajectories of the Cork', blurb: 'All towers deal 8% more damage.', fx: { dmg: 0.08 } },
  smile: { shelf: 'violence', cost: 1, name: 'The Reassuring Smile', blurb: 'Charm returns 60% faster.', fx: { charm: 0.6 } },
  wick: { shelf: 'violence', cost: 2, name: 'Colossal Vitality', blurb: 'The Dream begins 8 points stronger.', fx: { dream: 8 } },
  past: { shelf: 'violence', cost: 3, name: 'Boats Against the Current', blurb: 'Repeat the Past twice each night, and 5 seconds further.', fx: { rewind: 1, back: 5 } },
};
export const PERK_KEYS = Object.keys(PERKS);
