/**
 * The plan state in localStorage. Storage can be missing or throw (disabled, some private modes,
 * quota): then the plan lives in memory for this visit.
 */
import type { Household } from '@mealapp/core';
import { planSource as src } from './source';
import type { PlanState } from './types';
import { istToday, weekIsOver, weekToPlan } from './week';

const KEY = 'mealapp.plan.v1';
let memory: PlanState | null = null;
let version = 0;
const listeners = new Set<() => void>();

function changed(): void {
  version++;
  listeners.forEach((l) => l());
}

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

/**
 * Goes up on every change to the saved plan, for useSyncExternalStore: other screens (groceries) then
 * call loadPlan again. Next keeps them mounted but hidden, so they can't rely on mounting to re-read.
 */
export const planVersion = (): number => version;

export function subscribePlan(onChange: () => void): () => void {
  listeners.add(onChange);
  // Another tab changed the plan: drop our copy, so the next read is from storage.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY && e.key !== null) return;
    memory = null;
    version++;
    onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onStorage);
  };
}

export function savePlan(p: PlanState): void {
  memory = p;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Quota or storage off: the in-memory copy carries this visit.
  }
  changed();
}

export function clearPlan(): void {
  memory = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
  changed();
}
