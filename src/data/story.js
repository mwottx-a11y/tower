// Nick's account of the summer. Played straight.
const n = text => ({ who: 'nick', text }), g = text => ({ who: 'gatsby', text }), w = (who, text) => ({ who, text });

export const PROLOGUE = [
  n('In my younger and more vulnerable years my father gave me some advice that I have been turning over in my mind ever since. “Whenever you feel like inviting anyone in,” he told me, “just remember that some of the people in this world have to be asked.”'),
  n('He meant vampires. We are a plain-spoken family, but he had been brought up not to say the word at table.'),
  n('In the spring of 1922 I came East to learn the bond business, and rented a small house at West Egg. Across the bay the white palaces of East Egg glittered along the water. That was where the Old Money lived. It had lived there since 1689, and it was the same money, and the same people.'),
  n('Moonlight is the only thing that kills them. So Congress, which they own, had forbidden anyone to bottle it.'),
  n('My neighbour bottled it. He had a mansion, a marble swimming pool, and an arrangement with the moon. Every Saturday he lit the place up like the World’s Fair and gave a party, and people were not invited; they came. He was not being generous. He was using bait.'),
  n('His name was Gatsby.'),
];

export const CHAPTER_STORY = {
  westegg: {
    intro: [
      n('I first saw him on the lawn, alone, with his arms stretched toward the dark water. I could have sworn he was trembling. I looked seaward and could make out nothing except a single green light, minute and far away.'),
      n('Then something at the edge of the water stood up, straightened its tie, and began to walk toward the house.'),
      g('Ah. You’ll be the new neighbour. Would you mind holding this, old sport? It’s a bottle of champagne. Point the cork away from the orchestra.'),
      n('He smiled. It was one of those rare smiles with a quality of eternal reassurance in it. It believed in you just as far as you would like to believe in yourself, and suggested that you duck.'),
    ],
    nights: {
      2: [n('In the morning a corps of caterers came down with several hundred feet of canvas, and swept up. I found a cuff in the hydrangeas. There was a wrist in it.'), g('You’ll want a still, old sport. Moonlight is all very well, but you can’t pour it into anybody.')],
      3: [w('butler', 'An orchestra has arrived, sir. No thin five-piece affair. They ask where they should stand so as not to be eaten.'), n('The dead, I learned, cannot hear a saxophone without dancing to it. I asked Gatsby why. He said that nobody had ever told them they could stop.')],
      4: [n('There was a full moon coming, and the dishes on the roof were turned to it like sunflowers. Gatsby stood in his bedroom before two hulking cabinets, taking out shirts.'), g('I’m going to need all of these.')],
      5: [w('jordan', 'I’m Jordan Baker. I’ve been on your roof since Tuesday. You have bats, and I have a seven-iron, and I’d rather not say which of us is cheating.')],
      6: [w('klipspringer', 'I hope you don’t mind. I came to that party in May and I seem to have stayed. I’ve been in the walls, mostly. There’s a piano in there.'), g('Ewing. I did wonder about the piano.'), n('He had passed on some weeks before, in the music room, during an encore. Nobody had liked to interrupt.')],
    },
    outro: [
      n('It was over by four in the morning. A few guests were still being helped to their cars, and one of the cars was being helped to its wheel.'),
      g('They’ll come through the valley next. Everything that burns in this country has to fall somewhere, old sport, and it doesn’t always lie down.'),
      n('He was looking at the water again. On the far shore, the green light went out, and came back, and went out, and came back. It took me the length of a cigarette to understand that it was signalling.'),
    ],
  },
  ashes: {
    intro: [
      n('About half way between West Egg and New York the motor road joins the railroad and runs beside it for a quarter of a mile, so as to shrink away from a certain desolate area of land. This is a valley of ashes, where ashes grow like wheat into ridges and hills, and, after sunset, into men.'),
      w('wilson', 'I been here eleven years. They mostly just shovel. Lately they shovel toward the garage.'),
      n('George Wilson had a forge out the back, and the idea, which had come to him slowly and stayed, that silver was only ash which somebody had been patient with.'),
      w('eckleburg', '. . .'),
      n('Above us, from an enormous pair of yellow spectacles, the eyes of Doctor T. J. Eckleburg brooded on over the solemn dumping ground. I had the impression that they had just looked away.'),
    ],
    nights: {
      2: [g('Pack the mortars with ash. It’s only fair. They’ll be so pleased to see the lights.'), n('He had sent for the good fireworks: the ones that spell things.')],
      4: [n('Something had been standing in the road for some time before any of us could see it. It was dripping.'), w('wilson', 'God sees everything.'), n('“That’s an advertisement,” I told him. But we climbed up and lit the bulbs behind the spectacles, and after that we could see them too.')],
      6: [w('myrtle', 'All I kept thinking about, over and over, was you can’t live forever; you can’t live forever. And then I married into this neighbourhood and it turns out some of them have.')],
      7: [n('Toward evening the wind dropped, and the ash did not. It hung over the road in a shape. The shape had a hat.'), g('Ah. That’ll be mine, I’m afraid. It’s been following me about since North Dakota.')],
    },
    outro: [
      n('It came down all at once, softly, over the garage and the road and the four of us, and it was only dust. Wilson got a broom.'),
      w('wilson', 'There’s silver in that.'),
      g('We’ll need it. I have to have lunch with a man in town, old sport, and I’m told there’ll be a moon.'),
    ],
  },
  speakeasy: {
    intro: [
      n('Roaring noon. In a well-fanned Forty-second Street cellar I met Gatsby for lunch. With him was a small grey man in a beautiful suit, who had already finished his hash and was looking with interest at mine.'),
      w('wolfsheim', 'I understand you’re looking for a business connection. I see you’re looking at my cuff buttons. Finest specimens of human molars. I didn’t have to look far.'),
      n('He was the man who fixed the World Series back in 1919. It had never occurred to me that one man could do such a thing. It turned out he had done it by biting them.'),
      g('He’s been very good to me. He’s a smart man. I’d be obliged if you didn’t mention what day of the month it is.'),
    ],
    nights: {
      2: [w('butler', 'There are some gentlemen from the Bureau of Prohibition, sir. They are alive. I thought you would wish to be warned.')],
      3: [g('Come and see the car. Everybody’s seen it. That’s rather the point of it, from here on.'), n('It was a rich cream colour, bright with nickel, and there was a dent in the front of it in the exact shape of a duke.')],
      4: [w('jordan', 'There’s a chaperone with this lot. I had one like her. You could hit the girls all day and never leave a mark while she was looking.')],
      7: [w('wolfsheim', 'Let us learn to show our friendship for a man when he is alive, and not after he is dead. After is extra. I’m sorry about this, it’s the moon. Also you owe a certain amount of money to a certain number of people, and they are all me.'), n('He took off his jacket and folded it, and then took off a good deal else that I had supposed was him.')],
    },
    outro: [
      n('In the morning he was a small grey man again, sitting on the kerb in a tablecloth. Gatsby had brought him coffee.'),
      w('wolfsheim', 'No hard feelings. You’re a man of fine breeding. I said that to myself while I was chewing on your chauffeur.'),
      g('Meyer. The Buchanans. Where do they keep the boxes?'),
      w('wolfsheim', 'Boxes? For boxes you don’t want me. For boxes you want Biloxi.'),
    ],
  },
  plaza: {
    intro: [
      n('It was the hottest day of the summer, and we had all gone into town and engaged the parlour of a suite in the Plaza Hotel, for reasons nobody could afterward defend. Below us, in the ballroom, there was a wedding.'),
      w('daisy', 'What’ll we do with ourselves this afternoon? And the day after that, and the next thirty years?'),
      w('tom', 'Open another window. I’d like the air. I haven’t had any since 1734.'),
      n('He was a sturdy straw-haired man with a hard mouth and a supercilious manner, and there was a mirror behind him in which there was only the chair.'),
      w('jordan', 'There was a man at Daisy’s wedding called Biloxi. “Blocks” Biloxi, and he made boxes. He fainted. We carried him into a house near by.'), n('“And when did he leave?” I asked. Jordan thought about it. “I don’t believe,” she said, “that anybody checked.”'),
    ],
    nights: {
      2: [g('It’s too hot for the guns, old sport. Send the staff something cold. A man will shoot a good deal straighter for a gin rickey.')],
      4: [w('tom', 'I’ve heard of making a garage out of a stable, but I’m the first man who ever made a mausoleum out of a hotel. Do sit down. My people are coming up in the lift.')],
      5: [w('daisy', 'You always look so cool.'), n('She had told him that she loved him, and Tom Buchanan saw. She had also, while everybody was looking at that, put a silver spoon down the back of the lift.')],
      7: [n('The portentous chords of the Wedding March came up from the ballroom, very slowly, on what sounded like hammers.'), w('biloxi', 'Beg pardon. Which of you was it wanted the boxes?')],
    },
    outro: [
      n('They had to take him out in one of his own. That’s a fact, and it fitted him very well.'),
      w('tom', 'I suppose you think you can just come over here with your moonshine and your pink suit. We are different from you. It was in the blood when you got here, and we drank it.'),
      n('He took Daisy’s arm and they went, down in the lift, which stopped between floors for some time, and smoked.'),
      n('I remembered then that it was my birthday. I was thirty. Before me stretched the portentous, menacing road of a new decade, and at the end of it, across the water, a dock.'),
    ],
  },
  eastegg: {
    intro: [
      n('We crossed the bay at dusk with the last of the moonshine under a tarpaulin. The green light burned at the end of the Buchanans’ dock, and underneath it, in a white dress, with a coil of rope over her shoulder and a crossbow, was Daisy.'),
      w('daisy', 'You’re five years late. I’m p-paralysed with happiness. Mind the third plank, I’ve sawn through it.'),
      n('She had been there since Louisville. She had married the oldest thing on Long Island and counted its coffins and laughed at its polo, and every night she had gone down to the water and lit the lamp. I had been told she was a beautiful little fool. She was the one who had told me.'),
      g('I thought you’d want to see the house.'),
      w('daisy', 'I’ve seen it every night, Jay. It’s how I knew where to aim them.'),
    ],
    nights: {
      3: [w('daisy', 'Those are the ones he brought over from Lake Forest. The ponies, I mean. The other things are cousins.')],
      5: [w('jordan', 'It takes two to make an accident. Let’s make several.')],
      7: [w('owleyes', 'I’ve been reading. It’s all in here. If the light goes out, they get the whole Eastern seaboard, and most of the good hotels.'), g('Then it won’t go out.')],
      8: [w('tom', 'Self-control. I suppose the latest thing is to sit back and let Mr. Nobody from Nowhere put a stake in you. Well, if that’s the idea, you can count me out.'), w('daisy', 'Oh, I have, Tom. Twice. You’re the last on the list.'), n('He came down the lawn in his riding clothes, with that enormous body leaning aggressively forward, and the grass went grey behind him.')],
    },
    outro: [
      w('tom', 'I . . . was here . . . first.'),
      n('And then there was only a pair of glistening boots, and the lawn, and a sound over East Egg like a great many windows being opened after a great many years.'),
    ],
  },
};

