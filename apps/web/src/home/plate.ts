/**
 * Plates on Today, from plate() in design/home-reference.html: the same flecked discs as /plan, with a
 * katori, chilli and lime beside most dishes. Lunch uses the plan's thali (dal, sabzi, base).
 */
import { food, thaliDiscs, type Disc as PlanDisc } from '@/plan/plate';
import type { DayDishes, PlanDish } from '@/plan/types';

/** Still the flat drawing here, so no photo or texture. */
type Disc = Omit<PlanDisc, 'fill'>;
const RING = '#F6F3EA';
const PHULKA = food('#E9CF9F', '#B58A52');

function disc(key: string, size: number, x: number, y: number, r: number, background: string, ring: number): Disc {
  const u = size / 100;
  return {
    key, left: (x - r) * u, top: (y - r) * u, size: 2 * r * u, background,
    border: ring ? `${Math.max(1.5, ring * u)}px solid ${RING}` : '0px solid transparent',
  };
}

/** One dish. `carry`: the lunch sabzi again, on fresh phulka (the design's "roti" plate). */
export function dishDiscs(dish: PlanDish, size: number, carry = false): Disc[] {
  const f = food(dish.color, dish.fleck);
  const o = (key: string, x: number, y: number, r: number, bg: string, ring: number) => disc(key, size, x, y, r, bg, ring);
  if (carry || dish.kind === 'dry' || dish.kind === 'gravy') {
    return [o(`dish:${dish.id}`, 50, 30, 19, f, 2.6), o('phulka-1', 34, 66, 18, PHULKA, 0), o('phulka-2', 42, 69, 18, PHULKA, 1),
      o('katori', 77, 57, 10, '#FFFFFF', 2.4), o('chilli', 64, 79, 5.5, '#E4553A', 0), o('lime', 72, 76, 5, '#A9CF8E', 0)];
  }
  if (dish.kind === 'snack' && dish.shape === 'bowl') return [o(`dish:${dish.id}`, 50, 50, 33, f, 3)];
  switch (dish.shape) {
    case 'bread':
      return [o('bread-1', 38, 44, 25, f, 0), o('bread-2', 46, 55, 25, f, 1.4), o('katori', 78, 44, 12, '#FFFFFF', 2.4), o('chutney', 74, 69, 8, '#6FA24A', 2)];
    case 'flat':
      return [o(`dish:${dish.id}`, 43, 50, 29, f, 0), o('chutney', 78, 40, 11, '#6FA24A', 2.4), o('side', 75, 65, 8, '#E09A3A', 2)];
    case 'three':
      return [o('three-1', 50, 30, 17, '#EDB72F', 2.6), o('three-2', 32, 62, 17, '#5E8C3E', 2.6), o('three-3', 68, 62, 17, '#B9573A', 2.6)];
    case 'bowl':
      return [o(`dish:${dish.id}`, 42, 48, 28, f, 2.8), o('katori', 79, 40, 10, '#FFFFFF', 2.4), o('chilli', 72, 70, 6, '#E4553A', 0), o('lime', 80, 65, 5, '#A9CF8E', 0)];
  }
}

export type PlateOf = { kind: 'thali'; dishes: DayDishes } | { kind: 'dish'; dish: PlanDish; carry: boolean } | { kind: 'empty' };

export function discsOf(p: PlateOf, size: number): Disc[] {
  if (p.kind === 'thali') return thaliDiscs(p.dishes, size);
  if (p.kind === 'dish') return dishDiscs(p.dish, size, p.carry);
  return [];
}
