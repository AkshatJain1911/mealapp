/**
 * PLACEHOLDER DATA for "Want something specific?": every new dish, its recipe, its price, its steps,
 * and the ways-of-eating swap tables, in one file so it can be reviewed and replaced together. None of
 * it is research: recipes and prices are guesses, the swap tables are a cook's common sense. Move the
 * dishes into packages/data (with real quantities) and delete them from here.
 *
 * Rules kept here on purpose:
 *  - Meat, fish and egg steps keep the design's safety wording ("until it flakes easily", "no pink
 *    left near the bone", "until the eggs are fully set", "pink and firm"). Don't shorten them.
 *  - The diabetes and gluten notes are word for word from the design. Nothing here is about
 *    calories, weight or body goals, and nothing claims to treat anything.
 *  - Allergies are not part of this (an onboarding setting still to build: see NOTES.md).
 */
import { dishes as DATA_DISHES, type Dish, type Ingredient, type PriceSeed } from '@mealapp/data';
import { MASALA, PLACEHOLDER_DISHES, PLACEHOLDER_INGREDIENTS, PLACEHOLDER_PRICES, dish, veg, type Row } from '@/groceries/placeholder-data';
import type { PlanDish, PlateShape } from '@/plan/types';

// ─── New ingredients (not in packages/data) ─────────────────────────────────────────────────────

const NEW_INGREDIENTS = [
  veg('prawns', 'Prawns (cleaned)', 'झींगा', 250, 26000, { food_group: 'fish', veg_density: undefined, volatile: false, yield_factor: 0.9, protein_g_per_100: 20 }),
  veg('chicken-keema', 'Chicken Keema', 'चिकन कीमा', 500, 22000, { food_group: 'meat', veg_density: undefined, volatile: false, yield_factor: 0.95, protein_g_per_100: 19 }),
  veg('mustard-paste', 'Mustard Paste (Kasundi)', 'सरसों का पेस्ट', 100, 6000, { category: 'spice', cadence: 'monthly', food_group: 'spice', veg_density: undefined, volatile: false, yield_factor: 1, allergens: ['mustard'], protein_g_per_100: 5 }),
  veg('kuttu-atta', 'Kuttu Atta', 'कुट्टू का आटा', 500, 9000, { category: 'staple', cadence: 'monthly', food_group: 'cereal', veg_density: undefined, volatile: false, yield_factor: 1, protein_g_per_100: 13 }),
  veg('samak-rice', 'Samak Rice', 'समा के चावल', 500, 9500, { category: 'staple', cadence: 'monthly', food_group: 'cereal', veg_density: undefined, volatile: false, yield_factor: 1, protein_g_per_100: 7 }),
  // Also what a household's own recipe with mushrooms buys (recipes/match.ts).
  veg('mushroom', 'Mushrooms', 'मशरूम', 200, 5500, { veg_density: 'regular', yield_factor: 0.95, volatile: false, protein_g_per_100: 3 }),
];
/** Calories for the ingredients above and the fixtures', as in packages/data/src/calories.ts (IFCT 2017, or a label value). */
export const WANT_CALORIES: Readonly<Record<string, number>> = {
  'mustard-paste': 200, 'kuttu-atta': 340, 'samak-rice': 345, 'mushroom': 27, 'guava': 50, 'orange': 37, 'mooli': 33, 'til-gajak': 500, 'lobia': 320,
};
/** With the fixtures' (guava, mooli…), which the design week's dishes need. */
export const WANT_INGREDIENTS: readonly Ingredient[] = [...PLACEHOLDER_INGREDIENTS, ...NEW_INGREDIENTS.map((x) => x.ingredient)];
export const WANT_PRICES: readonly PriceSeed[] = [...PLACEHOLDER_PRICES, ...NEW_INGREDIENTS.map((x) => x.price)];

// ─── New dishes: how the plan draws them, and their recipes (per adult, as purchased) ───────────

type Base = 'rice' | 'roti' | 'none';
interface NewDish {
  plan: PlanDish;
  /** The base it goes on as a meal: rice, phulka, or none (a standalone). */
  base: Base;
  /** Recipe, unless packages/data already has one under the same id. */
  recipe?: Dish;
  steps: readonly string[];
}

