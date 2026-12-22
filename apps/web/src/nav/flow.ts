/**
 * How the app flows, as pure rules (no window, no React). The runtime is nav.ts and back-guard.tsx.
 *
 * SETUP, once a week: onboarding (first time only) → /plan → /groceries → home. The step is saved in
 * the shared store (`week.setup`), so closing the app halfway loses nothing: opening / goes back to it.
 * AFTER SETUP the app always opens on home, and /plan ("Your week") and /groceries open from there,
 * each with a back arrow to home.
 *
 * Setup pages carry `?setup=1` in their URL. The page's mode comes from the store, not the URL; the
 * tag only marks history entries made during setup, so that Back from home can skip over them.
 */
import type { AppDoc } from '@/store/doc';

export const PLAN_SETUP = '/plan?setup=1';
export const GROCERIES_SETUP = '/groceries?setup=1';
/** The onboarding opened from the plan's subtitle, to change an answer: it returns to the plan. */
export const ONBOARDING_FROM_PLAN = '/onboarding?from=plan';

export type OpenStep = 'plan' | 'groceries';

/** The step of a setup in progress, or null (done, or not started because there is no plan). */
export function setupStep(doc: AppDoc): OpenStep | null {
  const s = doc.week.setup;
  return s === 'plan' || s === 'groceries' ? s : null;
}

/** /plan and /groceries show their setup version until setup is done. */
export const inSetup = (doc: AppDoc): boolean => doc.week.setup !== 'done';

export const stepHref = (step: OpenStep): string => (step === 'plan' ? PLAN_SETUP : GROCERIES_SETUP);

/** Where the app opens: the unfinished step, or home. */
export const entryHref = (doc: AppDoc): string => {
  const step = setupStep(doc);
  return step ? stepHref(step) : '/';
};

export interface StaleContext {
  doc: AppDoc;
  /** The intro and every household question are answered. */
  onboarded: boolean;
  /** The route on screen before this history move (null on a fresh page load). */
  from: string | null;
}

/**
 * A history entry Back should pass over, because the step it shows is behind the user:
 *  - a setup page (`?setup=1`) once setup is done, or after it was abandoned for a new week;
 *  - the onboarding questions, reached from another page, once they are all answered (unless it was
 *    opened from the plan to change an answer). Moving between questions is never skipped.
 * Forward moves are treated the same way, which only matters for iPhone swipe-forward.
 */
export function isStale(url: URL, ctx: StaleContext): boolean {
  const path = url.pathname;
  if ((path === '/plan' || path === '/groceries') && url.searchParams.get('setup') === '1') return setupStep(ctx.doc) === null;
  if (path === '/onboarding') return ctx.onboarded && url.searchParams.get('from') !== 'plan' && ctx.from !== '/onboarding';
  return false;
}
