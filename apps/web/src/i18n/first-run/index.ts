import { en, type FirstRunKey } from './en';
import { hi } from './hi';
import { ta } from './ta';
import { te } from './te';
import { bn } from './bn';
import { mr } from './mr';
import { kn } from './kn';
import { gu } from './gu';

export type { FirstRunKey };
/** A language's first-run strings. Missing keys fall back to English. */
export type FirstRunCatalogue = Partial<Record<FirstRunKey, string>>;

export type LanguageCode = 'en' | 'hi' | 'ta' | 'te' | 'bn' | 'mr' | 'kn' | 'gu';

/** Tile order on the language screen: own script first, English name underneath. */
export const LANGUAGES: readonly { code: LanguageCode; native: string; english: string }[] = [
  { code: 'en', native: 'English', english: 'English' },
  { code: 'hi', native: 'हिन्दी', english: 'Hindi' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil' },
  { code: 'te', native: 'తెలుగు', english: 'Telugu' },
  { code: 'bn', native: 'বাংলা', english: 'Bengali' },
  { code: 'mr', native: 'मराठी', english: 'Marathi' },
  { code: 'kn', native: 'ಕನ್ನಡ', english: 'Kannada' },
  { code: 'gu', native: 'ગુજરાતી', english: 'Gujarati' },
];

const catalogues: Readonly<Record<LanguageCode, FirstRunCatalogue>> = { en, hi, ta, te, bn, mr, kn, gu };

export const isLanguageCode = (v: unknown): v is LanguageCode =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(catalogues, v);

/** The string in `lang`, else English, with {placeholders} filled. */
export function ft(lang: LanguageCode, key: FirstRunKey, vars: Readonly<Record<string, string | number>> = {}): string {
  const s = catalogues[lang][key] ?? en[key];
  return s.replace(/\{(\w+)\}/g, (whole, name: string) => String(vars[name] ?? whole));
}