const p = (
  id: string, name: string, name_hi: string, kind: PlanDish['kind'], mins: number, cost: number, color: string, fleck: string,
  shape: PlateShape, tags: string, side: [string, string] | null,
): PlanDish => ({
  id, name, name_hi, kind, prep_mins: mins, cost_paise: cost, color, fleck, shape,
  light: tags.includes('l'), protein: tags.includes('p'), in_season: false, paneer: tags.includes('n'),
  ...(side ? { side: { name: side[0], name_hi: side[1] } } : {}),
});
const nonveg = (d: Dish): Dish => ({ ...d, type: 'nonveg', regions: ['pan_indian'] });
const egg = (d: Dish): Dish => ({ ...d, type: 'egg', regions: ['pan_indian'] });
const CURRY: readonly Row[] = [['onion', 40], ['tomato', 40], ['ginger', 3], ['garlic', 4], ['green-chilli', 2], ...MASALA, ['coriander-leaves', 2]];

const NEW: readonly NewDish[] = [
  // Fish
  {
    plan: p('fish-curry', 'Fish curry', 'फिश करी', 'gravy', 35, 34000, '#D9782F', '#FBF3DD', 'bowl', 'p', ['rice and salad', 'चावल, सलाद']), base: 'rice',
    recipe: nonveg(dish('fish-curry', 'Fish Curry', 'फिश करी', 'gravy', 35, [['fish', 120], ['mustard-oil', 10], ['onion', 40], ['tomato', 40], ['ginger', 3], ['garlic', 3], ['green-chilli', 2], ['turmeric', 0.5], ['red-chilli-powder', 0.8], ['coriander-powder', 1.5], ['salt', 2], ['coriander-leaves', 2]])),
    steps: ['Rub the fish with haldi and salt. Leave it for 10 minutes.', 'Fry the fish lightly on both sides and set it aside. In the same oil, cook onion, ginger, tomato and masala.', 'Add water and simmer. Slide in the fish and cook for 6 to 8 minutes, until it flakes easily.'],
  },
  {
    plan: p('tawa-fish-fry', 'Tawa fish fry', 'तवा फिश फ्राई', 'dry', 25, 33000, '#C9682F', '#F0CE4E', 'flat', 'p', ['dal, rice and lemon', 'दाल, चावल, नींबू']), base: 'rice',
    recipe: nonveg(dish('tawa-fish-fry', 'Tawa Fish Fry', 'तवा फिश फ्राई', 'dry', 25, [['fish', 120], ['lemon', 0.25], ['ginger', 3], ['rava', 10], ['turmeric', 0.5], ['red-chilli-powder', 1], ['oil', 10], ['salt', 1.5]])),
    steps: ['Rub the fish with haldi, chilli, ginger, lemon and salt. Leave it for 10 minutes.', 'Coat it lightly in rava or besan.', 'Fry on a hot tawa for about 4 minutes a side, until it flakes easily.'],
  },
  {
    plan: p('mustard-fish', 'Mustard fish', 'सरसों वाली मछली', 'gravy', 30, 36500, '#E0B93A', '#6E9B4A', 'bowl', 'p', ['rice', 'चावल']), base: 'rice',
    recipe: nonveg(dish('mustard-fish', 'Mustard Fish', 'सरसों वाली मछली', 'gravy', 30, [['fish', 120], ['mustard-paste', 15], ['green-chilli', 2], ['mustard-oil', 12], ['turmeric', 0.5], ['salt', 1.5]])),
    steps: ['Rub the fish with haldi and salt, then fry it lightly.', 'Mix ground mustard, green chilli, haldi and a little water.', 'Simmer the mustard gravy, add the fish, and cook covered for 8 minutes, until it flakes easily.'],
  },
  // Chicken (the curry's recipe is packages/data's chicken-curry)
  {
    plan: p('chicken-curry', 'Chicken curry', 'चिकन करी', 'gravy', 45, 26000, '#B9502A', '#EBC25A', 'bowl', 'p', ['phulka and salad', 'फुल्का, सलाद']), base: 'roti',
    steps: ['Fry onions until brown. Add ginger, garlic, tomato and masala, and cook until the oil separates.', 'Add the chicken and stir on high heat for 5 minutes.', 'Add water, cover, and cook for 25 minutes, until there is no pink left near the bone.'],
  },
  {
    plan: p('chicken-keema-matar', 'Chicken keema matar', 'चिकन कीमा मटर', 'dry', 30, 28000, '#A8622F', '#7FA850', 'bowl', 'p', ['phulka', 'फुल्का']), base: 'roti',
    recipe: nonveg(dish('chicken-keema-matar', 'Chicken Keema Matar', 'चिकन कीमा मटर', 'dry', 30, [['chicken-keema', 100], ['green-peas', 30], ...CURRY])),
    steps: ['Fry onion, ginger, garlic and chilli until golden.', 'Add the keema and cook on high heat, breaking up the lumps.', 'Add tomato, peas, masala and a little water. Cover for 15 minutes, until no pink is left.'],
  },
  // Eggs (the bhurji's recipe is packages/data's egg-bhurji)
  {
    plan: p('egg-curry', 'Egg curry', 'अंडा करी', 'gravy', 30, 9000, '#C9582E', '#FBF3DD', 'bowl', 'p', ['rice or phulka', 'चावल या फुल्का']), base: 'rice',
    recipe: egg(dish('egg-curry', 'Egg Curry', 'अंडा करी', 'gravy', 30, [['eggs', 1.5], ...CURRY])),
    steps: ['Boil the eggs for 10 minutes, then peel them.', 'Cook onion, ginger, tomato and masala until the oil separates.', 'Add water, simmer for 5 minutes, then add the eggs.'],
  },
  {
    plan: p('egg-bhurji', 'Egg bhurji', 'अंडा भुर्जी', 'dry', 15, 7000, '#F0CE4E', '#D9643F', 'bowl', 'p', ['phulka or pav', 'फुल्का या पाव']), base: 'roti',
    steps: ['Fry onion, chilli and tomato until soft.', 'Add beaten eggs, haldi and salt.', 'Stir on a medium flame until the eggs are fully set.'],
  },
  // Prawns
  {
    plan: p('prawn-masala', 'Prawn masala', 'झींगा मसाला', 'gravy', 25, 39000, '#E0672F', '#6E9B4A', 'bowl', 'p', ['rice', 'चावल']), base: 'rice',
    recipe: nonveg(dish('prawn-masala', 'Prawn Masala', 'झींगा मसाला', 'gravy', 25, [['prawns', 100], ...CURRY])),
    steps: ['Clean the prawns and rub them with haldi and salt.', 'Cook onion, ginger, tomato and masala until thick.', 'Add the prawns and cook for 4 to 5 minutes, until they are pink and firm.'],
  },
  // Paneer (matar paneer is a plan dish already)
  {
    plan: p('paneer-pulao', 'Paneer pulao', 'पनीर पुलाव', 'dinner', 30, 9500, '#F2E0A8', '#EE8238', 'bowl', 'ln', ['raita', 'रायता']), base: 'none',
    recipe: dish('paneer-pulao', 'Paneer Pulao', 'पनीर पुलाव', 'dinner', 30, [['basmati-rice', 70], ['paneer', 40], ['onion', 25], ['green-peas', 20], ['carrot', 20], ['ghee', 6], ['cumin-seeds', 1], ['garam-masala', 0.4], ['salt', 1.5], ['curd', 50]], { counts_as_rice_meal: true }),
    steps: ['Fry the paneer cubes until lightly golden.', 'Fry whole spices, onion and vegetables in ghee.', 'Add soaked rice, water, salt and paneer. Cook covered until fluffy.'],
  },
  // Mushroom
  {
    plan: p('mushroom-matar', 'Mushroom matar', 'मशरूम मटर', 'gravy', 25, 5500, '#A9713F', '#7FA850', 'bowl', '', ['phulka', 'फुल्का']), base: 'roti',
    recipe: dish('mushroom-matar', 'Mushroom Matar', 'मशरूम मटर', 'gravy', 25, [['mushroom', 80], ['green-peas', 40], ['onion', 35], ['tomato', 40], ['ginger', 3], ['garlic', 3], ...MASALA]),
    steps: ['Cook onion, ginger and tomato into a thick masala.', 'Add peas and a little water, and cook until soft.', 'Add sliced mushrooms and cook for 8 minutes.'],
  },
  // For ways of eating
  {
    plan: p('sabudana-khichdi', 'Sabudana khichdi', 'साबूदाना खिचड़ी', 'breakfast', 20, 6000, '#F6F2E6', '#C98A4C', 'bowl', 'l', null), base: 'none',
    recipe: dish('sabudana-khichdi', 'Sabudana Khichdi', 'साबूदाना खिचड़ी', 'breakfast', 20, [['sabudana', 60], ['potato', 50], ['peanuts', 15], ['green-chilli', 2], ['cumin-seeds', 1], ['ghee', 8], ['lemon', 0.15], ['salt', 1.5], ['coriander-leaves', 2]]),
    steps: ['Soak the sabudana for 4 to 5 hours, until a pearl presses flat. Drain it well.', 'Fry jeera and green chilli in ghee, add diced boiled potato.', 'Add the sabudana, crushed peanuts and salt. Stir on a low flame for 5 minutes, until the pearls turn clear. Add lemon.'],
  },
  {
    plan: p('kuttu-poori-aloo', 'Kuttu poori, vrat aloo', 'कुट्टू पूरी, व्रत आलू', 'dinner', 35, 9000, '#A98A5A', '#7A5A34', 'bread', '', ['dahi', 'दही']), base: 'none',
    recipe: dish('kuttu-poori-aloo', 'Kuttu Poori with Vrat Aloo', 'कुट्टू पूरी, व्रत आलू', 'dinner', 35, [['kuttu-atta', 70], ['potato', 140], ['ghee', 18], ['green-chilli', 2], ['cumin-seeds', 1], ['salt', 2], ['curd', 50]]),
    steps: ['Boil potatoes, peel and mash one. Knead kuttu atta with the mashed potato, salt and a little water.', 'Fry jeera and green chilli in ghee, add the rest of the potatoes in pieces, with salt. Cook for 5 minutes.', 'Roll small, thick pooris between two sheets and fry them in hot ghee until crisp.'],
  },
  {
    plan: p('samak-rice-dahi', 'Samak rice with dahi', 'समा चावल, दही', 'dinner', 20, 7000, '#F2EBD2', '#6E9B4A', 'bowl', 'l', null), base: 'none',
    recipe: dish('samak-rice-dahi', 'Samak Rice with Dahi', 'समा चावल, दही', 'dinner', 20, [['samak-rice', 60], ['curd', 100], ['cumin-seeds', 1], ['ghee', 5], ['green-chilli', 1], ['salt', 1]]),
    steps: ['Wash the samak rice twice.', 'Fry jeera and green chilli in ghee, add the rice, salt and twice its water.', 'Cover and cook on a low flame for 12 minutes. Serve with dahi.'],
  },
  {
    plan: p('grilled-paneer', 'Grilled paneer', 'ग्रिल्ड पनीर', 'dry', 10, 6000, '#FBF3DD', '#C98A4C', 'bowl', 'pn', null), base: 'none',
    recipe: dish('grilled-paneer', 'Grilled Paneer', 'ग्रिल्ड पनीर', 'dry', 10, [['paneer', 60], ['oil', 3], ['black-pepper', 0.3], ['lemon', 0.1], ['salt', 0.5]]),
    steps: ['Cut the paneer into thick slices and season with salt and pepper.', 'Cook on a hot, lightly oiled tawa for 2 minutes a side, until golden. Squeeze lemon over.'],
  },
  {
    plan: p('rice-portion', 'Rice', 'चावल', 'dry', 15, 1200, '#FBF9F1', '#E6E1D0', 'bowl', '', null), base: 'none',
    recipe: dish('rice-portion', 'Plain Rice', 'चावल', 'dry', 15, [['rice', 60]]),
    steps: ['Wash the rice, then cook it with twice its water until soft.'],
  },
];

