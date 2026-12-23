/**
 * Where a household's own recipe replaces the app's: the grocery list, "what's at home", the
 * ingredients shown, the cooking steps and the cook's message. A recipe is used only while it is
 * switched on; off, it stays saved and the app's recipe is used.
 */
import type { DishIngredient } from '@mealapp/data';
import { CATALOGUE } from '@/groceries/build-list';
import { catalogueIngredients } from '@/home/dishes';
import type { OwnSteps } from '@/home/cooking';
import { ht } from '@/i18n/home';
import { ingredientOf, isNotBought, quantityOf } from './match';
import { scaleLine, stepHasAmount } from './scale';
import type { MyRecipe } from './types';

type Recipes = Readonly<Record<string, MyRecipe>>;

export const activeRecipe = (recipes: Recipes, dishId: string): MyRecipe | null => {
  const r = recipes[dishId];
  return r && r.on ? r : null;
};

export interface ReadLine {
  line: string;
  /** The grocery item it names, or null (not on the shopping list). */
  id: string | null;
  /** How much, in the item's base unit, for the whole recipe; null when no amount is written. */
  qty: number | null;
  /** Water and the like: never bought. */
  free: boolean;
}

/** Each ingredient line, matched to the shopping list. */
export function readLines(lines: readonly string[]): ReadLine[] {
  return lines.map((line) => {
    if (isNotBought(line)) return { line, id: null, qty: null, free: true };
    const id = ingredientOf(line);
    const ing = id ? CATALOGUE.ingredients.get(id) : undefined;
    if (!id || !ing) return { line, id: null, qty: null, free: false };
    return { line, id, qty: quantityOf(line, id, ing.base_unit), free: false };
  });
}

/** Lines that won't be on the shopping list: the household buys those themselves. */
export const unmatchedLines = (lines: readonly string[]) => readLines(lines).filter((l) => !l.id && !l.free).map((l) => l.line);

/**
 * A recipe's ingredients per person, the shape the grocery list takes. A line with no amount
 * ("Hing") takes the app's amount for that item when its recipe has one, else the least that
 * still buys one pack: an amount is never made up to look exact.
 */
export function recipeIngredients(r: MyRecipe): DishIngredient[] {
  const app = new Map((CATALOGUE.dishes.get(r.dish_id)?.ingredients ?? []).map((x) => [x.ingredient_id, x.qty_per_serving]));
  const totals = new Map<string, number>();
  for (const l of readLines(r.ingredients)) {
    if (!l.id) continue;
    const perPerson = l.qty !== null ? l.qty / r.serves : app.get(l.id) ?? 1;
    totals.set(l.id, (totals.get(l.id) ?? 0) + perPerson);
  }
  return [...totals].map(([ingredient_id, qty_per_serving]) => ({ ingredient_id, qty_per_serving }));
}

/** For buildGroceryList: a dish's ingredients from the household's recipe, while it is on. */
export function recipeForList(recipes: Recipes): (dishId: string) => DishIngredient[] | null {
  return (dishId) => {
    const r = activeRecipe(recipes, dishId);
    if (!r) return null;
    const own = recipeIngredients(r);
    return own.length ? own : null;
  };
}

/** Ingredient ids a dish uses: the household's recipe when it is on, else the app's. */
export function ingredientsOfFor(recipes: Recipes): (dishId: string) => string[] {
  return (dishId) => {
    const r = activeRecipe(recipes, dishId);
    if (!r) return catalogueIngredients(dishId);
    const ids = recipeIngredients(r).map((x) => x.ingredient_id);
    return ids.length ? ids : catalogueIngredients(dishId);
  };
}

/** Ingredient lines adjusted from the recipe's number of people to the household's. */
export const scaledIngredients = (r: MyRecipe, people: number) => r.ingredients.map((l) => scaleLine(l, r.serves, people));

/**
 * Steps as written. Amounts inside a step are never changed: when the recipe is being adjusted
 * and a step has one, the step gets a note saying who that amount is for.
 */
export function stepsWithNotes(r: MyRecipe, people: number): { text: string; note?: string }[] {
  return r.steps.map((text) => (r.serves !== people && stepHasAmount(text) ? { text, note: ht('rec.step_note', { n: r.serves }) } : { text }));
}

/** For cooking mode and the cook's message: the household's recipe, adjusted, while it is on. */
export function ownStepsFor(recipes: Recipes, people: number): (dishId: string) => OwnSteps | null {
  return (dishId) => {
    const r = activeRecipe(recipes, dishId);
    return r ? { ingredients: scaledIngredients(r, people), steps: stepsWithNotes(r, people) } : null;
  };
}
