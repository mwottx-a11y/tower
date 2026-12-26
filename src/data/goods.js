// Goods that travel the pneumatic tubes, and the three listed securities.
// `base` is the spot price in dollars per unit; `slip` the price drop per unit you sell.
export const GOODS = {
  moonlight: { name: 'Moonlight', unit: 'pail', base: 1.2, slip: 0.008, color: 0xbfd9ff, css: '#bfd9ff', blurb: 'Raw, unrefined, and only available at night.' },
  ash: { name: 'Ash', unit: 'scuttle', base: 1.1, slip: 0.008, color: 0x9a948c, css: '#a8a198', blurb: 'What is left of people who came to New York.' },
  shine: { name: 'Moonshine', unit: 'quart', base: 4.5, slip: 0.012, color: 0x8ff0e0, css: '#8ff0e0', blurb: 'Distilled moonlight. Banned by the Volstead Act; fatal to vampires.' },
  cocktail: { name: 'Gin Rickey', unit: 'glass', base: 10, slip: 0.016, color: 0xff9a7a, css: '#ff9a7a', blurb: 'Moonshine, lime, and the thumb of a butler.' },
  silver: { name: 'Silver', unit: 'ingot', base: 12, slip: 0.018, color: 0xe9eef5, css: '#e9eef5', blurb: 'Ash and moonlight, properly introduced.' },
};
export const GOOD_KEYS = Object.keys(GOODS);

// Securities. Each tracks a family of monster: kills push it down, leaks push it up.
// So the wave forecast is also a stock tip.
export const STOCKS = {
  EGG: { name: 'East Egg Trust', family: 'oldmoney', base: 40, vol: 0.02, css: '#ff8f8f', blurb: 'Old Money. Falls when its shareholders are staked.' },
  ASH: { name: 'Valley Ash & Dust', family: 'ash', base: 18, vol: 0.03, css: '#c9c0b4', blurb: 'The restless dead, consolidated.' },
  WLF: { name: 'Wolfsheim Connections', family: 'wolf', base: 28, vol: 0.045, css: '#e8b75a', blurb: 'Volatile near the full moon.' },
};
export const STOCK_KEYS = Object.keys(STOCKS);

export const ECON = {
  fee: 0.02,              // brokerage on stock trades (each way)
  buyMarkup: 0.25,        // buying goods from the exchange costs spot * (1+this)
  recover: 0.014,         // fraction of the gap to trend a goods price closes per night-second: one good alone will not make you rich
  dawnRecover: 0.75,      // and overnight
  maxPosition: 40,        // shares, long or short, per symbol
  killPush: 0.006,        // price impact per point of enemy `weight` killed
  leakPush: 0.05,         // price impact per point of dream damage leaked
  pricedIn: 0.6,          // share of tonight's forecast kills already added to the price at dusk
  bondCost: 100, bondCoupon: 18, bondResale: 90, bondMax: 12,
  loanMaxBase: 300, loanMaxPerNight: 100, loanRate: 0.12,   // compounding every dawn
  loanCallAt: 1.5,        // debt above this multiple of the credit limit sends the wolves
  bribeBase: 60, bribePerHeat: 2.2, bribeCut: 45,           // the Commissioner's Christmas card
  heatDecay: 6,           // per dawn
  heatAgents: 30,         // each this much heat at dusk adds agents to the night
  overnightDrift: 0.03,
};

// Party levels. Louder parties pay better and draw a hungrier crowd.
export const PARTIES = [
  { name: 'Quiet evening', drinks: 0, tips: 0, hp: 0, extra: 0, bounty: 0, blurb: 'Lights off. Nobody comes. Nobody pays.' },
  { name: 'A few friends', drinks: 8, tips: 110, hp: 0.08, extra: 0.1, bounty: 0.08, blurb: 'Eight drinks. A small, well-behaved orchestra.' },
  { name: 'Saturday night', drinks: 20, tips: 300, hp: 0.15, extra: 0.25, bounty: 0.14, blurb: 'Twenty drinks. Somebody will be sick in the fountain.' },
  { name: 'Spectacle', drinks: 40, tips: 600, hp: 0.46, extra: 0.6, bounty: 0.3, blurb: 'Forty drinks. Visible from East Egg, and answered.' },
];

export const MOON_NAMES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
export const MOON_YIELD = [0.4, 0.6, 0.85, 1.1, 1.5, 1.1, 0.85, 0.6];

export const DIFFICULTY = {
  easy: { name: 'Nouveau riche', hp: 0.78, cash: 1.25, dream: 30, blurb: 'The money is new and the monsters are polite.' },
  normal: { name: 'Bootlegger', hp: 1, cash: 1, dream: 20, blurb: 'As Mr. Gatsby intended.' },
  hard: { name: 'Old sport', hp: 1.2, cash: 0.9, dream: 12, blurb: 'You were told about East Egg.' },
};
