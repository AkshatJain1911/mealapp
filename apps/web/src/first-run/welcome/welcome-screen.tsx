'use client';

import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { LANGUAGES, ft, type LanguageCode } from '@/i18n/first-run';
import { Choice, PrimaryButton } from '../ui';
import { StarAnise } from './food-art';
import { WelcomePlate } from './welcome-plate';

/** How long each language's meal is shown while nobody has touched the screen. */
const TOUR_MS = 2600;
/** The tour plays once per visit, not again on coming back to this screen. */
let toured = false;
const EASE = [0.2, 0.8, 0.2, 1] as const;

/** Spices lying beside the plate: position and size in % of the plate, and how each one drifts. */
const LOOSE = [
  { art: StarAnise, x: 80, y: -3, size: 12, turn: 10, drift: 8.5 },
] as const;

/**
 * The first screen: a big plate, a question and the eight languages. Until it is touched, the plate
 * goes once round the languages, showing a meal and "What's cooking today?" from each. Picking a
 * language serves its meal; so does swiping the plate.
 */
export function WelcomeScreen({ lang, onPick, onShow, onContinue, move }: {
  lang: LanguageCode;
  onPick: (l: LanguageCode) => void;
  /** The language whose meal is on the plate, which may be one of the tour's. */
  onShow: (l: LanguageCode) => void;
  onContinue: () => void;
  /** The plate's move from the splash and on to the header. */
  move: object;
}) {
  const reduce = useReducedMotion() ?? false;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    toured = true;
  }, []);

  // One tour: every other language once, then back to the chosen one. Any touch or key ends it.
  const [stop, setStop] = useState<number | null>(() => (toured ? null : 0));
  const touring = stop !== null && !reduce;
  useEffect(() => {
    if (!touring) return;
    const id = window.setTimeout(() => setStop((n) => (n === null || n + 1 >= LANGUAGES.length ? null : n + 1)), stop === 0 ? TOUR_MS + 900 : TOUR_MS);
    return () => clearTimeout(id);
  }, [touring, stop]);
  const at = LANGUAGES.findIndex((l) => l.code === lang);
  const shown = touring ? LANGUAGES[(at + stop) % LANGUAGES.length]!.code : lang;

  // The first meal waits for the plate to finish growing.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(true), 900);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => onShow(shown), [onShow, shown]);

  const pick = (l: LanguageCode) => { setStop(null); onPick(l); };
  const swipe = (dx: number) => {
    const from = LANGUAGES.findIndex((l) => l.code === shown);
    pick(LANGUAGES[(from + (dx < 0 ? 1 : LANGUAGES.length - 1)) % LANGUAGES.length]!.code);
  };

  return (
    <section
      className="absolute inset-0 flex flex-col overflow-hidden"
      onPointerDownCapture={() => setStop(null)}
      onKeyDownCapture={() => setStop(null)}
    >
      {/* Read out once, in the chosen language; the changing copy is only for the eye. */}
      <h1 ref={heading} tabIndex={-1} className="relative px-5 pt-[clamp(18px,4.2vh,38px)] focus:outline-none">
        <span lang={lang} className="sr-only">{ft(lang, 'greeting')}. {ft(lang, 'welcome.title')}</span>
        <span aria-hidden="true" className="grid">
          <AnimatePresence initial={false}>
            <m.span
              key={shown}
              lang={shown}
              className="flex h-[2.3em] items-end font-display leading-[1.12] font-bold tracking-[-0.04em] text-balance [grid-area:1/1]"
              // Tamil runs longer than the rest: smaller, so it stays on two lines.
              style={{ fontSize: `calc(clamp(2rem, min(12.6vw, 6.3vh), 3.4rem) * ${shown === 'ta' ? 0.78 : shown === 'en' ? 1 : 0.9})`, height: 'calc(clamp(2rem, min(12.6vw, 6.3vh), 3.4rem) * 2.3)' }}
              initial={reduce ? { opacity: 0 } : { y: 26, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { y: -18, opacity: 0, transition: { duration: 0.16, ease: 'easeIn' } }}
              transition={{ duration: 0.45, ease: EASE, delay: 0.1 }}
            >
              <span className="max-w-[9.5em]">{ft(shown, 'welcome.title')}</span>
            </m.span>
          </AnimatePresence>
          <AnimatePresence initial={false}>
            <m.span
              key={shown}
              lang={shown}
              className="mt-2 text-[15px] leading-[22px] font-medium text-saffron [grid-area:2/1]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.12 } }}
              transition={{ duration: 0.3, delay: 0.3 }}
            >
              {ft(shown, 'welcome.plate')}
            </m.span>
          </AnimatePresence>
        </span>
      </h1>

      {/* The plate fills what is left and runs on under the glass tiles, which blur its edge. */}
      <div className="relative min-h-0 flex-1 [container-type:size]">
        <m.div
          className="absolute -bottom-[74px] left-1/2 size-[min(118cqw,calc(100cqh+58px))] -translate-x-1/2 touch-pan-y"
          onPanEnd={(_, i) => { if (Math.abs(i.offset.x) > 40 && Math.abs(i.offset.x) > Math.abs(i.offset.y)) swipe(i.offset.x); }}
        >
          <m.div layoutId={reduce ? undefined : 'thali'} transition={move} className="size-full">
            <WelcomePlate lang={shown} wait={settled ? 0.06 : 0.42} />
          </m.div>
          {LOOSE.map((l, i) => (
            <m.div
              key={i}
              className="pointer-events-none absolute"
              style={{ left: `${l.x}%`, top: `${l.y}%`, width: `${l.size}%`, height: `${l.size}%`, rotate: l.turn }}
              initial={reduce ? false : { scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 14, delay: 0.95 + i * 0.09 }}
            >
              <div className="welcome-drift size-full" style={{ animationDuration: `${l.drift}s` }}><l.art /></div>
            </m.div>
          ))}
        </m.div>
      </div>

      <div className="relative px-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <fieldset>
          <legend className="sr-only">{ft(lang, 'language.subtitle')}</legend>
          <div className="grid grid-cols-4 gap-2">
            {LANGUAGES.map((l, i) => {
              const on = l.code === lang;
              return (
                // The entrance moves only transform: opacity on a parent would switch the blur off.
                <m.div key={l.code} className="flex" initial={reduce ? false : { y: 260 }} animate={{ y: 0 }} transition={{ type: 'spring', stiffness: 210, damping: 22, delay: 0.2 + i * 0.035 }}>
                  <Choice
                    name="language"
                    value={l.code}
                    checked={on}
                    onSelect={() => pick(l.code)}
                    className={`glass relative flex min-h-[64px] flex-1 flex-col items-center justify-center rounded-[20px] px-1 text-center ${i < 4 ? 'glass-blur' : ''} ${on ? 'text-on-brass' : 'text-ink'}`}
                  >
                    {on && <m.span layoutId={reduce ? undefined : 'language-on'} className="brass absolute inset-0 rounded-[20px]" transition={{ type: 'spring', stiffness: 480, damping: 36 }} />}
                    <span lang={l.code} className="relative text-[17px] leading-[1.3] font-bold tracking-[-0.01em]">{l.native}</span>
                    <span className={`relative text-[11px] leading-[1.35] font-medium ${on ? 'text-on-brass/80' : 'text-ink/75'}`}>{l.english}</span>
                  </Choice>
                </m.div>
              );
            })}
          </div>
        </fieldset>
        <m.div className="mt-4" initial={reduce ? { opacity: 0 } : { y: 180 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, delay: 0.3, ease: EASE }}>
          <PrimaryButton onClick={onContinue}><span lang={lang}>{ft(lang, 'continue')}</span></PrimaryButton>
        </m.div>
      </div>
    </section>
  );
}
