/**
 * Calories per 100 g or 100 ml of the edible part, or per ONE piece when the ingredient's base_unit is
 * 'piece'. Raw, as they go into the pan. Used only to tell one dish from another ("About 420 calories a
 * person"): this is not nutrition tracking, and no goal or total is ever kept (CLAUDE.md, What NOT to build).
 *
 * From the Indian Food Composition Tables 2017 (ICMR-NIN) where they list the food. Its figures for flours
 * and pulses are lower than a packet's, because they leave fibre out. The rows marked `ref` are not in the
 * tables (bought or processed foods): rounded label or reference values.
 */
export const CALORIES: Readonly<Record<string, number>> = {
  // Grains, flours, pulses
  'atta': 320, 'makki-atta': 334, 'rice': 356, 'basmati-rice': 356, 'poha': 354, 'murmura': 362, 'maida': 352, 'rava': 334, 'vermicelli': 340,
  'toor-dal': 331, 'chana-dal': 329, 'moong-dal': 326, 'moong-whole': 294, 'masoor-dal': 322, 'urad-dal': 324, 'urad-whole': 291,
  'kala-chana': 287, 'kabuli-chana': 287, 'rajma': 299, 'dried-peas': 303, 'matki': 309,
  'besan': 330, 'puttu-podi': 356, // the flour of chana dal, and of rice
  'roasted-chana': 365, 'sattu': 380, 'sabudana': 350, 'cornflour': 365, 'soya-chunks': 345, 'hakka-noodles': 355, // ref
  'idli-dosa-batter': 150, 'appam-batter': 150, // ref
  'pav': 110, 'bread': 70, 'papad': 40, 'khakhra': 420, // ref; a pav, a slice, a papad
  // Nuts, snacks, sweeteners
  'peanuts': 520, 'coconut': 750, 'posto': 423, 'jaggery': 354, // a coconut is about 180 g of flesh
  'makhana': 350, 'sev': 550, 'sugar': 400, // ref
  // Oils, spices, seasoning
  'oil': 830, 'mustard-oil': 830, // ref; per 100 ml
  'turmeric': 281, 'red-chilli-powder': 237, 'coriander-powder': 269, 'cumin-seeds': 304, 'mustard-seeds': 510, 'black-pepper': 217, 'hing': 332, 'tamarind': 288,
  'garam-masala': 300, 'chole-masala': 300, 'pav-bhaji-masala': 300, 'sambar-powder': 300, 'biryani-masala': 300, 'kasuri-methi': 300, 'soy-sauce': 55, // ref
  'salt': 0, 'tea': 0,
  // Dairy, eggs, meat, fish
  'paneer': 258, 'eggs': 75, 'chicken': 168, 'mutton': 160, 'fish': 102, 'prawns': 80,
  'milk': 58, 'curd': 60, 'cream': 215, 'butter': 720, 'ghee': 815, 'chicken-keema': 160, // ref; toned milk
  // Vegetables and fruit
  'onion': 48, 'tomato': 20, 'potato': 70, 'ginger': 55, 'garlic': 124, 'green-chilli': 42, 'coriander-leaves': 31, 'curry-leaves': 64, 'lemon': 12,
  'spinach': 24, 'methi-leaves': 34, 'mustard-greens': 30, 'cauliflower': 23, 'cabbage': 22, 'capsicum': 16, 'okra': 27, 'brinjal': 25, 'carrot': 36,
  'french-beans': 24, 'lauki': 12, 'turai': 14, 'tinda': 14, 'cucumber': 18, 'fresh-peas': 81, 'green-peas': 77, 'sweet-corn': 97, 'shakarkandi': 108,
  'banana': 90, 'apple': 95,
};