// ─── "No onion or garlic" versions, derived from each dish's own recipe ──────────────────────────

const ONION_GARLIC: ReadonlySet<string> = new Set(['onion', 'garlic']);
/** Dishes that are their onion (kanda poha, onion uttapam): no version without it, they need a choice. */
const ONION_LED: ReadonlySet<string> = new Set(['kanda-poha', 'uttapam']);
export const NO_OG_SUFFIX = '--no-og';

const DATA_IDS: ReadonlySet<string> = new Set(DATA_DISHES.map((d) => d.id));
/** New recipes, except where packages/data has since added the dish (prawn masala, sabudana khichdi): the dataset's wins. */
const NEW_RECIPES: readonly Dish[] = NEW.flatMap((n) => (n.recipe && !DATA_IDS.has(n.recipe.id) ? [n.recipe] : []));
/** Every recipe a plan can hold: the dataset, the design week's fixtures (plans saved before the real planner), the new ones. */
const ALL_RECIPES: readonly Dish[] = [...DATA_DISHES, ...PLACEHOLDER_DISHES, ...NEW_RECIPES];

/** The dish's recipe without onion or garlic, a pinch of hing instead. Null when it has none, or is its onion. */
function noOnionGarlic(r: Dish): Dish | null {
  if (ONION_LED.has(r.id) || !r.ingredients.some((x) => ONION_GARLIC.has(x.ingredient_id))) return null;
  const ingredients = r.ingredients.filter((x) => !ONION_GARLIC.has(x.ingredient_id));
  if (!ingredients.some((x) => x.ingredient_id === 'hing')) ingredients.push({ ingredient_id: 'hing', qty_per_serving: 0.05 });
  // The planner shows "Dal tadka, no onion or garlic" from this name (displayName drops brackets, so none here).
  return { ...r, id: `${r.id}${NO_OG_SUFFIX}`, name: `${r.name}, no onion or garlic`, name_hi: `${r.name_hi} (बिना प्याज़ लहसुन)`, no_onion_garlic: true, ingredients };
}
const NO_OG: readonly Dish[] = ALL_RECIPES.map(noOnionGarlic).filter((x): x is Dish => x !== null);

