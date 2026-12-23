'use client';

import { AnimatePresence, LazyMotion, MotionConfig, domMax } from 'framer-motion';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEV, addDaysIso, devClock, setDevClock, type Moment } from '@/clock/clock';
import { MEAL_TIMES } from '@/clock/meal-times';
import { useMoment } from '@/clock/use-moment';
import { introFontVar } from '@/first-run/intro-font';
import { loadProfile } from '@/first-run/storage';
import { useVisualViewportVars } from '@/first-run/use-visual-viewport';
import thaliPhoto from '@/first-run/welcome/thali.webp';
import { buildGroceryList } from '@/groceries/build-list';
import { inCart, isOn, packsOf } from '@/groceries/compare';
import { changedDishIds, compareNeeds, coveredOf } from '@/groceries/needs';
import { baselineNow, needFor } from '@/groceries/week-need';
import { joinAnd } from '@/groceries/text';
import type { GroceryList } from '@/groceries/types';
import { formatPaise } from '@/i18n';
import { ht, itemsText } from '@/i18n/home';
import { WEEKDAYS_EN, WEEKDAYS_SHORT } from '@/i18n/plan';
import { setupStep } from '@/nav/flow';
import { push, resumeSetup, startSetup, takeFlash } from '@/nav/nav';
import { useNightPage } from '@/nav/use-night-page';
import { CookSheet } from '@/plan/components/cook-sheet';
import { emptyPlanFor, planFromToday } from '@/plan/from-today';
import { skipKey } from '@/plan/keys';
import { currentHousehold } from '@/plan/household';
import { planSource } from '@/plan/source';
import { applyTrade, canTrade, type Locked } from '@/plan/trade';
import type { PlanDish, PlanState } from '@/plan/types';
import { useMounted } from '@/plan/use-mounted';
import { lunchText } from '@/plan/view';
import { RecipeSheet } from '@/recipes/components/recipe-sheet';
import { ingredientsOfFor, ownStepsFor, recipeForList, recipeIngredients } from '@/recipes/use';
import { appStore, type UndoToken } from '@/store/app-store';
import { NO_ORDER, emptyWeek, freshPlan, planOf, standing, withPlan, type AppDoc, type FreshFor, type Need, type Rating } from '@/store/doc';
import { useAppDoc } from '@/store/use-app-doc';
import { choicesFor, haveFrom, haveWithoutPlan, tonightChoices, type Choices, type NewChoice } from '../choices';
import { cookSteps } from '../cooking';
import { baseIngredients, ingredientName, isBasic, packCost, type Mood } from '../dishes';
import {
  doorsText, hello, keepNote, mealKey, mealView, missedFact, missingFact, nextMeal, pickTask, recipeDishes, restTiles, slotPassed,
  soakFact, upcoming, type MainSlot, type MealView, type Task,
} from '../model';
import { confirmOrder, declineOrder, haveEverything, haveEverythingDoc, sendToApp } from '../order';
import type { PlateOf } from '../plate';
import { useCheapest } from '../use-cheapest';
import { Doors, MealCard, OutCard, RateCard, SendIcon, TaskCard, Tiles, WeekCard, type TaskModel, type TileModel, type WeekRow } from './cards';
import { CookingMode } from './cooking-mode';
import { DevPanel, type Situation } from './dev-panel';
import { MoodSheet, type ChoiceGroup } from './mood-sheet';
import { UndoToast } from '@/plan/components/undo-toast';
import { HOME_DINNER_PER_PERSON_PAISE } from '@/savings/config';
import { SavingsCard, type SavingsLine } from '@/savings/components/savings-card';
import { SavingsSheet } from '@/savings/components/savings-sheet';
import { dinnerSaving, earnDinner, earnedTonight, orderingPrice, summary, unearnDinner } from '@/savings/model';
import { st } from '@/i18n/savings';
import { wt } from '@/i18n/want';
import { needsChoice, removeRepeat, turnOffWay, wayText } from '@/wants/apply';
import { WantCard, type OnRow } from '@/wants/components/want-card';
import { addonLines } from '@/wants/view';

const TOAST_MS = 6500;
/** The Sunday card waits until this time after "Remind me this evening" (no notifications yet). */
const SUNDAY_EVENING = 18 * 60;
const SUNDAY_LATER_KEY = 'mealapp.sunday.later';

let toastSeq = 0;
const toastId = () => ++toastSeq;
const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);
const upper = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function HomeScreen() {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <Shell />
      </MotionConfig>
    </LazyMotion>
  );
}

function Shell() {
  const mounted = useMounted();
  useVisualViewportVars();
  useNightPage();
  return (
    <div className={`night fixed inset-x-0 top-0 ${introFontVar}`} style={{ height: 'var(--vvh, 100dvh)', transform: 'translate3d(0, var(--vv-top, 0px), 0)' }}>
      {mounted && <Home />}
    </div>
  );
}

/**
 * Home, once this week's setup is done. During setup (or when a new week starts one) it sends the
 * user back to the unfinished step instead (nav/flow.ts).
 */
function Home() {
  const doc = useAppDoc();
  const moment = useMoment();
  const router = useRouter();
  const step = doc ? setupStep(doc) : null;
  useEffect(() => {
    if (step) resumeSetup(router, step);
  }, [step, router]);
  if (step) return null;
  return doc && moment ? <HomeBody doc={doc} moment={moment} /> : null;
}

type Overlay =
  | { type: 'mood'; slot: MainSlot }
  | { type: 'cook'; slot: MainSlot }
  | { type: 'send' }
  | { type: 'savings' }
  | { type: 'recipe'; dishes: PlanDish[]; slot: MainSlot }
  | { type: 'dev' };

