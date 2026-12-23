/**
 * PLACEHOLDER COOKING STEPS — TO BE CHECKED BY SOMEONE WHO COOKS.
 *
 * Not one of these steps has been checked yet. Until they are, treat every line as a draft.
 *
 * Every dish a plan can hold that design/home-reference.html has no steps for, in one file so they
 * can be reviewed together: the 44 first plan dishes, then (Dec 2026) the 98 packages/data dishes
 * that still fell back to "the app has no steps for it yet". Written for this prototype from each
 * dish's ingredient list; not taken from a tested recipe. The 16 dishes the design does write out
 * are in reference-steps.ts. home.test.ts checks that every dataset dish has steps.
 *
 * How they are written:
 *  - Plain steps, one action each, shown one at a time in cooking mode.
 *  - Amounts are left out of steps on purpose (the grocery list scales quantities to the household;
 *    a fixed "2 cups" in a step would be wrong for most homes). Times, whistles and heat are given.
 *  - Soaked whole legumes (rajma, kabuli and kala chana, lobia, matki, whole moong, dried peas,
 *    the urad and rajma in dal makhani) are soaked first, then pressure cooked until completely
 *    soft. Undercooked rajma is unsafe, so those steps say to check that the beans crush easily.
 *  - The base (rice, phulka, puri, makki di roti) is added as its own last step at lunch, so it
 *    isn't here. A standalone's own bread (pav, kochuri, litti, appam, puttu) is part of the dish.
 *  - Khaman dhokla needs fruit salt or baking soda, which isn't in its ingredient list yet.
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
    'The night before: wash the whole moong and soak it in plenty of water for at least 8 hours.',
    'Drain it, cover it with a damp cloth, and leave it until short sprouts show, 8 to 12 hours.',
    'Steam or boil the sprouts for 5 minutes, then let them cool.',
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

  // ═══ Dataset dishes added Dec 2026 (98): every packages/data dish that had no steps. ═══
  // Same rules as above. Written from each dish's ingredient list, not a tested recipe: review these too.

  // ─── Dals and legumes (15) ───
  'chole': [
    'The night before: wash the kabuli chana and soak it in plenty of water for at least 8 hours.',
    'Drain, add fresh water and salt, and pressure cook for 6 to 7 whistles, until completely soft.',
    'Let the pressure drop by itself. Check that a chana crushes easily between your fingers. If any are firm, cook for 2 more whistles.',
    'Heat oil. Fry onion, ginger, garlic and green chilli until golden brown.',
    'Add tomato, haldi, red chilli powder and chole masala, and cook until the oil separates.',
    'Add the chana with its water. Simmer for 15 minutes, mashing a few chana to thicken the gravy.',
    'Add dhaniya.',
  ],
  'dal-makhani': [
    'The night before: wash the whole urad and rajma together and soak them in plenty of water for at least 8 hours.',
    'Drain, add fresh water and salt, and pressure cook for 8 to 10 whistles, until completely soft.',
    'Let the pressure drop by itself. Check that the rajma and urad crush easily between your fingers. If any are firm, cook for 3 more whistles.',
    'Melt the butter. Fry onion, ginger, garlic and green chilli until golden.',
    'Add tomato and red chilli powder, and cook until the oil separates.',
    'Add the dal with its water and mash some of it. Simmer on low for 30 minutes, stirring often so it does not catch.',
    'Stir in the cream, garam masala and crushed kasuri methi, and simmer for 5 more minutes.',
  ],
  'kadhi': [
    'Whisk dahi, besan, haldi, red chilli powder, salt and water until there are no lumps.',
    'Heat oil. Add rai, jeera, hing, curry leaves, ginger and green chilli.',
    'Pour in the curd mix and bring it to a boil, stirring all the time so it does not split.',
    'Simmer on low for 15 to 20 minutes, stirring now and then, until it thickens.',
  ],
  'sambar': [
    'Wash the toor dal. Pressure cook it with haldi and three times its volume of water for 4 whistles, then mash it.',
    'Soak the tamarind in warm water for 10 minutes and squeeze out the juice.',
    'Cut the carrot, brinjal, onion and tomato into chunks.',
    'Boil the vegetables in the tamarind water with sambar powder and salt until soft, about 10 minutes.',
    'Add the dal and a little water, and simmer for 5 minutes.',
    'Heat oil. Add rai, hing and curry leaves, and pour this over the sambar.',
    'Add dhaniya.',
  ],
  'rasam': [
    'Wash the toor dal. Pressure cook it with haldi and water for 3 whistles, then mash it thin.',
    'Soak the tamarind in warm water for 10 minutes and squeeze out the juice.',
    'Crush the black pepper, jeera and garlic coarsely.',
    'Boil the tamarind water with chopped tomato, the crushed spices and salt for 8 minutes.',
    'Add the dal and enough water to make it thin. Heat until it froths, then take it off the heat before it boils.',
    'Heat oil. Add rai, hing and curry leaves, and pour this over the rasam.',
    'Add dhaniya.',
  ],
  'cholar-dal': [
    'Wash the chana dal. Pressure cook it with haldi, salt and water for 5 to 6 whistles, until soft but holding its shape.',
    'Cut the coconut into small pieces and fry them in a little ghee until golden. Set them aside.',
    'Heat the oil and the rest of the ghee. Add jeera, ginger and green chilli.',
    'Add the dal, sugar and a little water, and simmer for 5 minutes.',
    'Add the fried coconut and garam masala.',
  ],
  'dalma': [
    'Wash the toor dal. Cut the potato, brinjal and lauki into chunks.',
    'Pressure cook the dal and vegetables with haldi, salt and water for 3 whistles.',
    'Heat ghee. Add jeera, ginger, green chilli and red chilli powder.',
    'Pour this over the dal and simmer for 3 minutes.',
    'Stir in grated coconut.',
  ],
  'kootu': [
    'Wash the moong dal. Peel the lauki, and cut it and the carrot into small cubes.',
    'Pressure cook the dal and vegetables with haldi, salt and water for 2 whistles.',
    'Grind the coconut, jeera and green chilli to a paste with a little water.',
    'Stir the paste into the dal and simmer for 5 minutes.',
    'Heat oil. Add rai and curry leaves, and pour this over the kootu.',
  ],
  'gujarati-dal': [
    'Wash the toor dal. Pressure cook it with haldi and three times its volume of water for 4 whistles, then whisk it smooth.',
    'Soak the tamarind in warm water for 10 minutes and squeeze out the juice.',
    'Add the tamarind water, tomato, peanuts, ginger, green chilli, sugar, salt and more water. Simmer for 10 minutes. It should be thin.',
    'Heat ghee. Add rai, jeera, hing and curry leaves, and pour this over the dal.',
  ],
  'amti': [
    'Wash the toor dal. Pressure cook it with haldi and three times its volume of water for 4 whistles, then whisk it.',
    'Soak the tamarind in warm water for 10 minutes and squeeze out the juice.',
    'Heat oil. Add rai, hing and curry leaves, then the onion, and fry until soft.',
    'Add red chilli powder and garam masala, then the dal, tamarind water, sugar, salt and grated coconut.',
    'Simmer for 8 minutes and add dhaniya.',
  ],
  'varan': [
    'Wash the toor dal. Pressure cook it with haldi and three times its volume of water for 4 whistles.',
    'Whisk it smooth with salt, the jaggery and a little hot water.',
    'Simmer for 5 minutes.',
    'Heat ghee. Add jeera and hing, and pour this over the varan.',
  ],
  'pithla': [
    'Whisk besan, haldi, salt and water into a thin, lump-free batter.',
    'Heat oil. Add rai, jeera, hing, curry leaves, garlic and green chilli.',
    'Add the onion and fry until soft.',
    'Pour in the batter, stirring all the time. Cook on low for 8 to 10 minutes, until it thickens and no longer tastes raw.',
    'Cover for 2 minutes, then add dhaniya.',
  ],
  'matki-usal': [
    'The night before: wash the matki and soak it in plenty of water for at least 8 hours.',
    'Drain, add fresh water and salt, and pressure cook for 2 to 3 whistles, until completely soft.',
    'Let the pressure drop by itself. Check that a bean crushes easily between your fingers. If any are firm, cook for 1 more whistle.',
    'Heat oil. Add rai and curry leaves, then onion, ginger and garlic, and fry until golden.',
    'Add tomato, haldi, red chilli powder, garam masala and grated coconut, and cook until soft.',
    'Add the matki, jaggery and a little water. Simmer for 10 minutes and add dhaniya.',
  ],
  'gujarati-kadhi': [
    'Whisk dahi, besan, salt and water until smooth and thin.',
    'Add ginger, green chilli and jaggery, and bring it to a boil, stirring all the time.',
    'Simmer on low for 10 minutes.',
    'Heat ghee. Add rai, jeera, hing and curry leaves, and pour this over the kadhi.',
  ],
  'bhaja-moong-dal': [
    'Dry roast the moong dal on low heat, stirring, until it smells nutty and turns light golden.',
    'Wash it, then pressure cook it with haldi, salt and water for 2 whistles. It should stay a little whole.',
    'Heat ghee. Add jeera, ginger and green chilli.',
    'Add the dal, peas, sugar and a little water, and simmer for 5 minutes.',
  ],

  // ─── Dry sabzis (10) ───
  'bhindi-masala': [
    'Wash the bhindi and dry it completely with a cloth. Cut it into pieces.',
    'Fry the bhindi in oil, uncovered, on medium heat until it is no longer sticky, about 10 minutes. Set it aside.',
    'In the same pan, fry onion, ginger and garlic until golden.',
    'Add tomato, haldi, red chilli, dhaniya powder and salt, and cook until soft.',
    'Add the bhindi back and toss for 3 minutes.',
  ],
  'tinda-masala': [
    'Peel the tinda and cut it into wedges.',
    'Heat oil. Fry onion and green chilli until golden.',
    'Add tomato, haldi, red chilli, dhaniya powder and salt, and cook until soft.',
    'Add the tinda. Cover and cook on low for 12 to 15 minutes, stirring now and then, until soft.',
  ],
  'beans-poriyal': [
    'Chop the beans finely.',
    'Heat oil. Add rai, chana dal and curry leaves, and fry until the dal turns golden.',
    'Add onion and green chilli, and fry until soft.',
    'Add the beans, salt and a splash of water. Cover and cook for 8 minutes, until tender.',
    'Stir in grated coconut.',
  ],
  'cabbage-thoran': [
    'Shred the cabbage finely.',
    'Crush grated coconut with green chilli and haldi.',
    'Heat oil. Add rai and curry leaves.',
    'Add the cabbage, the coconut mix and salt. Cook uncovered, stirring, for 8 minutes, until soft but still green.',
  ],
  'urulai-roast': [
    'Boil the potatoes until just soft, peel them, and cut them into cubes.',
    'Heat oil. Add rai, chana dal, hing and curry leaves.',
    'Add the potatoes, haldi, red chilli powder and salt.',
    'Roast on medium heat, turning now and then, for 10 to 12 minutes, until crisp at the edges.',
  ],
  'begun-bhaja': [
    'Cut the brinjal into thick round slices.',
    'Rub the slices with haldi, red chilli powder, salt and a pinch of sugar. Leave them for 10 minutes.',
    'Shallow fry in mustard oil on medium heat, 3 to 4 minutes each side, until soft inside and brown outside.',
  ],
  'labra': [
    'Cut the potato, brinjal, lauki and cabbage into chunks.',
    'Heat mustard oil. Add jeera, ginger and green chilli.',
    'Add the potato and fry for 3 minutes, then the other vegetables, haldi and salt.',
    'Cover and cook on low for 15 minutes, stirring now and then, until everything is soft.',
    'Stir in a pinch of sugar.',
  ],
  'mixed-veg': [
    'Cut the potato, carrot, beans and cauliflower into small pieces.',
    'Heat oil. Fry onion and ginger until soft.',
    'Add tomato, haldi, red chilli, dhaniya powder and salt, and cook until soft.',
    'Add the vegetables and peas. Cover and cook on low for 12 to 15 minutes, stirring now and then, until soft.',
  ],
  'batata-bhaji': [
    'Boil the potatoes, peel them, and break them into rough pieces.',
    'Heat oil. Add rai, curry leaves, green chilli and onion, and fry until soft.',
    'Add haldi, salt and the potatoes, and toss for 3 minutes.',
    'Squeeze lemon over it and add dhaniya.',
  ],
  'bhendi-bhaji': [
    'Wash the bhindi and dry it completely with a cloth. Cut it into rounds.',
    'Heat oil. Add rai, garlic, green chilli and onion, and fry until soft.',
    'Add the bhindi, haldi and salt. Cook uncovered on medium heat, stirring gently, for 10 to 12 minutes.',
    'Stir in crushed roasted peanuts and a squeeze of lemon.',
  ],

  // ─── Gravy sabzis (14) ───
  'lauki-sabzi': [
    'Peel the lauki and cut it into cubes.',
    'Heat oil. Add jeera, ginger and green chilli.',
    'Add tomato, haldi, dhaniya powder and salt, and cook until soft.',
    'Add the lauki and a little water. Pressure cook for 1 whistle, or simmer covered for 12 minutes, until soft. Keep it loose.',
    'Add dhaniya.',
  ],
  'aloo-tamatar': [
    'Boil the potatoes, peel them, and break them into pieces.',
    'Heat oil. Add jeera, hing, ginger and green chilli.',
    'Add chopped tomato, haldi, red chilli, dhaniya powder and salt, and cook until soft.',
    'Add the potatoes and water. Simmer for 8 minutes, mashing a few pieces to thicken it.',
    'Add dhaniya.',
  ],
  'aloo-baingan': [
    'Cut the potatoes and brinjal into cubes.',
    'Heat mustard oil. Add jeera, then onion, ginger, garlic and green chilli, and fry until golden.',
    'Add tomato, haldi, red chilli, dhaniya powder and salt, and cook until soft.',
    'Add the potatoes, brinjal and a cup of water. Cover and simmer for 15 minutes, until soft.',
    'Add dhaniya.',
  ],
  'turai-sabzi': [
    'Peel the turai lightly and cut it into pieces.',
    'Heat oil. Add jeera, then onion, ginger and green chilli, and fry until soft.',
    'Add tomato, haldi, red chilli, dhaniya powder and salt, and cook until soft.',
    'Add the turai. Cover and cook on low for 10 minutes. It makes its own water.',
    'Add dhaniya.',
  ],
  'baingan-bharta': [
    'Rub the brinjal with a little oil and roast it over an open flame, turning, until the skin is black and the inside is soft, about 15 minutes.',
    'Let it cool, peel off the skin, and mash the flesh.',
    'Heat oil. Fry onion, garlic, ginger and green chilli until golden.',
    'Add tomato, red chilli powder and salt, and cook until soft.',
    'Add the mashed brinjal and cook for 5 minutes, stirring. Add dhaniya.',
  ],
  'avial': [
    'Cut the carrot, beans, potato and lauki into finger-length sticks.',
    'Cook them with haldi, salt and a little water, covered, until just soft, about 12 minutes.',
    'Grind the coconut, jeera and green chilli coarsely with a splash of water.',
    'Stir the coconut into the vegetables and cook for 3 minutes.',
    'Take it off the heat and stir in whisked dahi.',
    'Stir in curry leaves and a little raw oil.',
  ],
  'sev-tameta': [
    'Chop the tomatoes.',
    'Heat oil. Add rai, then garlic and onion, and fry until soft.',
    'Add the tomatoes, haldi, red chilli powder, sugar, salt and a little water. Cook until soft and saucy, about 8 minutes.',
    'Just before serving, stir in the sev and add dhaniya. The sev goes soggy if it is added early.',
  ],
  'bharli-vangi': [
    'Soak the tamarind in warm water for 10 minutes and squeeze out the pulp.',
    'Roast the peanuts and coconut in a dry pan until golden, then grind them coarsely.',
    'Mix this with onion, garlic, jaggery, the tamarind, haldi, red chilli, garam masala and salt.',
    'Slit the small brinjals in a cross from the bottom, keeping the stem end joined, and fill them with the masala.',
    'Heat oil. Add rai, then the brinjals, and fry for 3 minutes, turning gently.',
    'Add the rest of the masala and a cup of water. Cover and cook on low for 15 to 20 minutes, until the brinjals are soft.',
    'Add dhaniya.',
  ],
  'bateta-shaak': [
    'Cut the potatoes into cubes.',
    'Heat oil. Add rai, jeera, hing, ginger and green chilli.',
    'Add the potatoes, tomato, haldi, red chilli, dhaniya powder and salt.',
    'Add water and jaggery. Cover and simmer for 15 minutes, until the potatoes are soft.',
    'Add dhaniya.',
  ],
  'undhiyu': [
    'Cut the potato, sweet potato and beans into chunks. Slit the small brinjals.',
    'Knead the chopped methi with besan, salt and a little oil into a stiff dough, and shape small muthias.',
    'Fry the muthias in a little oil until golden. Set them aside.',
    'Grind coconut, peanuts, dhaniya, garlic, ginger, green chilli, sugar, haldi, dhaniya powder and salt into a coarse masala.',
    'Toss the vegetables with the masala.',
    'Heat oil in a heavy pan. Add the vegetables and a splash of water, cover, and cook on low for 30 to 35 minutes, stirring gently now and then.',
    'Add the muthias for the last 10 minutes.',
  ],
  'aloo-posto': [
    'Soak the posto in warm water for 30 minutes, then grind it to a smooth paste with green chilli.',
    'Cut the potatoes into cubes.',
    'Heat mustard oil. Add the potatoes, haldi and salt, and fry for 5 minutes.',
    'Add a little water. Cover and cook on low until the potatoes are soft, about 10 minutes.',
    'Stir in the posto paste and sugar, and cook for 3 minutes, until it coats the potatoes.',
  ],
  'shukto': [
    'Cut the lauki, brinjal, potato and beans into sticks.',
    'Grind rai and posto with a little water into a paste.',
    'Heat mustard oil. Fry the vegetables lightly for 5 minutes.',
    'Add the paste, ginger, salt, sugar and a little water. Cover and cook on low for 10 to 12 minutes, until soft.',
    'Stir in the milk and simmer for 3 minutes.',
  ],
  'chhanar-dalna': [
    'Cut the paneer and potatoes into cubes.',
    'Fry the paneer lightly in mustard oil until golden. Set it aside.',
    'Add jeera to the same oil, then the potatoes and haldi, and fry until golden at the edges.',
    'Add ginger, green chilli, tomato, red chilli powder and salt, and cook until the oil separates.',
    'Add water. Cover and simmer until the potatoes are soft, about 12 minutes.',
    'Add the paneer, sugar, garam masala and ghee, and simmer for 3 minutes.',
  ],
  'aloo-dum': [
    'Boil the potatoes until just soft, peel them, and prick them with a fork.',
    'Fry them in mustard oil with haldi until golden.',
    'Add jeera, ginger, green chilli and tomato, and cook until soft.',
    'Stir in whisked dahi, red chilli powder and salt on low heat.',
    'Add water and sugar. Cover and simmer for 10 minutes, until the gravy thickens.',
    'Add garam masala.',
  ],

  // ─── Egg (7) ───
  'goan-egg-curry': [
    'Boil the eggs for 10 minutes, cool them in cold water, and peel them.',
    'Soak the tamarind in warm water for 10 minutes and squeeze out the pulp.',
    'Grind the coconut with red chilli powder, dhaniya powder and haldi into a smooth paste.',
    'Heat oil. Fry onion, ginger and garlic until golden, then add tomato and cook until soft.',
    'Add the coconut paste, tamarind, salt and water. Simmer for 8 minutes.',
    'Halve the eggs, add them, and simmer for 3 minutes.',
  ],
  'dimer-dalna': [
    'Boil the eggs for 10 minutes, cool them in cold water, and peel them. Cut the potatoes into large pieces.',
    'Rub the eggs with haldi and salt, and fry them in mustard oil until golden. Set them aside.',
    'Fry the potatoes in the same oil until golden. Set them aside.',
    'Add jeera, then onion, ginger and garlic, and fry until golden.',
    'Add tomato, red chilli powder, haldi and sugar, and cook until the oil separates.',
    'Add the potatoes, salt and water. Cover and cook until the potatoes are soft, about 12 minutes.',
    'Add the eggs and garam masala, and simmer for 3 minutes.',
  ],
  'kerala-egg-roast': [
    'Boil the eggs for 10 minutes, cool them in cold water, and peel them.',
    'Heat oil. Add rai and curry leaves, then the sliced onion. Fry slowly until deep golden, about 12 minutes.',
    'Add ginger, garlic and green chilli, and fry for 2 minutes.',
    'Add haldi, red chilli, dhaniya powder and black pepper, then the tomato and salt. Cook until thick.',
    'Make slits in the eggs, add them, and toss in the masala for 3 minutes.',
  ],
  'masala-omelette': [
    'Beat the eggs with chopped onion, tomato, green chilli, dhaniya, haldi and salt.',
    'Pour into a hot, oiled pan and cook on medium heat until the base sets.',
    'Flip it and cook the other side for a minute.',
    'Toast the bread with butter and serve alongside.',
  ],
  'egg-paratha': [
    'Beat the eggs with chopped onion, green chilli, dhaniya, red chilli powder and salt.',
    'Knead a soft dough of atta, salt and water.',
    'Roll out a paratha and cook it on a hot tawa for a minute each side, until it puffs.',
    'Cut a slit at the edge, pour some of the egg inside, and press it closed.',
    'Cook with a little oil on both sides until the egg inside is set and the paratha is golden.',
  ],
  'boiled-eggs-toast': [
    'Boil the eggs for 10 minutes, cool them in cold water, and peel them.',
    'Toast the bread with butter.',
    'Halve the eggs and sprinkle salt and black pepper on them.',
  ],
  'egg-fried-rice': [
    'Cook the rice, spread it out, and let it cool completely. Rice from the day before works best.',
    'Chop the onion, carrot, beans and cabbage finely.',
    'Scramble the eggs in a little oil and set them aside.',
    'Heat the rest of the oil until very hot. Fry garlic, green chilli and the vegetables on high heat for 2 to 3 minutes.',
    'Add the rice, soy sauce, pepper and salt, and toss on high heat for 3 minutes.',
    'Add the eggs back and toss.',
  ],

  // ─── Chicken, mutton and fish (16) ───
  'butter-chicken': [
    'Rub the chicken with dahi, ginger, garlic, red chilli powder and salt. Leave it for at least 30 minutes.',
    'Cook it in a hot pan with a little oil until browned on all sides. Set it aside.',
    'Melt the butter. Add onion, ginger and garlic, and fry until soft.',
    'Add the tomatoes and cook until soft, then blend smooth.',
    'Simmer the sauce with red chilli powder, sugar and salt for 5 minutes.',
    'Add the chicken. Cover and simmer for 15 to 20 minutes, until it is cooked through.',
    'Stir in the cream, garam masala and crushed kasuri methi, and simmer for 2 minutes.',
  ],
  'chicken-chettinad': [
    'Dry roast jeera, black pepper and coconut until the coconut turns brown, then grind with a splash of water.',
    'Heat oil. Fry curry leaves and onion until golden.',
    'Add ginger, garlic, tomato, haldi, red chilli, dhaniya powder and salt, and cook until the oil separates.',
    'Add the chicken and fry for 5 minutes.',
    'Add the ground masala and a cup of water. Cover and cook for 25 minutes, until the chicken is cooked through.',
    'Add garam masala.',
  ],
  'kadai-chicken': [
    'Heat oil. Add jeera, then the onion, and fry until golden.',
    'Add ginger, garlic and green chilli, then the chicken. Fry on high heat for 5 minutes.',
    'Add tomato, haldi, red chilli, dhaniya powder and salt, and cook until the oil separates.',
    'Cover and cook on low for 20 minutes, until the chicken is cooked through.',
    'Add the capsicum, cut into squares, and cook uncovered for 3 minutes.',
    'Add garam masala and crushed kasuri methi.',
  ],
  'keema-matar': [
    'Heat oil. Fry the onion until golden.',
    'Add ginger, garlic and green chilli, and fry for a minute.',
    'Add the keema and cook on high heat, breaking it up, until it changes colour.',
    'Add tomato, haldi, red chilli, dhaniya powder and salt, and cook until the oil separates.',
    'Add the peas and a little water. Cover and cook for 15 minutes.',
    'Add garam masala and dhaniya.',
  ],
  'kolhapuri-chicken': [
    'Dry roast the grated coconut until brown.',
    'Fry half the onion in a little oil until dark brown.',
    'Grind the coconut, fried onion, ginger, garlic, red chilli powder, dhaniya powder, garam masala and black pepper into a paste.',
    'Heat the rest of the oil. Fry the rest of the onion until golden, then add tomato and haldi and cook until soft.',
    'Add the chicken and the paste, and fry for 5 minutes.',
    'Add plenty of water and salt. Cover and simmer for 25 minutes, until the chicken is cooked through. It should be thin, a rassa.',
    'Add dhaniya.',
  ],
  'chilli-chicken': [
    'Toss the chicken with most of the cornflour, a little soy sauce, red chilli powder and salt.',
    'Fry the chicken in hot oil until golden and cooked through. Set it aside.',
    'Cut the capsicum and onion into squares.',
    'Heat a little oil until very hot. Fry garlic, ginger and green chilli for 30 seconds.',
    'Add the onion and capsicum, and toss on high heat for 2 minutes.',
    'Add the rest of the soy sauce and the rest of the cornflour mixed in water, and stir until it thickens.',
    'Add the chicken and toss to coat.',
  ],
  'mutton-curry': [
    'Rub the mutton with dahi, ginger, garlic, haldi and salt. Leave it for at least 1 hour.',
    'Heat oil. Fry the onion until deep golden.',
    'Add the mutton and fry on high heat for 10 minutes, stirring.',
    'Add tomato, red chilli and dhaniya powder, and cook until the oil separates.',
    'Add water. Pressure cook for 6 to 7 whistles, then on low for 10 minutes, until the mutton is tender.',
    'Let the pressure drop by itself. Add garam masala and dhaniya, and simmer for 5 minutes.',
  ],
  'hyderabadi-chicken-biryani': [
    'Mix the chicken with dahi, ginger, garlic, green chilli, biryani masala, red chilli, haldi, lemon and salt. Leave it for at least 1 hour.',
    'Slice the onion thinly and fry it in oil until deep brown. Set it aside.',
    'Soak the rice for 30 minutes.',
    'Boil the rice in plenty of salted water until three-quarters cooked, about 5 minutes. Drain it.',
    'Spread the chicken in a heavy pot. Cover it with half the fried onion and dhaniya, then the rice, then the rest of the onion and the ghee.',
    'Seal the lid with dough or foil. Cook on high for 5 minutes, then on the lowest heat for 35 to 40 minutes.',
    'Rest for 10 minutes before opening. Check that the chicken is cooked through.',
  ],
  'chicken-pulao': [
    'Soak the rice for 30 minutes.',
    'Mix the chicken with dahi, ginger, garlic and salt. Leave it for 30 minutes.',
    'Heat ghee and oil. Fry jeera and onion until golden.',
    'Add the chicken, green chilli and garam masala, and fry for 8 minutes.',
    'Add the drained rice, salt and twice its volume of water, and bring to a boil.',
    'Cover and cook on low for 15 minutes, until the rice is done and the chicken is cooked through.',
    'Rest for 5 minutes and add dhaniya.',
  ],
  'chicken-thukpa': [
    'Simmer the chicken in water with ginger, garlic and salt for 25 minutes, until cooked through.',
    'Take out the chicken, pull the meat off the bones, and shred it. Keep the broth.',
    'Boil the noodles separately, drain them, and divide them into bowls.',
    'Heat oil. Fry onion, green chilli and tomato until soft, then carrot and cabbage for 2 minutes.',
    'Pour in the broth with the chicken, soy sauce and pepper. Simmer for 5 minutes.',
    'Ladle it over the noodles and add dhaniya.',
  ],
  'macher-jhol': [
    'Rub the fish with haldi and salt.',
    'Heat mustard oil until it smokes. Fry the fish lightly on both sides and set it aside.',
    'Fry the potatoes, cut into wedges, in the same oil until golden.',
    'Add jeera, ginger, green chilli, tomato, haldi, red chilli and dhaniya powder, and cook for 3 minutes.',
    'Add water and salt. Cover and simmer until the potatoes are soft, about 10 minutes.',
    'Slide in the fish and simmer for 5 minutes. Add dhaniya.',
  ],
  'masor-tenga': [
    'Rub the fish with haldi and salt.',
    'Heat mustard oil. Fry the fish lightly on both sides and set it aside.',
    'Add chopped tomato and green chilli, and cook until soft and mushy.',
    'Add water and salt, and bring to a boil.',
    'Slide in the fish and simmer for 5 to 7 minutes.',
    'Squeeze in the lemon off the heat, and add dhaniya.',
  ],
  'kerala-fish-curry': [
    'Soak the tamarind in warm water for 10 minutes and squeeze out the juice.',
    'Grind the coconut, red chilli powder, dhaniya powder and haldi into a smooth paste.',
    'Heat oil. Fry curry leaves, onion, ginger, garlic and green chilli until soft.',
    'Add tomato and the coconut paste, and cook for 3 minutes.',
    'Add the tamarind water, salt and some water, and bring to a boil.',
    'Slide in the fish. Simmer on low for 8 to 10 minutes without stirring; swirl the pan instead.',
  ],
  'goan-fish-curry': [
    'Soak the tamarind in warm water for 10 minutes and squeeze out the juice.',
    'Grind the coconut, red chilli powder, dhaniya powder, jeera, haldi, garlic and ginger into a smooth paste.',
    'Heat oil. Fry onion and green chilli until soft, then add tomato and cook until soft.',
    'Add the paste, tamarind water, salt and water. Simmer for 5 minutes.',
    'Slide in the fish and simmer for 6 to 8 minutes, until it flakes easily.',
  ],
  'shorshe-maach': [
    'Soak the rai and posto in warm water for 15 minutes, then grind them with a green chilli, salt and a little water to a smooth paste.',
    'Rub the fish with haldi and salt.',
    'Fry the fish lightly in mustard oil on both sides. Set it aside.',
    'Whisk the mustard paste with dahi, haldi and water.',
    'Pour it into the pan with the rest of the green chillies, slit, and bring it to a gentle simmer.',
    'Add the fish. Cover and cook on low for 6 to 8 minutes. Drizzle a little raw mustard oil on top.',
  ],
  'fish-fry': [
    'Wash the fish and pat it dry.',
    'Rub it with ginger, garlic, haldi, red chilli powder, salt and lemon. Leave it for 15 minutes.',
    'Press each piece into the rava to coat it.',
    'Shallow fry on a hot tawa for 4 to 5 minutes each side, until golden and cooked through.',
  ],

  // ─── Breakfasts (17) ───
  'plain-paratha': [
    'Knead a soft dough of atta, salt and water. Rest it for 15 minutes.',
    'Roll out a ball, spread ghee on it, fold it into a triangle, and roll it out again.',
    'Cook on a hot tawa with a little ghee until both sides are golden. Serve with dahi.',
  ],
  'palak-besan-chilla': [
    'Wash the palak well and chop it fine.',
    'Whisk besan, water, haldi and salt into a smooth batter. Stir in the palak, onion, ginger and green chilli.',
    'Spread a ladle of batter thinly on a hot, oiled tawa.',
    'Flip it when the edges lift, and cook until both sides are golden. Serve with hari chutney.',
  ],
  'vermicelli-upma': [
    'Heat oil. Add rai and curry leaves, then onion and green chilli, and fry until soft.',
    'Add the carrot, peas and salt, and fry for 2 minutes.',
    'Add hot water and bring it to a boil.',
    'Add the vermicelli and stir. Cover and cook on low for 5 minutes, until the water is absorbed.',
    'Add lemon and dhaniya.',
  ],
  'pongal': [
    'Dry roast the moong dal until it smells nutty.',
    'Wash the rice and dal together. Pressure cook them with salt and four times their volume of water for 4 whistles.',
    'Let the pressure drop by itself, then mash it a little.',
    'Heat ghee. Add jeera, crushed black pepper, ginger and curry leaves.',
    'Pour this over the pongal and mix. Serve with sambar and coconut chutney.',
  ],
  'set-dosa': [
    'Stir salt into the dosa batter.',
    'Pour a ladle on a hot tawa and spread it into a small, thick round.',
    'Drizzle a little oil around it. Cover and cook on one side only until the top is set and spongy, about 2 minutes.',
    'Serve in threes with coconut chutney.',
  ],
  'plain-dosa': [
    'Stir salt into the dosa batter.',
    'Spread a ladle of batter thinly on a hot tawa in a circle.',
    'Drizzle oil round the edge and cook until the underside is golden and crisp.',
    'Fold it and serve with sambar and coconut chutney.',
  ],
  'rava-kichadi': [
    'Roast the rava in a little ghee until it smells nutty. Set it aside.',
    'Heat the rest of the ghee. Add rai and curry leaves, then onion, ginger and green chilli, and fry until soft.',
    'Add carrot, beans, peas, tomato, haldi and salt, and cook for 5 minutes.',
    'Add hot water and bring it to a boil.',
    'Pour in the rava slowly while stirring. Cover and cook on low for 3 minutes.',
  ],
  'appam-stew': [
    'Cut the potato, carrot and beans into small pieces.',
    'Grind the coconut with warm water and squeeze out thick milk. Grind it again with more water for thin milk.',
    'Heat oil. Fry curry leaves, ginger, green chilli and onion until soft.',
    'Add the vegetables, thin coconut milk and salt. Simmer covered until soft, about 12 minutes.',
    'Add the thick coconut milk and black pepper, and heat gently without boiling.',
    'For the appam, pour a ladle of batter into a hot appam pan and swirl it round the sides.',
    'Cover and cook for 2 minutes, until the edges are crisp and the centre is soft.',
  ],
  'puttu-kadala': [
    'The night before: wash the kala chana and soak it in plenty of water for at least 8 hours.',
    'Drain, add fresh water and salt, and pressure cook for 6 to 7 whistles, until completely soft.',
    'Let the pressure drop by itself. Check that a chana crushes easily. If not, cook for 2 more whistles.',
    'Heat oil. Fry onion, ginger and curry leaves until golden, then add tomato, dhaniya powder, red chilli and garam masala and cook until soft.',
    'Add the chana with some of its water and simmer for 10 minutes.',
    'For the puttu, sprinkle salted water over the rice flour and rub it in until it feels like wet sand.',
    'Layer the flour and grated coconut in a puttu maker, and steam for 5 to 7 minutes.',
  ],
  'methi-thepla': [
    'Wash the methi leaves well and chop them fine.',
    'Knead them into the atta and besan with a little dahi, ginger, green chilli, haldi, red chilli, salt and oil. Add water only if needed.',
    'Roll out each ball thinly.',
    'Cook on a hot tawa with a little oil until both sides have brown spots. Serve with the rest of the dahi.',
  ],
  'chire-bhaja': [
    'Fry the peanuts in mustard oil until crisp. Set them aside.',
    'In the same oil, fry curry leaves, onion and green chilli until the onion turns golden.',
    'Add the poha, haldi and salt, and fry on low heat, stirring, for 5 minutes until crisp.',
    'Toss the peanuts back in.',
  ],
  'doi-chira': [
    'Rinse the poha, drain it, and leave it for 5 minutes to soften.',
    'Mix it with dahi and crumbled gur.',
    'Slice the banana on top.',
  ],
  'jolpan': [
    'Put the murmura in a bowl.',
    'Add dahi and crumbled gur, and mix.',
    'Slice the banana on top. Eat it straight away, before the murmura goes soft.',
  ],
  'ghugni': [
    'The night before: wash the dried white peas and soak them in plenty of water for at least 8 hours.',
    'Drain, add fresh water and salt, and pressure cook for 4 to 5 whistles, until completely soft.',
    'Let the pressure drop by itself. Check that a pea crushes easily. If not, cook for 2 more whistles.',
    'Soak the tamarind in warm water for 10 minutes and squeeze out the juice.',
    'Heat mustard oil. Fry jeera, onion, ginger and green chilli until golden.',
    'Add the potato, diced small, with tomato, haldi and red chilli, and cook for 5 minutes.',
    'Add the peas with their water and a little tamarind water. Simmer for 10 minutes, until the potato is soft.',
    'Add dhaniya and serve with murmura on top.',
  ],
  'radhaballavi': [
    'Soak the urad dal for at least 4 hours, or overnight. Drain it.',
    'Grind it with ginger and green chilli into a coarse paste, with no water.',
    'Heat a little oil. Add hing and jeera, then the dal paste and salt. Stir on low heat until dry and crumbly, about 8 minutes.',
    'Knead a soft dough of atta, salt, a little oil and water.',
    'Fill a small ball of dough with the dal, seal it, and roll it out gently.',
    'Fry them one at a time in hot oil, pressing gently until they puff. Drain.',
    'For the alur dom, boil the potatoes, peel them, and fry them with haldi until golden.',
    'Add jeera, ginger, tomato, red chilli, sugar, salt and water. Simmer for 10 minutes, then add garam masala.',
  ],
  'koraishutir-kochuri': [
    'Grind the fresh peas with ginger and green chilli into a coarse paste.',
    'Heat a little oil. Add hing and jeera, then the pea paste and salt. Stir on low heat until dry, about 8 minutes.',
    'Knead a soft dough of atta, salt, a little oil and water.',
    'Fill a small ball of dough with the peas, seal it, and roll it out gently.',
    'Fry them one at a time in hot oil, pressing gently until they puff. Drain.',
    'For the alur dom, boil the potatoes, peel them, and fry them with haldi until golden.',
    'Add jeera, ginger, tomato, red chilli, sugar, salt and water. Simmer for 10 minutes, then add garam masala.',
  ],
  'thalipeeth': [
    'Mix the atta and besan with onion, green chilli, dhaniya, jeera, haldi, red chilli and salt.',
    'Add water a little at a time and knead into a soft dough.',
    'Pat a ball of dough flat on an oiled tawa or a wet cloth, and make a hole in the centre.',
    'Cook on a hot tawa with oil around the edge and in the hole, covered, until the base is crisp. Flip and cook the other side.',
    'Serve with dahi.',
  ],

  // ─── Rice, one-pots and specials (9) ───
  'lemon-rice': [
    'Cook the rice, spread it out, and let it cool.',
    'Heat oil. Add rai, chana dal, peanuts, hing and curry leaves, and fry until the dal turns golden.',
    'Add green chilli and haldi.',
    'Add the rice and salt, and toss.',
    'Off the heat, squeeze in the lemon and mix.',
  ],
  'curd-rice': [
    'Cook the rice until very soft, then mash it a little and let it cool.',
    'Mix in the dahi, milk and salt.',
    'Heat oil. Add rai, hing, curry leaves, ginger and green chilli, and pour this over the rice.',
    'Add dhaniya.',
  ],
  'veg-tehri': [
    'Soak the rice for 20 minutes. Cut the potato and cauliflower into pieces.',
    'Heat oil. Add jeera, then onion, ginger and green chilli, and fry until golden.',
    'Add tomato, haldi, red chilli and salt, and cook until soft.',
    'Add the vegetables and peas, and fry for 3 minutes.',
    'Add the drained rice, garam masala and twice its volume of water. Cook covered on low for 15 minutes, or for 2 whistles.',
    'Rest for 5 minutes and add dhaniya.',
  ],
  'masale-bhat': [
    'Soak the rice for 20 minutes. Cut the brinjal and potato into cubes.',
    'Heat ghee and oil. Add rai, jeera and curry leaves.',
    'Add the brinjal, potato and peas, with haldi, red chilli and garam masala, and fry for 3 minutes.',
    'Add the drained rice, salt and twice its volume of water. Cook covered on low for 15 minutes.',
    'Top with grated coconut and dhaniya.',
  ],
  'bhuni-khichuri': [
    'Dry roast the moong dal until golden and nutty, then wash it with the rice.',
    'Cut the cauliflower and potato into pieces, and fry them in a little oil until golden. Set them aside.',
    'Heat ghee. Add jeera, ginger and green chilli, then the rice and dal, and fry for 2 minutes.',
    'Add haldi, salt, sugar and hot water. Cook covered until half done, about 10 minutes.',
    'Add the fried vegetables and peas, and cook until the rice and dal are soft but still separate.',
    'Add garam masala and a little more ghee.',
  ],
  'bisi-bele-bath': [
    'Wash the rice and toor dal together. Pressure cook them with plenty of water for 4 whistles.',
    'Soak the tamarind in warm water for 10 minutes and squeeze out the juice.',
    'Cook the carrot, beans, peas and onion in the tamarind water with sambar powder and salt until soft, about 10 minutes.',
    'Mash the rice and dal, stir in the vegetables, and add hot water to make it loose. Simmer for 5 minutes.',
    'Heat ghee. Fry peanuts, rai, hing and curry leaves, and pour this over.',
  ],
  'veg-biryani': [
    'Soak the rice for 30 minutes.',
    'Slice the onion thinly and fry it in oil until deep brown. Set half of it aside.',
    'Add ginger, garlic, green chilli, the vegetables, dahi, biryani masala and salt to the rest. Cook for 8 minutes.',
    'Boil the rice in plenty of salted water until three-quarters cooked, about 5 minutes. Drain it.',
    'Layer the rice over the vegetables. Top with the fried onion, dhaniya and ghee.',
    'Cover tightly and cook on the lowest heat for 20 minutes. Rest for 5 minutes before opening.',
  ],
  'misal-pav': [
    'The night before: wash the whole moong and soak it in plenty of water for at least 8 hours.',
    'Drain, add fresh water and salt, and pressure cook for 2 to 3 whistles, until completely soft.',
    'Let the pressure drop by itself. Check that a bean crushes easily. If not, cook for 1 more whistle.',
    'Roast the coconut with half the onion until brown, then grind it with ginger and garlic to a paste.',
    'Heat oil. Fry the rest of the onion, then add tomato, haldi, red chilli and garam masala, and cook until the oil separates.',
    'Add the paste, the moong and plenty of water. Simmer for 15 minutes into a thin, spicy curry.',
    'Serve topped with sev, dhaniya and lemon, with the pav.',
  ],
  'litti-chokha': [
    'Mix the sattu with ginger, half the garlic and chilli, lemon, a little mustard oil and salt into a crumbly filling.',
    'Knead a stiff dough of atta, salt and water.',
    'Fill balls of dough with the sattu, seal them, and flatten them slightly.',
    'Cook them in a covered pan on low heat, or in a hot oven, turning now and then, for 25 to 30 minutes, until cooked through.',
    'Dip the hot litti in melted ghee.',
    'For the chokha, roast the brinjal and tomatoes over an open flame until charred, and boil the potato.',
    'Peel them and mash them together with onion, the rest of the garlic and chilli, the rest of the mustard oil, dhaniya and salt.',
  ],

  // ─── Snacks (10) ───
  'fruit-chaat': [
    'Wash and cut the apple, banana and cucumber into pieces.',
    'Squeeze lemon over them and sprinkle a pinch of salt.',
  ],
  'chana-sundal': [
    'The night before: wash the kala chana and soak it in plenty of water for at least 8 hours.',
    'Drain, add fresh water and salt, and pressure cook for 6 to 7 whistles, until completely soft. Drain it.',
    'Heat oil. Add rai, hing, curry leaves and green chilli.',
    'Add the chana and toss for 2 minutes. Stir in grated coconut.',
  ],
  'khaman-dhokla': [
    'Whisk besan, dahi, water, ginger, green chilli, haldi, sugar, salt and lemon juice into a smooth, thick batter. Rest it for 10 minutes.',
    'Just before steaming, stir in fruit salt (Eno) or baking soda. The batter should froth. (Not in the grocery list yet.)',
    'Pour it into a greased tin and steam for 15 to 20 minutes, until a knife comes out clean.',
    'Heat oil. Add rai, curry leaves and green chilli, then a splash of water and a pinch of sugar.',
    'Pour this over the dhokla and cut it into squares.',
  ],
  'bhel': [
    'Boil the potato, peel it, and cut it into small cubes.',
    'Chop the onion, tomato, green chilli and dhaniya.',
    'Toss the murmura with the potato, chopped vegetables, peanuts, lemon and salt.',
    'Top with sev and eat straight away.',
  ],
  'jhal-muri': [
    'Chop the onion, cucumber and green chilli.',
    'Toss the murmura with them, the roasted chana, peanuts, mustard oil, lemon and salt. Eat straight away.',
  ],
  'banana-shake': [
    'Blend the milk, banana and sugar until smooth.',
  ],
  'sweet-lassi': [
    'Whisk the dahi with sugar and a little cold water until smooth and frothy.',
  ],
  'aloo-chaat': [
    'Boil the potatoes, peel them, and cut them into cubes.',
    'Fry them in a little oil until crisp at the edges.',
    'Dry roast the jeera and crush it.',
    'Toss the potatoes with onion, green chilli, red chilli, the jeera, lemon, salt and dhaniya.',
  ],
  'roasted-shakarkandi': [
    'Wash the sweet potatoes. Roast them over a flame, in an oven, or in a covered pan on low heat, turning, until a knife goes in easily, about 20 minutes.',
    'Peel them and cut them into pieces.',
    'Dry roast the jeera and crush it.',
    'Sprinkle the jeera, red chilli, salt and lemon over them.',
  ],
  'kothimbir-vadi': [
    'Wash the dhaniya well and chop it fine.',
    'Mix it with besan, crushed peanuts, garlic, green chilli, haldi, red chilli, salt, a little oil and water into a thick batter.',
    'Spread it in a greased plate and steam for 15 to 20 minutes, until a knife comes out clean.',
    'Let it cool, then cut it into squares.',
    'Shallow fry the squares until crisp on both sides.',
  ],
};
