/**
 * How the app flows, as pure rules (no window, no React). The runtime is nav.ts and back-guard.tsx.
 *
 * SETUP, once a week: onboarding (first time only) → /plan, the first look at the week → "Looks good" → home.
 * It is saved in the shared store (`week.setup`), so closing the app halfway loses nothing: opening / goes
 * back to it. The groceries are not part of it (founder decision, Dec 2026): home leads to them.
 * AFTER SETUP the app always opens on home, and /plan ("Your week") and /groceries open from there,
 * each with a back arrow to home.
 *
 * /plan carries `?setup=1` in its URL during setup. The page's mode comes from the store, not the URL; the
 * tag only marks history entries made during setup, so that Back from home can skip over them.
 */
import type { AppDoc } from '@/store/doc';

export const PLAN_SETUP = '/plan?setup=1';
/** The onboarding opened from the plan's subtitle, to change an answer: it returns to the plan. */
export const ONBOARDING_FROM_PLAN = '/onboarding?from=plan';

/** This week's setup is waiting: the week hasn't been said yes to. False when done, or not started. */
export const setupOpen = (doc: AppDoc): boolean => doc.week.setup === 'plan';

/** /plan shows the first look at the week until setup is done. */
export const inSetup = (doc: AppDoc): boolean => doc.week.setup !== 'done';

/** Where the app opens: the week waiting for a yes, or home. */
export const entryHref = (doc: AppDoc): string => (setupOpen(doc) ? PLAN_SETUP : '/');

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
  if (path === '/plan' && url.searchParams.get('setup') === '1') return !setupOpen(ctx.doc);
  if (path === '/onboarding') return ctx.onboarded && url.searchParams.get('from') !== 'plan' && ctx.from !== '/onboarding';
  return false;
}
