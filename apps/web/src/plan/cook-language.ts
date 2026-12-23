import { loadProfile } from '@/first-run/storage';
import { isLanguageCode, type LanguageCode } from '@/i18n/first-run';

const KEY = 'mealapp.cook-language.v1';

/** The language last sent in, else the app's own language, else Hindi: an English app doesn't mean an English-reading cook. */
export function loadCookLanguage(): LanguageCode {
  try {
    const saved = window.localStorage.getItem(KEY);
    if (isLanguageCode(saved)) return saved;
  } catch {
    // No storage: fall through to the default.
  }
  const app = loadProfile().language;
  return app === 'en' ? 'hi' : app;
}

export function saveCookLanguage(lang: LanguageCode): void {
  try {
    window.localStorage.setItem(KEY, lang);
  } catch {
    // Not remembered; the sheet still uses it for this visit.
  }
}
