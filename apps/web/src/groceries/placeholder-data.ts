/**
 * TEST FIXTURE, never imported by the app. The tests run on the design's fixed week (plan/mock-data.ts),
 * which has dishes packages/data lacks; this gives them recipes. The real planner only uses dishes from
 * packages/data. Each recipe and price here is a guess, not research.
 *
 * Gaps, as of Dec 2026:
 *  - 20 plan dishes have no recipe in packages/data: listed in PLACEHOLDER_DISHES below. Two of them
 *    are in the default week (poori sabzi on Saturday, guava and orange on Saturday's snack).
 *  - 8 ingredients are not in packages/data: guava, orange, mooli, shakarkandi, sweet corn, khakhra,
 *    til gajak, lobia. Listed in PLACEHOLDER_INGREDIENTS, each with a made-up pack price.
 *  - The leftovers night is core's `leftovers` shape: nothing is bought for it, so it needs no recipe.
 */
import { buildCatalogue, type Catalogue } from '@mealapp/core';
import { accompaniments, bases, dishes, ingredients, priceSeeds, type Dish, type DishIngredient, type Ingredient, type PriceSeed } from '@mealapp/data';
import type { DishKind } from '@/plan/types';

const AS_OF = '2026-12-23';
const SOURCE = 'PLACEHOLDER: grocery screen, not researched';

type Row = readonly [string, number];
const rows = (r: readonly Row[]): DishIngredient[] => r.map(([ingredient_id, qty_per_serving]) => ({ ingredient_id, qty_per_serving }));

const veg = (
  id: string, name: string, name_hi: string, pack: number, paise: number, extra: Partial<Ingredient> = {},
): { ingredient: Ingredient; price: PriceSeed } => ({
  ingredient: {
    id, name, name_hi, category: 'perishable', cadence: 'weekly', base_unit: 'g', typical_pack_size: pack, allergens: [],
    volatile: true, food_group: 'vegetable', veg_density: 'regular', scaling: 'linear', yield_factor: 0.85, protein_g_per_100: 1.5,
    ...extra,
  },
  price: { ingredient_id: id, provider_id: 'estimate', pack_size: pack, pack_price_paise: paise, as_of: AS_OF, source: SOURCE },
});

const PLACEHOLDER = [
  veg('guava', 'Guava', 'अमरूद', 500, 6000, { food_group: 'other', veg_density: undefined, seasons: ['winter'], yield_factor: 0.9 }),
  veg('orange', 'Orange', 'संतरा', 1000, 8000, { food_group: 'other', veg_density: undefined, seasons: ['winter'], yield_factor: 0.7 }),
  veg('mooli', 'Mooli (Radish)', 'मूली', 500, 2500, { veg_density: 'root', seasons: ['winter'] }),
  veg('shakarkandi', 'Shakarkandi (Sweet Potato)', 'शकरकंदी', 500, 4000, { veg_density: 'root', seasons: ['winter'] }),
  veg('sweet-corn', 'Sweet Corn', 'स्वीट कॉर्न', 200, 4500, { volatile: false }),
  veg('khakhra', 'Khakhra', 'खाखरा', 200, 6000, { category: 'staple', cadence: 'monthly', food_group: 'other', veg_density: undefined, volatile: false, yield_factor: 1 }),
  veg('til-gajak', 'Til Gajak', 'तिल गजक', 200, 8000, { category: 'staple', cadence: 'monthly', food_group: 'other', veg_density: undefined, volatile: false, yield_factor: 1, allergens: ['sesame'] }),
  veg('lobia', 'Lobia', 'लोबिया', 500, 7000, { category: 'staple', cadence: 'monthly', food_group: 'pulse', veg_density: undefined, volatile: false, yield_factor: 1, protein_g_per_100: 24 }),
];

export const PLACEHOLDER_INGREDIENTS: readonly Ingredient[] = PLACEHOLDER.map((x) => x.ingredient);
export const PLACEHOLDER_PRICES: readonly PriceSeed[] = PLACEHOLDER.map((x) => x.price);

