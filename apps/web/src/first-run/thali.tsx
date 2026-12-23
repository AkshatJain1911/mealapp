'use client';

import { m } from 'framer-motion';

/** Logo colours. */
const THALI = {
  plate: '#2B2B28',
  rim: '#6E6E68',
  ring: '#FBFAF5',
  empty: '#4A4A45',
  bowls: ['#CDF56A', '#F2552C', '#F8B62D'] as const, // top, bottom-left, bottom-right
};

// viewBox 0 0 120 120: plate r 58, rim r 50, bowls r 17 (ring) / 12.5 (centre) in a triangle.
const BOWLS = [
  { cx: 60, cy: 39 },
  { cx: 40.5, cy: 72.5 },
  { cx: 79.5, cy: 72.5 },
] as const;

export type BowlFill = readonly [boolean, boolean, boolean];

/** The small logo in the header: its bowls fill as the setup moves on. */
export function Thali({ size, filled }: { size: number; filled: BowlFill }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" overflow="visible">
      <circle cx="60" cy="60" r="58" fill={THALI.plate} />
      <circle cx="60" cy="60" r="50" fill="none" stroke={THALI.rim} strokeWidth="1.4" />
      {BOWLS.map((b, i) => <Bowl key={i} cx={b.cx} cy={b.cy} color={THALI.bowls[i]!} filled={filled[i]!} />)}
    </svg>
  );
}

/** Empty is one dark disc; filled is an off-white ring around the colour. Crossfaded, with a small pop. */
function Bowl({ cx, cy, color, filled }: { cx: number; cy: number; color: string; filled: boolean }) {
  return (
    <m.g
      style={{ originX: `${cx}px`, originY: `${cy}px` }}
      initial={false}
      animate={{ scale: filled ? [1, 1.14, 1] : 1 }}
      transition={{ duration: 0.36, ease: 'easeOut' }}
    >
      <circle cx={cx} cy={cy} r="17" fill={THALI.empty} />
      <m.g initial={false} animate={{ opacity: filled ? 1 : 0 }} transition={{ duration: 0.3 }}>
        <circle cx={cx} cy={cy} r="17" fill={THALI.ring} />
        <circle cx={cx} cy={cy} r="12.5" fill={color} />
      </m.g>
    </m.g>
  );
}
