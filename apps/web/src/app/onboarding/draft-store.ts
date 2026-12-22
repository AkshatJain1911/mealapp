import { useSyncExternalStore } from 'react';
import type { Cuisine, Diet, MealSlot, OnboardingDraft, PortionSize } from '@mealapp/core';
import { ALL_STATES } from '@/i18n/states';

// Answers live in this browser only until there is a backend, so a reload or a dropped connection
// loses nothing.
const KEY = 'mealapp.onboarding.v1';

const SIZES: readonly PortionSize[] = ['large', 'medium', 'small'];
const DIETS: readonly Diet[] = ['veg', 'egg', 'nonveg'];
export const CUISINES: readonly Cuisine[] = ['north', 'south', 'east', 'west'];
export const SLOTS: readonly MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

const listOf = <T extends string>(x: unknown, allowed: readonly T[]): x is T[] =>
  Array.isArray(x) && x.every((v) => allowed.includes(v));

/** Keeps only the answers that are still valid; anything else is asked again. */
function sanitise(raw: unknown): OnboardingDraft {
  if (typeof raw !== 'object' || raw === null) return {};
  const r = raw as Record<string, unknown>;
  const d: OnboardingDraft = {};
  if (listOf(r.members, SIZES) && r.members.length > 0) d.members = r.members;
  const budget = r.budget_per_person_weekly_paise;
  if (typeof budget === 'number' && Number.isInteger(budget) && budget > 0) d.budget_per_person_weekly_paise = budget;
  const state = ALL_STATES.find((s) => s === r.home_state);
  if (state) d.home_state = state;
  if (r.home_state_skipped === true) d.home_state_skipped = true;
  if (r.wheat_check_done === true) d.wheat_check_done = true;
  const diet = DIETS.find((x) => x === r.diet);
  if (diet) d.diet = diet;
  if (listOf(r.cuisines, CUISINES)) d.cuisines = r.cuisines;
  if (listOf(r.slots, SLOTS) && r.slots.length > 0) d.slots = r.slots;
  return d;
}

let current: OnboardingDraft | undefined;
const listeners = new Set<() => void>();

function read(): OnboardingDraft {
  if (current) return current;
  try {
    current = sanitise(JSON.parse(localStorage.getItem(KEY) ?? '{}'));
  } catch {
    current = {};
  }
  return current;
}

export function saveDraft(d: OnboardingDraft): void {
  current = d;
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    // Private mode or full storage: the answers still last for this visit.
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** null while prerendering and hydrating, before the browser's saved answers can be read. */
export const useDraft = (): OnboardingDraft | null => useSyncExternalStore(subscribe, read, () => null);