/** A plan dish's no-onion-or-garlic version, as the plan shows it. */
export const noOgPlan = (d: PlanDish): PlanDish =>
  ({ ...d, id: `${d.id}${NO_OG_SUFFIX}`, name: `${d.name}, no onion or garlic`, name_hi: `${d.name_hi} (बिना प्याज़ लहसुन)` });

// ─── What the rest of the app reads ───────────────────────────────────────────────────────────

/** How the plan draws the new dishes (name, colours, shape). Their kind and minutes come from the recipe. */
export const WANT_PLAN_DISHES: readonly PlanDish[] = NEW.map((n) => n.plan);
/**
 * Recipes the planner never plans or suggests (not in swaps, shuffle or new weeks), but a plan can
 * hold: the design week's fixtures, the new dishes, and every no-onion-or-garlic version.
 */
export const WANT_RECIPES: readonly Dish[] = [...PLACEHOLDER_DISHES, ...NEW_RECIPES, ...NO_OG];
export const WANT_BASE: Readonly<Record<string, Base>> = Object.fromEntries(NEW.map((n) => [n.plan.id, n.base]));
const OG_STEP = 'Leave out the onion and garlic; add a pinch of hing to the hot oil instead.';
export const WANT_STEPS: Readonly<Record<string, readonly string[]>> = Object.fromEntries(NEW.map((n) => [n.plan.id, n.steps]));
/** Steps for a no-onion-or-garlic version: the dish's own steps, after one line on what to leave out. */
export const noOgSteps = (steps: readonly string[]): readonly string[] => (steps.length ? [OG_STEP, ...steps] : []);

