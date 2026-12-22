/**
 * The plan state in localStorage. Storage can be missing or throw (disabled, some private modes,
 * quota): then the plan lives in memory for this visit, and the next visit starts from the source.
 */
import { planSource as src } from './source';
import type { PlanState } from './types';

const KEY = 'mealapp.plan.v1';
let memory: PlanState | null = null;
let memoryRaw: string | null = null;
const listeners = new Set<() => void>();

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

const isFlags = (v: unknown): v is Record<string, true> =>
  !!v && typeof v === 'object' && Object.values(v).every((x) => x === true);

/** A saved plan is used only if it is for this week and every dish in it still exists. */
function valid(raw: unknown, fresh: PlanState): raw is PlanState {
  if (!raw || typeof raw !== 'object') return false;
  const r = raw as Partial<PlanState>;
  if (!r.week || r.week.week_of !== fresh.week.week_of || !Array.isArray(r.week.days) || r.week.days.length !== fresh.week.days.length) return false;
  if (!isFlags(r.picks) || !isFlags(r.skipped) || !isFlags(r.never) || typeof r.spins !== 'number') return false;
  const state = r as PlanState;
  return state.week.days.every((d, i) => {
    if (!d || typeof d.date !== 'string' || !d.meals || typeof d.meals !== 'object') return false;
    const dd = src.dayDishes(state, i);
    // Every planned meal must resolve to dishes we know.
    return Object.entries(d.meals).every(([slot, m]) => {
      if (!m) return true;
      if (slot === 'lunch') return dd.dal !== null || dd.sabzi !== null;
      return dd[slot as 'breakfast' | 'snack' | 'dinner'] !== null;
    });
  });
}

export function loadPlan(fresh: PlanState): PlanState {
  const s = storage();
  if (!s) return memory ?? fresh;
  return parsePlan(s.getItem(KEY), fresh);
}

/** A saved plan's JSON (from planSnapshot) as a plan, or `fresh` when it is missing or no longer valid. */
export function parsePlan(json: string | null, fresh: PlanState): PlanState {
  if (json === null) return memory ?? fresh;
  try {
    const raw: unknown = JSON.parse(json);
    return valid(raw, fresh) ? raw : fresh;
  } catch {
    return fresh;
  }
}

/**
 * The saved plan as a string, for useSyncExternalStore: other screens (groceries) re-render when the
 * plan changes, including while Next keeps them mounted but hidden.
 */
export function planSnapshot(): string | null {
  try {
    return storage()?.getItem(KEY) ?? memoryRaw;
  } catch {
    return memoryRaw;
  }
}

export function subscribePlan(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) onChange();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onStorage);
  };
}

export function savePlan(p: PlanState): void {
  memory = p;
  memoryRaw = JSON.stringify(p);
  try {
    storage()?.setItem(KEY, memoryRaw);
  } catch {
    // Quota or a revoked permission: the in-memory copy carries this visit.
  }
  listeners.forEach((l) => l());
}

export function clearPlan(): void {
  memory = null;
  memoryRaw = null;
  try {
    storage()?.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
  listeners.forEach((l) => l());
}
