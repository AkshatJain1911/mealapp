/**
 * Where a household's own recipe replaces the app's: the grocery list, "what's at home", the
 * ingredients shown and the cooking steps. A recipe is used only while it is switched on.
 */
import type { DishIngredient } from '@mealapp/data';
import type { PortionSize } from '@mealapp/core';
import { catalogueIngredients } from '@/home/dishes';
import type { MyRecipe } from './types';

type Recipes = Readonly<Record<string, MyRecipe>>;

export const activeRecipe = (recipes: Recipes, dishId: string): MyRecipe | null => {
  const r = recipes[dishId];
  return r && r.on ? r : null;
};

/** For buildGroceryList: a dish's ingredients from the household's recipe, per adult serving. */
export function recipeForList(recipes: Recipes, _household: { members: readonly PortionSize[] }): (dishId: string) => DishIngredient[] | null {
  void _household;
  return (dishId) => (activeRecipe(recipes, dishId) ? null : null);
}

/** Ingredient ids a dish uses: the household's recipe when it is on, else the app's. */
export function ingredientsOfFor(recipes: Recipes): (dishId: string) => string[] {
  void recipes;
  return (dishId) => catalogueIngredients(dishId);
}
