// What happens between nights. Effect DSL: docs/CONTRACT.md §7. `note` states the plain cost or benefit on the button.
export const EVENTS = {
  oranges: {
    who: 'butler', title: 'Five crates of oranges',
    text: 'A fruiterer in New York has sent five crates of oranges and lemons, as he does every Friday. Today is not a Friday. The butler presents his thumb for inspection. It is ready.',
    choices: [
      { label: 'Press them all', note: 'Presses, stills and foundries run 40% faster tonight', fx: { mod: [{ stat: 'craft', v: 0.4, nights: 1, name: 'Citrus surplus' }] }, result: 'By dusk the back door is a pyramid of pulpless halves.' },
      { label: 'Serve them to the staff', note: '+9 gin rickeys', fx: { goods: { cocktail: 9 } }, result: 'The staff are moved, and slightly sticky.' },
      { label: 'Sell the crates on', note: '+$90', fx: { cash: 90 }, result: 'The fruiterer buys them back at a loss and asks no questions.' },
    ],
  },
  commissioner: {
    who: 'gatsby', title: 'A favour for the Commissioner',
    text: 'I was able to do the Commissioner a small service once, concerning his mother-in-law and a mausoleum. He writes to ask whether I might do him another. It is the same mausoleum.',
    when: s => s.heat >= 15,
    choices: [
      { label: 'Of course, old sport', note: '−$80, heat falls by 40', fx: { cash: -80, heat: -40 }, result: 'The mausoleum is quiet. So are the police.' },
      { label: 'Regretfully decline', note: 'Heat rises by 12', fx: { heat: 12 }, result: 'He is very civil about it, in the manner of a man taking notes.' },
    ],
  },
  owleyes: {
    who: 'owleyes', title: 'The books are real',
    text: 'A stout man in enormous spectacles has been in the library for about a week. He holds up a volume bound in something that was once somebody. "Absolutely real," he says. "It has pages and everything. Do you want to know what is on page ninety?"',
    choices: [
      { label: 'Read him page ninety', note: 'Towers deal 15% more damage tonight', fx: { mod: [{ stat: 'dmg', v: 0.15, nights: 1, name: 'Page ninety' }] }, result: 'You read it aloud. A chandelier nods.' },
      { label: 'Ask about the silver', note: '+8 silver', fx: { goods: { silver: 8 } }, result: 'It had been holding the page.' },
      { label: 'Put it back on its shelf', note: 'The Dream recovers 2', fx: { dream: 2 }, result: '"If one brick is removed," he mutters, relieved, "the whole library is liable to collapse."' },
    ],
  },
  bucket: {
    who: 'nick', title: 'A tip from the next desk',
    text: 'A man at Probity Trust leaned over the partition this morning and told me, in confidence, that East Egg is about to announce a dividend. I believe he tells everyone. I believe that is how it works.',
    choices: [
      { label: 'Spread the rumour', note: 'East Egg Trust jumps 12%', fx: { stock: { EGG: 0.12 } }, result: 'By lunch it is a fact.' },
      { label: 'Deny the rumour', note: 'East Egg Trust drops 12%', fx: { stock: { EGG: -0.12 } }, result: 'By lunch it is a scandal, which is a fact with a hat on.' },
      { label: 'Sell him a bond', note: '+$60', fx: { cash: 60 }, result: 'He seemed to want one more than I had expected anybody to.' },
    ],
  },
  jordanbet: {
    who: 'jordan', title: 'A small wager',
    text: 'Jordan proposes a wager on the ninth hole. She adds that she has already played it, that the ball has moved, and that it was like that when she arrived.',
    choices: [
      { label: 'Bet on Jordan', note: '−$60 now; towers reach 10% further for 2 nights', fx: { cash: -60, mod: [{ stat: 'range', v: 0.1, nights: 2, name: "Jordan's advice" }] }, result: 'She wins. You learn something about distances.' },
      { label: 'Bet against Jordan', note: '+$40, and she is cross: tower damage −5% tonight', fx: { cash: 40, mod: [{ stat: 'dmg', v: -0.05, nights: 1, name: 'Jordan is cross' }] }, result: 'She loses on purpose, to make a point.' },
      { label: 'Decline, and admire her chin', note: 'Charm +30', fx: { charm: 30 }, result: 'She balances something invisible on it, and is pleased.' },
    ],
  },
  parole: {
    who: 'wolfsheim', title: 'A business connection',
    text: 'He understands you are looking for a business connection. He looks at your throat as he says it, but only from habit. The money is in a lunch-pail. The lunch-pail is warm.',
    choices: [
      { label: 'Take the lunch-pail', note: '+$220, and $260 added to your debt', fx: { cash: 220, debt: 260 }, result: 'He shakes your hand and counts your fingers for you.' },
      { label: 'Take the introduction', note: 'Wolfsheim Connections rises 15%', fx: { stock: { WLF: 0.15 } }, result: 'You meet nine men in black stockings. They have firm handshakes and very good noses.' },
      { label: 'You have the wrong man', note: 'Nothing happens, which is a relief', fx: {}, result: 'He is embarrassed. He eats with ferocious delicacy and goes.' },
    ],
  },
  dress: {
    who: 'butler', title: 'A torn gown',
    text: 'A lady tore her gown on a chair last week. Mr. Gatsby has asked her name and address, and proposes to send a new one from Croirier’s: gas blue with lavender beads, two hundred and sixty-five dollars. It transpires the lady has been dead since 1840 and would adore it.',
    choices: [
      { label: 'Send the gown', note: '−$90; bounties pay 25% more for 2 nights', fx: { cash: -90, mod: [{ stat: 'bounty', v: 0.25, nights: 2, name: 'The gas-blue gown' }] }, result: 'There is something funny about a fellow who’ll do a thing like that. Word gets round. The better class of monster begins to call.' },
      { label: 'Send a kind note', note: 'Charm +20', fx: { charm: 20 }, result: 'It is a very kind note.' },
    ],
  },
  ashwind: {
    who: 'wilson', title: 'Wind off the valley',
    text: 'George Wilson telephones to say that the wind is up and the ash is coming your way, and some of it is walking. He wonders if you would like it delivered or whether you would rather it just arrived.',
    choices: [
      { label: 'Have it delivered', note: '+35 ash; six ash-grey men come with it tonight', fx: { goods: { ash: 35 }, spawn: 'ashman 6 1.4 @8' }, result: 'It comes in scuttles, mostly.' },
      { label: 'Shut the windows', note: '−$30; the Dream recovers 1', fx: { cash: -30, dream: 1 }, result: 'There are a great many windows. The house seems grateful.' },
      { label: 'Buy the valley’s stock first', note: 'Valley Ash & Dust rises 14%; four ash-grey men come tonight to thank you', fx: { stock: { ASH: 0.14 }, spawn: 'ashman 4 1.6 @10' }, result: 'Nothing recommends an investment like its being about to bury you.' },
    ],
  },
  shirts: {
    who: 'gatsby', title: 'A man in England',
    text: 'I have got a man in England who buys me clothes. He sends over a selection at the beginning of each season. This season he has sent four hundred, and an apology, and a stake.',
    choices: [
      { label: 'Unpack them all', note: 'Charm to full', fx: { charm: 100 }, result: 'They fall in a soft rich heap. You feel a great deal better about everything.' },
      { label: 'Sell them on Fifth Avenue', note: '+$80', fx: { cash: 80 }, result: 'Coral sells out by noon.' },
    ],
  },
  telephone: {
    who: 'butler', title: 'Chicago is calling',
    text: 'Chicago is on the wire, sir. Chicago wishes to know whether you would take a hundred quarts at a discount, on the understanding that Chicago was never on the wire.',
    choices: [
      { label: 'Take the quarts', note: '−$70, +25 moonshine', fx: { cash: -70, goods: { shine: 25 } }, result: 'They arrive in a piano.' },
      { label: 'Sell Chicago some of yours', note: '−15 moonshine, +$110', fx: { cash: 110, goods: { shine: -15 } }, result: 'They leave in the same piano.' },
      { label: 'Never on the wire', note: 'Heat falls by 10', fx: { heat: -10 }, result: 'The operator is also never on the wire.' },
    ],
  },
  myrtle: {
    who: 'myrtle', title: 'A dog of indeterminate breed',
    text: 'Mrs. Wilson has bought a dog from a man who resembled John D. Rockefeller. It is an Airedale as far as the feet. It has begun to glow. She would like you to have it.',
    choices: [
      { label: 'Keep the dog', note: 'The Dream recovers 3', fx: { dream: 3 }, result: 'It sleeps at the end of the dock and growls at East Egg.' },
      { label: 'Loan it to the foundry', note: '+4 silver, +12 ash', fx: { goods: { silver: 4, ash: 12 } }, result: 'It digs. Nobody likes to ask where.' },
    ],
  },
  heat: {
    who: 'narrator', title: 'Certainly the warmest day of the summer',
    text: 'The straw seats of the car hovered on the edge of combustion. Ice has doubled in price since breakfast. So has everything one might put ice into.',
    choices: [
      { label: 'Raise your prices', note: 'Goods sell for 25% more tonight', fx: { mod: [{ stat: 'sell', v: 0.25, nights: 1, name: 'Heat wave' }] }, result: 'Nobody complains. Nobody has the energy.' },
      { label: 'Give the ice away', note: '−$40; the Dream recovers 2, charm +25', fx: { cash: -40, dream: 2, charm: 25 }, result: 'A stranger weeps into a bucket and calls you the best man in New York.' },
    ],
  },
  auction: {
    who: 'nick', title: 'An estate sale in East Egg',
    text: 'The heirs of a family that died out in 1770, and then again last Tuesday, are selling the plate. The auctioneer has asked that nobody hold it up to the light, or to the heirs.',
    choices: [
      { label: 'Buy the good silver', note: '−$120, +11 silver', fx: { cash: -120, goods: { silver: 11 } }, result: 'It is monogrammed. The monogram is a warning.' },
      { label: 'Buy one spoon', note: '−$25, +2 silver', fx: { cash: -25, goods: { silver: 2 } }, result: 'It is a very good spoon.' },
      { label: 'Bid against the heirs', note: 'East Egg Trust falls 9%', fx: { stock: { EGG: -0.09 } }, result: 'There is nothing Old Money fears like being seen to pay.' },
    ],
  },
  astronomer: {
    who: 'owleyes', title: 'The wrong moon',
    text: 'The man in the library has been through the almanacs and believes that tonight’s moon has been put up in error. He says it can be exchanged, if somebody holds the ladder.',
    choices: [
      { label: 'Hold the ladder', note: 'The moon advances one phase', fx: { moon: 1 }, result: 'There is a scraping sound, and then a rather better moon.' },
      { label: 'Give him a drink', note: 'Dishes and dredges run 25% faster tonight', fx: { mod: [{ stat: 'gather', v: 0.25, nights: 1, name: 'A borrowed almanac' }] }, result: 'He shows you how to tilt the dishes. He is horizontal at the time.' },
    ],
  },
  guestlist: {
    who: 'nick', title: 'Names on a time-table',
    text: 'I have been writing down, in the empty spaces of an old time-table, the names of those who came to Gatsby’s house that summer. I notice that several of them came after their funerals.',
    choices: [
      { label: 'Invite them again', note: 'Twelve extra guests tonight; bounties pay 40% more', fx: { spawn: 'crasher 8 1 @10; flapper 4 1 @26', mod: [{ stat: 'bounty', v: 0.4, nights: 1, name: 'The time-table' }] }, result: 'They accept by return of post. The postmarks are illegible.' },
      { label: 'Cross them out', note: 'Monsters have 8% less health tonight', fx: { mod: [{ stat: 'ehp', v: -0.08, nights: 1, name: 'Crossed out' }] }, result: 'It seems to help.' },
    ],
  },
  daisyletter: {
    who: 'daisy', title: 'A letter, in the bath',
    text: 'It came to pieces like snow, but he had read it first. She has counted the coffins in the Buchanans’ cellar, and drawn a little map, and wants to know if he still has the uniform.',
    when: s => s.night >= 3,
    choices: [
      { label: 'Study the map', note: 'Towers fire 12% faster for 2 nights', fx: { mod: [{ stat: 'rate', v: 0.12, nights: 2, name: "Daisy's map" }] }, result: 'Her handwriting is full of money. Her map is full of exits.' },
      { label: 'Look for the uniform', note: 'The Dream recovers 3', fx: { dream: 3 }, result: 'It still fits. He stands in front of the glass for some time.' },
    ],
  },
  raid: {
    who: 'butler', title: 'Gentlemen at the tradesmen’s entrance',
    text: 'Four gentlemen in identical hats are at the tradesmen’s entrance, sir. They say they are here about the plumbing. One of them has brought an axe for the plumbing.',
    when: s => s.heat >= 35,
    choices: [
      { label: 'Pay for the plumbing', note: '−$100, heat falls by 30', fx: { cash: -100, heat: -30 }, result: 'They pronounce the plumbing sound.' },
      { label: 'Show them the still', note: '−20 moonshine, heat falls by 45', fx: { goods: { shine: -20 }, heat: -45 }, result: 'They test it thoroughly. They are asleep in the hydrangeas by four.' },
      { label: 'Release Klipspringer', note: 'Heat rises by 10, charm +20', fx: { heat: 10, charm: 20 }, result: 'He plays them "The Love Nest" eleven times. They leave by the window.' },
    ],
  },
  ferry: {
    who: 'gatsby', title: 'The motor-boats',
    text: 'I have two motor-boats that slit the waters of the Sound, drawing aquaplanes over cataracts of foam. It has occurred to me that they might also draw a net.',
    choices: [
      { label: 'Rig the net', note: '−$50; monsters move 8% slower for 2 nights', fx: { cash: -50, mod: [{ stat: 'espd', v: -0.08, nights: 2, name: 'The net in the Sound' }] }, result: 'By morning it holds eleven top hats and a cello.' },
      { label: 'Run a cargo instead', note: '+$90, heat rises by 12', fx: { cash: 90, heat: 12 }, result: 'Nobody saw anything. Several people waved.' },
    ],
  },
  tostoff: {
    who: 'klipspringer', title: 'The saxophone problem',
    text: 'Klipspringer reports that the orchestra has discovered a chord. It has sent two of them to bed and opened a small door in the conservatory. They would like to know whether to go on.',
    choices: [
      { label: 'Go on', note: 'Towers fire 20% faster tonight; six bats come through the door', fx: { mod: [{ stat: 'rate', v: 0.2, nights: 1, name: 'The chord' }], spawn: 'bat 6 1.2 @14' }, result: 'The party has begun.' },
      { label: 'Transpose it', note: 'Charm +45', fx: { charm: 45 }, result: 'In E-flat it only makes people cry.' },
    ],
  },
  finnish: {
    who: 'nick', title: 'My Finn',
    text: 'My housekeeper mutters Finnish wisdom to herself over the electric stove. This morning she stopped, looked at the ticker, and said a number. I had the number translated. It was a price.',
    choices: [
      { label: 'Buy what she says', note: 'All three stocks rise 6%', fx: { stock: { EGG: 0.06, ASH: 0.06, WLF: 0.06 } }, result: 'She does not look round from the stove.' },
      { label: 'Ask her for bacon and eggs', note: '+$50, the Dream recovers 1', fx: { cash: 50, dream: 1 }, result: 'There was money under the eggs. She has been worried about you.' },
    ],
  },
};
