import type { MealSlot, PickKey, SkipKey, SwapSlot } from './types';

export const pickKey = (day: number, slot: SwapSlot): PickKey => `${day}:${slot}`;
export const skipKey = (day: number, meal: MealSlot): SkipKey => `${day}:${meal}`;
/** The meal a swap slot belongs to: the dal and the sabzi are both lunch. */
export const mealOf = (slot: SwapSlot): MealSlot => (slot === 'dal' || slot === 'sabzi' ? 'lunch' : slot);
