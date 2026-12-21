import type { Allergen, DishIngredient, Ingredient, PriceSeed } from './schema';

/** Anything with an ingredient list: a Dish or a Base. */
export type Recipe = { readonly ingredients: readonly DishIngredient[] };

export type IngredientIndex = ReadonlyMap<string, Ingredient>;

export const indexIngredients = (list: readonly Ingredient[]): IngredientIndex => new Map(list.map((i) => [i.id, i]));

function get(idx: IngredientIndex, id: string): Ingredient {
  const ing = idx.get(id);
  if (!ing) throw new Error(`Unknown ingredient '${id}'`);
  return ing;
}

/** Protein per serving, derived from ingredients. protein_g_per_100 is per piece for 'piece' units. */
export function dishProteinPerServing(dish: Recipe, idx: IngredientIndex): number {
  let g = 0;
  for (const { ingredient_id, qty_per_serving } of dish.ingredients) {
    const ing = get(idx, ingredient_id);
    g += ing.base_unit === 'piece' ? qty_per_serving * ing.protein_g_per_100 : (qty_per_serving / 100) * ing.protein_g_per_100;
  }
  return Math.round(g * 10) / 10;
}

export function dishAllergens(dish: Recipe, idx: IngredientIndex): Allergen[] {
  const set = new Set<Allergen>();
  for (const di of dish.ingredients) for (const a of get(idx, di.ingredient_id).allergens) set.add(a);
  return [...set].sort();
}

/**
 * DEV/QA ONLY: marginal ingredient cost of one serving, ignoring pack rounding and staple amortisation.
 * Real costing (packs, monthly vs weekly, household scaling) belongs in @mealapp/core.
 * Returns integer paise; the fractional intermediate never leaves this function.
 */
export function marginalServingPaise(dish: Recipe, prices: ReadonlyMap<string, PriceSeed>): number {
  let p = 0;
  for (const { ingredient_id, qty_per_serving } of dish.ingredients) {
    const price = prices.get(ingredient_id);
    if (!price) throw new Error(`No price for '${ingredient_id}'`);
    p += (qty_per_serving * price.pack_price_paise) / price.pack_size;
  }
  return Math.round(p);
}
