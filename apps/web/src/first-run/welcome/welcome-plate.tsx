'use client';

import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import type { LanguageCode } from '@/i18n/first-run';
import { BananaLeaf, FoodDefs } from './food-art';
import { PLATES } from './plates';

/** Each thing drops onto the plate after the one before it. */
const STAGGER = 0.06;

/**
 * The big plate on the welcome screen. A new language spins the old meal away and drops its own in, one
 * thing at a time. Only transform and opacity move, each piece on its own layer.
 */
export function WelcomePlate({ lang, wait }: { lang: LanguageCode; /** Seconds before the first meal lands (the splash logo is still growing). */ wait: number }) {
  const reduce = useReducedMotion() ?? false;
  const plate = PLATES[lang];
  return (
    <div className="relative size-full" aria-hidden="true">
      <FoodDefs />
      <div className="absolute inset-0 rounded-full shadow-[0_30px_70px_-6px_rgb(0_0_0/0.75)]" />
      <m.svg
        viewBox="0 0 120 120"
        className="absolute inset-0 size-full"
        key={`plate-${lang}`}
        initial={false}
        animate={reduce ? { scale: 1 } : { scale: [1, 0.965, 1.015, 1] }}
        transition={{ duration: 0.5, delay: 0.12, times: [0, 0.35, 0.7, 1] }}
      >
        <circle cx="60" cy="60" r="60" fill="url(#food-brass-rim)" />
        <circle cx="60" cy="60" r="55.8" fill="url(#food-brass-lip)" />
        <circle cx="60" cy="60" r="53.4" fill="url(#food-brass)" />
        {/* Turned on a lathe. */}
        {[47, 40, 33, 26, 19, 12].map((r) => <circle key={r} cx="60" cy="60" r={r} fill="none" stroke="#FFE9B4" strokeOpacity="0.16" strokeWidth="0.45" />)}
        <path d="M9 40C16 23 33 9 52 5.5" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.75" />
      </m.svg>
      <AnimatePresence initial>
        <m.div
          key={lang}
          className="absolute inset-0 will-change-transform"
          initial={reduce ? { opacity: 0 } : { rotate: -95 }}
          animate={reduce ? { opacity: 1 } : { rotate: 0 }}
          exit={reduce ? { opacity: 0 } : { rotate: 80, scale: 0.72, opacity: 0, transition: { duration: 0.26, ease: 'easeIn' } }}
          transition={reduce ? { duration: 0.2 } : { type: 'spring', stiffness: 85, damping: 15, delay: wait }}
        >
          {plate.leaf && (
            <m.div
              className="absolute inset-[11%]"
              initial={reduce ? false : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 170, damping: 20, delay: wait }}
            >
              <BananaLeaf />
            </m.div>
          )}
          {plate.servings.map((s, i) => (
            <div key={i} className="absolute" style={{ left: `${s.x - s.size / 2}%`, top: `${s.y - s.size / 2}%`, width: `${s.size}%`, height: `${s.size}%`, rotate: `${s.turn ?? 0}deg` }}>
              <m.div
                className="size-full will-change-transform"
                initial={reduce ? false : { scale: 1.9, y: -46, opacity: 0 }}
                animate={{ scale: 1, y: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 330, damping: 21, delay: wait + 0.1 + i * STAGGER, opacity: { duration: 0.12, delay: wait + 0.1 + i * STAGGER } }}
              >
                <s.art />
              </m.div>
            </div>
          ))}
        </m.div>
      </AnimatePresence>
    </div>
  );
}
