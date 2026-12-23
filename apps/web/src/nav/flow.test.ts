import { describe, expect, it, vi } from 'vitest';
import { emptyDoc, withPlan, type AppDoc, type SetupStep } from '@/store/doc';
import { entryHref, inSetup, isStale, setupStep } from './flow';
import { mockInitialState } from '@/plan/mock-data';

// The design's fixed week, through the mock source: these tests are about the app's own logic.
vi.mock('@/plan/source', async () => ({ planSource: (await import('@/plan/mock-source')).mockPlanSource }));

const WEEK = '2026-12-28';
const doc = (setup: SetupStep | null, plan = true): AppDoc => {
  const d = plan ? withPlan(emptyDoc(WEEK), mockInitialState(WEEK)) : emptyDoc(WEEK);
  return { ...d, week: { ...d.week, setup } };
};
const url = (path: string) => new URL(path, 'http://localhost:3001');

describe('where the app opens', () => {
  it('the unfinished setup step, else home', () => {
    expect(entryHref(doc('plan'))).toBe('/plan?setup=1');
    expect(entryHref(doc('groceries'))).toBe('/groceries?setup=1');
    expect(entryHref(doc('done'))).toBe('/');
    // Back after a break, no plan: home, which offers to plan (and that starts setup).
    expect(entryHref(doc(null, false))).toBe('/');
  });

  it('/plan and /groceries show their setup version until setup is done', () => {
    expect(inSetup(doc('plan'))).toBe(true);
    expect(inSetup(doc('groceries'))).toBe(true);
    expect(inSetup(doc(null, false))).toBe(true);
    expect(inSetup(doc('done'))).toBe(false);
    expect(setupStep(doc(null, false))).toBeNull();
  });
});

describe('history entries Back passes over', () => {
  const ctx = (d: AppDoc, from: string | null = '/', onboarded = true) => ({ doc: d, onboarded, from });

  it('setup pages, once setup is done', () => {
    expect(isStale(url('/plan?setup=1'), ctx(doc('done')))).toBe(true);
    expect(isStale(url('/groceries?setup=1'), ctx(doc('done')))).toBe(true);
    expect(isStale(url('/plan?setup=1&day=2'), ctx(doc('done')))).toBe(true);
  });

  it('not during setup: Back from the groceries returns to the plan', () => {
    expect(isStale(url('/plan?setup=1'), ctx(doc('groceries'), '/groceries'))).toBe(false);
    expect(isStale(url('/groceries?setup=1'), ctx(doc('plan'), '/plan'))).toBe(false);
  });

  it('never Your week, Groceries or Next week opened from home, nor home itself', () => {
    for (const p of ['/plan', '/plan?day=3', '/groceries', '/next-week', '/', '/?at=name']) expect(isStale(url(p), ctx(doc('done')))).toBe(false);
  });

  it('the onboarding questions, once answered, when Back comes from another page', () => {
    expect(isStale(url('/onboarding?step=slots'), ctx(doc('plan'), '/plan'))).toBe(true);
    expect(isStale(url('/onboarding'), ctx(doc('done'), '/'))).toBe(true);
    // A fresh page load (Back into an entry from before a reload).
    expect(isStale(url('/onboarding?step=diet'), ctx(doc('done'), null))).toBe(true);
  });

  it('not between questions, not before they are all answered, not when opened from the plan', () => {
    expect(isStale(url('/onboarding?step=slots'), ctx(doc('plan'), '/onboarding'))).toBe(false);
    expect(isStale(url('/onboarding?step=slots'), ctx(doc('plan'), '/', false))).toBe(false);
    expect(isStale(url('/onboarding?step=done&from=plan'), ctx(doc('done'), '/plan'))).toBe(false);
  });
});