// ─── "I want to eat" ───────────────────────────────────────────────────────────────────────────

export type FoodKey = 'fish' | 'chicken' | 'egg' | 'prawn' | 'paneer' | 'mushroom';
export interface Food {
  label: string;
  /** "Fish, coming up" */
  title: string;
  tint: string;
  /** Inner SVG markup (viewBox 0 0 64 64), from the design. */
  pic: string;
  /** Meat, fish or egg: a veg household gets it only in the meal it picks. */
  nonveg: boolean;
  dishes: readonly string[];
}

export const FOODS: Readonly<Record<FoodKey, Food>> = {
  fish: { label: 'Fish', title: 'Fish, coming up', tint: '#C5D9F2', nonveg: true, dishes: ['fish-curry', 'tawa-fish-fry', 'mustard-fish'],
    pic: '<path d="M46 32 60 20v24z" fill="#5F86B8"/><path d="M4 32C12 14 38 12 50 32 38 52 12 50 4 32z" fill="#7FA3CF"/><path d="M4 32C12 50 38 52 50 32z" fill="#DCE8F5"/><circle cx="15" cy="29" r="3" fill="#14140F"/><path d="M25 22c4 5 4 15 0 20" stroke="#5F86B8" stroke-width="2.5" fill="none" stroke-linecap="round"/>' },
  chicken: { label: 'Chicken', title: 'Chicken, coming up', tint: '#FAD2BC', nonveg: true, dishes: ['chicken-curry', 'chicken-keema-matar'],
    pic: '<path d="M38 38 52 52" stroke="#FBF5E3" stroke-width="7" stroke-linecap="round"/><circle cx="55" cy="50" r="5" fill="#FBF5E3"/><circle cx="50" cy="55" r="5" fill="#FBF5E3"/><path d="M10 26C8 12 24 4 36 12c10 7 10 20 4 27-8 8-28 4-30-13z" fill="#B9622F"/><path d="M17 23c0-6 7-10 13-8" stroke="#E09A62" stroke-width="4" fill="none" stroke-linecap="round"/>' },
  egg: { label: 'Eggs', title: 'Eggs, coming up', tint: '#F6E2A0', nonveg: true, dishes: ['egg-bhurji', 'egg-curry'],
    pic: '<path d="M24 12c9 0 16 14 16 24a16 15 0 0 1-32 0c0-10 7-24 16-24z" fill="#FFFDF5"/><ellipse cx="42" cy="42" rx="17" ry="14" fill="#FFFFFF"/><circle cx="42" cy="41" r="7.5" fill="#F2B632"/>' },
  prawn: { label: 'Prawns', title: 'Prawns, coming up', tint: '#F9DCCB', nonveg: true, dishes: ['prawn-masala'],
    pic: '<path d="M46 14C22 8 8 24 14 40c4 10 16 12 24 8" stroke="#EE8238" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M24 12l5 12M13 24l12 5M11 38l13-2M22 50l5-11" stroke="#C9581F" stroke-width="2.5"/><path d="M38 48l12 8M38 48l14 0" stroke="#C9581F" stroke-width="4" stroke-linecap="round"/><circle cx="45" cy="13" r="2.4" fill="#14140F"/>' },
  paneer: { label: 'Paneer', title: 'Paneer, coming up', tint: '#E3F1DA', nonveg: false, dishes: ['matar-paneer', 'paneer-pulao'],
    pic: '<path d="M8 28 34 16l22 9-27 13z" fill="#FFFDF5"/><path d="M8 28l21 10v16L8 43z" fill="#EFE6CC"/><path d="M29 38l27-13v16L29 54z" fill="#F7F0DC"/>' },
  mushroom: { label: 'Mushroom', title: 'Mushroom, coming up', tint: '#E8E0D2', nonveg: false, dishes: ['mushroom-matar'],
    pic: '<path d="M24 32h16l3 20c-6 5-16 5-22 0z" fill="#FBF5E3"/><path d="M6 34C6 16 20 8 32 8s26 8 26 26c-14 5-38 5-52 0z" fill="#A9713F"/><circle cx="22" cy="22" r="4" fill="#D9B68A"/><circle cx="38" cy="18" r="3.5" fill="#D9B68A"/><circle cx="46" cy="28" r="3" fill="#D9B68A"/>' },
};

