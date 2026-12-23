/**
 * What is on a plate on Today: the plan's own plates (photos and textures, plan/food-looks.ts). A small
 * plate shows the dish alone; a large one adds its rice or bread and its side bowls.
 */
import { mealDiscs, miniDiscs, thaliDiscs, type Disc } from '@/plan/plate';
import type { DayDishes, PlanBase, PlanDish } from '@/plan/types';

const LARGE = 100;

export type PlateOf = { kind: 'thali'; dishes: DayDishes } | { kind: 'dish'; dish: PlanDish; carry: boolean; base?: PlanBase | null } | { kind: 'empty' };

export function discsOf(p: PlateOf, size: number): Disc[] {
  if (p.kind === 'thali') return thaliDiscs(p.dishes, size);
  if (p.kind === 'dish') return size >= LARGE ? mealDiscs(p.dish, p.base ?? null, size) : miniDiscs(p.dish, size, p.carry);
  return [];
}
