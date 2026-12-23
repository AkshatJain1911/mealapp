/**
 * What the "Want something specific?" screens show, read off the document. Pure.
 */
import { formatPaise } from '@/i18n';
import { WEEKDAYS_EN } from '@/i18n/plan';
import { wt } from '@/i18n/want';
import { planSource as src } from '@/plan/source';
import type { PlanDish, PlanState } from '@/plan/types';
import type { Addon, AppDoc, Who } from '@/store/doc';
import { REPEAT_WEEKDAY, addRepeat, applyWant, extraCost, isOpen, type Now } from './apply';
import { baseOfWant } from './placeholder';

const low = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const nameOf = (id: string) => src.dish(id)?.name ?? id;

/** What a meal has now, for "instead of …": the lunch sabzi (the dal stays), or the meal's dish. */
function whatThere(plan: PlanState, day: number, meal: 'lunch' | 'dinner'): { what: string; kept: boolean } {
  const m = plan.week.days[day]?.meals[meal];
  if (!m) return { what: '', kept: false };
  if (m.shape === 'leftovers') return { what: 'leftovers', kept: false };
  if (m.shape === 'thali') return { what: low(nameOf(m.sabzi_id)), kept: false };
  if (meal === 'lunch' && src.dish(m.dish_id)?.kind === 'dal') return { what: low(nameOf(m.dish_id)), kept: true };
  return { what: low(nameOf(m.dish_id)), kept: false };
}

export interface WhenOption {
  id: string;
  label: string;
  note: string;
  /** The first option: dark, as in the design. */
  primary: boolean;
  pick: { kind: 'meal'; day: number; meal: 'lunch' | 'dinner' } | { kind: 'repeat' };
}

/**
 * "When do you want …?": the next meal it can go in, then the week's other dinners, then Every
 * Friday. A dish with no base (a pulao, a vrat meal) is a dinner only.
 */
export function whenOptions(doc: AppDoc, now: Now, dishId: string, who: Who): WhenOption[] {
  const plan = doc.week.plan;
  if (!plan) return [];
  const dinnerOnly = baseOfWant(dishId) === 'none';
  const open: { day: number; meal: 'lunch' | 'dinner' }[] = [];
  for (let day = now.day; day < plan.week.days.length; day++) {
    for (const meal of ['lunch', 'dinner'] as const) {
      if (meal === 'lunch' && dinnerOnly) continue;
      if (isOpen(doc, plan, now, day, meal)) open.push({ day, meal });
    }
  }
  const rows: WhenOption[] = [];
  const note = (day: number, meal: 'lunch' | 'dinner') => {
    const t = whatThere(plan, day, meal);
    if (!t.what) return '';
    if (who === 'me') return wt('when.alongside', { what: t.what });
    return wt(t.kept ? 'when.with' : 'when.instead', { what: t.what });
  };
  const first = open[0];
  if (first) {
    const label = first.day === now.day
      ? wt(first.meal === 'lunch' ? 'when.lunch_today' : 'when.tonight')
      : first.day === now.day + 1
        ? wt(first.meal === 'lunch' ? 'when.tomorrow_lunch' : 'when.tomorrow_dinner')
        : first.meal === 'lunch' ? `${WEEKDAYS_EN[first.day]} lunch` : wt('when.dinner', { day: WEEKDAYS_EN[first.day] ?? '' });
    rows.push({ id: `${first.day}:${first.meal}`, label, note: note(first.day, first.meal), primary: true, pick: { kind: 'meal', ...first } });
  }
  for (const o of open.slice(1)) {
    if (o.meal !== 'dinner') continue;
    const label = o.day === now.day ? wt('when.tonight') : o.day === now.day + 1 ? wt('when.tomorrow_dinner') : wt('when.dinner', { day: WEEKDAYS_EN[o.day] ?? '' });
    rows.push({ id: `${o.day}:${o.meal}`, label, note: note(o.day, o.meal), primary: false, pick: { kind: 'meal', ...o } });
  }
  rows.push({ id: 'repeat', label: wt('when.every_friday'), note: wt('when.from_now'), primary: false, pick: { kind: 'repeat' } });
  return rows;
}

/** The document after a "when" pick. */
export function applyWhen(doc: AppDoc, now: Now, dishId: string, who: Who, o: WhenOption): AppDoc {
  return o.pick.kind === 'repeat' ? addRepeat(doc, dishId, who, now) : applyWant(doc, { dish_id: dishId, who, day: o.pick.day, meal: o.pick.meal });
}

/** The toast after a "when" pick. */
export function whenToast(doc: AppDoc, dishId: string, who: Who, o: WhenOption): string {
  const dish = nameOf(dishId);
  if (o.pick.kind === 'repeat') return wt('toast.repeat', { dish, who: who === 'me' ? ' for you' : '' });
  if (who === 'me' && doc.week.plan) {
    const was = whatThere(doc.week.plan, o.pick.day, o.pick.meal).what || 'what was planned';
    return wt('toast.me', { dish, was });
  }
  return wt('toast.all', { dish, when: /^(Tonight|For |Tomorrow)/.test(o.label) ? low(o.label) : `on ${o.label}` });
}

/**
 * The cost line on a dish card: what it adds to the week's groceries at its first possible meal
 * (seed estimates). Everyone replaces a dish, so it is the difference; just me is one portion.
 */
export function dishCost(doc: AppDoc, now: Now, dishId: string, who: Who): string {
  const first = whenOptions(doc, now, dishId, who)[0];
  const at = first && first.pick.kind === 'meal' ? first.pick : { day: REPEAT_WEEKDAY, meal: 'dinner' as const };
  const n = extraCost(doc, applyWant(doc, { dish_id: dishId, who, day: at.day, meal: at.meal }));
  return n > 0 ? wt('dish.cost', { amount: formatPaise(n) }) : wt('dish.cost_none');
}

export const dishMeta = (d: PlanDish): string =>
  d.side ? wt('dish.meta', { mins: d.prep_mins, side: d.side.name }) : wt('dish.meta_plain', { mins: d.prep_mins });

/** "Fish curry for you", or a note for one plate: what one person has differently at a meal. */
export function addonLines(addons: readonly Addon[], day: number, slot: string): string[] {
  return addons.filter((a) => a.key === `${day}:${slot}`).map((a) => a.note ?? wt('for_you', { dish: nameOf(a.dish_id) }));
}
