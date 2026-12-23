import { DISH_PHOTOS } from '../food-looks';
import { miniDiscs } from '../plate';
import type { PlanDish } from '../types';
import { Plate } from './thali';

/** A small round plate for one dish: its photo, edge to edge, or its bowl or breads. Empty when dish is null. */
export function MiniPlate({ dish, size, carry = false }: { dish: PlanDish | null; size: number; carry?: boolean }) {
  const photo = dish && !carry && DISH_PHOTOS[dish.id];
  if (photo) {
    // eslint-disable-next-line @next/next/no-img-element -- 10–25 KB cut-outs, already at size
    return <img src={photo.src} alt="" width={size} height={size} draggable={false} className="block shrink-0 rounded-full" style={{ width: size, height: size }} />;
  }
  return <Plate discs={dish ? miniDiscs(dish, size, carry) : []} size={size} clip />;
}
