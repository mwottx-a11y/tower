// Gatsby in person, and what he can do for you, old sport.
export const HERO = {
  name: 'Jay Gatsby', speed: 3.2, hp: 100, regen: 6, rest: 18,      // rest: seconds indoors after being knocked down
  dmg: 26, rate: 1.4, range: 2.8, type: 'silver', aura: { range: 2.6, rate: 0.15 }, reveal: 2.6,
  touch: 9,        // hp lost per second per enemy within 0.8 tiles
};
export const ABILITIES = {
  smile: {
    key: 'Q', name: 'Old Sport', cost: 30, cd: 16, target: 'point', radius: 2.0, t: 3.5,
    blurb: 'One of those rare smiles with a quality of eternal reassurance in it. Enemies caught in it turn around and walk the other way.',
  },
  shirts: {
    key: 'W', name: 'Such Beautiful Shirts', cost: 40, cd: 24, target: 'point', radius: 2.6, t: 6, slow: 0.65, weep: 0.3, dps: 12,
    blurb: 'Coral, apple-green, lavender and faint orange, by the armful. Everything beneath them slows, sits down and weeps.',
  },
  light: {
    key: 'E', name: 'The Green Light', cost: 60, cd: 38, target: 'point', radius: 1.7, t: 4, dps: 150, type: 'moon',
    blurb: 'Minute and far away, until it is not. Burns everything under the beam and shows you the drowned.',
  },
  repeat: {
    key: 'R', name: 'Repeat the Past', cost: 0, cd: 0, target: 'none', back: 10, uses: 1,
    blurb: "Can't repeat the past? Why of course you can! Rewinds the night ten seconds. Once a night.",
  },
};
export const ABILITY_KEYS = Object.keys(ABILITIES);
export const CHARM = { start: 50, max: 100, regen: 0.9, perKill: 0.6 };
