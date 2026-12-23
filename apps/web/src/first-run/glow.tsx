'use client';

import { AnimatePresence, m } from 'framer-motion';

/** The coloured light behind the dark screens. It crossfades when the colour changes; only opacity moves. */
export function Glow({ color }: { color: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <AnimatePresence initial={false}>
        <m.div
          key={color}
          className="absolute inset-0"
          style={{ background: `radial-gradient(95% 56% at 50% 38%, ${color}, transparent 100%), radial-gradient(80% 34% at 88% 100%, ${color}99, transparent 100%)` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
        />
      </AnimatePresence>
    </div>
  );
}
