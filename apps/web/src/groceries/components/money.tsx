'use client';

import { useEffect, useRef, useState } from 'react';
import { formatPaise } from '@/i18n';

const COUNT_MS = 250;

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A total that counts to its new value over ~250 ms (not in the reference; asked for). The first value
 * shows as is. Under reduced motion it changes at once. Only the text changes: nothing moves.
 */
export function Money({ paise }: { paise: number }) {
  const [shown, setShown] = useState(paise);
  const current = useRef(paise);

  useEffect(() => {
    const from = current.current;
    if (from === paise) return;
    let start = 0;
    let id = 0;
    const step = (t: number) => {
      if (!start) start = t;
      const k = reduced() ? 1 : Math.min(1, (t - start) / COUNT_MS);
      const v = Math.round(from + (paise - from) * (1 - (1 - k) ** 3));
      current.current = v;
      setShown(v);
      if (k < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [paise]);

  return <>{formatPaise(shown)}</>;
}
