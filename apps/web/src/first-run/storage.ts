import { isLanguageCode, type LanguageCode } from '@/i18n/first-run';

export const AGE_RANGES = ['18-22', '23-27', '28-34', '35-44', '45-59', '60+'] as const;
export type AgeRange = (typeof AGE_RANGES)[number];

export interface FirstRunProfile {
  language: LanguageCode;
  name: string;
  age?: AgeRange;
  /** Set when the name screen is done: returning users skip the intro. */
  completed: boolean;
}

const KEY = 'mealapp.first-run.v1';
export const EMPTY_PROFILE: FirstRunProfile = { language: 'en', name: '', completed: false };

/**
 * localStorage can be missing or throw (storage disabled, some private modes, quota). Then the
 * profile lives in memory for this visit only, and onboarding simply runs again next time.
 */
let memory: FirstRunProfile | null = null;

function storage(): Storage | null {
  try {
    const s = window.localStorage;
    const probe = `${KEY}.probe`;
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export function loadProfile(): FirstRunProfile {
  const s = storage();
  if (!s) return memory ?? EMPTY_PROFILE;
  try {
    const raw: unknown = JSON.parse(s.getItem(KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return EMPTY_PROFILE;
    const r = raw as Record<string, unknown>;
    const age = AGE_RANGES.find((a) => a === r.age);
    return {
      language: isLanguageCode(r.language) ? r.language : 'en',
      name: typeof r.name === 'string' ? r.name.slice(0, 40) : '',
      ...(age ? { age } : {}),
      completed: r.completed === true && typeof r.name === 'string' && r.name.trim() !== '',
    };
  } catch {
    return EMPTY_PROFILE;
  }
}

export function saveProfile(p: FirstRunProfile): void {
  memory = p;
  try {
    storage()?.setItem(KEY, JSON.stringify(p));
  } catch {
    // Quota or a revoked permission: the in-memory copy still carries this visit.
  }
}

export function clearProfile(): void {
  memory = null;
  try {
    storage()?.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

/** The saved language, without touching anything else. */
export function savedLanguage(): LanguageCode {
  if (memory) return memory.language;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? 'null') as { language?: unknown } | null;
    return isLanguageCode(raw?.language) ? raw.language : 'en';
  } catch {
    return 'en';
  }
}
