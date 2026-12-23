'use client';

import { m } from 'framer-motion';
import { useId } from 'react';

/** Logo colours (spec). Exported for the splash and anything else that draws the thali. */
export const THALI = {
  plate: ['#FFE6A6', '#C98A2E', '#7E4C12'] as const, // brass, lit from the top left
  rim: '#FFF0C4',
  ring: '#FFF8EA',
  empty: '#5E360C',
  bowls: ['#5F9B35', '#B5341B', '#F5B01E'] as const, // top, bottom-left, bottom-right
};

// viewBox 0 0 120 120: plate r 58, rim r 50, bowls r 17 (ring) / 12.5 (centre) in a triangle.
const BOWLS = [
  { cx: 60, cy: 39 },
  { cx: 40.5, cy: 72.5 },
  { cx: 79.5, cy: 72.5 },
] as const;

export type BowlFill = readonly [boolean, boolean, boolean];

interface ThaliProps {
  size: number;
  /** Which bowls are filled: the logo doubles as the onboarding progress indicator. */
  filled: BowlFill;
  /** The splash build: plate pops in, bowls drop one at a time, the plate dips on each landing. */
  assemble?: boolean;
  className?: string;
  /** Accessible name; omit for a decorative logo. */
  label?: string;
  /** Fill at mount, when it differs from `filled`: the splash hands over a full thali that empties in flight. */
  initialFilled?: BowlFill;
}

// Splash timeline, seconds. Bowls start dropping at 0.42 / 0.62 / 0.82 and land 0.27 s later.
const DROP_AT = [0.42, 0.62, 0.82] as const;
const DROP_DUR = 0.42;
const LAND = 0.64; // fraction of DROP_DUR at which the bowl first touches the plate
const PLATE_TRACK = (() => {
  // Plate: 0 → 1 with overshoot, then a small dip as each bowl lands.
  const total = 1.4;
  const keys: [number, number][] = [[0, 0], [0.26, 1.07], [0.4, 1]];
  for (const at of DROP_AT) {
    const land = at + DROP_DUR * LAND;
    keys.push([land, 1], [land + 0.05, 0.972], [land + 0.15, 1]);
  }
  keys.push([total, 1]);
  return { scale: keys.map(([, v]) => v), times: keys.map(([t]) => t / total), duration: total };
})();

export function Thali({ size, filled, assemble = false, className, label, initialFilled }: ThaliProps) {
  const brass = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      overflow="visible"
    >
      <m.g
        style={{ originX: '60px', originY: '60px' }}
        initial={assemble ? { scale: 0 } : false}
        animate={assemble ? { scale: PLATE_TRACK.scale } : { scale: 1 }}
        transition={assemble ? { duration: PLATE_TRACK.duration, times: PLATE_TRACK.times, ease: 'easeOut' } : { duration: 0 }}
      >
        <defs>
          <linearGradient id={brass} x1="0.1" y1="0" x2="0.9" y2="1">
            {THALI.plate.map((c, i) => <stop key={c} offset={i / 2} stopColor={c} />)}
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="58" fill={`url(#${brass})`} />
        <circle cx="60" cy="60" r="50" fill="none" stroke={THALI.rim} strokeOpacity="0.55" strokeWidth="1.4" />
        {BOWLS.map((b, i) => (
          <m.g
            key={i}
            initial={assemble ? { y: -150, opacity: 0 } : false}
            animate={assemble ? { y: [-150, 0, -7, 0], opacity: [0, 1, 1, 1] } : { y: 0, opacity: 1 }}
            transition={
              assemble
                ? { delay: DROP_AT[i], duration: DROP_DUR, times: [0, LAND, 0.82, 1], ease: ['easeIn', 'easeOut', 'easeIn'] }
                : { duration: 0 }
            }
          >
            <Bowl cx={b.cx} cy={b.cy} color={THALI.bowls[i]!} filled={filled[i]!} from={initialFilled?.[i]} />
          </m.g>
        ))}
      </m.g>
    </svg>
  );
}

/** Empty is one dark disc; filled is an off-white ring around the colour. Crossfaded, with a small pop. */
function Bowl({ cx, cy, color, filled, from }: { cx: number; cy: number; color: string; filled: boolean; from: boolean | undefined }) {
  return (
    <m.g
      style={{ originX: `${cx}px`, originY: `${cy}px` }}
      initial={false}
      animate={{ scale: filled ? [1, 1.14, 1] : 1 }}
      transition={{ duration: 0.36, ease: 'easeOut' }}
    >
      <circle cx={cx} cy={cy} r="17" fill={THALI.empty} />
      <m.g
        initial={from === undefined ? false : { opacity: from ? 1 : 0 }}
        animate={{ opacity: filled ? 1 : 0 }}
        // Handed over from the splash: empty out during the second half of the move, not at take-off.
        transition={{ duration: 0.3, delay: from !== undefined && from !== filled ? 0.35 : 0 }}
      >
        <circle cx={cx} cy={cy} r="17" fill={THALI.ring} />
        <circle cx={cx} cy={cy} r="12.5" fill={color} />
      </m.g>
    </m.g>
  );
}
