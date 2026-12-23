/**
 * Cooking steps for the 16 dishes that design/home-reference.html writes out, word for word (the
 * reference's "Aloo tamatar" isn't a plan dish). Amounts in these steps are for 3 people, as in the
 * design. The other 44 dishes are in placeholder-steps.ts.
 */
export const REFERENCE_STEPS: Readonly<Record<string, readonly string[]>> = {
  'kanda-poha': ['Rinse 3 cups of poha, drain it, and leave it to soften.', 'Fry rai, peanuts, onion and green chilli until the onion turns soft.', 'Add haldi, salt and the poha. Cover for 3 minutes, then squeeze lemon over it.'],
  'aloo-gobi': ['Cut 3 potatoes and 1 cauliflower into small, even pieces.', 'Fry jeera and ginger, then add the potatoes, haldi, dhaniya and salt. Cover for 8 minutes.', 'Add the cauliflower and cook covered until soft. Make the phulka while it cooks.'],
  'masala-chaas': ['Whisk dahi, water, salt and roasted jeera.'],
  'moong-dal-khichdi': ['Wash 1 cup of rice and 1 cup of moong dal together.', 'Heat ghee in the cooker. Add jeera, hing, ginger, haldi and salt, then the rice and dal.', 'Add 6 cups of water. Cook for 4 whistles, then let the pressure drop by itself.'],
  'upma': ['Roast the rava until it smells nutty, then set it aside.', 'Fry rai, chilli, onion and peas, then add hot water and salt.', 'Pour in the rava slowly while stirring. Cover for 3 minutes.'],
  'besan-chilla': ['Whisk besan, water, haldi, salt, onion and chilli into a smooth batter.', 'Spread a ladle of batter thinly on a hot, oiled tawa.', 'Flip it when the edges lift, and cook until both sides are golden.'],
  'aloo-paratha': ['Boil and mash the potatoes with chilli, dhaniya, amchur and salt.', 'Fill a ball of dough, seal it, and roll it out gently.', 'Cook on a hot tawa with a little ghee until both sides are golden.'],
  'idli': ['Grease the idli moulds and pour in the batter.', 'Steam for 10 to 12 minutes.', 'Rest for 2 minutes, then lift them out with a wet spoon.'],
  'paneer-bhurji': ['Fry jeera, onion, ginger and chilli until golden.', 'Add tomatoes, haldi and salt, and cook until soft.', 'Crumble in the paneer and stir for 3 minutes. Make the phulka.'],
  'jeera-aloo': ['Boil the potatoes and cut them into cubes.', 'Fry plenty of jeera with chilli, haldi and dhaniya powder.', 'Toss in the potatoes and salt until the edges turn crisp. Make the phulka.'],
  'matar-paneer': ['Cook onion, ginger and tomato into a thick masala.', 'Add peas, water and salt, and simmer until the peas are soft.', 'Add paneer and garam masala for the last 3 minutes. Make the phulka.'],
  'veg-hakka-noodles': ['Boil the noodles, drain them, and toss with a little oil.', 'Fry garlic, cabbage, carrot and capsicum on high heat for 2 minutes.', 'Add the noodles, soy sauce, vinegar and pepper. Toss and serve hot.'],
  'sattu-paratha': ['Mix sattu with onion, chilli, ajwain, lemon, salt and a little mustard oil.', 'Fill a ball of dough, seal it, and roll it out gently.', 'Cook on a hot tawa with ghee until both sides are golden.'],
  'veg-pulao': ['Soak the rice while you cut the vegetables.', 'Fry jeera, whole spices, onion and vegetables in ghee.', 'Add the rice, salt and water. Cook covered until fluffy.'],
  'pav-bhaji': ['Boil potatoes, peas and cauliflower, then mash them.', 'Cook onion, tomato and pav bhaji masala in butter, then add the mash.', 'Simmer for 10 minutes. Toast the pav in butter.'],
  'tomato-soup': ['Boil tomatoes with garlic and a small carrot until soft.', 'Blend, strain, and simmer with salt, pepper and a little butter.', 'Toast the bread and serve hot.'],
};
