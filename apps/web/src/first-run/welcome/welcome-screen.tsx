'use client';

import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { LANGUAGES, ft, type LanguageCode } from '@/i18n/first-run';
import { Choice, PrimaryButton } from '../ui';

/** How long each language's sentence is shown while nobody has touched the screen. */
const TOUR_MS = 2400;
/** The tour plays once per visit, not again on coming back to this screen. */
let toured = false;
const EASE = [0.2, 0.8, 0.2, 1] as const;

/**
 * The first screen: the thali photo (drawn behind this by PlatePhoto), one sentence and the eight
 * languages that finish it ("Let's talk food in English"). The language's name in it has the colour of
 * its button. Until it is touched, the sentence goes once round the languages, its button outlined,
 * and the plate turns with it. Picking a language, or swiping the plate, turns the plate too.
 */
export function WelcomeScreen({ lang, onPick, onTurn, onContinue }: {
  lang: LanguageCode;
  onPick: (l: LanguageCode) => void;
  /** Turn the plate one step, forwards or back. */
  onTurn: (by: 1 | -1) => void;
  onContinue: () => void;
}) {
  const reduce = useReducedMotion() ?? false;
  const heading = useRef<HTMLHeadingElement>(null);
  // One tour: every other language once, then back to the chosen one. Any touch or key ends it.
  const [stop, setStop] = useState<number | null>(() => (toured ? null : 0));
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    toured = true;
  }, []);
  const touring = stop !== null && !reduce;
  useEffect(() => {
    if (!touring) return;
    const id = window.setTimeout(() => {
      setStop(stop + 1 >= LANGUAGES.length ? null : stop + 1);
      onTurn(1);
    }, stop === 0 ? TOUR_MS + 900 : TOUR_MS);
    return () => clearTimeout(id);
  }, [touring, stop, onTurn]);
  const indexOf = (l: LanguageCode) => LANGUAGES.findIndex((x) => x.code === l);
  const shown = touring ? LANGUAGES[(indexOf(lang) + stop) % LANGUAGES.length]!.code : lang;

  const pick = (l: LanguageCode) => {
    if (l !== lang) onTurn(indexOf(l) > indexOf(lang) ? 1 : -1);
    setStop(null);
    onPick(l);
  };
  const swipe = (dx: number) => {
    const by = dx < 0 ? -1 : 1; // the plate follows the finger
    setStop(null);
    onTurn(by);
    onPick(LANGUAGES[(indexOf(lang) - by + LANGUAGES.length) % LANGUAGES.length]!.code);
  };

  return (
    <section className="absolute inset-0 flex flex-col" onPointerDownCapture={() => setStop(null)} onKeyDownCapture={() => setStop(null)}>
      {/* Over the plate: swipe to turn it. */}
      <m.div
        className="min-h-0 flex-1 touch-pan-y"
        onPanEnd={(_, i) => { if (Math.abs(i.offset.x) > 40 && Math.abs(i.offset.x) > Math.abs(i.offset.y)) swipe(i.offset.x); }}
      />

      <div className="relative px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {/* The plate sinks into the page here, so the words stay readable over any part of it. */}
        <m.div
          className="pointer-events-none absolute inset-x-[-50vw] -top-28 bottom-0 bg-[linear-gradient(transparent,rgb(11_11_10/0.82)_7.5rem,var(--color-paper)_11rem)]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
        />

        {/* Read out once, in the chosen language; the changing copy is only for the eye. */}
        <h1 ref={heading} tabIndex={-1} className="relative focus:outline-none">
          <span lang={lang} className="sr-only">{ft(lang, 'greeting')}. {ft(lang, 'welcome.title').replaceAll('*', '')}</span>
          <span aria-hidden="true" className="grid">
            <AnimatePresence initial={false}>
              <m.span
                key={shown}
                lang={shown}
                className="flex items-end px-1 font-semibold tracking-[-0.05em] text-balance [grid-area:1/1]"
                // One size of box for every language, so nothing below moves. Tamil runs longest: smaller.
                style={{ height: 'calc(var(--h) * 2.2)', lineHeight: shown === 'ta' ? 1.24 : 1.08, fontSize: `calc(var(--h) * ${shown === 'en' ? 1 : shown === 'ta' ? 0.76 : 0.88})`, '--h': 'clamp(2rem, min(12.4vw, 6vh), 3.4rem)' } as React.CSSProperties}
                initial={reduce ? { opacity: 0 } : { y: 28, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={reduce ? { opacity: 0 } : { y: -20, opacity: 0, transition: { duration: 0.16, ease: 'easeIn' } }}
                transition={{ duration: 0.5, ease: EASE, delay: 0.12 }}
              >
                <span className="max-w-[9.5em]">{ft(shown, 'welcome.title').split('*').map((part, i) => (i % 2 ? <span key={i} className="text-coriander">{part}</span> : part))}</span>
              </m.span>
            </AnimatePresence>
          </span>
        </h1>

        <fieldset className="relative mt-6">
          <legend className="sr-only">{ft(lang, 'language.subtitle')}</legend>
          <div className="grid grid-cols-4 gap-2">
            {LANGUAGES.map((l, i) => {
              const on = l.code === lang;
              return (
                <m.div key={l.code} className="flex" initial={reduce ? false : { y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease: EASE, delay: 0.3 + i * 0.04 }}>
                  <Choice
                    name="language"
                    value={l.code}
                    checked={on}
                    onSelect={() => pick(l.code)}
                    className={`glass relative grid min-h-[56px] flex-1 place-items-center rounded-[18px] ${on ? 'text-coriander-ink' : 'text-ink'}`}
                  >
                    {on && <m.span layoutId={reduce ? undefined : 'language-on'} className="absolute inset-0 rounded-[18px] bg-coriander" transition={{ type: 'spring', stiffness: 460, damping: 36 }} />}
                    <span className={`absolute inset-0 rounded-[18px] border-2 border-coriander transition-opacity duration-300 ${touring && l.code === shown && !on ? 'opacity-100' : 'opacity-0'}`} />
                    <span lang={l.code} className="relative text-[16px] font-semibold">{l.native}</span>
                  </Choice>
                </m.div>
              );
            })}
          </div>
        </fieldset>
        <m.div className="relative mt-5" initial={reduce ? { opacity: 0 } : { y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, delay: 0.62, ease: EASE }}>
          <PrimaryButton onClick={onContinue}><span lang={lang}>{ft(lang, 'continue')}</span></PrimaryButton>
        </m.div>
      </div>
    </section>
  );
}