/** A dish shaped from the plan's kind: a dal or legume curry, a dry or gravy sabzi, or a standalone. */
function dish(id: string, name: string, name_hi: string, kind: DishKind, prep_mins: number, ingredients: readonly Row[], extra: Partial<Dish> = {}): Dish {
  const standalone = kind === 'breakfast' || kind === 'dinner' || kind === 'snack';
  const texture = standalone ? 'standalone' : kind === 'dry' ? 'dry' : 'gravy';
  return {
    id, name, name_hi, type: 'veg', regions: ['north'], texture,
    meal_slots: kind === 'breakfast' ? ['breakfast'] : kind === 'snack' ? ['snack'] : ['lunch', 'dinner'],
    bases: texture === 'standalone' ? [] : texture === 'dry' ? ['roti'] : kind === 'dal' ? ['rice'] : ['rice', 'roti'],
    course: standalone ? 'standalone' : kind === 'dal' ? 'dal' : 'sabzi',
    weight: 'medium', tags: [], kitchen: null, occasion: false, with_papad: false, counts_as_rice_meal: false,
    prep_mins, difficulty: 1, soak_overnight: false, no_onion_garlic: false, image_ref: null,
    ...(kind === 'breakfast' ? { breakfast: { is_sweet: false, standalone: true } } : {}),
    ...extra,
    ingredients: rows(ingredients),
  };
}

const MASALA: readonly Row[] = [['oil', 10], ['cumin-seeds', 1], ['turmeric', 0.5], ['red-chilli-powder', 0.8], ['coriander-powder', 1.5], ['garam-masala', 0.5], ['salt', 2]];
const CHAI: readonly Row[] = [['milk', 100], ['tea', 2], ['sugar', 6]];

