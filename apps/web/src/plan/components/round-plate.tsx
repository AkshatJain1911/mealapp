import { DISH_PHOTOS, fillStyle } from '../food-looks';
import type { Fill } from '../plate';
import type { MealCard } from '../meal-cards';
import type { PlanBase, PlanDish } from '../types';
import { textureFor } from '../visuals';

/** Food on a plate, in hundredths of the plate: its left, top and width. `bowl`: a white-rimmed bowl. */
export interface Food {
  x: number;
  y: number;
  d: number;
  fill: Fill;
  bowl?: boolean;
}

const at = (x: number, y: number, d: number, fill: Fill, bowl = false): Food => ({ x, y, d, fill, bowl });
const look = (d: PlanDish): Fill => ({ id: d.id, color: d.color, texture: textureFor(d.id, d.shape) });
const baseLook = (b: PlanBase): Fill => ({ id: b.id, color: b.color, texture: b.rice ? 'grain' : 'bread' });
const CHUTNEY: Fill = { color: '#6FA24A', texture: 'gravy' };

/** One dish: beside its rice or bread, or filling the plate. */
export function dishFood(dish: PlanDish, base: PlanBase | null): Food[] {
  const f = look(dish);
  if (dish.shape === 'three') {
    return [at(32, 10, 36, { color: '#EDB72F', texture: 'gravy' }, true), at(11, 46, 36, { color: '#5E8C3E', texture: 'gravy' }, true), at(53, 46, 36, { color: '#B9573A', texture: 'gravy' }, true)];
  }
  if (base) {
    const b = baseLook(base);
    return [...(base.rice ? [at(7, 36, 57, b)] : [at(6, 32, 54, b), at(14, 40, 54, b)]), at(36, 7, 57, f, true)];
  }
  if (DISH_PHOTOS[dish.id]) return [at(0, 0, 100, f)];
  if (dish.shape === 'bread') return [at(9, 11, 62, f), at(28, 28, 62, f)];
  if (dish.shape === 'flat') return [at(7, 13, 78, f), at(60, 14, 26, CHUTNEY, true)];
  return [at(9, 9, 82, f, f.texture === 'gravy')];
}

/** A whole meal: a thali with its dal, sabzi, rice or rotis and sides, or its one dish. */
export function mealFood({ dal, dish, base, sides }: Pick<MealCard, 'dal' | 'dish' | 'base' | 'sides'>): Food[] {
  if (!dal || !base) return dishFood(dish, base);
  const b = baseLook(base);
  const has = (id: string) => sides.some((s) => s.id === id);
  return [
    at(9, 11, 40, look(dal), true), at(51, 11, 40, look(dish), true),
    ...(base.rice ? [at(18, 47, 46, b)] : [at(11, 48, 42, b), at(20, 52, 42, b)]),
    ...(has('dahi') ? [at(67, 53, 23, { id: 'dahi', color: '#ffffff' }, true)] : []),
    ...(has('salad') ? [at(63, 77, 10, { id: 'tomato', color: '#E4553A' }), at(72, 77, 9, { id: 'cucumber', color: '#A9CF8E' })] : []),
  ];
}

/** The steel plate from above, with food on it. Empty when nothing is cooked. */
export function RoundPlate({ food, size, lift = '0 12px 22px rgb(0 0 0 / 0.6)' }: { food: readonly Food[]; size: number; lift?: string }) {
  return (
    <span
      aria-hidden="true"
      className="relative block shrink-0 overflow-hidden rounded-full bg-[radial-gradient(circle_at_34%_26%,#56564f,#2a2a26_46%,#181816_76%)]"
      style={{ width: size, height: size, boxShadow: `inset 0 0 0 1.5px rgb(255 255 255 / 0.22), ${lift}` }}
    >
      {food.map((f, i) => (
        <span
          key={i}
          className="absolute box-border rounded-full"
          style={{
            left: `${f.x}%`, top: `${f.y}%`, width: `${f.d}%`, height: `${f.d}%`,
            border: f.bowl ? `${Math.max(1.5, 0.018 * size)}px solid #f6f3ea` : 0,
            ...fillStyle(f.fill, size > 150),
          }}
        />
      ))}
    </span>
  );
}

export function CutleryIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d="M3 2v7a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2h3zm0 0v7" />
    </svg>
  );
}

export function WarnIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d="M12 3.500 2.500 20h19zM12 10v4.500M12 17.300v.1" />
    </svg>
  );
}
