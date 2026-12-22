import type { Dish, Season } from '@mealapp/data';
import type { Catalogue } from './types';
import { primaryGroup } from './quantities';

/** Winter Nov–Feb, summer Mar–Jun, monsoon Jul–Oct (North Indian produce calendar). */
export function seasonOf(isoDate: string): Season {
  const m = Number(isoDate.slice(5, 7));
  if (m >= 11 || m <= 2) return 'winter';
  if (m <= 6) return 'summer';
  return 'monsoon';
}

/** A vegetable counts toward a dish's season only when it is a real part of the plate, not a garnish. */
const SEASONAL_MIN_G = 40;

/**
 * +1 in season, −1 out of season, 0 when the dish has no seasonal vegetable. Only vegetable-led dishes
 * (sabzis, and standalones like gobhi paratha) are seasonal: lauki in a chana dal does not make the
 * dal a summer dish.
 */
export function seasonFit(dish: Dish, season: Season, cat: Catalogue): -1 | 0 | 1 {
  if (dish.texture !== 'standalone' && primaryGroup(dish, cat) !== 'vegetable') return 0;
  const tagged = dish.ingredients
    .filter((x) => x.qty_per_serving >= SEASONAL_MIN_G)
    .map((x) => cat.ingredients.get(x.ingredient_id)?.seasons)
    .filter((s): s is Season[] => s !== undefined && s.length > 0);
  if (tagged.length === 0) return 0;
  return tagged.every((s) => s.includes(season)) ? 1 : -1;
}

/**
 * False when the dish is led by produce that is not sold out of its season at all (Ingredient.season_only:
 * sarson), so sarson ka saag never lands on a June weekend. A hard rule, unlike seasonFit's weighting.
 */
export function availableInSeason(dish: Dish, season: Season, cat: Catalogue): boolean {
  return dish.ingredients.every((x) => {
    const i = cat.ingredients.get(x.ingredient_id);
    return !i?.season_only || x.qty_per_serving < SEASONAL_MIN_G || (i.seasons ?? []).includes(season);
  });
}
