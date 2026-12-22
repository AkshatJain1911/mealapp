'use client';

import { m, useReducedMotion } from 'framer-motion';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ft, type FirstRunKey, type LanguageCode } from '@/i18n/first-run';
import { Heading, PrimaryButton, Screen } from '../ui';
import { CartMock, SavingsMock, SpinMock } from './mocks';
import { FRAME_H, FRAME_W, PhoneFrame } from './phone-frame';

const SLIDES: readonly { id: string; title: FirstRunKey; body: FirstRunKey; mock: ReactNode }[] = [
  { id: 'cart', title: 'features.cart.title', body: 'features.cart.body', mock: <CartMock /> },
  { id: 'spin', title: 'features.spin.title', body: 'features.spin.body', mock: <SpinMock /> },
  { id: 'save', title: 'features.save.title', body: 'features.save.body', mock: <SavingsMock /> },
];

const AUTO_MS = 4000;       // one pass through the slides, then it stops
const SIDE_SCALE = 0.84;    // neighbours, relative to the centre phone
const SNAP = { type: 'spring', stiffness: 320, damping: 34, mass: 0.9 } as const;

/** Scale that fits the phone in the space left between the caption and the dots. */
function useFitScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.7);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setScale(Math.max(0.4, Math.min(1, el.clientHeight / FRAME_H, (el.clientWidth * 0.66) / FRAME_W)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, scale] as const;
}

export function FeaturesScreen({ lang, onContinue, delay = 0 }: { lang: LanguageCode; onContinue: () => void; delay?: number }) {
  const reduce = useReducedMotion() ?? false;
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(!reduce);
  const [stage, scale] = useFitScale();
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  // Auto-advance once through, stopping at the last slide or at the first touch, key or focus.
  useEffect(() => {
    if (!auto || reduce || index >= SLIDES.length - 1) return;
    const id = window.setTimeout(() => setIndex((i) => i + 1), AUTO_MS);
    return () => clearTimeout(id);
  }, [auto, reduce, index]);
  const stop = () => setAuto(false);
  const go = (i: number) => { stop(); setIndex(Math.max(0, Math.min(SLIDES.length - 1, i))); };

  const w = FRAME_W * scale;
  const offset = w / 2 + (w * SIDE_SCALE) / 2 + 14; // centre to neighbour centre: they peek in at the edges

  return (
    <Screen
      delay={delay}
      scroll={false}
      footer={
        <PrimaryButton onClick={onContinue}>
          {/* TODO(i18n): translate. */}
          <span className="flex items-center gap-2">
            {ft(lang, 'features.get_started')}
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        </PrimaryButton>
      }
    >
      <section
        aria-roledescription="carousel"
        aria-label={ft(lang, 'features.label')}
        className="flex min-h-0 flex-1 flex-col"
        onPointerDown={stop}
        // Focus from Tab or a tap stops autoplay; the heading's own focus on mount (for screen readers) doesn't.
        onFocus={(e) => { if (e.target !== heading.current) stop(); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(index + 1);
          if (e.key === 'ArrowLeft') go(index - 1);
        }}
      >
        {/* Captions share one grid cell, so the tallest sets the height and nothing jumps between slides. */}
        <div className="grid text-center" aria-live={auto ? 'off' : 'polite'}>
          {SLIDES.map((s, i) => (
            <m.div
              key={s.id}
              className="[grid-area:1/1]"
              initial={false}
              animate={{ opacity: i === index ? 1 : 0, y: i === index ? 0 : 6 }}
              transition={{ duration: 0.24 }}
              aria-hidden={i !== index}
            >
              {/* TODO(i18n): translate the feature captions. */}
              {i === 0 ? (
                <Heading ref={heading} className="text-[clamp(1.5rem,7vw,1.75rem)] leading-[1.1]">{ft(lang, s.title)}</Heading>
              ) : (
                <p className="text-[clamp(1.5rem,7vw,1.75rem)] leading-[1.1] font-extrabold tracking-[-0.035em]">{ft(lang, s.title)}</p>
              )}
              <p className="mx-auto mt-2 max-w-[22rem] text-[14px] leading-snug text-muted">{ft(lang, s.body)}</p>
            </m.div>
          ))}
        </div>

        <div ref={stage} className="relative mt-4 min-h-0 flex-1 touch-pan-y">
          {SLIDES.map((s, i) => {
            const rel = i - index;
            const centre = rel === 0;
            return (
              <m.div
                key={s.id}
                role="group"
                aria-roledescription="slide"
                aria-label={ft(lang, 'features.slide', { n: i + 1, total: SLIDES.length })}
                aria-hidden={!centre}
                inert={!centre}
                className="absolute top-1/2 left-1/2"
                style={{ width: FRAME_W, height: FRAME_H, marginLeft: -FRAME_W / 2, marginTop: -FRAME_H / 2, zIndex: centre ? 2 : 1 }}
                initial={false}
                animate={{ x: rel * offset, scale: centre ? scale : scale * SIDE_SCALE, opacity: Math.abs(rel) > 1 ? 0 : centre ? 1 : 0.45 }}
                transition={reduce ? { duration: 0.2 } : SNAP}
                drag={centre ? 'x' : false}
                dragSnapToOrigin
                dragElastic={0.35}
                dragConstraints={{ left: 0, right: 0 }}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -48 || info.velocity.x < -450) go(index + 1);
                  else if (info.offset.x > 48 || info.velocity.x > 450) go(index - 1);
                }}
                onClick={centre ? undefined : () => go(i)}
              >
                <PhoneFrame>{s.mock}</PhoneFrame>
              </m.div>
            );
          })}
        </div>

        <div className="flex justify-center gap-1 pt-2">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => go(i)}
              aria-label={ft(lang, 'features.show', { n: i + 1 })}
              aria-current={i === index ? 'true' : undefined}
              className="grid size-11 place-items-center rounded-full"
            >
              <m.span
                className="block size-2.5 rounded-full bg-ink"
                initial={false}
                animate={{ opacity: i === index ? 1 : 0.2, scale: i === index ? 1 : 0.8 }}
                transition={{ duration: 0.2 }}
              />
            </button>
          ))}
        </div>
      </section>
    </Screen>
  );
}
