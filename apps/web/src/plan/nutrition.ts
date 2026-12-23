/**
 * Calories and protein of a meal, for one adult, to tell one dish from another. Estimates from the recipe
 * (Indian food composition tables), never tracked, added up over a day or set against a goal: this is
 * not a nutrition product (CLAUDE.md, What NOT to build).
 */
import { accompanimentsFor, mealBaseId, mealDishIds, perUnitRecipe, type Meal } from '@mealapp/core';
import { CALORIES, type DishIngredient } from '@mealapp/data';
import { WANT_CALORIES } from '@/wants/placeholder';
import { catalogue as cat } from './planner-source';

export interface Nutrition {
  kcal: number;
  protein_g: number;
}

const NONE: Nutrition = { kcal: 0, protein_g: 0 };
const plus = (a: Nutrition, b: Nutrition): Nutrition => ({ kcal: a.kcal + b.kcal, protein_g: a.protein_g + b.protein_g });

/** Per 100 g or ml, or per piece. Undefined: not in the tables (a test keeps every seeded ingredient in them). */
export const caloriesOf = (id: string): number | undefined => CALORIES[id] ?? WANT_CALORIES[id];

function sum(rows: readonly DishIngredient[]): Nutrition {
  return rows.reduce((n, x) => {
    const i = cat.ingredients.get(x.ingredient_id);
    if (!i) return n;
    // Quantities are as bought; what is eaten is less the peel and bones. A piece's figures are already for what is eaten.
    const k = i.base_unit === 'piece' ? x.qty_per_serving : (x.qty_per_serving * i.yield_factor) / 100;
    return plus(n, { kcal: k * (caloriesOf(i.id) ?? 0), protein_g: k * i.protein_g_per_100 });
  }, NONE);
}

const cache = new Map<string, Nutrition>();

/** One adult's helping of a dish, without its rice, bread or sides. Null when there is no such dish. */
export function dishFacts(id: string): Nutrition | null {
  const known = cache.get(id);
  if (known) return known;
  const d = cat.dishes.get(id);
  if (!d) return null;
  const n = sum(perUnitRecipe(d, cat));
  cache.set(id, n);
  return n;
}

/** The whole meal: its dishes, rice or bread, and what comes with it. Leftovers: null (nobody knows what is left). */
export function mealNutrition(meal: Meal): Nutrition | null {
  if (meal.shape === 'leftovers') return null;
  const base = mealBaseId(meal);
  return [
    ...mealDishIds(meal).map((id) => dishFacts(id) ?? NONE),
    sum((base && cat.bases.get(base)?.ingredients) || []),
    ...accompanimentsFor(meal, cat).map((id) => sum(cat.accompaniments.get(id)!.ingredients)),
  ].reduce(plus, NONE);
}

/** To the nearest ten: the figures are no more exact than that. */
export const roundCalories = (kcal: number): number => Math.round(kcal / 10) * 10;
