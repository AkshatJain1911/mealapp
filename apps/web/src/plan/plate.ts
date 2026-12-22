/**
 * How a plate is drawn: food as flecked discs on a dark thali. The same maths as thali() and mini()
 * in design/weekplan-reference.html, on a 100-unit grid scaled to the plate's size in px.
 */
import type { PlanBase, PlanDish } from './types';

export interface Disc {
  /** Stable while the food stays the same, so a swapped bowl can scale out and the new one in. */
  key: string;
  left: number;
  top: number;
  size: number;
  background: string;
  border: string;
}

const RING = '#F6F3EA';

export function food(c: string, f: string): string {
  return (
    `radial-gradient(circle at 32% 34%, ${f} 0 9%, transparent 10%), ` +
    `radial-gradient(circle at 67% 40%, ${f} 0 7%, transparent 8%), ` +
    `radial-gradient(circle at 45% 70%, ${f} 0 8%, transparent 9%), ` +
    `radial-gradient(circle at 72% 70%, ${f} 0 5%, transparent 6%), ${c}`
  );
}

function disc(key: string, size: number, x: number, y: number, r: number, background: string, ring: number): Disc {
  const u = size / 100;
  return {
    key,
    left: (x - r) * u,
    top: (y - r) * u,
    size: 2 * r * u,
    background,
    border: ring ? `${Math.max(2, ring * u)}px solid ${RING}` : '0px solid transparent',
  };
}

/** The lunch thali: dal and sabzi bowls, the base, a katori of dahi, chilli and lime. */
export function thaliDiscs(lunch: { dal: PlanDish | null; sabzi: PlanDish | null; base: PlanBase | null }, size: number): Disc[] {
  const { dal, sabzi, base } = lunch;
  const out: Disc[] = [];
  const two = dal !== null && sabzi !== null;
  if (dal) out.push(disc(`dal:${dal.id}`, size, two ? 33 : 50, two ? 31 : 28, two ? 16 : 18, food(dal.color, dal.fleck), 2.6));
  if (sabzi) out.push(disc(`sabzi:${sabzi.id}`, size, two ? 67 : 50, two ? 31 : 28, two ? 16 : 18, food(sabzi.color, sabzi.fleck), 2.6));
  if (base?.rice) out.push(disc(`base:${base.id}`, size, 38, 67, 19, food('#FBF9F1', '#E6E1D0'), 0));
  else if (base) {
    out.push(disc(`base:${base.id}:1`, size, 34, 66, 18, food(base.color, base.fleck), 0));
    out.push(disc(`base:${base.id}:2`, size, 42, 69, 18, food(base.color, base.fleck), 1));
  }
  out.push(disc('katori', size, 77, 58, 10, '#FFFFFF', 2.4));
  out.push(disc('chilli', size, 64, 79, 5.5, '#E4553A', 0));
  out.push(disc('lime', size, 72, 76, 5, '#A9CF8E', 0));
  return out;
}

/** A small plate for one dish. `carry`: the lunch sabzi on fresh phulka. */
export function miniDiscs(dish: PlanDish, size: number, carry = false): Disc[] {
  if (carry) {
    return [
      disc('phulka', size, 40, 58, 27, food('#E9CF9F', '#B58A52'), 0),
      disc(`sabzi:${dish.id}`, size, 65, 37, 21, food(dish.color, dish.fleck), 3),
    ];
  }
  const f = food(dish.color, dish.fleck);
  switch (dish.shape) {
    case 'bread':
      return [
        disc('bread-1', size, 41, 46, 28, f, 0),
        disc('bread-2', size, 50, 54, 28, f, 1.6),
        disc('side', size, 74, 73, 13, dish.side?.name === 'dahi' ? '#FFFFFF' : '#E09A3A', 2.4),
      ];
    case 'flat':
      return [disc('flat', size, 46, 53, 34, f, 0), disc('chutney', size, 74, 27, 13, '#6FA24A', 2.4)];
    case 'three':
      return [
        disc('three-1', size, 50, 30, 17, '#EDB72F', 2.6),
        disc('three-2', size, 32, 62, 17, '#5E8C3E', 2.6),
        disc('three-3', size, 68, 62, 17, '#B9573A', 2.6),
      ];
    case 'bowl':
      return [disc('bowl', size, 50, 50, 34, f, 3.4)];
  }
}
