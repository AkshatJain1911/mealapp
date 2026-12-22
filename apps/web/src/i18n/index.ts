import { bn } from './bn';
import { en, type Catalogue, type MessageKey } from './en';
import type { LanguageCode } from './first-run';
import { gu } from './gu';
import { hi } from './hi';
import { kn } from './kn';
import { mr } from './mr';
import { ta } from './ta';
import { te } from './te';

export type { MessageKey };

const catalogues: Readonly<Record<LanguageCode, Catalogue>> = { en, hi, ta, te, bn, mr, kn, gu };

type Vars = Readonly<Record<string, string | number>>;

/** Looks up a string in one language and fills its {placeholders}. */
export function translate(lang: LanguageCode, key: MessageKey, vars: Vars = {}): string {
  const catalogue: Partial<Record<MessageKey, string>> = catalogues[lang];
  const s = catalogue[key] ?? en[key];
  return s.replace(/\{(\w+)\}/g, (whole, name: string) => String(vars[name] ?? whole));
}

/** English, for text outside the user's chosen language: the app name and page metadata. */
export const t = (key: MessageKey, vars?: Vars): string => translate('en', key, vars);

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

/** Money is integer paise everywhere; this is the only place it becomes rupees. Digits stay 0-9 in every language. */
export const formatPaise = (paise: number): string => rupees.format(paise / 100);
