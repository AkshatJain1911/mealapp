import { useSyncExternalStore } from 'react';
import { ALL_WEEKDAYS, CUISINE_CHOICES, GOALS, nextOnboardingStep, type Diet, type MealSlot, type OnboardingDraft, type PortionSize } from '@mealapp/core';

// Answers live in this browser only until there is a backend, so a reload or a dropped connection
// loses nothing.
const KEY = 'mealapp.onboarding.v1';

const SIZES: readonly PortionSize[] = ['large', 'medium', 'small'];
const DIETS: readonly Diet[] = ['veg', 'egg', 'nonveg'];
export const SLOTS: readonly MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

const listOf = <T extends string>(x: unknown, allowed: readonly T[]): x is T[] =>
  Array.isArray(x) && x.every((v) => allowed.includes(v));

/** Keeps only the answers that are still valid; anything else is asked again. */
function sanitise(raw: unknown): OnboardingDraft {
  if (typeof raw !== 'object' || raw === null) return {};
  const r = raw as Record<string, unknown>;
  const d: OnboardingDraft = {};
  if (listOf(r.goals, GOALS)) d.goals = r.goals;
  if (listOf(r.members, SIZES) && r.members.length > 0) d.members = r.members;
  const budget = r.budget_per_person_weekly_paise;
  if (typeof budget === 'number' && Number.isInteger(budget) && budget > 0) d.budget_per_person_weekly_paise = budget;
  const diet = DIETS.find((x) => x === r.diet);
  if (diet) d.diet = diet;
  if (diet && diet !== 'veg' && listOf(r.veg_days, ALL_WEEKDAYS) && r.veg_days.length < ALL_WEEKDAYS.length) d.veg_days = r.veg_days;
  if (listOf(r.cuisines, CUISINE_CHOICES)) d.cuisines = CUISINE_CHOICES.filter((c) => (r.cuisines as string[]).includes(c));
  if (listOf(r.slots, SLOTS) && r.slots.length > 0) d.slots = r.slots;
  return d;
}

/** The answers, and the saved text they were read from: another tab can change it. `text` undefined: kept in memory only. */
let current: { draft: OnboardingDraft; text: string | null | undefined } | undefined;
const listeners = new Set<() => void>();

function read(): OnboardingDraft {
  if (current && current.text === undefined) return current.draft;
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
    if (!current || current.text !== text) current = { draft: sanitise(JSON.parse(text ?? '{}')), text };
  } catch {
    if (!current || current.text !== text) current = { draft: {}, text };
  }
  return current.draft;
}

export function saveDraft(d: OnboardingDraft): void {
  const text = JSON.stringify(d);
  current = { draft: d, text: undefined };
  try {
    localStorage.setItem(KEY, text);
    current = { draft: d, text };
  } catch {
    // Private mode or full storage: the answers still last for this visit.
  }
  listeners.forEach((l) => l());
}

/** The saved answers, outside React (the app store plans new weeks with them). Browser only. */
export const loadDraft = (): OnboardingDraft => read();

/** Whether every household question is answered. Browser only. */
export const isSetupDone = (): boolean => nextOnboardingStep(read()) === null;

export function clearDraft(): void {
  current = { draft: {}, text: undefined };
  try {
    localStorage.removeItem(KEY);
    current = { draft: {}, text: null };
  } catch {
    // Storage is off, so nothing was saved.
  }
  listeners.forEach((l) => l());
}

/**
 * Answers given in another tab count here too. Otherwise two open tabs plan the same week for two
 * different households, each undoing the other's, for as long as both are open.
 */
function subscribe(l: () => void): () => void {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) l(); };
  listeners.add(l);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', onStorage);
  };
}

/** null while prerendering and hydrating, before the browser's saved answers can be read. */
export const useDraft = (): OnboardingDraft | null => useSyncExternalStore(subscribe, read, () => null);
