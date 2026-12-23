'use client';

import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { t } from '@/i18n';
import { LANGUAGES, ft, type LanguageCode } from '@/i18n/first-run';
import { Choice, PrimaryButton } from '../ui';
import { Chilli, LeafSprig, StarAnise } from './food-art';
import { PLATES } from './plates';
import { WelcomePlate } from './welcome-plate';

/** How long each language's meal is shown while nobody has touched the screen. */
const TOUR_MS = 2600;
/** The tour plays once per visit, not again on coming back to this screen. */
let toured = false;
const EASE = [0.2, 0.8, 0.2, 1] as const;

/** Spices lying around the plate: position and size in % of the plate, and how each one drifts. */
const LOOSE = [
  { art: Chilli, x: -5, y: 78, size: 20, turn: 62, drift: 7 },
  { art: StarAnise, x: 87, y: 1, size: 13, turn: 10, drift: 8.5 },
  { art: LeafSprig, x: 88, y: 76, size: 21, turn: 24, drift: 6.5 },
] as const;

/**
 * The first screen: a big plate, a question and the eight languages. Until it is touched, the plate
 * goes once round the languages, showing a meal and "What's cooking today?" from each. Picking a
 * language serves its meal; so does swiping the plate.
 */
export function WelcomeScreen({ lang, onPick, onContinue, move }: {
  lang: LanguageCode;
  onPick: (l: LanguageCode) => void;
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

  const pick = (l: LanguageCode) => { setStop(null); onPick(l); };
  const swipe = (dx: number) => {
    const from = LANGUAGES.findIndex((l) => l.code === shown);
    pick(LANGUAGES[(from + (dx < 0 ? 1 : LANGUAGES.length - 1)) % LANGUAGES.length]!.code);
  };

  return (
    <m.section
      className="absolute inset-0 flex flex-col overflow-hidden"
      initial={false}
      animate={{ backgroundColor: PLATES[shown].tint }}
      transition={{ duration: 0.45 }}
      onPointerDownCapture={() => setStop(null)}
      onKeyDownCapture={() => setStop(null)}
    >
      {/* The plate takes whatever height the sheet leaves. */}
      <div className="[container-type:size] relative min-h-0 flex-1">
        {/* Only where the plate leaves the corner free: on short phones it would sit on the plate. */}
        <m.span className="absolute top-6 left-5 z-10 hidden text-[17px] font-extrabold tracking-[-0.03em] [@container(max-aspect-ratio:0.92)]:block" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
          {t('app.name')}
        </m.span>
        <m.div
          className="absolute top-1/2 left-1/2 size-[min(98cqw,94cqh)] -translate-x-1/2 -translate-y-1/2 touch-pan-y"
          onPanEnd={(_, i) => { if (Math.abs(i.offset.x) > 40 && Math.abs(i.offset.x) > Math.abs(i.offset.y)) swipe(i.offset.x); }}
        >
          {LOOSE.map((l, i) => (
            <m.div
              key={i}
              className="absolute"
              style={{ left: `${l.x}%`, top: `${l.y}%`, width: `${l.size}%`, height: `${l.size}%`, rotate: l.turn }}
              initial={reduce ? false : { scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 14, delay: 0.95 + i * 0.09 }}
            >
              <div className="welcome-drift size-full" style={{ animationDuration: `${l.drift}s` }}><l.art /></div>
            </m.div>
          ))}
          <m.div layoutId={reduce ? undefined : 'thali'} transition={move} className="size-full">
            <WelcomePlate lang={shown} wait={settled ? 0.06 : 0.42} />
          </m.div>
        </m.div>
      </div>

      <m.div
        className="relative rounded-t-[34px] bg-paper px-5 pt-7 pb-[max(1rem,env(safe-area-inset-bottom))]"
        initial={reduce ? { opacity: 0 } : { y: '100%' }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, delay: 0.12, ease: EASE }}
      >
        {/* What is on the plate, in its own language, sitting on the sheet's edge. */}
        <div className="absolute inset-x-0 -top-[17px] grid place-items-center" aria-hidden="true">
          <AnimatePresence mode="popLayout" initial={false}>
            <m.span
              key={shown}
              lang={shown}
              className="rounded-full bg-ink px-4 py-[7px] text-[13px] leading-[20px] font-semibold text-white"
              initial={{ y: 12, scale: 0.9, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: -10, scale: 0.94, opacity: 0, transition: { duration: 0.12 } }}
              transition={{ type: 'spring', stiffness: 420, damping: 26, delay: 0.12 }}
            >
              {ft(shown, 'welcome.plate')}
            </m.span>
          </AnimatePresence>
        </div>

        {/* Read out once, in the chosen language; the changing copy is only for the eye. */}
        <h1 ref={heading} tabIndex={-1} className="focus:outline-none">
          <span lang={lang} className="sr-only">{ft(lang, 'greeting')}. {ft(lang, 'welcome.title')}</span>
          <span aria-hidden="true" className="grid overflow-hidden">
            <AnimatePresence initial={false}>
              <m.span
                key={shown}
                lang={shown}
                className="flex h-[1.45em] items-center leading-[1.2] whitespace-nowrap font-extrabold tracking-[-0.035em] [grid-area:1/1]"
                // Tamil runs longer than the rest: smaller, so it stays on one line.
                style={{ fontSize: `calc(clamp(1.5rem, 8.4vw, 2.15rem) * ${shown === 'ta' ? 0.7 : 1})` }}
                initial={reduce ? { opacity: 0 } : { y: '70%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={reduce ? { opacity: 0 } : { y: '-60%', opacity: 0, transition: { duration: 0.18, ease: 'easeIn' } }}
                transition={{ duration: 0.42, ease: EASE, delay: 0.08 }}
              >
                {ft(shown, 'welcome.title')}
              </m.span>
            </AnimatePresence>
          </span>
        </h1>

        <fieldset className="mt-3">
          <legend className="text-[14px] leading-snug text-muted">{ft(lang, 'language.subtitle')}</legend>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {LANGUAGES.map((l) => {
              const on = l.code === lang;
              return (
                <Choice
                  key={l.code}
                  name="language"
                  value={l.code}
                  checked={on}
                  onSelect={() => pick(l.code)}
                  className={`relative flex min-h-[58px] flex-col items-center justify-center rounded-[19px] px-1 text-center ${on ? 'text-white' : 'bg-card text-ink'}`}
                >
                  {on && <m.span layoutId={reduce ? undefined : 'language-on'} className="absolute inset-0 rounded-[19px] bg-ink" transition={{ type: 'spring', stiffness: 480, damping: 36 }} />}
                  <span lang={l.code} className="relative text-[16px] leading-[1.3] font-bold tracking-[-0.01em]">{l.native}</span>
                  <span className={`relative text-[11px] leading-[1.3] font-medium ${on ? 'text-mint' : 'text-muted'}`}>{l.english}</span>
                </Choice>
              );
            })}
          </div>
        </fieldset>
        <div className="mt-4">
          <PrimaryButton onClick={onContinue}><span lang={lang}>{ft(lang, 'continue')}</span></PrimaryButton>
        </div>
      </m.div>
    </m.section>
  );
}
