import type { MealSlot, PickKey, SkipKey, SwapSlot } from './types';

export const pickKey = (day: number, slot: SwapSlot): PickKey => `${day}:${slot}`;
export const skipKey = (day: number, meal: MealSlot): SkipKey => `${day}:${meal}`;
/** The meal a swap slot belongs to: the dal and the sabzi are both the main meal (lunch, or dinner when lunch isn't planned). */
export const mealOf = (slot: SwapSlot, main: 'lunch' | 'dinner' = 'lunch'): MealSlot => (slot === 'dal' || slot === 'sabzi' ? main : slot);
