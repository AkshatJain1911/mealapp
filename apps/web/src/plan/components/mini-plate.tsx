import { miniDiscs } from '../plate';
import type { PlanDish } from '../types';

/** A small round plate for one dish, drawn from its colour, fleck and shape. Empty when dish is null. */
export function MiniPlate({ dish, size, carry = false, background = '#14140F' }: {
  dish: PlanDish | null;
  size: number;
  carry?: boolean;
  background?: string;
}) {
  return (
    <span aria-hidden="true" className="relative block shrink-0 overflow-hidden rounded-full" style={{ width: size, height: size, background }}>
      {dish &&
        miniDiscs(dish, size, carry).map((c) => (
          <span
            key={c.key}
            className="absolute box-border rounded-full"
            style={{ left: c.left, top: c.top, width: c.size, height: c.size, background: c.background, border: c.border }}
          />
        ))}
    </span>
  );
}
