import { Plate as FoodPlate } from '@/plan/components/thali';
import { discsOf, type PlateOf } from '../plate';

/** A round steel plate with food on it. An empty one ("You choose") is only an outline. */
export function Plate({ of, size, ring = false }: {
  of: PlateOf;
  size: number;
  /** The inner rim of the big plate on the meal card. */
  ring?: boolean;
}) {
  if (of.kind === 'empty') {
    return <span aria-hidden="true" className="box-border block shrink-0 rounded-full border-2 border-dashed border-ink/25" style={{ width: size, height: size }} />;
  }
  return <FoodPlate discs={discsOf(of, size)} size={size} ring={ring} clip={!ring} />;
}
