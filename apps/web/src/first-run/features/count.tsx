'use client';

import { animate } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { formatPaise } from '@/i18n';

const money = (rupees: number) => formatPaise(Math.round(rupees) * 100);

/** An amount in rupees that rolls to `to`, whenever `to` changes. Written straight to the DOM: no re-render per frame. */
export function Count({ to, from = 0, delay = 0, duration = 0.8, still, linear }: { to: number; from?: number; delay?: number; duration?: number; still: boolean; linear?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const at = useRef(from);
  useEffect(() => {
    const show = (v: number) => { at.current = v; if (ref.current) ref.current.textContent = money(v); };
    if (still) { show(to); return; }
    const run = animate(at.current, to, { delay, duration, ease: linear ? 'linear' : [0.2, 0.7, 0.2, 1], onUpdate: show });
    return () => run.stop();
  }, [to, delay, duration, still, linear]);
  return <span ref={ref} className="tabular-nums">{money(still ? to : from)}</span>;
}
