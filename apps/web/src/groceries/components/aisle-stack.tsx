'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Holds each aisle in place once its last item has been seen, so the next one slides up over it. An
 * aisle taller than the screen has to stick by its bottom edge, which CSS alone can't say: its `top` is
 * how much taller it is.
 */
export function AisleStack({ children }: { children: ReactNode }) {
  const stack = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = stack.current;
    const view = el?.closest('.gr-scroll');
    if (!view || !el) return;
    const place = () => {
      for (const a of el.children as HTMLCollectionOf<HTMLElement>) a.style.top = `${Math.min(0, view.clientHeight - a.offsetHeight)}px`;
    };
    const watch = new ResizeObserver(place);
    watch.observe(view);
    const all = () => {
      for (const a of el.children) watch.observe(a);
    };
    all();
    const added = new MutationObserver(all);
    added.observe(el, { childList: true });
    return () => {
      watch.disconnect();
      added.disconnect();
    };
  }, []);
  return <div ref={stack} className="aisle-stack mt-5 shrink-0">{children}</div>;
}
