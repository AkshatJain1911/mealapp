'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { loadCookCatalogue, type CookCatalogue } from '@/i18n/cook';
import { LANGUAGES, type LanguageCode } from '@/i18n/first-run';
import { pt } from '@/i18n/plan';
import type { MyRecipe } from '@/recipes/types';
import type { Addon } from '@/store/doc';
import { loadCookLanguage, saveCookLanguage } from '../cook-language';
import { cookMessage, whatsappUrl } from '../cook-message';
import { planSource } from '../source';
import type { PlanState } from '../types';
import { cookExtras, dayInfo } from '../view';
import { CloseButton, Sheet } from './sheet';

/** WhatsApp's own *bold* and _italic_, drawn the way the cook will see them. */
function Formatted({ text }: { text: string }) {
  return text.split(/(\*[^*\n]+\*|_[^_\n]+_)/).map((s, i) => (
    <Fragment key={i}>{i % 2 === 0 ? s : s.startsWith('*') ? <strong>{s.slice(1, -1)}</strong> : <em>{s.slice(1, -1)}</em>}</Fragment>
  ));
}

/**
 * The day's message exactly as the cook gets it, in the language picked here, and a button that opens
 * WhatsApp with it. "Just me" plates and the household's own recipes (switched on) go with it.
 */
export function CookSheet({ plan, day, recipes = {}, addons = [], onClose }: {
  plan: PlanState;
  day: number;
  recipes?: Readonly<Record<string, MyRecipe>>;
  addons?: readonly Addon[];
  onClose: () => void;
}) {
  const [lang, setLang] = useState<LanguageCode>(loadCookLanguage);
  const [loaded, setLoaded] = useState<{ lang: LanguageCode; catalogue: CookCatalogue } | null>(null);
  const [failed, setFailed] = useState<LanguageCode | null>(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let current = true;
    loadCookCatalogue(lang).then(
      (catalogue) => { if (current) { setLoaded({ lang, catalogue }); setFailed(null); } },
      () => { if (current) setFailed(lang); },
    );
    return () => { current = false; };
  }, [lang, tries]);

  const menu = useMemo(() => planSource.cookDay(plan, day), [plan, day]);
  const extras = useMemo(() => cookExtras(menu, day, recipes, addons), [menu, day, recipes, addons]);
  // Never offer the last language's text under a newly picked one.
  const message = loaded?.lang === lang ? cookMessage(menu, lang, loaded.catalogue, extras) : null;

  const pick = (l: LanguageCode) => {
    setLang(l);
    saveCookLanguage(l);
  };

  return (
    <Sheet
      label={pt('cook.label')}
      onClose={onClose}
      className="flex max-h-[calc(100%-24px)] flex-col rounded-t-[34px] bg-[#EFEDE7] px-5 pt-[22px]"
      style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}
    >
      {(grab) => (
        <>
          <div {...grab} className="flex shrink-0 items-start gap-3">
            <div className="flex-1 basis-0">
              <h2 className="m-0 text-[25px] leading-[1.15] font-extrabold tracking-[-0.9px]">{pt('cook.title', { day: dayInfo(plan, day).full })}</h2>
              <p className="mt-[5px] mb-0 text-[14px] leading-[1.4] text-[#5A5A50]">{pt('cook.body')}</p>
            </div>
            <CloseButton onClose={onClose} />
          </div>
          <fieldset className="m-0 mt-4 shrink-0 border-0 p-0">
            <legend className="sr-only">{pt('cook.language')}</legend>
            <div className="grid grid-cols-4 gap-2">
              {LANGUAGES.map((l) => (
                <label
                  key={l.code}
                  className="relative grid h-11 cursor-pointer place-items-center rounded-full bg-white text-[14px] font-bold text-[#14140F] has-checked:bg-[#14140F] has-checked:text-[#EFEDE7] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#14140F]"
                >
                  <input
                    type="radio"
                    name="cook-language"
                    value={l.code}
                    checked={l.code === lang}
                    onChange={() => pick(l.code)}
                    aria-label={l.english}
                    className="absolute inset-0 m-0 cursor-pointer opacity-0"
                  />
                  <span lang={l.code} aria-hidden="true">{l.native}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div
            className="wp-scroll mt-[14px] h-[420px] min-h-0 shrink overflow-y-auto overscroll-contain rounded-[24px] rounded-tr-[6px] bg-[#DCF0D2] px-[18px] py-4"
            tabIndex={0}
            role="region"
            aria-label={pt('cook.preview')}
          >
            {message !== null ? (
              <p lang={lang} className="m-0 text-[15.5px] leading-[1.55] break-words whitespace-pre-wrap text-[#14140F]"><Formatted text={message} /></p>
            ) : failed === lang ? (
              <div role="alert" className="text-[15px] leading-[1.5]">
                <p className="m-0">{pt('cook.failed')}</p>
                <button type="button" onClick={() => { setFailed(null); setTries((n) => n + 1); }} className="mt-2 h-11 cursor-pointer rounded-full border-0 bg-white px-5 font-bold text-[#14140F]">{pt('cook.retry')}</button>
              </div>
            ) : null}
          </div>
          {message !== null ? (
            <a
              href={whatsappUrl(message)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="mt-[14px] grid h-[60px] w-full shrink-0 place-items-center rounded-[30px] bg-[#14140F] text-[17px] font-bold text-[#EFEDE7] no-underline"
            >
              {pt('cook.send')}
            </a>
          ) : (
            <span aria-disabled="true" className="mt-[14px] grid h-[60px] w-full shrink-0 place-items-center rounded-[30px] bg-[#14140F] text-[17px] font-bold text-[#EFEDE7] opacity-40">{pt('cook.send')}</span>
          )}
        </>
      )}
    </Sheet>
  );
}
