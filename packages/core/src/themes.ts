import type { Dish, MealSlot } from '@mealapp/data';
import type { Catalogue, Household, Meal, Theme, Weekday } from './types';
import { DEFAULT_LEFTOVERS_DAY, DEFAULT_THEMES } from './types';
import { lightSlot, mainSlot } from './household';
import { primaryGroup } from './quantities';

/** Themes: household overrides on top of the defaults, then per-plan overrides on top of that. */
export function themeFor(
  day: Weekday, h: Pick<Household, 'themes'>, override?: Partial<Record<Weekday, Theme | null>>,
): Theme | null {
  if (override && day in override) return override[day] ?? null;
  if (h.themes && day in h.themes) return h.themes[day] ?? null;
  return DEFAULT_THEMES[day];
}

export const leftoversDayFor = (h: Pick<Household, 'leftovers_day'>): Weekday | null =>
  h.leftovers_day === undefined ? DEFAULT_LEFTOVERS_DAY : h.leftovers_day;

/**
 * Which sittings a theme is aimed at. Dal-chawal takes the main meal; the weekend special the main meal or breakfast; one-pot,
 * paratha and fun nights take the light meal (falling back to the main meal for households that plan
 * only one of lunch or dinner; stuffed paratha falls back to breakfast first). Protein can land anywhere.
 */
export function themeSlots(theme: Theme, h: Pick<Household, 'slots'>): MealSlot[] {
  const main = mainSlot(h);
  const light = lightSlot(h);
  const one = (s: MealSlot | undefined): MealSlot[] => (s ? [s] : []);
  switch (theme) {
    case 'dal':
      return one(main);
    case 'special':
      // A weekend morning of chole bhature or luchi-alur dom is the day's special, as in real homes;
      // the main meal still is when breakfast isn't. One wet pulse dish a day keeps it to one of them.
      return h.slots.includes('breakfast') ? [...one(main), 'breakfast'] : one(main);
    case 'protein':
      return [...one(main), ...one(light)];
    case 'stuffed_paratha':
      return one(light ?? (h.slots.includes('breakfast') ? 'breakfast' : main));
    case 'one_pot':
    case 'fun':
      return one(light ?? main);
  }
}

export const isProteinDish = (d: Dish, cat: Catalogue): boolean =>
  d.ingredients.some((x) => x.ingredient_id === 'soya-chunks') ||
  ['paneer', 'egg', 'meat', 'fish'].includes(primaryGroup(d, cat) ?? '');

/** Does this meal carry the theme? `dishes` are the meal's dishes, dal first. */
export function themeMatches(theme: Theme, meal: Meal, dishes: readonly Dish[], cat: Catalogue): boolean {
  switch (theme) {
    case 'dal': {
      // Dal-chawal: an everyday dal on rice. Rajma and chole are not "dal day".
      if (meal.shape !== 'thali') return false;
      const base = cat.bases.get(meal.base_id);
      return base?.kind === 'rice' && dishes[0]!.weight !== 'heavy';
    }
    case 'one_pot': return meal.shape === 'standalone' && dishes[0]!.tags.includes('one_pot');
    case 'stuffed_paratha': return meal.shape === 'standalone' && dishes[0]!.tags.includes('stuffed_paratha');
    case 'fun': return dishes.some((d) => d.tags.includes('fun'));
    case 'special': return dishes.some((d) => d.tags.includes('special') || d.occasion);
    case 'protein': return dishes.some((d) => isProteinDish(d, cat));
  }
}

/** Whether any dish in the pool can carry the theme at all (diet and caps aside). */
export function themeServable(theme: Theme, pool: readonly Dish[], cat: Catalogue): boolean {
  return pool.some((d) => {
    switch (theme) {
      case 'dal': return d.course === 'dal' && d.bases.includes('rice') && d.weight !== 'heavy';
      case 'one_pot': case 'stuffed_paratha': return d.texture === 'standalone' && d.tags.includes(theme);
      case 'fun': return d.tags.includes('fun');
      case 'special': return d.tags.includes('special') || d.occasion;
      case 'protein': return isProteinDish(d, cat);
    }
  });
}
