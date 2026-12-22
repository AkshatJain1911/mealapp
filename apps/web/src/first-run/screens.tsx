'use client';

import { AnimatePresence, m } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { LANGUAGES, ft, type LanguageCode } from '@/i18n/first-run';
import { AGE_RANGES, type AgeRange } from './storage';
import { Choice, Heading, PrimaryButton, Screen } from './ui';

/** Moves focus to the screen's heading, so a screen reader announces the new screen. */
function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return ref;
}

/** A label that crossfades when the language changes: old and new share one grid cell, so nothing jumps. */
function Crossfade({ lang, text }: { lang: LanguageCode; text: string }) {
  return (
    <span className="grid">
      <AnimatePresence initial={false}>
        <m.span
          key={lang}
          lang={lang}
          className="[grid-area:1/1]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          {text}
        </m.span>
      </AnimatePresence>
    </span>
  );
}

export function LanguageScreen({ lang, onPick, onContinue, delay }: {
  lang: LanguageCode;
  onPick: (l: LanguageCode) => void;
  onContinue: () => void;
  delay: number;
}) {
  const heading = useFocusOnMount<HTMLHeadingElement>();
  return (
    <Screen delay={delay} footer={<PrimaryButton onClick={onContinue}><Crossfade lang={lang} text={ft(lang, 'continue')} /></PrimaryButton>}>
      <Heading ref={heading} className="mt-4 text-[clamp(2.5rem,12vw,2.875rem)] leading-[1.1]">
        <Crossfade lang={lang} text={ft(lang, 'greeting')} />
      </Heading>
      {/* TODO(i18n): translate the subtitle. */}
      <p className="mt-2 text-[15px] leading-snug text-muted">{ft(lang, 'language.subtitle')}</p>
      <fieldset className="mt-6">
        <legend className="sr-only">{ft(lang, 'language.legend')}</legend>
        <div className="grid grid-cols-2 gap-2.5">
          {LANGUAGES.map((l) => {
            const on = l.code === lang;
            return (
              <Choice
                key={l.code}
                name="language"
                value={l.code}
                checked={on}
                onSelect={() => onPick(l.code)}
                className={`flex min-h-[66px] flex-col justify-center rounded-[22px] px-4 py-2.5 ${on ? 'bg-ink text-white' : 'bg-card text-ink'}`}
              >
                <span lang={l.code} className="text-[19px] font-bold leading-tight tracking-[-0.01em]">{l.native}</span>
                <span className={`mt-0.5 text-[11.5px] font-medium ${on ? 'text-mint' : 'text-muted'}`}>{l.english}</span>
              </Choice>
            );
          })}
        </div>
      </fieldset>
    </Screen>
  );
}

export function NameScreen({ lang, name, age, onName, onAge, onContinue }: {
  lang: LanguageCode;
  name: string;
  age: AgeRange | undefined;
  onName: (n: string) => void;
  onAge: (a: AgeRange | undefined) => void;
  onContinue: () => void;
}) {
  const heading = useFocusOnMount<HTMLHeadingElement>();
  const valid = name.trim() !== '';
  return (
    <Screen
      as="form"
      onSubmit={() => valid && onContinue()}
      footer={<PrimaryButton type="submit" disabled={!valid}><span lang={lang}>{ft(lang, 'continue')}</span></PrimaryButton>}
    >
      {/* TODO(i18n): translate this screen's heading and labels. */}
      <Heading ref={heading} className="mt-3 text-[clamp(1.75rem,8.2vw,2rem)] leading-[1.08]">{ft(lang, 'name.title')}</Heading>
      <div className="mt-6 rounded-[26px] bg-sky px-5 pt-4 pb-5 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-sky-ink">
        <label htmlFor="first-run-name" className="block text-[13px] font-semibold text-sky-ink/75">{ft(lang, 'name.label')}</label>
        <input
          id="first-run-name"
          value={name}
          onChange={(e) => onName(e.target.value)}
          // iOS pans late: once the keyboard is up, make sure the field is still in view.
          onFocus={(e) => { const el = e.currentTarget; setTimeout(() => el.scrollIntoView({ block: 'nearest' }), 350); }}
          maxLength={40}
          autoComplete="given-name"
          autoCapitalize="words"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          className="mt-1 w-full rounded-none border-b-2 border-sky-ink/60 bg-transparent pb-1.5 text-[30px] font-extrabold tracking-[-0.02em] text-sky-ink caret-sky-ink outline-none focus:border-sky-ink"
        />
      </div>
      <fieldset className="mt-2.5 rounded-[26px] bg-peach px-5 pt-4 pb-5">
        <legend className="float-left w-full text-[13px] font-semibold text-peach-ink/80">
          {ft(lang, 'age.label')} <span className="font-medium text-peach-ink/55">· {ft(lang, 'age.optional')}</span>
        </legend>
        <div className="clear-both grid grid-cols-3 gap-2 pt-3">
          {AGE_RANGES.map((a) => {
            const on = a === age;
            return (
              <Choice
                key={a}
                name="age"
                value={a}
                checked={on}
                onSelect={() => onAge(on ? undefined : a)}
                className={`grid h-11 place-items-center rounded-full text-[14px] font-bold ${on ? 'bg-ink text-white' : 'bg-card text-ink'}`}
              >
                {a.replace('-', '–')}
              </Choice>
            );
          })}
        </div>
      </fieldset>
    </Screen>
  );
}

export function HomeScreen({ lang, name, onRestart }: { lang: LanguageCode; name: string; onRestart: () => void }) {
  const heading = useFocusOnMount<HTMLHeadingElement>();
  return (
    <Screen
      footer={
        <div className="flex justify-center">
          <m.button type="button" whileTap={{ scale: 0.97 }} onClick={onRestart} className="h-11 rounded-full bg-card px-5 text-[14px] font-semibold text-ink">
            {ft(lang, 'home.restart')}
          </m.button>
        </div>
      }
    >
      <Heading ref={heading} className="mt-4 text-[clamp(2rem,10vw,2.5rem)] leading-[1.1]">
        <span lang={lang}>{ft(lang, 'greeting')}</span>, {name}
      </Heading>
      {/* TODO(i18n): translate. Placeholder until the week view exists. */}
      <p className="mt-3 text-[15px] text-muted">{ft(lang, 'home.plan')}</p>
    </Screen>
  );
}
