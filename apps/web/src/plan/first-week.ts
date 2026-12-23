/**
 * Words and layout for the first look at a week (components/first-week-screen.tsx), in the household's
 * language. Pure.
 */
import { translate, type MessageKey } from '@/i18n';
import type { LanguageCode } from '@/i18n/first-run';
import { displayOf } from '@/groceries/catalog';
import type { MealCard, Choice } from './meal-cards';
import { catalogue } from './planner-source';
import { skipKey } from './keys';
import type { MealSlot, PlanState } from './types';
import { budgetLevel } from './view';
import { weekdayAt } from './week';

const DAY_KEYS = ['day.mon', 'day.tue', 'day.wed', 'day.thu', 'day.fri', 'day.sat', 'day.sun'] as const;
const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export type T = (key: MessageKey, vars?: Readonly<Record<string, string | number>>) => string;
export const inLanguage = (lang: LanguageCode): T => (key, vars) => translate(lang, key, vars);

export const dayText = (t: T, plan: PlanState, day: number, short = false): string => {
  const k = DAY_KEYS[weekdayAt(plan.week.week_of, day)]!;
  return t(short ? `${k}.short` : k);
};
/** Over a plate: "Today", else "Fri 25". */
export const plateDay = (t: T, plan: PlanState, day: number, today: string): string => {
  const { date } = plan.week.days[day]!;
  return date === today ? t('week.today') : `${dayText(t, plan, day, true)} ${Number(date.slice(8))}`;
};
export const mealText = (t: T, meal: MealSlot): string => t(`slots.${meal}`);
/** "Monday breakfast". */
export const dayMealText = (t: T, plan: PlanState, day: number, meal: MealSlot): string => t('week.meal', { day: dayText(t, plan, day), meal: low(mealText(t, meal)) });

/** Dish names are in Hindi for Hindi, else as the dataset has them. */
export const nameIn = (lang: LanguageCode, x: { name: string; name_hi: string }): string => (lang === 'hi' ? x.name_hi : x.name);

const listText = (t: T, xs: readonly string[]): string => (xs.length < 2 ? xs[0] ?? '' : t('week.list', { a: xs.slice(0, -1).join(', '), b: xs[xs.length - 1]! }));

/** The lines under a small plate: the dish, and what it comes with in a word or two. */
export function plateText(lang: LanguageCode, c: MealCard): { name: string; sub: string } {
  const t = inLanguage(lang);
  if (c.dal) return { name: nameIn(lang, c.dal), sub: t('week.and', { x: low(nameIn(lang, c.dish)) }) };
  const name = nameIn(lang, c.dish);
  if (c.leftovers) return { name, sub: t('week.nothing') };
  if (c.carry) return { name, sub: t(c.base?.rice ? 'week.fresh_rice' : 'week.fresh_roti') };
  const x = c.base ?? c.sides.find((s) => s.id !== 'salad');
  return { name, sub: x ? t('week.with', { x: nameIn(lang, x) }) : '' };
}

/** The same meal on its own page: everything it comes with. */
export function pageText(lang: LanguageCode, c: MealCard): { name: string; sub: string } {
  const t = inLanguage(lang);
  const { name, sub } = plateText(lang, c);
  if (c.leftovers || c.carry) return { name, sub: cap(sub) };
  const parts = c.dal ? [low(nameIn(lang, c.dish)), ...(c.base ? [nameIn(lang, c.base)] : [])] : [...(c.base ? [c.base] : []), ...c.sides].map((x) => nameIn(lang, x));
  return { name, sub: parts.length ? cap(t('week.with', { x: listText(t, parts) })) : '' };
}

const SHORT: Readonly<Record<string, string>> = {
  potato: 'potato', onion: 'onion', tomato: 'tomato', carrot: 'carrot', 'green-peas': 'peas', 'fresh-peas': 'peas', 'green-chilli': 'chilli', 'coriander-leaves': 'coriander',
  'basmati-rice': 'rice', 'curry-leaves': 'curry leaves', 'kabuli-chana': 'chickpeas', 'kala-chana': 'black chana', eggs: 'egg',
};
/** "Carrot, peas, toor dal". */
export function madeText(lang: LanguageCode, ids: readonly string[]): string {
  return cap(ids.map((id) => {
    const d = displayOf(catalogue.ingredients.get(id)!);
    return lang === 'hi' ? d.name_hi : (SHORT[id] ?? d.name.toLowerCase());
  }).join(', '));
}

// ─── The week in one line ─────────────────────────────────────────────────────────────────────

/** The meals the screen shows, in order. The evening snack only when nothing else is planned. */
export function mealTabs(plan: PlanState): MealSlot[] {
  const planned = (m: MealSlot) => plan.week.days.some((d) => d.meals[m]);
  const main = (['breakfast', 'lunch', 'dinner'] as const).filter(planned);
  return main.length ? main : ['snack'];
}

/** Over the budget: a warning. Otherwise what is ready, and nothing about money. */
export function weekLine(t: T, plan: PlanState): { text: string; warn: boolean } {
  const level = budgetLevel(plan);
  if (level !== 'ok') return { text: t(level === 'little' ? 'week.over_little' : 'week.over'), warn: true };
  const tabs = mealTabs(plan);
  const all = plan.week.days.flatMap((d, day) => tabs.filter((m) => d.meals[m]).map((m) => ({ day, out: plan.skipped[skipKey(day, m)] === true })));
  const out = all.filter((x) => x.out);
  const n = all.length - out.length;
  if (!out.length) return { text: all.length === 7 * tabs.length ? t('week.all') : t('week.ready', { n }), warn: false };
  const day = out[0]!.day;
  const whole = out.every((x) => x.day === day) && all.filter((x) => x.day === day).every((x) => x.out);
  return { text: whole ? t('week.away_day', { n, day: dayText(t, plan, day) }) : t('week.away', { n, m: out.length }), warn: false };
}

// ─── Layout ───────────────────────────────────────────────────────────────────────────────────

/** Monday to Sunday, always all seven: the week at a glance. */
export const PLATE_ROWS: readonly (readonly number[])[] = [[0, 1], [2, 3, 4], [5, 6]];

/** A word under a dish, only where it clearly beats what is planned now, and only one of each. */
export type Tag = 'most_protein' | 'lightest' | 'quickest';
export function tagsFor(choices: readonly Choice[], now: Choice['facts']): Map<string, Tag> {
  const out = new Map<string, Tag>();
  if (!now) return out;
  const best = (tag: Tag, better: (c: NonNullable<Choice['facts']>) => number, gap: number) => {
    const [top] = choices.filter((c) => !c.now && !out.has(c.key) && c.facts && better(c.facts) >= gap).sort((a, b) => better(b.facts!) - better(a.facts!));
    if (top) out.set(top.key, tag);
  };
  best('most_protein', (c) => c.protein_g - now.protein_g, 3);
  best('lightest', (c) => now.kcal - c.kcal, 50);
  best('quickest', (c) => now.mins - c.mins, 10);
  return out;
}
