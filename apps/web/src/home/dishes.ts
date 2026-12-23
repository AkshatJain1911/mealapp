/**
 * What Today needs to know about a dish beyond the plan: its ingredients (from the same catalogue the
 * grocery list uses, or the household's own recipe when it is on), what spoils, moods and steps.
 */
import { CATALOGUE } from '@/groceries/build-list';
import { displayOf } from '@/groceries/catalog';
import { low } from '@/groceries/text';
import type { PlanDish } from '@/plan/types';
import { REFERENCE_STEPS } from './steps/reference-steps';
import { MORE_STEPS } from './steps/more-steps';
import { PLACEHOLDER_STEPS } from './steps/placeholder-steps';
import { NO_OG_SUFFIX, WANT_STEPS, noOgSteps } from '@/wants/placeholder';

export type Mood = 'all' | 'quick' | 'light' | 'spicy';
export const MOODS: readonly Mood[] = ['all', 'quick', 'light', 'spicy'];

/** Quick: 20 minutes or less (hands-on, the plan's PLACEHOLDER times). */
export const QUICK_MINS = 20;

/**
 * PLACEHOLDER: which dishes count as spicy. Not in the dataset; a guess for the mood filter. Replace
 * with a dish attribute when the dataset has one.
 */
export const SPICY: ReadonlySet<string> = new Set([
  'besan-chilla', 'aloo-paratha', 'gobhi-paratha', 'poori-sabzi', 'bread-upma', 'uttapam',
  'rajma', 'kala-chana', 'lobia', 'urad-dal', 'kadhi-pakora',
  'aloo-shimla-mirch', 'jeera-aloo', 'paneer-bhurji', 'soya-chunks-curry', 'dum-aloo', 'matar-paneer',
  'sattu-paratha', 'veg-hakka-noodles', 'pav-bhaji', 'masala-dosa',
  'peanut-chaat', 'sprouts-chaat', 'kala-chana-chaat', 'masala-corn',
  // The dataset's dishes.
  'masala-omelette', 'egg-bhurji', 'ghugni', 'chole', 'sambar', 'rasam', 'pithla',
  'matki-usal', 'bharli-vangi', 'aloo-dum', 'urulai-roast', 'sev-tameta', 'litti-chokha', 'misal-pav',
  'bisi-bele-bath', 'veg-biryani', 'masale-bhat', 'chicken-curry', 'kadai-chicken', 'kolhapuri-chicken', 'chicken-chettinad',
  'hyderabadi-chicken-biryani', 'chilli-chicken', 'keema-matar', 'mutton-curry', 'prawn-masala', 'goan-fish-curry', 'kerala-fish-curry',
  'fish-fry', 'shorshe-maach', 'egg-curry', 'kerala-egg-roast', 'goan-egg-curry', 'bhel', 'jhal-muri',
  'aloo-chaat',
]);

export function fitsMood(d: PlanDish, mood: Mood): boolean {
  if (mood === 'quick') return d.prep_mins <= QUICK_MINS;
  if (mood === 'light') return d.light;
  if (mood === 'spicy') return SPICY.has(d.id);
  return true;
}

/**
 * Cooking steps: the design's for 16 dishes, PLACEHOLDER for the rest (and for dishes picked in "Want
 * something specific?"). A no-onion-or-garlic version is its dish's steps after one line on what to
 * leave out. Empty for the leftovers night.
 */
export function appSteps(id: string): readonly string[] {
  if (id.endsWith(NO_OG_SUFFIX)) return noOgSteps(appSteps(id.slice(0, -NO_OG_SUFFIX.length)));
  return REFERENCE_STEPS[id] ?? PLACEHOLDER_STEPS[id] ?? MORE_STEPS[id] ?? WANT_STEPS[id] ?? [];
}

/** Ingredient ids in the catalogue recipe (as bought). */
export function catalogueIngredients(id: string): string[] {
  return CATALOGUE.dishes.get(id)?.ingredients.map((i) => i.ingredient_id) ?? [];
}

export function baseIngredients(baseId: string | undefined): string[] {
  if (!baseId) return [];
  return CATALOGUE.bases.get(baseId)?.ingredients.map((i) => i.ingredient_id) ?? [];
}

const ing = (id: string) => CATALOGUE.ingredients.get(id);

/** Bought weekly, but keep for two weeks or more in a kitchen. */
const LONG_KEEPERS: ReadonlySet<string> = new Set(['potato', 'onion', 'garlic', 'ginger']);

/** Spoils within the week: fresh vegetables, herbs, dairy, paneer, bread (not potatoes, onions, garlic, ginger). */
export function spoils(id: string): boolean {
  const i = ing(id);
  if (!i || LONG_KEEPERS.has(id)) return false;
  return i.cadence === 'weekly' && (i.category === 'perishable' || i.category === 'dairy');
}

/** Oil, salt, masalas: what the grocery screen calls basics. */
export function isBasic(id: string): boolean {
  const i = ing(id);
  return !!i && displayOf(i).section === 'basic';
}

/** Keeps for weeks: atta, rice, dal, oil, masalas (monthly cadence) and basics. */
export function keeps(id: string): boolean {
  const i = ing(id);
  return !!i && (i.cadence === 'monthly' || isBasic(id));
}

/** "cauliflower", "moong dal": the shopper name, lowercased. */
export function ingredientName(id: string): string {
  const i = ing(id);
  return i ? low(displayOf(i).name.replace(/\s*\(.*\)\s*/, '')) : id;
}

/** One pack at the dataset's estimated price, paise. An ESTIMATE: shown as "about". */
export function packCost(id: string): number {
  return CATALOGUE.prices.get(id)?.pack_price_paise ?? 0;
}
