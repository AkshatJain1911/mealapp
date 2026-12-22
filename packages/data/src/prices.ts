import { ingredients } from './ingredients';
import type { PriceSeed } from './schema';

// ESTIMATES, NOT QUOTES. Typical quick-commerce shelf price for the ingredient's typical pack in a
// tier-1 city, mid-range brand, no discount. Written from general retail knowledge of 2025–26
// prices; none were scraped or checked against a live catalogue. Vegetables (especially onion and
// tomato) swing 2–3x seasonally. Calibrate against Instamart Build-tier search before trusting totals.

const AS_OF = '2026-12-22';
const SOURCE = 'estimate: tier-1 quick-commerce shelf price, mid-range brand, unverified';

/** ingredient_id → price in paise for one typical_pack_size pack. */
const packPricePaise: Record<string, number> = {
  // staples
  'atta': 29000,            // 5 kg
  'makki-atta': 8500,       // 1 kg
  'rice': 37500,            // 5 kg sona masoori
  'basmati-rice': 14500,    // 1 kg, everyday (not premium) basmati
  'toor-dal': 17500,        // 1 kg
  'chana-dal': 11000,       // 1 kg
  'moong-dal': 7500,        // 500 g
  'vermicelli': 5000,       // 400 g roasted
  'urad-whole': 8500,       // 500 g
  'masoor-dal': 6500,       // 500 g
  'moong-whole': 7500,      // 500 g
  'kala-chana': 5500,       // 500 g
  'roasted-chana': 8000,    // 500 g
  'rajma': 9900,            // 500 g
  'kabuli-chana': 8500,     // 500 g
  'poha': 4500,             // 500 g
  'urad-dal': 8500,         // 500 g
  'dried-peas': 6000,       // 500 g
  'maida': 6000,            // 1 kg
  'puttu-podi': 9000,       // 1 kg
  'jaggery': 9000,          // 1 kg
  'rava': 4000,             // 500 g
  'besan': 6500,            // 500 g
  'sabudana': 5500,         // 500 g
  'sattu': 8000,            // 500 g
  'cornflour': 3000,        // 100 g
  'soya-chunks': 5000,      // 200 g
  'hakka-noodles': 4000,    // 150 g
  'peanuts': 9000,          // 500 g
  'makhana': 12000,         // 100 g
  'murmura': 3000,          // 200 g
  'sev': 5000,              // 200 g
  'papad': 7000,            // 200 g, ~16 papads
  'tea': 14000,             // 250 g CTC
  'sugar': 5000,            // 1 kg
  'salt': 2800,             // 1 kg
  'tamarind': 5000,         // 200 g
  'oil': 16500,             // 1 L sunflower
  'mustard-oil': 18500,     // 1 L
  'soy-sauce': 5500,        // 200 ml
  // spices
  'turmeric': 3500,
  'red-chilli-powder': 4500,
  'coriander-powder': 3000,
  'cumin-seeds': 6500,
  'mustard-seeds': 2500,
  'garam-masala': 8000,
  'chole-masala': 7000,
  'pav-bhaji-masala': 7000,
  'sambar-powder': 6000,
  'biryani-masala': 6000,   // 50 g
  'black-pepper': 11000,
  'hing': 8000,             // 50 g compounded
  'kasuri-methi': 3000,     // 25 g
  // dairy
  'milk': 2800,             // 500 ml toned
  'curd': 4500,             // 400 g
  'paneer': 9500,           // 200 g
  'cream': 6500,            // 200 ml
  'butter': 6000,           // 100 g
  'ghee': 33000,            // 500 ml
  // vegetables & herbs
  'onion': 4500,            // 1 kg
  'tomato': 4000,           // 1 kg
  'potato': 4000,           // 1 kg
  'ginger': 1500,           // 100 g
  'garlic': 3000,           // 100 g
  'green-chilli': 1200,     // 100 g
  'coriander-leaves': 1500, // 100 g bunch
  'curry-leaves': 1000,     // 25 g
  'lemon': 3000,            // 4 pcs
  'spinach': 3000,          // 250 g bunch
  'methi-leaves': 2000,     // 150 g bunch
  'cauliflower': 4000,      // ~600 g head
  'cabbage': 3500,          // ~700 g head
  'capsicum': 3000,         // 250 g
  'okra': 2500,             // 250 g
  'brinjal': 3000,          // 500 g
  'carrot': 3000,           // 500 g
  'french-beans': 3000,     // 250 g
  'lauki': 3500,            // ~800 g piece
  'turai': 4000,            // 500 g
  'mustard-greens': 3000,   // 250 g bunch
  'tinda': 3000,            // 250 g
  'cucumber': 3000,         // 500 g
  'banana': 5000,           // 6 pcs
  'apple': 16000,           // 4 pcs
  'green-peas': 8000,       // 500 g frozen
  'coconut': 4500,          // 1 whole
  // batter, bread, eggs, meat, fish
  'idli-dosa-batter': 9500, // 1 kg
  'pav': 4000,              // 6 pcs
  'bread': 5000,            // 400 g loaf, ~16 slices
  'appam-batter': 9500,     // 1 kg
  'fresh-peas': 6000,       // 500 g in pod, winter
  'eggs': 5100,             // 6 pcs
  'chicken': 18000,         // 500 g curry cut
  'fish': 17000,            // 500 g curry cut
  'mutton': 47500,          // 500 g curry cut
  'chicken-keema': 21000,   // 500 g
  'prawns': 22500,          // 250 g cleaned
  'sweet-corn': 11000,      // 500 g frozen
  'shakarkandi': 4000,      // 500 g, winter
  'khakhra': 7000,          // 200 g
  'matki': 8000,            // 500 g
  'posto': 18000,           // 100 g
};

export const priceSeeds: PriceSeed[] = ingredients.map((ing) => {
  const pack_price_paise = packPricePaise[ing.id];
  if (pack_price_paise === undefined) throw new Error(`No seed price for ingredient '${ing.id}'`);
  return {
    ingredient_id: ing.id,
    provider_id: 'estimate',
    pack_size: ing.typical_pack_size,
    pack_price_paise,
    as_of: AS_OF,
    source: SOURCE,
  };
});

/** Exposed for the integrity test: a price keyed to an ingredient that doesn't exist is a bug. */
export const pricedIngredientIds: readonly string[] = Object.keys(packPricePaise);
