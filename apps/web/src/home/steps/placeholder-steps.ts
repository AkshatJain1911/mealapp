/**
 * PLACEHOLDER COOKING STEPS — TO BE CHECKED BY SOMEONE WHO COOKS.
 *
 * All 44 plan dishes that design/home-reference.html has no steps for, in one file so they can be
 * reviewed together. Written for this prototype; not taken from a tested recipe. The 16 dishes the
 * design does write out are in reference-steps.ts.
 *
 * How they are written:
 *  - Plain steps, one action each, shown one at a time in cooking mode.
 *  - Amounts are left out of steps on purpose (the grocery list scales quantities to the household;
 *    a fixed "2 cups" in a step would be wrong for most homes). Times, whistles and heat are given.
 *  - Rajma, kala chana and lobia are soaked first, then pressure cooked until completely soft.
 *    Undercooked rajma is unsafe, so its step says to check that the beans crush easily.
 *  - The base (rice, phulka, makki di roti) is added as its own last step at lunch, so it isn't here.
 *
 * Reviewer: check each dish for order, missing steps, heat and timings. Mark anything wrong inline.
 */
export const PLACEHOLDER_STEPS: Readonly<Record<string, readonly string[]>> = {
  // ─── Breakfast (8) ───
  'gobhi-paratha': [
    'Grate the cauliflower, sprinkle salt over it, wait 10 minutes, then squeeze out the water.',
    'Mix the cauliflower with green chilli, ginger, dhaniya, ajwain and a pinch of garam masala.',
    'Fill a ball of dough, seal it, and roll it out gently.',
    'Cook on a hot tawa with a little ghee until both sides are golden. Serve with dahi.',
  ],
  'moong-dal-chilla': [
    'Soak the moong dal for 3 to 4 hours, then drain it.',
    'Grind it with ginger, green chilli and a little water into a smooth, thick batter. Add salt.',
    'Spread a ladle of batter thinly on a hot, oiled tawa.',
    'Flip it when the edges lift, and cook until both sides are golden. Serve with hari chutney.',
  ],
  'poori-sabzi': [
    'Boil the potatoes, peel them and break them into rough pieces.',
    'Fry jeera and green chilli, add chopped tomato, haldi and red chilli, and cook until soft.',
    'Add the potatoes, salt and a cup of water. Simmer for 8 minutes, mashing a few pieces to thicken it.',
    'Knead a stiff dough of atta, salt and water. Roll small, even rounds.',
    'Fry the pooris one at a time in hot oil, pressing gently until they puff. Drain and serve hot.',
  ],
  'methi-paratha': [
    'Wash the methi leaves well and chop them fine.',
    'Knead them into the atta with green chilli, ginger, haldi, salt and water.',
    'Roll out each ball into a round.',
    'Cook on a hot tawa with a little ghee until both sides are golden. Serve with dahi.',
  ],
  'bread-upma': [
    'Cut the bread into small cubes.',
    'Fry rai, curry leaves, onion and green chilli until the onion turns soft.',
    'Add chopped tomato, haldi and salt, and cook for 2 minutes.',
    'Toss in the bread and a splash of water. Stir for 2 minutes, then add lemon and dhaniya.',
  ],
  'uttapam': [
    'Stir salt into the dosa batter. It should be thicker than for dosa.',
    'Pour a ladle on a hot, oiled tawa and spread it into a thick round.',
    'Press chopped onion, tomato, chilli and dhaniya on top.',
    'Cook covered until the base is golden, then flip and cook the top for a minute. Serve with chutney.',
  ],
  'dal-paratha': [
    'Soak the chana dal for 2 hours, then boil it until soft but not mushy. Drain it well.',
    'Mash it with green chilli, jeera, dhaniya and salt.',
    'Fill a ball of dough, seal it, and roll it out gently.',
    'Cook on a hot tawa with a little ghee until both sides are golden. Serve with dahi.',
  ],
  'sprouts-poha': [
    'Steam the moong sprouts for 5 minutes. Rinse the poha, drain it, and leave it to soften.',
    'Fry rai, curry leaves, peanuts, onion and green chilli until the onion turns soft.',
    'Add haldi, salt, the sprouts and the poha. Cover for 3 minutes.',
    'Squeeze lemon over it and add dhaniya.',
  ],

  // ─── Dals and legumes (9) ───
  'dal-tadka': [
    'Wash the toor dal. Pressure cook it with haldi, salt and three times its volume of water for 4 whistles.',
    'Let the pressure drop by itself, then whisk the dal smooth.',
    'Heat ghee. Add jeera, hing, garlic, onion and green chilli, and fry until golden.',
    'Add chopped tomato and red chilli powder, and cook until soft.',
    'Pour the dal in, simmer for 5 minutes, and add dhaniya.',
  ],
  'masoor-dal': [
    'Wash the masoor dal. Pressure cook it with haldi, salt and three times its volume of water for 3 whistles.',
    'Heat oil. Add jeera, garlic and onion, and fry until golden.',
    'Add tomato and red chilli powder, and cook until soft.',
    'Pour the dal in, simmer for 5 minutes, and add dhaniya.',
  ],
  'kadhi-pakora': [
    'Whisk dahi, besan, haldi, salt and water until there are no lumps.',
    'Heat oil. Add methi seeds, jeera, hing and curry leaves, then pour in the curd mix.',
    'Bring it to a boil while stirring, then simmer on low for 20 minutes, stirring now and then.',
    'Make a thick batter of besan, onion, chilli and salt. Fry spoonfuls in hot oil until golden.',
    'Add the pakoras to the kadhi 5 minutes before serving.',
  ],
  'rajma': [
    'The night before: wash the rajma and soak it in plenty of water for at least 8 hours.',
    'Drain, add fresh water, salt and a bay leaf, and pressure cook for 6 to 8 whistles, until completely soft.',
    'Let the pressure drop by itself. Check that a bean crushes easily between your fingers. If any are firm, cook for 3 more whistles.',
    'Fry jeera, onion, ginger and garlic until golden. Add tomato and the masalas, and cook until the oil separates.',
    'Add the rajma with its water. Simmer for 15 minutes, mashing a few beans to thicken it.',
  ],
  'moong-dal': [
    'Wash the yellow moong dal. Pressure cook it with haldi, salt and three times its volume of water for 2 whistles.',
    'Heat ghee. Add jeera, hing and green chilli.',
    'Pour the dal in, simmer for 3 minutes, and add dhaniya.',
  ],
  'lauki-chana-dal': [
    'Soak the chana dal for 1 hour. Peel the lauki and cut it into cubes.',
    'Pressure cook the dal and lauki with haldi, salt and water for 4 whistles.',
    'Heat ghee. Add jeera, hing, ginger, tomato and red chilli powder, and cook until soft.',
    'Pour the dal in and simmer for 5 minutes.',
  ],
  'urad-dal': [
    'Wash the urad dal and soak it for 30 minutes.',
    'Pressure cook it with haldi, salt and water for 3 whistles.',
    'Heat ghee. Add jeera, hing, ginger, garlic, onion and green chilli, and fry until golden.',
    'Add tomato and red chilli powder, cook until soft, then add the dal and simmer for 5 minutes.',
  ],
  'kala-chana': [
    'The night before: wash the kala chana and soak it in plenty of water for at least 8 hours.',
    'Drain, add fresh water and salt, and pressure cook for 6 to 7 whistles, until completely soft.',
    'Let the pressure drop by itself. Check that a chana crushes easily. If not, cook for 2 more whistles.',
    'Fry jeera, onion, ginger and garlic until golden. Add tomato and the masalas, and cook until the oil separates.',
    'Add the chana with some of its water, and simmer for 10 minutes.',
  ],
  'lobia': [
    'Wash the lobia and soak it for at least 6 hours, or overnight.',
    'Drain, add fresh water and salt, and pressure cook for 4 to 5 whistles, until completely soft.',
    'Fry jeera, onion, ginger and garlic until golden. Add tomato and the masalas, and cook until the oil separates.',
    'Add the lobia with some of its water, and simmer for 10 minutes.',
  ],

  // ─── Dry sabzis (6) ───
  'methi-aloo': [
    'Wash the methi leaves well and chop them. Cut the potatoes into small cubes.',
    'Fry jeera and garlic, then add the potatoes, haldi and salt. Cover for 8 minutes.',
    'Add the methi and red chilli powder. Cook uncovered until the leaves wilt and the potatoes are soft.',
  ],
  'patta-gobhi': [
    'Shred the cabbage finely.',
    'Fry jeera and green chilli, then add the cabbage, peas, haldi and salt.',
    'Cook uncovered on medium heat, stirring, for about 10 minutes, until soft but not brown.',
  ],
  'gajar-matar': [
    'Cut the carrots into small cubes.',
    'Fry jeera and ginger, then add the carrots, peas, haldi, dhaniya powder and salt.',
    'Cover and cook on low for 10 minutes, until the carrots are soft.',
  ],
  'beans-aloo': [
    'Cut the beans into short pieces and the potatoes into small cubes.',
    'Fry jeera and green chilli, then add the potatoes, haldi and salt. Cover for 5 minutes.',
    'Add the beans, dhaniya powder and red chilli. Cover and cook until both are soft.',
  ],
  'aloo-shimla-mirch': [
    'Cut the potatoes into small cubes and the capsicum into squares.',
    'Fry jeera, then add the potatoes, haldi and salt. Cover for 8 minutes.',
    'Add the capsicum, red chilli and dhaniya powder. Cook uncovered for 5 minutes, until the capsicum is just soft.',
  ],
  'mooli-sabzi': [
    'Peel and grate the mooli. Chop its leaves too, if they came with it.',
    'Fry jeera and green chilli, then add the mooli, leaves, haldi and salt.',
    'Cook uncovered, stirring, until the water dries up, about 10 minutes.',
  ],
  // soya-chunks-curry and sarson-ka-saag are gravies; see below.

  // ─── Gravy sabzis (6) ───
  'soya-chunks-curry': [
    'Boil the soya chunks in salted water for 5 minutes. Drain, cool, and squeeze out the water.',
    'Fry jeera, onion, ginger and garlic until golden.',
    'Add tomato and the masalas, and cook until the oil separates.',
    'Add the soya chunks and a cup of water. Simmer for 10 minutes.',
  ],
  'sarson-ka-saag': [
    'Wash the sarson, palak and bathua well, and chop them roughly.',
    'Pressure cook the greens with salt, ginger, green chilli and a little water for 3 whistles.',
    'Mash or blend coarsely, stirring in a little makki atta to bind it.',
    'Heat ghee. Fry garlic and onion until golden, add the saag, and simmer on low for 15 minutes.',
  ],
  'aloo-matar': [
    'Cut the potatoes into cubes.',
    'Fry jeera, onion and ginger until golden. Add tomato and the masalas, and cook until soft.',
    'Add the potatoes, peas, salt and water. Pressure cook for 2 whistles, or simmer covered until soft.',
  ],
  'dum-aloo': [
    'Boil the baby potatoes until just soft, peel them, and prick them with a fork.',
    'Fry them in a little oil until the skins turn golden.',
    'Cook onion, tomato, ginger and the masalas into a thick gravy. Stir in whisked dahi on low heat.',
    'Add the potatoes and a little water. Cover and cook on low for 10 minutes.',
  ],
  'mixed-veg-curry': [
    'Cut the carrots, beans, potato and cauliflower into small pieces.',
    'Fry jeera, onion and ginger until golden. Add tomato and the masalas, and cook until soft.',
    'Add the vegetables, peas, salt and water. Cover and simmer until everything is soft, about 15 minutes.',
  ],
  'palak-paneer': [
    'Blanch the palak in boiling water for 2 minutes, cool it in cold water, and blend it smooth.',
    'Fry jeera, onion, ginger, garlic and green chilli until golden. Add tomato and cook until soft.',
    'Add the palak, salt and a little water, and simmer for 5 minutes.',
    'Add the paneer cubes and garam masala, and simmer for 3 more minutes.',
  ],
  // matar-paneer is in reference-steps.ts.

  // ─── Dinners (4) ───
  'masala-dosa': [
    'Boil the potatoes and mash them roughly. Fry rai, curry leaves, onion, chilli and haldi, then add the potatoes and salt.',
    'Spread a ladle of dosa batter thinly on a hot tawa in a circle.',
    'Drizzle oil round the edge and cook until the underside is golden and crisp.',
    'Put the potato filling in the middle, fold it over, and serve with chutney.',
  ],
  'veg-sandwich': [
    'Boil and mash the potatoes with salt and pepper. Slice the cucumber, tomato and onion thinly.',
    'Spread butter and hari chutney on the bread.',
    'Layer the potato and vegetables, and close the sandwich.',
    'Grill or toast on a tawa with butter until both sides are golden.',
  ],
  'palak-khichdi': [
    'Wash the rice and moong dal together. Chop the palak.',
    'Heat ghee in the cooker. Add jeera, hing, ginger, garlic and haldi, then the palak.',
    'Add the rice, dal, salt and four times their volume of water. Cook for 3 whistles.',
    'Let the pressure drop by itself. Serve with dahi.',
  ],
  'soya-pulao': [
    'Soak the rice for 20 minutes. Boil the soya chunks for 5 minutes, then squeeze them dry.',
    'Fry jeera, whole spices and onion in ghee until golden. Add carrots, peas and the soya.',
    'Add the rice, salt, garam masala and water. Cook covered on low until the rice is fluffy.',
    'Serve with raita.',
  ],

  // ─── Snacks (11) ───
  'chai-makhana': [
    'Roast the makhana in a dry pan on low heat until crisp, about 5 minutes. Add a pinch of salt.',
    'Boil water with tea leaves, add milk and sugar, and simmer for 2 minutes. Strain and serve.',
  ],
  'peanut-chaat': [
    'Boil the peanuts in salted water for 15 minutes, or use roasted ones.',
    'Toss them with chopped onion, tomato, green chilli, chaat masala, lemon and dhaniya.',
  ],
  'poha-chivda': [
    'Roast thin poha in a dry pan on low heat until crisp. Set it aside.',
    'Fry peanuts, curry leaves, green chilli and haldi in a little oil.',
    'Add the poha, salt and a pinch of sugar, and toss well. Let it cool before storing.',
  ],
  'guava-orange': [
    'Wash and cut the guava. Peel and separate the orange.',
    'Sprinkle a pinch of salt or chaat masala, if you like.',
  ],
  'bhuna-chana': [
    'Serve the roasted chana as it is, or toss with a little lemon, chopped onion and chaat masala.',
  ],
  'sprouts-chaat': [
    'Steam or boil the moong sprouts for 5 minutes, then let them cool.',
    'Toss them with chopped onion, tomato, cucumber, green chilli, chaat masala, lemon and dhaniya.',
  ],
  'masala-corn': [
    'Boil the corn kernels for 4 minutes and drain them.',
    'Toss with butter, salt, red chilli powder and lemon.',
  ],
  'khakhra-chai': [
    'Boil water with tea leaves, add milk and sugar, and simmer for 2 minutes. Strain it.',
    'Serve with khakhra.',
  ],
  'til-gajak': [
    'Boil water with tea leaves, add milk and sugar, and simmer for 2 minutes. Strain it.',
    'Serve with til gajak.',
  ],
  'kala-chana-chaat': [
    'The night before: soak the kala chana in plenty of water for at least 8 hours.',
    'Drain, add fresh water and salt, and pressure cook for 6 to 7 whistles, until completely soft. Drain and cool.',
    'Toss with chopped onion, tomato, green chilli, chaat masala, lemon and dhaniya.',
  ],
  'shakarkandi-chaat': [
    'Boil or roast the sweet potatoes until a knife goes in easily. Peel and cube them.',
    'Toss with lemon, chaat masala, red chilli and a pinch of salt.',
  ],
};