type ToastState = { id: number; text: string; token: UndoToken | null };

export function plateOfView(v: MealView | null): PlateOf {
  if (!v) return { kind: 'empty' };
  if (v.slot === v.dishes.main) return { kind: 'thali', dishes: v.dishes };
  const dish = v.main ?? (v.slot === 'lunch' ? null : v.dishes[v.slot]);
  return dish ? { kind: 'dish', dish, carry: v.carry, base: v.slot === 'dinner' ? v.dishes.dinner_base : null } : { kind: 'empty' };
}

const dishPlate = (dish: PlanDish): PlateOf => ({ kind: 'dish', dish, carry: false });
const dishMeta = (d: PlanDish) => (d.side ? ht('meal.with', { mins: d.prep_mins, side: d.side.name }) : ht('meal.mins', { mins: d.prep_mins }));

/** Packs of each item to buy, from the stepper. */
const packsById = (items: GroceryList['items'], picks: AppDoc['week']['picks']) => Object.fromEntries(items.map((i) => [i.id, packsOf(picks, i)]));

/**
 * After a purchase the stepper and "buy again" ticks start over: the list now asks only for what's
 * new. Items left out of the main order because the household had them are covered now, so their
 * "untick" goes too: if a change later needs more of one, it is ticked like any new item.
 */
function afterPurchase(d: AppDoc, bought: Readonly<Record<string, number>>): AppDoc {
  const qty = Object.fromEntries(Object.entries(d.week.picks.qty).filter(([id]) => !(id in bought)));
  const extra = Object.fromEntries(Object.entries(d.week.picks.extra ?? {}).filter(([id]) => !(id in bought)));
  const home = d.week.order.home ?? {};
  const off = Object.fromEntries(Object.entries(d.week.picks.off).filter(([id]) => !(id in home))) as Record<string, true>;
  return { ...d, week: { ...d.week, picks: { ...d.week.picks, qty, extra, off, again: {} } } };
}