export const EPILOGUE = [
  n('They sold the white palaces that autumn. The curtains, when the light got in, came to pieces like cigarette paper. In one cellar they found eleven thousand unopened invitations.'),
  n('Gatsby stopped giving parties. There was no longer anybody he needed to attract. Some evenings the three of them sat out at the end of the dock with something cold, she and he and the dog, and watched West Egg for a change.'),
  w('daisy', 'What’ll we do with ourselves tomorrow? And the day after that?'),
  g('Why, anything at all, old sport. Anything at all.'),
  n('I have gone back to the bond business. But on certain nights, when the moon is up and the Sound is flat, I go down to the water’s edge and look for a small green light, and it is always there. They leave it on. He says it is a precaution.'),
  n('So we beat on, boats against the current. We have excellent boats.'),
];

export const TIPS = [
  'Moon dishes follow the moon. The full moon pays half again as much, and the wolves know it.',
  'Old Money compounds. Touch it with moonlight and the interest stops.',
  'The guest list is a stock tip. A night heavy with vampires is a night to be short East Egg.',
  'Speakeasies pay more than the Exchange, and draw heat. Heat draws agents, and agents carry padlocks.',
  'A tower without ammunition still fires, but its heart is not in it.',
  'Hidden guests can be seen by the Eyes of Eckleburg, by Gatsby himself, and by the green light.',
  'Gatsby makes nearby towers fire faster. He finds this embarrassing.',
  'Jazz holds a crowd still for your fireworks. Flappers are immune, and smug about it.',
  'The Yellow Car drives the road in reverse, from your end to theirs. Long straight roads suit it.',
  'Every sale lowers the price a little. Sell in the lulls, and let it recover.',
  'A bond bought on the first night has paid for itself by the last. A bond bought on the last is a keepsake.',
  'A wine cellar is also a relay. So is almost anything else with a tube in it.',
  'Press the button on the Citrus Press yourself. The butler has only the two thumbs.',
  'Set a tower to “Strongest” to deal with a chaperone before her charges.',
];
