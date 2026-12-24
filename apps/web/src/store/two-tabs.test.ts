/** The app open in two tabs: they must settle on one week, not plan over each other for ever. */
import { householdFromDraft, type OnboardingDraft } from '@mealapp/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { plannerSource as src } from '@/plan/planner-source';
import { weekStart } from '@/plan/week';
import { DOC_KEY, emptyDoc, withPlan } from './doc';

const SAT = '2026-12-26';
/** Planned on Saturday, for the coming week. */
const WEEK = '2026-12-28';
const DRAFT_KEY = 'mealapp.onboarding.v1';
const answers: OnboardingDraft = { goals: [], members: ['large'], budget_per_person_weekly_paise: 175000, diet: 'veg', cuisines: [], slots: ['breakfast', 'lunch', 'dinner'] };

let map: Map<string, string>;
let win: EventTarget & { localStorage?: unknown };
/** Another tab writes: this one hears of it. */
function elsewhere(key: string, value: string | null) {
  if (value === null) map.delete(key);
  else map.set(key, value);
  win.dispatchEvent(Object.assign(new Event('storage'), { key, newValue: value }));
}

beforeEach(() => {
  vi.resetModules();
  map = new Map();
  const localStorage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) };
  win = Object.assign(new EventTarget(), { localStorage });
  vi.stubGlobal('window', win);
  vi.stubGlobal('localStorage', localStorage);
});
afterEach(() => vi.unstubAllGlobals());

describe('answers', () => {
  it('changed in another tab are this tab’s too', async () => {
    const { loadDraft, saveDraft } = await import('@/app/onboarding/draft-store');
    saveDraft(answers);
    expect(loadDraft()).toEqual(answers);
    expect(loadDraft()).toBe(loadDraft()); // the same object while nothing changes, or React would loop
    elsewhere(DRAFT_KEY, JSON.stringify({ ...answers, diet: 'egg' }));
    expect(loadDraft().diet).toBe('egg');
    elsewhere(DRAFT_KEY, null);
    expect(loadDraft()).toEqual({});
  });

  it('last for the visit when they can’t be saved', async () => {
    const { loadDraft, saveDraft } = await import('@/app/onboarding/draft-store');
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); }, removeItem: () => {} });
    saveDraft(answers);
    expect(loadDraft()).toEqual(answers);
  });
});

describe('the plan', () => {
  const household = householdFromDraft(answers, { id: 'local', wa_number: '' })!;
  const open = async () => {
    const { createAppStore } = await import('./app-store');
    const store = createAppStore({ storage: () => win.localStorage as Storage, weekOf: (s) => weekStart(s, SAT), freshFor: (w, never) => src.makePlan(household, w, never) });
    store.subscribe(() => {});
    store.update(() => withPlan(emptyDoc(WEEK), src.makePlan(household, WEEK)));
    return store;
  };

  it('made at the weekend is kept when a tab on an older version moves the week back and drops it', async () => {
    const store = await open();
    elsewhere(DOC_KEY, JSON.stringify(emptyDoc('2026-12-21')));
    expect(store.getDoc().week).toMatchObject({ week_of: WEEK });
    expect(store.getDoc().week.plan).not.toBeNull();
  });

  it('still follows another tab: a change to the plan, and starting again', async () => {
    const store = await open();
    const d = store.getDoc();
    elsewhere(DOC_KEY, JSON.stringify(withPlan(d, src.skipMeal(d.week.plan!, 1, 'lunch').state)));
    expect(store.getDoc().week.plan?.skipped).toEqual({ '1:lunch': true });
    elsewhere(DOC_KEY, null);
    expect(store.getDoc().week.plan).toBeNull();
  });
});