function HomeBody({ doc, moment }: { doc: AppDoc; moment: Moment }) {
  const router = useRouter();
  const [name] = useState(() => loadProfile().name.trim());
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const [mood, setMood] = useState<Mood>('all');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [tick, setTick] = useState(0);
  const [soakLater, setSoakLater] = useState(false);
  const [planLater, setPlanLater] = useState(false);
  const [sundayLater, setSundayLater] = useState<string | null>(() => {
    try { return window.localStorage.getItem(SUNDAY_LATER_KEY); } catch { return null; }
  });

  const { iso, minutes } = moment;
  const today = moment.weekday;
  const week = doc.week;
  const order = week.order;
  const tonight = week.tonight?.day === today ? week.tonight : null;

  // The shared plan, or, with no plan this week, just tonight's pick ("Just help me with tonight").
  const stored = useMemo(() => planOf(doc), [week.plan, doc.never]); // eslint-disable-line react-hooks/exhaustive-deps
  // Who this week is for: the plan's household, or the onboarding answers before there is a plan.
  // Memoised: planning a week is slow, and a new household object would plan it again on every render.
  const household = useMemo(() => stored?.household ?? currentHousehold(), [stored]);
  const PEOPLE = household.members.length;
  const freshFor = useCallback<FreshFor>((weekOf, never) => planSource.makePlan(household, weekOf, never), [household]);
  const plan = useMemo<PlanState | null>(
    () => stored ?? (tonight ? planFromToday(emptyPlanFor(week.week_of), today, 0, tonight) : null),
    [stored, tonight, week.week_of, today],
  );
  const ingredientsOf = useMemo(() => ingredientsOfFor(doc.recipes), [doc.recipes]);
  // The one comparison (groceries/needs.ts): covered = bought + sent (until answered) + at home.
  const cmp = useMemo(
    () => compareNeeds({ need: needFor(plan ?? emptyPlanFor(week.week_of), doc.recipes, week.addons), covered: coveredOf(order), baseline: week.baseline }),
    [plan, week.week_of, doc.recipes, week.addons, order, week.baseline],
  );
  const list = cmp.list;
  const toBuy = inCart(list, week.picks);
  const listIds = useMemo(() => new Set(list.items.map((i) => i.id)), [list]);
  const have = stored ? haveFrom({ bought: order.status === 'bought' ? order.bought : null, off: week.picks.off, listIds }) : haveWithoutPlan(week.picks.off);

  const next = plan ? nextMeal(plan, today, minutes, week) : null;
  const night = next?.kind === 'rate' || next?.kind === 'done';
  const sunday = !!stored && today === 6 && !(sundayLater === iso && minutes < SUNDAY_EVENING);
  const outTonightNoPlan = !stored && week.out[mealKey(today, 'dinner')] === true;

  const locked: Locked = (day, meal) =>
    day < today || (day === today && slotPassed(meal, minutes)) || week.cooked[mealKey(day, meal)] === true || week.out[mealKey(day, meal)] === true;

  const mealIds = (slot: MainSlot): string[] => {
    const v = plan ? mealView(plan, today, slot) : null;
    if (!v) return [];
    const base = slot === v.dishes.main || v.carry ? baseIngredients(v.dishes.base?.id ?? 'phulka') : [];
    return [...v.cooked.flatMap((d) => ingredientsOf(d.id)), ...base];
  };

  // ─── Toasts and Undo ───
  // A note from the page before (the demo payment), on each visit: Next keeps home mounted.
  useEffect(() => {
    const f = takeFlash();
    if (f) queueMicrotask(() => setToast({ id: toastId(), text: f.text, token: f.undo }));
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = toast.id;
    const t = window.setTimeout(() => setToast((x) => (x?.id === id ? null : x)), TOAST_MS);
    return () => clearTimeout(t);
  }, [toast]);

  /** One change to the shared store, with a toast whose Undo reverses only this change. */
  const act = (fn: (d: AppDoc) => AppDoc, text: string | null, undoable = true) => {
    const token = appStore.update(fn);
    setTick((t) => t + 1);
    setToast(text ? { id: toastId(), text, token: undoable ? token : null } : null);
  };
  const undo = () => {
    if (toast?.token && appStore.canUndo(toast.token)) appStore.undo(toast.token);
    setToast(null);
    setTick((t) => t + 1);
  };
  const close = () => setOverlay(null);
  const withWeek = (d: AppDoc, w: Partial<AppDoc['week']>): AppDoc => ({ ...d, week: { ...d.week, ...w } });

  // ─── Tasks ───
  const ups = stored ? upcoming(stored, today, minutes, week) : [];
  const missing = stored ? missingFact(order, stored, today, ups, mealIds) : null;
  const lunchV = plan ? mealView(plan, today, 'lunch') : null;
  const lunchIds = lunchV ? lunchV.cooked.flatMap((d) => ingredientsOf(d.id)) : [];
  // "Move it" trades today's lunch with tomorrow's. Not when today's dinner is that lunch carried forward.
  const forMove: Locked = (day, meal) => (day === today && meal === 'lunch' ? false : locked(day, meal));
  const canMove = !!stored && today < 6 && !planSource.dayDishes(stored, today).carry && canTrade(stored, today, today + 1, 'lunch', forMove);
  const missed = stored ? missedFact(stored, today, minutes, iso, week, lunchIds, canMove) : null;
  const need = week.need;
  const needIds = stored && need ? need.ids.filter((id) => list.items.some((i) => i.id === id && !i.have && isOn(week.picks, i))) : [];
  const needSlot = need ? (need.key.split(':')[1] as MainSlot) : 'dinner';
  const soak = stored && !soakLater && minutes >= MEAL_TIMES.lunch_until ? soakFact(stored, today, iso, week) : null;
  const task: Task | null = stored && !sunday
    ? pickTask({ status: order.status, missing, missed, need: needIds.length ? { ids: needIds, slot: needSlot, bought: order.status === 'bought' } : null, soak, toOrder: toBuy.length })
    : null;
  const cheapest = useCheapest(list, toBuy, week.picks, task?.type === 'order' || task?.type === 'extra');

  const confirmed = () => act((d) => afterPurchase(confirmOrder(d, new Date().toISOString()), d.week.order.sent?.items ?? {}), ht('toast.order_done'));

  const taskModel = (t: Task): TaskModel => {
    switch (t.type) {
      case 'asked': {
        const s = order.sent!;
        const n = Object.keys(s.items).length;
        const store = { swiggy: 'Instamart', blinkit: 'Blinkit', zepto: 'Zepto' }[s.store];
        // A later order is asked about for its own items only.
        const sub = s.kind === 'extra'
          ? ht('task.asked.sub_extra', { store, items: joinAnd(Object.keys(s.items).map((id) => lower(ingredientName(id)))), total: formatPaise(s.total_paise) })
          : ht('task.asked.sub', { store, n, total: formatPaise(s.total_paise) });
        return {
          first: true, title: ht('task.asked.title'), sub,
          yes: { label: ht('task.asked.yes'), onClick: confirmed },
          no: { label: ht('task.asked.no'), onClick: () => act(declineOrder, ht('toast.not_yet')) },
        };
      }
      case 'missing': {
        const item = list.items.find((i) => i.id === t.id);
        const v = mealView(stored!, today, t.slot);
        return {
          first: true,
          title: ht('task.missing.title', { item: upper(ingredientName(t.id)) }),
          sub: ht('task.missing.sub', {
            when: ht(`task.missing.when.${t.slot}`), dish: lower(v?.name ?? ''),
            cost: `About ${formatPaise(item?.seed_pack_paise ?? packCost(t.id))}`, pack: item?.pack_label ?? '1 pack',
          }),
          yes: { label: ht('task.missing.yes'), href: '/groceries' },
          no: { label: ht('task.missing.no', { meal: ht(`slot.${t.slot}`).toLowerCase() }), onClick: () => { setMood('all'); setOverlay({ type: 'mood', slot: t.slot }); } },
        };
      }
      case 'missed': {
        const dish = lunchV ? lower(lunchV.main?.name ?? lunchV.name) : '';
        const ate = { label: ht('task.missed.ate'), onClick: () => act((d) => withWeek(d, { cooked: { ...d.week.cooked, [mealKey(today, 'lunch')]: true }, asked: { ...d.week.asked, [iso]: true } }), null) };
        const sub = t.canMove ? ht('task.missed.sub', { dish, item: t.item }) : upper(ht('task.missed.sub_nomove', { dish, item: t.item }));
        if (t.canMove) {
          return {
            first: true, title: ht('task.missed.title'), sub,
            yes: {
              label: ht('task.missed.yes'),
              onClick: () => act((d) => {
                const p = planOf(d);
                if (!p) return d;
                const moved = planSource.skipMeal(applyTrade(p, today, today + 1, 'lunch'), today, 'lunch').state;
                return withWeek(withPlan(d, moved), { asked: { ...d.week.asked, [iso]: true } });
              }, ht('toast.moved', { dish: upper(dish) })),
            },
            no: ate,
          };
        }
        return {
          first: true, title: ht('task.missed.title'), sub, yes: ate,
          no: {
            label: ht('task.missed.skip'),
            onClick: () => act((d) => {
              const p = planOf(d);
              if (!p) return d;
              return withWeek(withPlan(d, planSource.skipMeal(p, today, 'lunch').state), { asked: { ...d.week.asked, [iso]: true } });
            }, ht('toast.skip')),
          },
        };
      }
      case 'need': {
        const items = t.ids.map((id) => list.items.find((i) => i.id === id)!).filter(Boolean);
        const cost = items.reduce((n, i) => n + (i.seed_pack_paise ?? 0) * i.packs, 0);
        const dish = planSource.dish(need!.dish_id);
        return {
          first: false,
          title: ht('task.need.title', { n: itemsText(items.length), dish: lower(dish?.name ?? '') }),
          sub: ht('task.need.sub', { items: upper(joinAnd(items.map((i) => ingredientName(i.id)))), cost: formatPaise(cost) }),
          yes: { label: ht(t.bought ? 'task.need.order' : 'task.need.add'), href: '/groceries' },
          no: {
            label: ht('task.need.have'),
            onClick: () => act((d) => {
              const bought = { ...d.week.order.bought };
              for (const i of items) bought[i.id] = (bought[i.id] ?? 0) + i.packs;
              return withWeek(d, { order: { ...d.week.order, bought }, need: null });
            }, null),
          },
        };
      }
      case 'soak':
        return {
          first: false, title: ht('task.soak.title', { what: t.what }), sub: ht('task.soak.sub', { meals: t.meals }),
          yes: { label: ht('task.soak.yes'), onClick: () => act((d) => withWeek(d, { soaked: { ...d.week.soaked, [iso]: true } }), null) },
          no: { label: ht('task.soak.no'), onClick: () => setSoakLater(true) },
        };
      case 'order':
        return {
          first: false,
          title: ht('task.order.title', { n: t.count }),
          sub: cheapest ? ht('task.order.sub_sample', { total: formatPaise(cheapest.total_paise), store: cheapest.store }) : ht('task.order.checking'),
          yes: { label: ht('task.order.yes'), href: '/groceries' },
          no: {
            label: ht('task.order.no'),
            onClick: () => act((d) => {
              const items = packsById(toBuy, d.week.picks);
              return afterPurchase(withWeek(haveEverythingDoc(d, items, baselineNow(d)), { need: null }), items);
            }, ht('toast.have_all')),
          },
        };
      case 'extra': {
        const dishes = changedDishIds(toBuy, week.baseline).map((id) => lower(planSource.dish(id)?.name ?? id));
        return {
          first: false,
          title: ht(t.count === 1 ? 'task.extra.title.one' : 'task.extra.title.other', { n: t.count }),
          sub: dishes.length ? ht('task.extra.sub', { dishes: joinAnd(dishes) }) : upper(joinAnd(toBuy.map((i) => lower(ingredientName(i.id))))),
          yes: { label: ht('task.extra.yes'), href: '/groceries' },
          no: {
            label: ht('task.extra.no'),
            onClick: () => act((d) => {
              const items = packsById(toBuy, d.week.picks);
              return afterPurchase(withWeek(d, { order: haveEverything(d.week.order, items) }), items);
            }, ht('toast.have_all')),
          },
        };
      }
    }
  };

  let shownTask: TaskModel | null = task ? taskModel(task) : null;
  if (!stored && (tonight || outTonightNoPlan) && !planLater) {
    shownTask = {
      first: false, title: ht('task.plan.title'), sub: ht('task.plan.sub'),
      yes: { label: ht('task.plan.yes'), onClick: () => startSetup(router) }, no: { label: ht('task.plan.no'), onClick: () => setPlanLater(true) },
    };
  }

  // ─── "Not feeling this?" ───
  const sheetSlot: MainSlot | null = overlay?.type === 'mood' ? overlay.slot : null;
  const choices: Choices | null = sheetSlot
    ? stored
      ? choicesFor({ plan: stored, day: today, meal: sheetSlot, locked, mood, have, ingredientsOf })
      : tonightChoices({ household, date: iso, never: doc.never, mood, have, ingredientsOf })
    : null;

  const when = (slot: MainSlot) => ht(`tonight.${slot}`);

  const pickTrade = (slot: MainSlot, b: number) => {
    const old = mealView(stored!, today, slot);
    const neu = mealView(stored!, b, slot);
    close();
    act((d) => {
      const p = planOf(d);
      return p ? withPlan(d, applyTrade(p, today, b, slot)) : d;
    }, ht('toast.traded', { dish: neu?.name ?? '', when: when(slot), old: old?.name ?? '', day: WEEKDAYS_EN[b]! }));
  };

  const pickDish = (slot: MainSlot, dish: PlanDish, fresh: NewChoice | null) => {
    close();
    if (!stored) {
      act((d) => withWeek(d, { tonight: { day: today, dish_id: dish.id }, out: Object.fromEntries(Object.entries(d.week.out).filter(([k]) => k !== mealKey(today, 'dinner'))) }), ht('toast.picked', { dish: dish.name, when: when(slot) }));
      return;
    }
    const swapSlot = choices!.slot!;
    const note = keepNote(stored, today, slot, ingredientsOf);
    const linked = planSource.applySwap(stored, today, swapSlot, dish.id).effect;
    const tail = fresh && order.status === 'none' ? ht('toast.added') : note;
    const text = `${ht('toast.picked', { dish: dish.name, when: when(slot) })}${linked.type === 'swap' && linked.linked ? ht('toast.linked') : ''} ${tail}`;
    act((d) => {
      const p = planOf(d);
      if (!p) return d;
      let n = withPlan(d, planSource.applySwap(p, today, swapSlot, dish.id).state);
      if (fresh && d.week.order.status !== 'none') {
        const need: Need = { key: mealKey(today, slot), dish_id: dish.id, ids: fresh.missing, cost_paise: fresh.cost_paise };
        n = withWeek(n, { need });
      }
      return n;
    }, text);
  };

  /**
   * Saving a recipe after the order went out: what it needs that wasn't ordered becomes this meal's
   * "items needed" task. Before ordering, the items simply join the list. Part of the save, so its
   * Undo takes both back.
   */
  const needForRecipe = (slot: MainSlot) => (d: AppDoc, dishId: string): AppDoc => {
    const p = planOf(d);
    const r = d.recipes[dishId];
    const o = d.week.order;
    if (!p || !r?.on || o.status === 'none') return d;
    const ids = new Set(recipeIngredients(r).map((x) => x.ingredient_id));
    const l = compareNeeds({ need: needFor(p, d.recipes, d.week.addons), covered: coveredOf(o), baseline: d.week.baseline }).list;
    const items = l.items.filter((i) => ids.has(i.id) && !i.have);
    if (!items.length) return d;
    const need: Need = { key: mealKey(today, slot), dish_id: dishId, ids: items.map((i) => i.id), cost_paise: items.reduce((n, i) => n + (i.seed_pack_paise ?? 0) * i.packs, 0) };
    return withWeek(d, { need });
  };

  const eatOut = (slot: MainSlot) => {
    close();
    const key = mealKey(today, slot);
    if (!stored) {
      act((d) => withWeek(d, { out: { ...d.week.out, [key]: true }, tonight: null }), ht('toast.off.noplan'));
      return;
    }
    const v = mealView(stored, today, slot);
    act((d) => {
      const p = planOf(d);
      if (!p) return d;
      const n = withPlan(d, planSource.skipMeal(p, today, slot).state);
      // Eating out: tonight's dinner isn't counted as saved.
      return unearnDinner(withWeek(n, { out: { ...n.week.out, [key]: true } }), today);
    }, ht(slot === 'dinner' ? 'toast.off.dinner' : 'toast.off.day', { dish: v?.name ?? '' }));
  };

  const cookingAfterAll = (slot: MainSlot) => {
    const key = mealKey(today, slot);
    act((d) => {
      const out = { ...d.week.out };
      delete out[key];
      const p = planOf(d);
      const n = p && p.skipped[skipKey(today, slot)] ? withPlan(d, planSource.restoreMeal(p, today, slot).state) : d;
      return withWeek(n, { out });
    }, null);
  };

  const groups: ChoiceGroup[] = [];
  if (choices && sheetSlot) {
    const bought = !!stored && order.status === 'bought';
    if (choices.trade.length) {
      groups.push({
        title: ht('group.trade'), note: ht(bought ? 'group.trade.bought' : 'group.trade.list'),
        rows: choices.trade.map((c) => {
          const v = mealView(stored!, c.day, sheetSlot);
          return { key: `t${c.day}`, name: v?.name ?? c.dish.name, meta: v?.meta ?? '', plate: plateOfView(v), right: WEEKDAYS_SHORT[c.day]!, onPick: () => pickTrade(sheetSlot, c.day) };
        }),
      });
    }
    if (choices.home.length) {
      groups.push({
        title: ht(bought ? 'group.home' : 'group.basics'), note: ht(bought ? 'group.home.note' : 'group.basics.note'),
        rows: choices.home.map((d) => ({ key: `h${d.id}`, name: d.name, meta: dishMeta(d), plate: dishPlate(d), right: '', onPick: () => pickDish(sheetSlot, d, null) })),
      });
    }
    if (choices.fresh.length) {
      groups.push({
        title: ht('group.new'), note: ht('group.new.note'),
        rows: choices.fresh.map((c) => ({
          key: `n${c.dish.id}`, name: c.dish.name, meta: ht('row.to_buy', { mins: c.dish.prep_mins, n: itemsText(c.missing.length) }),
          plate: dishPlate(c.dish), right: `+${formatPaise(c.cost_paise)}`, onPick: () => pickDish(sheetSlot, c.dish, c),
        })),
      });
    }
    if (!groups.length) groups.push({ title: ht('group.none'), note: ht('group.none.note'), rows: [] });
  }

  // ─── Cards ───
  const greeting = !plan && !outTonightNoPlan ? ht('hello.back', { name }) : sunday ? ht('hello.sunday') : next ? hello(next, name) : ht('hello.back', { name });
  const cardSlot: MainSlot | null = next && (next.kind === 'meal' || next.kind === 'out') ? next.slot : null;
  const cardView = plan && cardSlot ? mealView(plan, today, cardSlot) : null;

  // Planned once (it is slow), then cut to what is left of today as the clock moves.
  const freshNoPlan = useMemo(() => (stored ? null : freshPlan(week.week_of, freshFor, doc.never)), [stored, week.week_of, doc.never, freshFor]);
  const previewNoPlan = useMemo(() => (freshNoPlan ? planFromToday(freshNoPlan, today, minutes, null) : null), [freshNoPlan, today, minutes]);
  const nextWeek = useMemo(() => (today === 6 ? freshPlan(addDaysIso(week.week_of, 7), freshFor, doc.never) : null), [today, week.week_of, doc.never, freshFor]);
  const thaliRow = (p: PlanState, day: number): WeekRow => ({ day: WEEKDAYS_SHORT[day]!, food: lunchText(p, day), plate: { kind: 'thali', dishes: planSource.dayDishes(p, day) } });

  const startCooking = (slot: MainSlot) => {
    appStore.update((d) => withWeek(d, { started: { ...d.week.started, [mealKey(today, slot)]: true } }));
    setToast(null);
    setOverlay({ type: 'cook', slot });
  };
  // ─── Money saved ───
  // Tonight's dinner (with no plan, tonight's pick). Leftovers night, skipped or eaten out: nothing to count.
  const dinnerV = plan ? mealView(plan, today, 'dinner') : null;
  const dinnerKeyToday = mealKey(today, 'dinner');
  const dinnerCookable = !!plan && !!dinnerV && !dinnerV.leftovers && !plan.skipped[skipKey(today, 'dinner')] && !week.out[dinnerKeyToday];
  const dinnerDish = dinnerV ? dinnerV.main ?? dinnerV.cooked[0] ?? null : null;
  const tonightSaving = useMemo(
    () => (plan && dinnerCookable ? dinnerSaving(plan, today, doc.recipes, week.addons) : 0),
    [plan, dinnerCookable, today, doc.recipes, week.addons],
  );
  /** Count tonight's dinner (once; the amount is frozen now). Part of the same change, so its Undo takes it back. */
  const earn = (d: AppDoc): AppDoc => (dinnerDish && tonightSaving > 0 ? earnDinner(d, today, dinnerDish.id, tonightSaving, new Date().toISOString()) : d);

  const doneCooking = (slot: MainSlot, dishName: string) => {
    close();
    act((d) => {
      const n = withWeek(d, { cooked: { ...d.week.cooked, [mealKey(today, slot)]: true } });
      return slot === 'dinner' ? earn(n) : n;
    }, ht('toast.cooked', { dish: lower(dishName) }));
  };

  const rateDish = plan ? (() => { const v = mealView(plan, today, 'dinner'); return v?.main ?? v?.cooked[0] ?? null; })() : null;
  const rateKey = mealKey(today, 'dinner');
  const rate = (r: Rating) => {
    if (!rateDish) return;
    act((d) => earn({
      ...d,
      ratings: { ...d.ratings, [rateDish.id]: r },
      never: r === 'never' ? { ...d.never, [rateDish.id]: true } : d.never,
      week: { ...d.week, rated: { ...d.week.rated, [rateKey]: r } },
    }), null);
  };

  let card: React.ReactNode = null;
  if (!plan && !outTonightNoPlan) {
    const rows: WeekRow[] = [{ day: WEEKDAYS_SHORT[today]!, food: ht('week.you_choose'), plate: { kind: 'empty' } }];
    if (previewNoPlan) for (let d = today + 1; d <= Math.min(6, today + 3); d++) rows.push(thaliRow(previewNoPlan, d));
    card = (
      <WeekCard title={ht('week.noplan.title')} text={ht('week.noplan.text')} rows={rows}
        go={{ label: ht('week.noplan.go'), onClick: () => startSetup(router) }}
        alt={{ label: ht('week.noplan.alt'), onClick: () => { setMood('all'); setOverlay({ type: 'mood', slot: 'dinner' }); } }} />
    );
  } else if (outTonightNoPlan && !tonight) {
    card = <OutCard text={ht('out.text_noplan')} onBack={() => act((d) => withWeek(d, { out: {} }), null)} />;
  } else if (sunday && nextWeek) {
    card = (
      <WeekCard title={ht('week.sunday.title')} text={ht('week.sunday.text')} rows={[0, 1, 2, 3].map((d) => thaliRow(nextWeek, d))}
        go={{ label: ht('week.sunday.go'), onClick: () => push(router, '/next-week') }}
        alt={{
          label: ht('week.sunday.alt'),
          onClick: () => {
            try { window.localStorage.setItem(SUNDAY_LATER_KEY, iso); } catch { /* storage blocked: it just stays */ }
            setSundayLater(iso);
            setTick((t) => t + 1);
            setToast({ id: toastId(), text: ht('toast.remind'), token: null });
          },
        }} />
    );
  } else if (next?.kind === 'meal' && cardView && plan) {
    const slot = next.slot;
    const dishes = recipeDishes(cardView);
    card = (
      <MealCard
        when={ht(`when.${slot}`)}
        name={cardView.name}
        meta={[cardView.meta, ...addonLines(week.addons, today, slot)].join('. ')}
        plate={plateOfView(cardView)}
        mine={dishes.some((d) => doc.recipes[d.id]?.on === true)}
        onRecipe={dishes.length ? () => { setToast(null); setOverlay({ type: 'recipe', dishes, slot }); } : null}
        onCook={() => startCooking(slot)}
        onMood={cardView.leftovers ? null : () => { setMood('all'); setToast(null); setOverlay({ type: 'mood', slot }); }}
      />
    );
  } else if (next?.kind === 'out') {
    const slot = next.slot;
    card = <OutCard text={stored ? ht('out.text', { keep: keepNote(stored, today, slot, ingredientsOf) }) : ht('out.text_noplan')} onBack={() => cookingAfterAll(slot)} />;
  } else if (next?.kind === 'rate' && rateDish) {
    card = <RateCard dish={lower(rateDish.name)} plate={plateOfView(plan ? mealView(plan, today, 'dinner') : null)} rated={week.rated[rateKey] ?? null} onRate={rate} />;
  }

  const money = summary(doc);
  const won = earnedTonight(doc, today);
  const dinnerName = dinnerDish ? lower(dinnerDish.name) : '';
  let line: SavingsLine = { kind: 'none' };
  if (!stored && !plan) line = { kind: 'none' };
  else if (won) line = { kind: 'won', dish: dinnerName, paise: won.paise };
  else if (dinnerCookable && tonightSaving > 0 && !week.cooked[dinnerKeyToday] && !week.rated[dinnerKeyToday]) {
    line = !slotPassed('dinner', minutes)
      ? { kind: 'next', paise: tonightSaving, plate: plateOfView(dinnerV) }
      : {
        kind: 'ask', dish: dinnerName, paise: tonightSaving,
        onAdd: () => act((d) => earn(withWeek(d, { cooked: { ...d.week.cooked, [dinnerKeyToday]: true } })), st('toast.added', { dish: upper(dinnerName), amount: formatPaise(tonightSaving) })),
      };
  }
  // Nothing saved yet, ever: what a first home dinner saves (tonight's, or an estimate), never ₹0.
  const firstSaving = money.none
    ? (tonightSaving > 0 ? tonightSaving : Math.max(0, Math.round((orderingPrice(PEOPLE) - HOME_DINNER_PER_PERSON_PAISE * PEOPLE) / 100) * 100))
    : null;
  if (firstSaving !== null && line.kind === 'next') line = { kind: 'none' }; // the heading already says it
  const savingsCard = (
    <SavingsCard
      week={money.week}
      total={money.total}
      since={money.since}
      noPlan={!stored}
      first={firstSaving}
      line={line}
      onOpen={() => { setToast(null); setOverlay({ type: 'savings' }); }}
    />
  );

  const tiles: TileModel[] = stored && (sunday || next)
    ? restTiles(stored, today, sunday ? null : night ? 'dinner' : cardSlot, sunday ? 'breakfast' : night ? 'night' : cardSlot ?? 'night', week)
      .map((t) => ({ key: t.slot, label: t.label, name: t.name, plate: plateOfView(t.view), faded: t.faded }))
    : [];
  // "New items" only when every one comes from a change to the week; an item the app was missing isn't new.
  const allNew = order.status === 'bought' && toBuy.every((i) => !order.missing.some((m) => m === i.id));
  const doors = stored ? doorsText(stored, today, night, toBuy.length, needIds.length, allNew) : null;

  // ─── Want something specific? ───
  const wantOn: OnRow[] = [];
  const way = week.way;
  if (way) {
    const kept = way.changes.some((c) => JSON.stringify(plan?.week.days[c.day]?.meals[c.meal] ?? null) !== JSON.stringify(c.after));
    wantOn.push({ id: 'way', text: wayText(way), onOff: () => act(turnOffWay, wt(kept ? 'toast.off_kept' : 'toast.off')) });
  }
  for (const r of doc.repeats) {
    const dish = planSource.dish(r.dish_id);
    if (!dish) continue;
    wantOn.push({ id: r.id, text: wt('card.repeat', { dish: dish.name, who: r.who === 'me' ? ' for you' : '' }), onOff: () => act((d) => removeRepeat(d, r.id), wt('toast.repeat_off')) });
  }
  const choiceRows = plan ? needsChoice(doc, { day: today, minutes }) : [];
  const wantCard = <WantCard on={wantOn} choice={choiceRows.length ? { n: new Set(choiceRows.map((r) => `${r.day}:${r.meal}`)).size, href: `/plan?day=${choiceRows[0]!.day}` } : null} />;

  // ─── Cooking mode ───
  const cookSlot = overlay?.type === 'cook' ? overlay.slot : null;
  const cookView = plan && cookSlot ? mealView(plan, today, cookSlot) : null;

  // ─── Dev ───
  const situation = (s: Situation) => {
    const p = planOf(appStore.getDoc());
    const full = p ? buildGroceryList(p, household, undefined, { recipeFor: recipeForList(appStore.getDoc().recipes) }) : null;
    const allPacks = full ? Object.fromEntries(full.items.map((i) => [i.id, i.packs])) : {};
    const dev = devClock() ?? { weekday: today, minutes };
    if (s === 'sunday') {
      try { window.localStorage.removeItem(SUNDAY_LATER_KEY); } catch { /* ignore */ }
      setSundayLater(null);
      setDevClock({ ...dev, weekday: 6 });
    }
    if (s === 'missed') setDevClock({ ...dev, minutes: 17 * 60 });
    appStore.update((d) => {
      const w = d.week;
      switch (s) {
        case 'bought': return withWeek(d, { order: haveEverything(NO_ORDER, allPacks), need: null });
        case 'order': return withWeek(d, { order: NO_ORDER, need: null, picks: { ...w.picks, again: {} } });
        case 'asked': {
          const total = full ? full.items.reduce((n, i) => n + (i.seed_pack_paise ?? 0) * i.packs, 0) : 0;
          return withWeek(d, { order: sendToApp(NO_ORDER, { store: 'swiggy', items: allPacks, missing: [], total_paise: total, at: new Date().toISOString() }) });
        }
        case 'missing': {
          const slot = (p ? upcoming(p, today, minutes, w)[0] : null) ?? 'dinner';
          const v = p ? mealView(p, today, slot) : null;
          const id = v?.cooked.flatMap((x) => ingredientsOf(x.id)).find((x) => x in allPacks && !isBasic(x));
          if (!id) return d;
          const bought = { ...allPacks };
          delete bought[id];
          return withWeek(d, { order: { status: 'bought', sent: null, bought, missing: [id], history: [] }, need: null });
        }
        case 'missed': {
          const k = mealKey(today, 'lunch');
          const strip = (o: Record<string, true>) => Object.fromEntries(Object.entries(o).filter(([x]) => x !== k)) as Record<string, true>;
          const asked = Object.fromEntries(Object.entries(w.asked).filter(([x]) => x !== iso)) as Record<string, true>;
          const n = p && p.skipped[skipKey(today, 'lunch')] ? withPlan(d, planSource.restoreMeal(p, today, 'lunch').state) : d;
          return withWeek(n, { started: strip(w.started), cooked: strip(w.cooked), out: strip(w.out), asked });
        }
        // Back after a break: no plan, so setup isn't started; "See the plan" starts it.
        case 'noplan': return withWeek(withPlan(d, null), { tonight: null, out: {}, setup: null });
        case 'fresh': return standing.apply({ ...withPlan(d, null), week: { ...emptyWeek(w.week_of, 'done'), plan: freshPlan(w.week_of, freshFor, d.never) } });
        default: return d;
      }
    });
    setPlanLater(false);
    setSoakLater(false);
    setToast(null);
  };

  // The meal card is up: the header offers today's menu for the cook.
  const mealShown = !sunday && next?.kind === 'meal' && cardView !== null;
  const doorPlate: PlateOf = stored ? { kind: 'thali', dishes: planSource.dayDishes(stored, Math.min(6, today + 1)) } : { kind: 'empty' };
  const sheetOpen = overlay !== null;
  const anim = tick === 0 ? '' : tick % 2 ? 'hm-a' : 'hm-b';
  const shownToast = toast && { id: toast.id, text: toast.text, undo: toast.token && appStore.canUndo(toast.token) ? toast.token : null };

  // The design has no CSS reset: text without its own line-height is "normal", not preflight's 1.5.
  return (
    <div className="relative mx-auto flex h-full w-full max-w-[430px] flex-col overflow-hidden leading-[normal] text-ink" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      {/* No meal to show: the thali looks in from the corner instead. */}
      {!mealShown && (
        <div aria-hidden="true" className="pointer-events-none absolute -top-[190px] -right-[170px] size-[400px] opacity-60">
          <Image src={thaliPhoto} alt="" sizes="400px" className="plate-turn size-full" draggable={false} loading="eager" />
          <div className="absolute inset-0 bg-[linear-gradient(200deg,transparent_35%,var(--color-paper)_72%)]" />
        </div>
      )}
      <div inert={sheetOpen} className="relative flex min-h-0 flex-1 flex-col">
        <div className={`wp-scroll min-h-0 flex-1 basis-0 overscroll-contain ${sheetOpen ? 'overflow-hidden' : 'overflow-y-auto'}`}>
          <div className={`${anim} flex flex-col gap-[10px] px-4 pt-5`} style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}>
            <div className="flex items-center justify-between px-[6px] pb-1">
              <div className="min-w-0">
                <h1 className="m-0 text-[30px] leading-[1.15] font-bold tracking-[-1.1px]">{WEEKDAYS_EN[today]}</h1>
                <div className="mt-[2px] text-[14px] font-medium text-muted">{greeting}</div>
              </div>
              {mealShown && (
                <button type="button" onClick={() => setOverlay({ type: 'send' })} aria-label={ht('meal.send')} className="glass flex size-[46px] items-center justify-center rounded-full border-0 text-ink">
                  <SendIcon />
                </button>
              )}
            </div>
            {savingsCard}
            {shownTask?.first && <TaskCard task={shownTask} />}
            {card}
            {shownTask && !shownTask.first && <TaskCard task={shownTask} />}
            {wantCard}
            {tiles.length > 0 && <Tiles tiles={tiles} />}
            {doors && <Doors week={doors.week} shop={doors.shop} plate={doorPlate} items={toBuy.map((i) => i.id)} />}
            {DEV && (
              <button type="button" onClick={() => setOverlay({ type: 'dev' })} className="mx-auto mt-2 h-11 rounded-full border-0 bg-card px-5 text-[14px] font-semibold text-ink">
                Dev: try different moments
              </button>
            )}
          </div>
        </div>
      </div>

      <UndoToast toast={shownToast} onUndo={undo} bottom={20} />

      <AnimatePresence>
        {overlay?.type === 'mood' && choices && (
          <MoodSheet
            key="mood"
            title={ht(stored ? 'sheet.instead' : 'sheet.tonight')}
            mood={mood}
            onMood={setMood}
            groups={groups}
            onEatOut={() => eatOut(overlay.slot)}
            onClose={close}
          />
        )}
        {overlay?.type === 'cook' && cookView && cookSlot && (
          <CookingMode
            key="cook"
            name={cookView.name}
            who={ht(cookView.cooked.some((d) => doc.recipes[d.id]?.on) ? 'cook.for_mine' : 'cook.for', { n: PEOPLE })}
            plate={plateOfView(cookView)}
            steps={cookSteps(cookView, ownStepsFor(doc.recipes, PEOPLE))}
            onClose={close}
            onDone={() => doneCooking(cookSlot, cookView.name)}
          />
        )}
        {overlay?.type === 'savings' && <SavingsSheet key="savings" s={money} people={PEOPLE} onClose={close} />}
        {overlay?.type === 'send' && plan && <CookSheet key="send" plan={plan} day={today} recipes={doc.recipes} addons={week.addons} onClose={close} />}
        {overlay?.type === 'recipe' && (
          <RecipeSheet
            key="recipe"
            dishes={overlay.dishes}
            people={PEOPLE}
            alsoOnSave={needForRecipe(overlay.slot)}
            onToast={(text, token) => setToast({ id: toastId(), text, token })}
            onClose={close}
          />
        )}
        {DEV && overlay?.type === 'dev' && (
          <DevPanel
            key="dev"
            weekday={today}
            minutes={minutes}
            overridden={devClock() !== null}
            onClock={(weekday, m) => setDevClock({ weekday, minutes: m })}
            onReal={() => setDevClock(null)}
            onSituation={situation}
            onClose={close}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
