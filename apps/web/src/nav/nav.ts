/**
 * Moving between pages, so the phone's back button (and iPhone swipe-back) does what the on-screen
 * back arrows do. Rules in flow.ts.
 *
 * - `push`: a page with a back arrow, opened on top of the one it returns to (home → Your week).
 *   The parent is remembered per tab (sessionStorage, so it survives a reload).
 * - `goBack`: the back arrow. If this page was pushed from its parent, it is a real history back, the
 *   same as the phone's; otherwise (opened directly, or the parent was replaced) it replaces to it.
 * - Moving forward through setup replaces, so Back never walks into a finished step.
 */
import type { useRouter } from 'next/navigation';
import { appStore, type UndoToken } from '@/store/app-store';
import type { AppDoc } from '@/store/doc';
import { GROCERIES_SETUP, PLAN_SETUP, setupStep, type OpenStep } from './flow';

type Router = ReturnType<typeof useRouter>;

const PARENTS_KEY = 'mealapp.nav.parents';
let memory: Record<string, string> = {};

const pathOf = (href: string): string => new URL(href, 'http://x').pathname;

function readParents(): Record<string, string> {
  try {
    const raw = window.sessionStorage.getItem(PARENTS_KEY);
    const v: unknown = raw ? JSON.parse(raw) : {};
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, string>) : {};
  } catch {
    return memory;
  }
}

function writeParents(p: Record<string, string>): void {
  memory = p;
  try {
    window.sessionStorage.setItem(PARENTS_KEY, JSON.stringify(p));
  } catch {
    // Storage off: the in-memory copy lasts for this visit.
  }
}

/** Back from another site (Swiggy's sign-in), whose pages now lie between this one and its parent: the arrow goes straight to it. */
export function forgetParent(): void {
  const parents = readParents();
  delete parents[window.location.pathname];
  writeParents(parents);
}

/** Note that `href` is being opened on top of the page on screen (for a Link's onClick). */
export function notePush(href: string): void {
  writeParents({ ...readParents(), [pathOf(href)]: window.location.pathname });
}

export function push(router: Router, href: string): void {
  notePush(href);
  router.push(href);
}

/** The back arrow: back to `parent` (an href), the way the phone's back button would go. */
export function goBack(router: Router, parent: string): void {
  const here = window.location.pathname;
  const parents = readParents();
  if (parents[here] === pathOf(parent)) {
    delete parents[here];
    writeParents(parents);
    router.back();
    return;
  }
  router.replace(parent);
}

const withSetup = (d: AppDoc, setup: AppDoc['week']['setup']): AppDoc => (d.week.setup === setup ? d : { ...d, week: { ...d.week, setup } });

/** Record the setup step a setup page is showing. */
export function markStep(step: OpenStep): void {
  appStore.update((d) => withSetup(d, step));
}

/** Start this week's setup (no plan yet, or straight after onboarding): the plan, in place of this page. */
export function startSetup(router: Router): void {
  appStore.update((d) => (setupStep(d) ? d : withSetup(d, 'plan')));
  router.replace(PLAN_SETUP);
}

let resumeGroceries = false;

/**
 * Back to an unfinished setup, from /. At the groceries step the plan goes underneath, so the back
 * arrow and the phone's back button both return to it: /plan opens first and, once it is on screen,
 * pushes /groceries (two navigations in one tick would be merged into one history entry).
 */
export function resumeSetup(router: Router, step: OpenStep): void {
  resumeGroceries = step === 'groceries';
  router.replace(PLAN_SETUP);
}

/** For /plan: true once, when setup is being resumed at the groceries step. */
export function takeResumeGroceries(): boolean {
  const r = resumeGroceries;
  resumeGroceries = false;
  return r;
}

export const openGroceriesStep = (router: Router): void => push(router, GROCERIES_SETUP);

/** Home is on its way: touching the URL now would call that off while it loads. */
let leaving = false;

/** "Open … to pay" or "I'll order later" during setup: setup is done, and home replaces the list. */
export function finishSetup(router: Router, also: (d: AppDoc) => AppDoc = (d) => d): void {
  leaving = true;
  appStore.update((d) => withSetup(also(d), 'done'));
  router.replace('/');
}

/** Keep `?setup=1` on the URL during setup only (it marks history entries; see flow.ts). */
export function tagSetupUrl(on: boolean): void {
  const left = leaving;
  leaving = false;
  if (left && !on) return;
  const url = new URL(window.location.href);
  if ((url.searchParams.get('setup') === '1') === on) return;
  if (on) url.searchParams.set('setup', '1');
  else url.searchParams.delete('setup');
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`);
}

// ─── A message for the next page (the demo-payment note, a change made on /want), shown on home ───

export interface Flash { text: string; undo: UndoToken | null }
let flash: Flash | null = null;
/** `undo`: the change it reports, so home's toast can offer Undo (while nothing has changed since). */
export const setFlash = (text: string, undo: UndoToken | null = null): void => { flash = { text, undo }; };
export function takeFlash(): Flash | null {
  const f = flash;
  flash = null;
  return f;
}

/**
 * Back to `parent` after finishing on a page that pushed `depth` entries of its own (a /want result
 * opened from /want): a real history back over all of them when the page was pushed from its parent,
 * so the phone's back button doesn't walk into the finished page; otherwise a replace.
 */
export function leaveTo(router: Router, parent: string, depth: number): void {
  const here = window.location.pathname;
  const parents = readParents();
  if (parents[here] === pathOf(parent)) {
    delete parents[here];
    writeParents(parents);
    if (depth > 0) window.history.go(-(depth + 1));
    else router.back();
    return;
  }
  router.replace(parent);
}