/** matar-paneer goes on phulka (a plan dish, so it isn't in NEW). */
export const baseOfWant = (id: string): Base => WANT_BASE[id] ?? 'roti';

// ─── "I eat a certain way" ─────────────────────────────────────────────────────────────────────

export type WayKeyP = 'protein' | 'light' | 'sugar' | 'jain' | 'vrat' | 'gluten';
export type MealSlotP = 'breakfast' | 'lunch' | 'snack' | 'dinner';

/** For everyone: a dish → its replacement, or a whole meal by slot (vrat). For me: an add-on dish, or a note. */
export interface Way {
  label: string;
  hint: string;
  title: string;
  /** Shown under the changes, word for word. */
  care?: string;
  /** The rule checks every remaining meal; one that breaks it and has no replacement "Needs your choice". */
  check: 'onion_garlic' | 'gluten' | 'vrat' | null;
  /** Everyone: dish id → replacement dish id. */
  swap: Readonly<Record<string, string>>;
  /** Everyone, whole meals (vrat): slot → replacement standalone dish id. */
  meal?: Readonly<Partial<Record<MealSlotP, string>>>;
  /** Everyone: phulka → rice, where only the base breaks the rule (gluten). */
  riceForRoti?: boolean;
  /** Just me: dish id → an add-on for one plate, or a note (nothing extra to buy). */
  me: Readonly<Record<string, { addon: string } | { note: string }>>;
  /** Just me, whole meals (vrat): slot → add-on. */
  meMeal?: Readonly<Partial<Record<MealSlotP, string>>>;
}

