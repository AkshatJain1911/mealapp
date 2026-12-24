import { GROCERY_PHOTOS } from '@/groceries/grocery-photos';
import { DISH_PHOTOS } from '@/plan/food-looks';

/** In nearly every dish, so they say little about this one: shown last. */
const EVERYDAY = ['onion', 'tomato', 'potato', 'green-chilli', 'ginger', 'garlic', 'coriander-leaves', 'curry-leaves', 'lemon'];

/** Real photos for a meal: its dishes that have one, then what goes in it, the telling things first. */
export function photosFor(dishIds: readonly string[], ingredientIds: readonly string[], most: number): string[] {
  const dishes = dishIds.flatMap((id) => (DISH_PHOTOS[id] ? [DISH_PHOTOS[id].src] : []));
  const has = [...new Set(ingredientIds)].filter((id) => GROCERY_PHOTOS[id]);
  const own = has.filter((id) => !EVERYDAY.includes(id));
  const rest = EVERYDAY.filter((id) => has.includes(id));
  return [...new Set([...dishes, ...[...own, ...rest].map((id) => GROCERY_PHOTOS[id]!.src)])].slice(0, most);
}
