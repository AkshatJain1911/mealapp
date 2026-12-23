'use client';

import { useEffect, useRef } from 'react';
import { ft, type LanguageCode } from '@/i18n/first-run';
import { AGE_RANGES, type AgeRange } from './storage';
import { Choice, Heading, PrimaryButton, Screen } from './ui';

/** Moves focus to the screen's heading, so a screen reader announces the new screen. */
function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return ref;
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
