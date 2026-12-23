'use client';

import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { useEffect, useLayoutEffect, useRef, useState, type ComponentType } from 'react';
import { ft, type FirstRunKey, type LanguageCode } from '@/i18n/first-run';
import { Heading, PrimaryButton, Screen } from '../ui';
import { CartScene } from './cart-scene';
import { SavingsScene } from './savings-scene';
import { SpinScene } from './spin-scene';

/** Each feature is a short animated scene. `ms`: how long autoplay stays, enough to see how it ends. */
const SLIDES: readonly { id: string; title: FirstRunKey; body: FirstRunKey; scene: ComponentType<{ lang: LanguageCode; still: boolean }>; ms: number; playable?: true }[] = [
  { id: 'cart', title: 'features.cart.title', body: 'features.cart.body', scene: CartScene, ms: 8200 },
  { id: 'spin', title: 'features.spin.title', body: 'features.spin.body', scene: SpinScene, ms: 12500, playable: true },
  { id: 'save', title: 'features.save.title', body: 'features.save.body', scene: SavingsScene, ms: 0 },
];

/** Scenes are drawn at this size, in px, then scaled to the space between the caption and the dots. */
const SCENE_W = 350;
const SCENE_H = 420;

function useFitScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setScale(Math.max(0.4, Math.min(1.15, el.clientHeight / SCENE_H, (el.clientWidth + 16) / SCENE_W)));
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
    const id = window.setTimeout(() => setIndex((i) => i + 1), SLIDES[index]!.ms);
    return () => clearTimeout(id);
  }, [auto, reduce, index]);
  const stop = () => setAuto(false);
  const go = (i: number) => { stop(); setIndex(Math.max(0, Math.min(SLIDES.length - 1, i))); };

  const { id, scene: Scene, playable } = SLIDES[index]!;

  return (
    <Screen
      delay={delay}
      scroll={false}
      footer={
        <PrimaryButton onClick={onContinue}>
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
              {i === 0 ? (
                <Heading ref={heading} className="text-[clamp(1.5rem,7vw,1.75rem)] leading-[1.1]">{ft(lang, s.title)}</Heading>
              ) : (
                <p className="text-[clamp(1.5rem,7vw,1.75rem)] leading-[1.1] font-semibold tracking-[-0.045em]">{ft(lang, s.title)}</p>
              )}
              <p className="mx-auto mt-2 max-w-[22rem] text-[14px] leading-snug text-muted">{ft(lang, s.body)}</p>
            </m.div>
          ))}
        </div>

        <m.div
          ref={stage}
          role="group"
          aria-roledescription="slide"
          aria-label={ft(lang, 'features.slide', { n: index + 1, total: SLIDES.length })}
          className="relative mt-4 min-h-0 flex-1 touch-pan-y"
          onPanEnd={(_, info) => {
            if (info.offset.x < -48 || info.velocity.x < -450) go(index + 1);
            else if (info.offset.x > 48 || info.velocity.x > 450) go(index - 1);
          }}
        >
          {/* Remounted on every visit, so the scene plays from the start. The caption carries the meaning; only the wheel can be played with. */}
          <AnimatePresence>
            <m.div key={id} aria-hidden={playable ? undefined : true} className="pointer-events-none absolute top-1/2 left-1/2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} transition={{ duration: 0.25 }}>
              {/* Centred by margins: on short phones the unscaled box is taller than its space. */}
              <div className="relative" style={{ width: SCENE_W, height: SCENE_H, marginLeft: -SCENE_W / 2, marginTop: -SCENE_H / 2, scale }}>
                <Scene lang={lang} still={reduce} />
              </div>
            </m.div>
          </AnimatePresence>
        </m.div>

        <div className="flex justify-center pt-2">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => go(i)}
              aria-label={ft(lang, 'features.show', { n: i + 1 })}
              aria-current={i === index ? 'true' : undefined}
              className="grid h-11 w-12 place-items-center rounded-full"
            >
              <span className={`block h-[5px] w-9 overflow-hidden rounded-full ${i < index || (i === index && !(auto && s.ms)) ? 'bg-ink' : 'bg-ink/20'}`}>
                {/* Autoplay shows how long is left. */}
                {i === index && auto && s.ms > 0 && <m.span className="block h-full rounded-full bg-ink" style={{ originX: 0 }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: s.ms / 1000, ease: 'linear' }} />}
              </span>
            </button>
          ))}
        </div>
      </section>
    </Screen>
  );
}
