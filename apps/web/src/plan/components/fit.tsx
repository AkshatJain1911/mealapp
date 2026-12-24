'use client';

/** Sizing helpers for screens that have to fit any phone in any of the app's languages without scrolling. */
import { useLayoutEffect, useRef, useState } from 'react';

/** The visible size of an element, kept up to date. */
export function useSize<E extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<E>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => { if (el.clientWidth) setSize((s) => (s?.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight })); };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size] as const;
}

/**
 * One line of text at `size`, made smaller when it doesn't fit (a translation can be twice as long), down to
 * `min`; past that it wraps. Measured again when the font arrives or the text changes.
 */
export function FitLine({ size, min, children }: { size: number; min: number; children: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [px, setPx] = useState(size);
  useLayoutEffect(() => {
    const el = ref.current;
    const box = el?.parentElement;
    if (!el || !box) return;
    const read = () => {
      const { fontSize, whiteSpace } = el.style;
      el.style.fontSize = `${size}px`;
      el.style.whiteSpace = 'nowrap';
      const natural = el.getBoundingClientRect().width;
      el.style.fontSize = fontSize;
      el.style.whiteSpace = whiteSpace;
      const room = box.clientWidth;
      if (natural && room) setPx(Math.max(min, Math.min(size, Math.floor((size * room * 2) / natural) / 2)));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(box);
    let on = true;
    void document.fonts?.ready.then(() => { if (on) read(); });
    return () => { on = false; ro.disconnect(); };
  }, [size, min, children]);
  return <span ref={ref} className="inline-block" style={{ fontSize: px, whiteSpace: px > min ? 'nowrap' : 'normal' }}>{children}</span>;
}
