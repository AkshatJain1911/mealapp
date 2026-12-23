/**
 * Cooking mode: one step at a time for the meal on the card. Pure.
 *  - A thali cooks its dal, then its sabzi, then the base (rice or phulka), each step labelled with
 *    its dish. A single dish on a base ends with its base too.
 *  - A carried-forward dinner is the lunch sabzi warmed up, with its base made fresh.
 *  - The leftovers night: warm up what's left.
 *  - A dish with the household's own recipe switched on uses that recipe: its ingredients first
 *    ("Get these ready"), then its steps as written.
 *  - A dish with no written steps gets one step saying so.
 */
import { ht } from '@/i18n/home';
import type { PlanDish } from '@/plan/types';
import { appSteps } from './dishes';
import type { MealView } from './model';

export interface CookStep {
  /** The dish this step belongs to, when the meal has more than one. */
  dish: string | null;
  text: string;
  /** Shown under the first step of a recipe: the ingredients, adjusted for the household. */
  list?: string[];
  /** A note beside a step whose amounts are written for a different number of people. */
  note?: string;
}

/** The household's own recipe for a dish, ready to cook from: null when there is none or it is off. */
export interface OwnSteps {
  ingredients: string[];
  steps: { text: string; note?: string }[];
}

function stepsFor(d: PlanDish, label: string | null, own: (id: string) => OwnSteps | null): CookStep[] {
  const mine = own(d.id);
  if (!mine) {
    const app = appSteps(d.id);
    return app.length ? app.map((text) => ({ dish: label, text })) : [{ dish: label, text: ht('cook.no_steps', { dish: d.name.toLowerCase() }) }];
  }
  const out: CookStep[] = [];
  if (mine.ingredients.length) out.push({ dish: label, text: ht('cook.ready'), list: mine.ingredients });
  for (const s of mine.steps) out.push({ dish: label, text: s.text, ...(s.note ? { note: s.note } : {}) });
  return out;
}

const BASE_STEP: Readonly<Record<string, Parameters<typeof ht>[0]>> = {
  'plain-rice': 'cook.base.rice', 'jeera-rice': 'cook.base.rice', phulka: 'cook.base.phulka',
  'makki-roti': 'cook.base.makki', puri: 'cook.base.puri', bhatura: 'cook.base.bhatura',
};
const baseStep = (id: string | null): CookStep[] => (id ? [{ dish: null, text: ht(BASE_STEP[id] ?? 'cook.base.phulka') }] : []);

export function cookSteps(v: MealView, own: (id: string) => OwnSteps | null = () => null): CookStep[] {
  if (v.leftovers) return [{ dish: null, text: ht('cook.leftovers.1') }, { dish: null, text: ht('cook.leftovers.2') }];
  if (v.carry && v.main) return [{ dish: null, text: ht('cook.carry', { dish: v.main.name.toLowerCase() }) }, ...baseStep(v.base_id)];
  const two = v.cooked.length > 1;
  return [...v.cooked.flatMap((d) => stepsFor(d, two ? d.name : null, own)), ...baseStep(v.base_id)];
}