const G_SWAP: Readonly<Record<string, string>> = {
  'upma': 'kanda-poha', 'bread-upma': 'kanda-poha', 'gobhi-paratha': 'besan-chilla', 'aloo-paratha': 'moong-dal-chilla', 'methi-paratha': 'besan-chilla',
  'dal-paratha': 'moong-dal-chilla', 'poori-sabzi': 'moong-dal-chilla', 'sattu-paratha': 'moong-dal-khichdi', 'veg-hakka-noodles': 'veg-pulao',
  'pav-bhaji': 'veg-pulao', 'tomato-soup': 'moong-dal-khichdi', 'veg-sandwich': 'veg-pulao', 'khakhra-chai': 'chai-makhana', 'tawa-fish-fry': 'fish-curry',
};

export const WAYS: Readonly<Record<WayKeyP, Way>> = {
  protein: {
    label: 'High protein', hint: 'For the gym, or just feeling fuller', title: 'More protein', check: null,
    swap: { 'upma': 'sprouts-poha', 'kanda-poha': 'sprouts-poha', 'bread-upma': 'moong-dal-chilla', 'poori-sabzi': 'dal-paratha', 'kadhi-pakora': 'kala-chana', 'veg-hakka-noodles': 'soya-pulao', 'tomato-soup': 'moong-dal-khichdi', 'veg-pulao': 'soya-pulao', 'poha-chivda': 'bhuna-chana', 'masala-chaas': 'sprouts-chaat', 'guava-orange': 'peanut-chaat' },
    me: { 'upma': { addon: 'sprouts-chaat' }, 'kanda-poha': { addon: 'sprouts-chaat' }, 'poori-sabzi': { addon: 'sprouts-chaat' }, 'kadhi-pakora': { addon: 'grilled-paneer' }, 'veg-hakka-noodles': { addon: 'soya-chunks-curry' }, 'tomato-soup': { addon: 'grilled-paneer' }, 'veg-pulao': { addon: 'grilled-paneer' } },
  },
  light: {
    label: 'Lighter meals', hint: 'Easy on the stomach, less fried food', title: 'Lighter meals', check: null,
    swap: { 'sattu-paratha': 'palak-khichdi', 'kadhi-pakora': 'moong-dal', 'veg-hakka-noodles': 'tomato-soup', 'poori-sabzi': 'kanda-poha', 'aloo-paratha': 'moong-dal-chilla', 'pav-bhaji': 'moong-dal-khichdi', 'dum-aloo': 'aloo-matar', 'masala-dosa': 'idli' },
    me: { 'sattu-paratha': { addon: 'moong-dal' }, 'kadhi-pakora': { note: 'Kadhi without pakora for you' }, 'veg-hakka-noodles': { addon: 'tomato-soup' }, 'poori-sabzi': { note: 'Two pooris, more sabzi for you' }, 'pav-bhaji': { note: 'Bhaji with one pav for you' } },
  },
  sugar: {
    label: 'Diabetes-friendly', hint: 'Less white rice, maida and sugar', title: 'Diabetes-friendly', check: null,
    care: 'This is general guidance, not medical advice. Follow what your doctor told you, especially if you take medicine for it.',
    swap: { 'upma': 'moong-dal-chilla', 'kanda-poha': 'moong-dal-chilla', 'poori-sabzi': 'besan-chilla', 'bread-upma': 'besan-chilla', 'kadhi-pakora': 'lobia', 'veg-hakka-noodles': 'mixed-veg-curry', 'pav-bhaji': 'mixed-veg-curry', 'veg-pulao': 'palak-khichdi', 'veg-sandwich': 'moong-dal-chilla' },
    me: { 'upma': { addon: 'moong-dal-chilla' }, 'kadhi-pakora': { note: 'Kadhi with phulka, no rice, for you' }, 'veg-hakka-noodles': { addon: 'grilled-paneer' }, 'poori-sabzi': { note: 'One poori, more sabzi for you' } },
  },
  jain: {
    label: 'No onion or garlic', hint: 'Every day, or only on some days', title: 'No onion or garlic', check: 'onion_garlic',
    care: 'Root vegetables stay in. If you avoid those too, choose Jain in your food settings.',
    // Filled below: every dish with a no-onion-or-garlic version swaps to it.
    swap: {}, me: {},
  },
  vrat: {
    label: 'Vrat food', hint: 'For a fasting day', title: 'Vrat food', check: 'vrat',
    care: 'Rules differ from home to home, so change anything your family doesn’t eat.',
    swap: {}, meal: { breakfast: 'sabudana-khichdi', lunch: 'kuttu-poori-aloo', snack: 'chai-makhana', dinner: 'samak-rice-dahi' },
    me: {}, meMeal: { breakfast: 'sabudana-khichdi', lunch: 'kuttu-poori-aloo', dinner: 'samak-rice-dahi' },
  },
  gluten: {
    label: 'No gluten', hint: 'No atta, maida or rava', title: 'No gluten', check: 'gluten', riceForRoti: true,
    care: 'If you have coeliac disease, check every label. Hing is often mixed with wheat flour, and besan can be too.',
    swap: G_SWAP,
    me: Object.fromEntries(Object.entries(G_SWAP).map(([k, v]) => [k, { addon: v }])),
  },
};
// The no-onion-or-garlic versions, for everyone; for one person, a note (their portion made separately).
for (const x of NO_OG) {
  const from = x.id.slice(0, -NO_OG_SUFFIX.length);
  const name = (WANT_PLAN_DISHES.find((d) => d.id === from)?.name ?? x.name.split(',')[0]!).replace(/\s*\([^)]*\)/g, '').replace(/ with Dahi$/, '');
  (WAYS.jain.swap as Record<string, string>)[from] = x.id;
  (WAYS.jain.me as Record<string, { note: string }>)[from] = { note: `Your ${name.toLowerCase()}, made without onion or garlic` };
}

