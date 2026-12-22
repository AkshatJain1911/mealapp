'use client';

import { createContext, useContext, useMemo } from 'react';
import { translate, type MessageKey } from '.';
import type { LanguageCode } from './first-run';

/** The language the user picked in the intro. */
export const LanguageContext = createContext<LanguageCode>('en');

export function useI18n() {
  const lang = useContext(LanguageContext);
  return useMemo(() => {
    const t = (key: MessageKey, vars?: Readonly<Record<string, string | number>>) => translate(lang, key, vars);
    return { lang, t, people: (n: number) => t(n === 1 ? 'people.one' : 'people.other', { n }) };
  }, [lang]);
}
