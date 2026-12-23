'use client';

import { AnimatePresence, m } from 'framer-motion';
import { fillStyle } from '../food-looks';
import { thaliDiscs, type Disc } from '../plate';
import type { DayDishes } from '../types';

/**
 * The lunch thali, drawn from the day's dishes. With `animate`, a swapped bowl scales out and the new
 * one scales in with a small bounce (MotionConfig turns the scale off under reduced motion).
 */
export function Thali({ dishes, size, ring = false, clip = false, animate = false }: {
  dishes: Pick<DayDishes, 'dal' | 'sabzi' | 'base'>;
  size: number;
  /** The inner rim, drawn on the large plate only. */
  ring?: boolean;
  clip?: boolean;
  animate?: boolean;
}) {
  return <Plate discs={thaliDiscs(dishes, size)} size={size} ring={ring} clip={clip} animate={animate} />;
}

/** The dark plate itself, with whatever food is on it. */
export function Plate({ discs, size, ring = false, clip = false, animate = false }: {
  discs: readonly Disc[];
  size: number;
  ring?: boolean;
  clip?: boolean;
  animate?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={`plate relative block shrink-0 rounded-full ${clip ? 'overflow-hidden' : ''}`}
      style={{ width: size, height: size }}
    >
      {ring && <span className="absolute inset-[6px] rounded-full border-2 border-white/10" />}
      <AnimatePresence initial={false}>
        {discs.map((c) => {
          const style = { left: c.left, top: c.top, width: c.size, height: c.size, border: c.border, ...fillStyle(c.fill), boxShadow: '0 2px 5px rgb(0 0 0 / 0.45)' };
          return animate ? (
            <m.span
              key={c.key}
              className="absolute box-border rounded-full"
              style={style}
              initial={{ scale: 0 }}
              animate={{ scale: 1, transition: { type: 'spring', duration: 0.25, bounce: 0.45, delay: 0.08 } }}
              exit={{ scale: 0, transition: { duration: 0.1, ease: 'easeIn' } }}
            />
          ) : (
            <span key={c.key} className="absolute box-border rounded-full" style={style} />
          );
        })}
      </AnimatePresence>
    </span>
  );
}
