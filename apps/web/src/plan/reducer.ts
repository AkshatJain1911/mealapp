/**
 * All of the plan screen's state, in one reducer. Plan changes go through the PlanSource; every one
 * of them leaves a toast whose Undo puts back the plan, picks, skips and "never" list together.
 */
import { pt } from '@/i18n/plan';
import { mealOf } from './keys';
import { planSource as src } from './source';
import type { ChangeResult, MealSlot, PlanState, SwapSlot } from './types';
import { dayInfo, type Filter } from './view';

export const TOAST_MS = 6500;

export type Sheet =
  | { type: 'swap'; day: number; slot: SwapSlot }
  | { type: 'cook'; day: number }
  /** A dish's recipe, opened from its swap sheet; closing it goes back there. */
  | { type: 'recipe'; day: number; slot: SwapSlot };

export interface Toast {
  id: number;
  text: string;
  /** The whole plan state before the change. */
  undo: PlanState | null;
}

export interface UiState {
  plan: PlanState;
  view: 'day' | 'week';
  day: number;
  sheet: Sheet | null;
  /** data-focus key of what opened the sheet: focus goes back there when it closes. */
  returnFocus: string | null;
  filter: Filter;
  query: string;
  toast: Toast | null;
  toastSeq: number;
  /** Soak reminders toggled on, by day. Only the label changes for now. */
  reminded: Readonly<Record<number, true>>;
  /** Bumped on each day change and plan change, so the day's content rises in again. */
  tick: number;
}

export type Action =
  | { type: 'showDay' }
  | { type: 'showWeek' }
  | { type: 'goDay'; day: number }
  | { type: 'openSwap'; day: number; slot: SwapSlot; returnFocus: string }
  | { type: 'openCook'; returnFocus: string }
  | { type: 'closeSheet' }
  | { type: 'openRecipe' }
  | { type: 'closeRecipe' }
  /** A change made outside the plan (a saved recipe): its toast, and the sheet closes. */
  | { type: 'recipeDone'; text: string }
  | { type: 'filter'; filter: Filter }
  | { type: 'query'; query: string }
  | { type: 'pick'; dishId: string }
  | { type: 'skip' }
  | { type: 'never' }
  | { type: 'restore'; day: number; meal: MealSlot }
  | { type: 'shuffle' }
  | { type: 'undo' }
  | { type: 'dismissToast'; id: number }
  | { type: 'remind'; day: number };

export function initialUi(plan: PlanState, day = 0): UiState {
  return {
    plan, view: 'day', day, sheet: null, returnFocus: null, filter: 'all', query: '', toast: null, toastSeq: 0, reminded: {}, tick: 0,
  };
}

const low = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

function toastText(s: UiState, r: ChangeResult): string {
  const e = r.effect;
  switch (e.type) {
    case 'swap':
      if (e.linked) return pt('toast.linked');
      if (e.leftDrySabzi) return pt('toast.dry_alone', { dish: e.leftDrySabzi.name });
      return pt('toast.picked', { dish: e.dish.name });
    case 'skip':
      return pt('toast.skipped');
    case 'restore':
      return pt('toast.restored');
    case 'never':
      return e.replacement
        ? pt('toast.never_swapped', { dish: low(e.removed.name), other: low(e.replacement.name) })
        : pt('toast.never', { dish: low(e.removed.name) });
    case 'shuffle':
      return pt(e.keptPicks ? 'toast.shuffled_kept' : 'toast.shuffled', { day: dayInfo(s.plan, s.day).full });
  }
}

/** Apply a plan change: new plan, the sheet closed, a toast with Undo, the day's content re-animated. */
function change(s: UiState, r: ChangeResult): UiState {
  const id = s.toastSeq + 1;
  return { ...s, plan: r.state, sheet: null, toast: { id, text: toastText(s, r), undo: s.plan }, toastSeq: id, tick: s.tick + 1 };
}

export function reducer(s: UiState, a: Action): UiState {
  switch (a.type) {
    case 'showDay':
      return { ...s, view: 'day' };
    case 'showWeek':
      return { ...s, view: 'week', toast: null };
    case 'goDay':
      return { ...s, day: a.day, view: 'day', tick: s.tick + 1, toast: null };
    case 'openSwap':
      return { ...s, sheet: { type: 'swap', day: a.day, slot: a.slot }, returnFocus: a.returnFocus, filter: 'all', query: '', toast: null };
    case 'openCook':
      return { ...s, sheet: { type: 'cook', day: s.day }, returnFocus: a.returnFocus, toast: null };
    case 'closeSheet':
      return { ...s, sheet: null };
    case 'openRecipe':
      return s.sheet?.type === 'swap' ? { ...s, sheet: { type: 'recipe', day: s.sheet.day, slot: s.sheet.slot } } : s;
    case 'closeRecipe':
      return s.sheet?.type === 'recipe' ? { ...s, sheet: { type: 'swap', day: s.sheet.day, slot: s.sheet.slot } } : s;
    case 'recipeDone': {
      const id = s.toastSeq + 1;
      return { ...s, sheet: null, toast: { id, text: a.text, undo: s.plan }, toastSeq: id };
    }
    case 'filter':
      return { ...s, filter: a.filter };
    case 'query':
      return { ...s, query: a.query };
    case 'pick': {
      if (s.sheet?.type !== 'swap') return s;
      return change(s, src.applySwap(s.plan, s.sheet.day, s.sheet.slot, a.dishId));
    }
    case 'skip': {
      if (s.sheet?.type !== 'swap') return s;
      return change(s, src.skipMeal(s.plan, s.sheet.day, mealOf(s.sheet.slot, src.dayDishes(s.plan, s.sheet.day).main)));
    }
    case 'never': {
      if (s.sheet?.type !== 'swap') return s;
      return change(s, src.neverSuggest(s.plan, s.sheet.day, s.sheet.slot));
    }
    case 'restore':
      return change(s, src.restoreMeal(s.plan, a.day, a.meal));
    case 'shuffle':
      return change(s, src.shuffleDay(s.plan, s.day));
    case 'undo':
      if (!s.toast?.undo) return s;
      return { ...s, plan: s.toast.undo, toast: null, tick: s.tick + 1 };
    case 'dismissToast':
      return s.toast?.id === a.id ? { ...s, toast: null } : s;
    case 'remind': {
      const reminded = { ...s.reminded };
      if (reminded[a.day]) delete reminded[a.day];
      else reminded[a.day] = true;
      return { ...s, reminded };
    }
  }
}
