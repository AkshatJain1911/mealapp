import { discsOf, type PlateOf } from '../plate';

/** A round dark plate with food discs. `background` is the plate itself (a faded one for "You choose"). */
export function Plate({ of, size, background = '#14140F', ring = false, className = '' }: {
  of: PlateOf;
  size: number;
  background?: string;
  /** The inner rim of the big plate on the meal card. */
  ring?: boolean;
  className?: string;
}) {
  return (
    <span aria-hidden="true" className={`relative block shrink-0 rounded-full ${className}`} style={{ width: size, height: size, background }}>
      {ring && <span className="absolute inset-2 rounded-full border-2 border-solid border-[#3A3A31]" />}
      {discsOf(of, size).map((c) => (
        <span
          key={c.key}
          className="absolute box-border rounded-full"
          style={{ left: c.left, top: c.top, width: c.size, height: c.size, background: c.background, border: c.border }}
        />
      ))}
    </span>
  );
}