/** Dishes only the vrat way of eating puts in a plan: their salad has no onion. */
export const VRAT_MEALS: ReadonlySet<string> = new Set(['kuttu-poori-aloo', 'samak-rice-dahi']);

/** Fits the vrat rule: only these ingredients (a common North Indian vrat; homes differ, as the note says). */
export const VRAT_OK: ReadonlySet<string> = new Set([
  'sabudana', 'kuttu-atta', 'samak-rice', 'potato', 'peanuts', 'makhana', 'milk', 'curd', 'paneer', 'ghee', 'sugar', 'tea', 'banana', 'apple',
  'guava', 'orange', 'cumin-seeds', 'black-pepper', 'green-chilli', 'ginger', 'coriander-leaves', 'lemon', 'salt', 'shakarkandi', 'coconut', 'cucumber',
]);
/** Gluten beyond the dataset's allergen tags. */
export const GLUTEN_EXTRA: ReadonlySet<string> = new Set(['khakhra']);

// ─── Typing: English, Hindi and Hinglish words, matched locally (no AI call) ─────────────────────

export const WORDS: readonly { kind: 'food' | 'way'; key: FoodKey | WayKeyP; re: RegExp }[] = [
  { kind: 'food', key: 'fish', re: /fish|machli|machhli|macchi|machi|maach|मछली/i },
  { kind: 'food', key: 'prawn', re: /prawn|shrimp|jhinga|chingri|झींगा/i },
  { kind: 'food', key: 'chicken', re: /chicken|murg|murgh|keema|kheema|चिकन|मुर्ग/i },
  { kind: 'food', key: 'egg', re: /\begg|anda|ande|omelette|bhurji|अंडा|अंडे/i },
  { kind: 'food', key: 'paneer', re: /paneer|panir|पनीर/i },
  { kind: 'food', key: 'mushroom', re: /mushroom|khumb|khumbi|मशरूम/i },
  { kind: 'way', key: 'protein', re: /protein|gym|muscle|प्रोटीन/i },
  { kind: 'way', key: 'gluten', re: /gluten|celiac|coeliac|wheat ?free|ग्लूटेन/i },
  { kind: 'way', key: 'vrat', re: /vrat|\bfast(ing)?\b|upvas|upwas|navratri|ekadashi|व्रत|उपवास/i },
  { kind: 'way', key: 'jain', re: /onion|garlic|jain|satvik|sattvic|pyaz|pyaaz|lehsun|lahsun|प्याज|लहसुन/i },
  { kind: 'way', key: 'sugar', re: /diabet|sugar|madhumeh|मधुमेह|शुगर/i },
  { kind: 'way', key: 'light', re: /light|halka|stomach|\bpet\b|हल्का/i },
];
