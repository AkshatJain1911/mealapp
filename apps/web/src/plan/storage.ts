/**
 * The plan state in localStorage. Storage can be missing or throw (disabled, some private modes,
 * quota): then the plan lives in memory for this visit, and the next visit plans again.
 */
import type { Household } from '@mealapp/core';
import { planSource as src } from './source';
import type { PlanState } from './types';
import { istToday, weekIsOver, weekToPlan } from './week';

const KEY = 'mealapp.plan.v1';
let memory: PlanState | null = null;

const isFlags = (v: unknown): v is Record<string, true> =>
  !!v && typeof v === 'object' && Object.values(v).every((x) => x === true);

function read(): Partial<PlanState> | null {
  if (memory) return memory;
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? 'null');
    return raw && typeof raw === 'object' ? raw : null;
  } catch {
    return null;
  }
}

function wellFormed(r: Partial<PlanState>): r is PlanState {
  return !!r.week && typeof r.week.week_of === 'string' && Array.isArray(r.week.days) && !!r.household &&
    isFlags(r.picks) && isFlags(r.skipped) && isFlags(r.never) && typeof r.spins === 'number' && src.isUsable(r as PlanState);
}

/**
 * The saved plan, or null when a new one is needed: none saved, its week is over, or the household's
 * answers have changed since. Returns the same object until it changes.
 */
export function loadPlan(household: Household, today = istToday()): PlanState | null {
  const r = read();
  if (!r || (r !== memory && !wellFormed(r))) return null;
  const plan = r as PlanState;
  if (JSON.stringify(plan.household) !== JSON.stringify(household) || weekIsOver(plan.week.week_of, today)) return null;
  memory = plan;
  return plan;
}

/** Plans a new week. The "never suggest" list outlives the week and any change of answers. */
export function newPlan(household: Household, today = istToday()): PlanState {
  const never = read()?.never;
  return src.makePlan(household, weekToPlan(today), isFlags(never) ? never : {});
}

export function savePlan(p: PlanState): void {
  memory = p;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Quota or storage off: the in-memory copy carries this visit.
  }
}

export function clearPlan(): void {
  memory = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
