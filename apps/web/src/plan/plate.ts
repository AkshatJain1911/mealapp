/**
 * How a plate is drawn: food as flecked discs on a dark thali. The same maths as thali() and mini()
 * in design/weekplan-reference.html, on a 100-unit grid scaled to the plate's size in px.
 */
import type { PlanBase, PlanDish } from './types';
import { BASE_VISUALS, textureFor, type Texture } from './visuals';

/** What a disc is, for the dark look (food-looks.ts): a photo by `id` when there is one, else colour and texture. */
export interface Fill {
  id?: string;
  color: string;
  texture?: Texture;
}

export interface Disc {
  /** Stable while the food stays the same, so a swapped bowl can scale out and the new one in. */
  key: string;
  left: number;
  top: number;
  size: number;
  background: string;
  border: string;
  fill: Fill;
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

function disc(key: string, size: number, x: number, y: number, r: number, what: string | (Fill & { fleck: string }), ring: number): Disc {
  const u = size / 100;
  return {
    key,
    left: (x - r) * u,
    top: (y - r) * u,
    size: 2 * r * u,
    background: typeof what === 'string' ? what : food(what.color, what.fleck),
    fill: typeof what === 'string' ? { color: what } : what,
    border: ring ? `${Math.max(2, ring * u)}px solid ${RING}` : '0px solid transparent',
  };
}

const of = (d: PlanDish) => ({ id: d.id, color: d.color, fleck: d.fleck, texture: textureFor(d.id, d.shape) });
const baseOf = (b: { id: string; color: string; fleck: string; rice: boolean }) =>
  ({ id: b.id, color: b.color, fleck: b.fleck, texture: b.rice ? ('grain' as const) : ('bread' as const) });
const RICE = { id: 'plain-rice', color: '#FBF9F1', fleck: '#E6E1D0', rice: true };
const PHULKA = { id: 'phulka', color: '#E9CF9F', fleck: '#B58A52', rice: false };

/** The lunch thali: dal and sabzi bowls, the base, a katori of dahi, chilli and lime. */
export function thaliDiscs(lunch: { dal: PlanDish | null; sabzi: PlanDish | null; base: PlanBase | null }, size: number): Disc[] {
  const { dal, sabzi, base } = lunch;
  const out: Disc[] = [];
  const two = dal !== null && sabzi !== null;
  if (dal) out.push(disc(`dal:${dal.id}`, size, two ? 33 : 50, two ? 31 : 28, two ? 16 : 18, of(dal), 2.6));
  if (sabzi) out.push(disc(`sabzi:${sabzi.id}`, size, two ? 67 : 50, two ? 31 : 28, two ? 16 : 18, of(sabzi), 2.6));
  if (base?.rice) out.push(disc(`base:${base.id}`, size, 38, 67, 19, baseOf(RICE), 0));
  else if (base) {
    out.push(disc(`base:${base.id}:1`, size, 34, 66, 18, baseOf(base), 0));
    out.push(disc(`base:${base.id}:2`, size, 42, 69, 18, baseOf(base), 1));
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
      disc('phulka', size, 40, 58, 27, baseOf(PHULKA), 0),
      disc(`sabzi:${dish.id}`, size, 65, 37, 21, of(dish), 3),
    ];
  }
  const f = of(dish);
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

/** Sides by the name they are shown with, and the colour of their bowl. */
const SIDE_BOWLS: readonly (readonly [name: string, color: string])[] = [
  ['sambar', '#D07A32'], ['coconut chutney', '#FBF7EA'], ['hari chutney', '#6FA24A'], ['dahi', '#FFFFFF'], ['papad', '#E9CF9F'], ['salad', '#A9CF8E'],
];
const SIDE_AT: readonly (readonly (readonly [x: number, y: number])[])[] = [[], [[78, 58]], [[78, 41], [75, 68]], [[74, 29], [82, 52], [73, 75]]];

/** One dish on the large plate: with its rice or bread when it has one, and a small bowl for each side. */
export function mealDiscs(dish: PlanDish, base: PlanBase | null, size: number): Disc[] {
  if (dish.shape === 'three') return miniDiscs(dish, size);
  const named = dish.side?.name ?? '';
  // A breakfast's bread (puri with aloo tamatar) comes only as a name.
  const bread = Object.entries(BASE_VISUALS).find(([, [name]]) => named.startsWith(name));
  const under = base ?? (bread ? { id: bread[0], color: bread[1][1], fleck: bread[1][2], rice: bread[0].includes('rice') } : null);
  const sides = SIDE_BOWLS.filter(([name]) => named.includes(name)).slice(0, 3);
  const bowls = SIDE_AT[sides.length]!.map(([x, y], k) => disc(`side:${sides[k]![0]}`, size, x, y, 9.5, sides[k]![1], 2.4));
  const f = of(dish);
  const key = `dish:${dish.id}`;
  if (under) {
    const x = sides.length ? 34 : 38;
    const g = baseOf(under);
    return [
      disc(`base:${under.id}:1`, size, x, 64, 21, g, 0),
      ...(under.rice ? [] : [disc(`base:${under.id}:2`, size, x + 7, 67, 21, g, 1)]),
      disc(key, size, sides.length ? 46 : 60, 31, 18, f, 2.6),
      ...bowls,
    ];
  }
  const x = sides.length ? 40 : 50;
  if (dish.shape === 'bread') return [disc(`${key}:1`, size, x - 4, 46, 26, f, 0), disc(`${key}:2`, size, x + 4, 54, 26, f, 1.2), ...bowls];
  if (dish.shape === 'flat') return [disc(key, size, x, 50, sides.length ? 29 : 34, f, 0), ...bowls];
  return [disc(key, size, x, 50, sides.length ? 27 : 31, f, 2.6), ...bowls];
}