/** Plan dishes with no recipe in packages/data. Quantities per adult, as purchased: PLACEHOLDERS. */
export const PLACEHOLDER_DISHES: readonly Dish[] = [
  dish('poori-sabzi', 'Poori Sabzi', 'पूरी सब्ज़ी', 'breakfast', 35, [['atta', 80], ['oil', 15], ['potato', 100], ['tomato', 30], ['green-chilli', 2], ['cumin-seeds', 1], ['turmeric', 0.3], ['red-chilli-powder', 0.5], ['salt', 2], ['coriander-leaves', 2]]),
  dish('methi-paratha', 'Methi Paratha with Dahi', 'मेथी पराठा', 'breakfast', 25, [['atta', 80], ['methi-leaves', 40], ['green-chilli', 2], ['ginger', 2], ['ghee', 10], ['salt', 1.5], ['turmeric', 0.2], ['curd', 75]]),
  dish('dal-paratha', 'Dal Paratha with Dahi', 'दाल पराठा', 'breakfast', 25, [['atta', 80], ['chana-dal', 25], ['green-chilli', 2], ['cumin-seeds', 1], ['ghee', 10], ['salt', 1.5], ['curd', 75]]),
  dish('sprouts-poha', 'Sprouts Poha', 'अंकुरित पोहा', 'breakfast', 15, [['poha', 50], ['moong-whole', 20], ['onion', 30], ['peanuts', 8], ['green-chilli', 2], ['mustard-seeds', 0.5], ['curry-leaves', 1], ['turmeric', 0.3], ['lemon', 0.25], ['oil', 8], ['salt', 1.5], ['coriander-leaves', 3]]),
  dish('urad-dal', 'Urad Dal', 'उड़द दाल', 'dal', 15, [['urad-dal', 35], ['onion', 20], ['tomato', 25], ['ginger', 2], ['garlic', 3], ['green-chilli', 2], ['ghee', 5], ['cumin-seeds', 1], ['hing', 0.05], ['turmeric', 0.3], ['red-chilli-powder', 0.5], ['salt', 2], ['coriander-leaves', 2]]),
  dish('kala-chana', 'Kala Chana', 'काला चना', 'dal', 25, [['kala-chana', 45], ['onion', 35], ['tomato', 40], ['ginger', 3], ['garlic', 3], ['green-chilli', 2], ...MASALA, ['coriander-leaves', 2]], { course: 'legume', soak_overnight: true }),
  dish('lobia', 'Lobia', 'लोबिया', 'dal', 20, [['lobia', 45], ['onion', 35], ['tomato', 40], ['ginger', 3], ['garlic', 3], ['green-chilli', 2], ...MASALA, ['coriander-leaves', 2]], { course: 'legume', soak_overnight: true }),
  dish('beans-aloo', 'Beans Aloo', 'बीन्स आलू', 'dry', 18, [['french-beans', 100], ['potato', 50], ['green-chilli', 2], ['oil', 8], ['cumin-seeds', 1], ['turmeric', 0.3], ['coriander-powder', 1], ['red-chilli-powder', 0.4], ['salt', 1.5]]),
  dish('aloo-shimla-mirch', 'Aloo Shimla Mirch', 'आलू शिमला मिर्च', 'dry', 15, [['potato', 90], ['capsicum', 70], ['oil', 9], ['cumin-seeds', 1], ['turmeric', 0.3], ['red-chilli-powder', 0.5], ['coriander-powder', 1], ['salt', 1.5]]),
  dish('mooli-sabzi', 'Mooli ki Sabzi', 'मूली की सब्ज़ी', 'dry', 15, [['mooli', 150], ['green-chilli', 2], ['oil', 8], ['cumin-seeds', 1], ['turmeric', 0.3], ['salt', 1.5]]),
  dish('tomato-soup', 'Tomato Soup and Toast', 'टमाटर सूप, टोस्ट', 'dinner', 15, [['tomato', 200], ['onion', 30], ['butter', 8], ['garlic', 3], ['black-pepper', 0.3], ['sugar', 3], ['salt', 1.5], ['bread', 2]]),
  dish('veg-sandwich', 'Veg Grilled Sandwich', 'वेज सैंडविच', 'dinner', 12, [['bread', 4], ['potato', 60], ['cucumber', 40], ['tomato', 40], ['onion', 20], ['butter', 10], ['salt', 1]], { pairs_with: ['green-chutney'] }),
  dish('palak-khichdi', 'Palak Khichdi with Dahi', 'पालक खिचड़ी', 'dinner', 15, [['rice', 50], ['moong-dal', 30], ['spinach', 60], ['ghee', 6], ['cumin-seeds', 1], ['hing', 0.05], ['turmeric', 0.5], ['ginger', 2], ['garlic', 2], ['salt', 2], ['curd', 75]], { counts_as_rice_meal: true }),
  dish('soya-pulao', 'Soya Pulao with Raita', 'सोया पुलाव', 'dinner', 20, [['basmati-rice', 70], ['soya-chunks', 20], ['onion', 30], ['green-peas', 20], ['carrot', 20], ['ghee', 6], ['cumin-seeds', 1], ['garam-masala', 0.4], ['salt', 1.5], ['curd', 50]], { counts_as_rice_meal: true }),
  dish('guava-orange', 'Guava and Orange', 'अमरूद, संतरा', 'snack', 4, [['guava', 100], ['orange', 120], ['salt', 0.3]]),
  dish('masala-corn', 'Masala Corn', 'मसाला भुट्टा', 'snack', 8, [['sweet-corn', 80], ['butter', 5], ['lemon', 0.1], ['red-chilli-powder', 0.2], ['salt', 0.5]]),
  dish('khakhra-chai', 'Khakhra and Chai', 'खाखरा, चाय', 'snack', 6, [['khakhra', 30], ...CHAI]),
  dish('til-gajak', 'Til Gajak and Chai', 'तिल गजक, चाय', 'snack', 5, [['til-gajak', 30], ...CHAI]),
  dish('kala-chana-chaat', 'Kala Chana Chaat', 'काला चना चाट', 'snack', 10, [['kala-chana', 30], ['onion', 15], ['tomato', 15], ['lemon', 0.1], ['green-chilli', 1], ['coriander-leaves', 2], ['salt', 0.5]], { soak_overnight: true }),
  dish('shakarkandi-chaat', 'Shakarkandi Chaat', 'शकरकंदी चाट', 'snack', 10, [['shakarkandi', 120], ['lemon', 0.15], ['red-chilli-powder', 0.2], ['salt', 0.5]]),
];

/** The dataset plus these, as core wants it. */
export const FIXTURE_CATALOGUE: Catalogue = buildCatalogue(
  [...dishes, ...PLACEHOLDER_DISHES], bases, [...ingredients, ...PLACEHOLDER_INGREDIENTS], [...priceSeeds, ...PLACEHOLDER_PRICES], accompaniments,
);
