'use client';

import { AnimatePresence, LazyMotion, MotionConfig, domMax } from 'framer-motion';
import { weekdayOf, type Household } from '@mealapp/core';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clearDraft } from '@/app/onboarding/draft-store';
import { DEV, currentMoment } from '@/clock/clock';
import { useMoment } from '@/clock/use-moment';
import { pt } from '@/i18n/plan';
import { clearProfile } from '@/first-run/storage';
import { introFontVar } from '@/first-run/intro-font';
import { useVisualViewportVars } from '@/first-run/use-visual-viewport';
import thali from '@/first-run/welcome/thali.webp';
import { BackArrow } from '@/nav/back-arrow';
import { ONBOARDING_FROM_PLAN, inSetup } from '@/nav/flow';
import { finishSetup, goBack, notePush, push, tagSetupUrl } from '@/nav/nav';
import { useNightPage } from '@/nav/use-night-page';
import { addedText, namesText } from '@/groceries/needs';
import type { GroceryItem } from '@/groceries/types';
import { altNeeds, comparisonOf } from '@/groceries/week-need';
import { appStore, type UndoToken } from '@/store/app-store';
import { freshPlan, planOf, withPlan, type AppDoc } from '@/store/doc';
import { useAppDoc } from '@/store/use-app-doc';
import { RecipeSheet } from '@/recipes/components/recipe-sheet';
import type { MyRecipe } from '@/recipes/types';
import { replanWeek } from '@/wants/apply';
import { TOAST_MS, initialUi, reducer, type Action, type UiState } from '../reducer';
import { planSource } from '../source';
import { awayDays, startWeek, weekFrom } from '../start-week';
import { placeIn } from '../week';
import { withGone } from '../from-today';
import { sameHousehold } from '../household';
import type { PlanState, SwapSlot } from '../types';
import { useHousehold } from '../use-household';
import { budgetLevel, budgetText, subtitle, type BuyNeeds } from '../view';
import { BuySheet } from './buy-sheet';
import { CookSheet } from './cook-sheet';
import { DayStrip } from './day-strip';
import { DayView } from './day-view';
import { FirstWeekScreen } from './first-week-screen';
import { PencilIcon } from './icons';
import { LOADER_MS, PlanningLoader, REVEAL_MS } from './planning-loader';
import { SwapSheet } from './swap-sheet';
import { TotalBar } from './total-bar';
import { UndoToast } from './undo-toast';
import { WeekView } from './week-view';

/** Below this visible height (an on-screen keyboard is up), searching makes the swap sheet compact. */
const SHORT_PX = 600;

export function WeekPlanScreen() {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <Screen />
      </MotionConfig>
    </LazyMotion>
  );
}

function Screen() {
  const household = useHousehold();
  useVisualViewportVars();
  useNightPage();
  return (
    <div className={`night fixed inset-x-0 top-0 ${introFontVar}`} style={{ height: 'var(--vvh, 100dvh)', transform: 'translate3d(0, var(--vv-top, 0px), 0)' }}>
      {/* null while hydrating (storage is read on the first client render, so a saved plan never flashes another). */}
      {household && <Plan household={household} />}
    </div>
  );
}

/**
 * The plan comes from the shared store (Today, Week and Groceries all read and write it). With no plan
 * this week (a first-time user, or back after a break), it is planned from today, behind the loader.
 * New onboarding answers (the pencil) are a new household: the rest of the week is planned again for
 * them, and meals already past, cooked or eaten out stay as they were.
 *
 * Two screens (nav/flow.ts): during setup, the finished week at a glance (first-week-screen.tsx); after
 * setup, opened from home, "Your week" day by day, with everything that can be changed. Every change is
 * saved as it is made, in both.
 */
function Plan({ household }: { household: Household }) {
  const doc = useAppDoc();
  const moment = useMoment();
  const router = useRouter();
  const plan = doc ? planOf(doc) : null;
  const setup = doc ? inSetup(doc) : true;
  const needsPlan = !!doc && !!moment && (!plan || !sameHousehold(plan.household, household));

  // On each visit (Next keeps this route mounted, and re-runs effects when it is shown again).
  useEffect(() => tagSetupUrl(setup), [setup]);

  // "Looks good": the week stays on screen while home opens, then is let go (Next keeps this route, hidden).
  const [accepted, setAccepted] = useState(false);
  useEffect(() => () => setAccepted(false), []);
  useEffect(() => {
    if (setup) router.prefetch('/');
  }, [setup, router]);

  // The loader gets a first paint before planning blocks the page, then shows the finished week land, LOADER_MS in all.
  const [coming, setComing] = useState<{ plan: PlanState; ms: number } | null>(null);
  // The week was planned on this visit: its first screen deals the plates out.
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    if (!needsPlan || !moment) return;
    const start = Date.now();
    let timer = window.setTimeout(() => {
      const d = appStore.getDoc();
      // With no plan, the days left this week (or the next one, at the weekend); new answers plan the same week again.
      const fresh = d.week.plan
        ? freshPlan(d.week.week_of, (weekOf, never) => planSource.makePlan(household, weekOf, never, awayDays(d)), d.never)
        : weekFrom(household, d, moment);
      const settle = (cur: AppDoc): AppDoc => {
        const p = cur.week.plan;
        if (p && sameHousehold(p.household, household)) return cur; // planned meanwhile (another tab)
        const now = currentMoment();
        if (p) return replanWeek(cur, fresh, placeIn(cur.week.week_of, now));
        return startWeek(cur, fresh, now);
      };
      const ms = Math.max(REVEAL_MS, LOADER_MS - (Date.now() - start));
      const plan = planOf(settle(d));
      if (plan) setComing({ plan, ms });
      timer = window.setTimeout(() => {
        setArrived(true);
        appStore.update(settle);
        setComing(null);
      }, ms);
    }, 100);
    return () => {
      clearTimeout(timer);
      setComing(null);
    };
  }, [needsPlan, moment?.iso, household]); // eslint-disable-line react-hooks/exhaustive-deps
  // A week saved before the days already gone were kept: they are worked out once, for the first look.
  const noPast = setup && !needsPlan && !!plan && !plan.gone && plan.week.days.some((d) => !Object.keys(d.meals).length);
  useEffect(() => {
    if (!noPast) return;
    const timer = window.setTimeout(() => appStore.update((d) => {
      const p = planOf(d);
      if (!p || p.gone) return d;
      const past = p.week.days.flatMap((x) => (Object.keys(x.meals).length ? [] : [weekdayOf(x.date)]));
      return withPlan(d, withGone(p, planSource.makePlan(p.household, p.week.week_of, d.never, [...new Set([...past, ...awayDays(d)])])));
    }), 100);
    return () => clearTimeout(timer);
  }, [noPast]);
  if (!doc || !moment) return null;
  if (needsPlan || !plan) return <PlanningLoader coming={coming} veg={household.diet !== 'nonveg'} />;
  if (setup || accepted) return <FirstWeekScreen plan={plan} today={moment.iso} arrive={arrived} onDone={() => { setAccepted(true); finishSetup(router); }} />;
  return <PlanBody doc={doc} plan={plan} today={placeIn(plan.week.week_of, moment).day} recipes={doc.recipes} />;
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function PlanBody({ doc, plan, today, recipes }: { doc: AppDoc; plan: PlanState; today: number; recipes: Readonly<Record<string, MyRecipe>> }) {
  const router = useRouter();
  const household = plan.household;
  const [ui, setUi] = useState<UiState>(() => ({ ...initialUi(plan), day: dayFromUrl() ?? today }));
  const uiRef = useRef(ui);
  // The Undo of the toast on screen: valid only while nothing else has changed since (appStore.canUndo).
  const [undoTok, setUndoTok] = useState<{ id: number; token: UndoToken } | null>(null);
  const undoRef = useRef(undoTok);
  const s: UiState = { ...ui, plan };

  const dispatch = useCallback((a: Action) => {
    const cur: UiState = { ...uiRef.current, plan: planOf(appStore.getDoc()) ?? uiRef.current.plan };
    if (a.type === 'undo') {
      const t = undoRef.current;
      if (t && cur.toast && t.id === cur.toast.id) appStore.undo(t.token);
      undoRef.current = null;
      setUndoTok(null);
    }
    const next = reducer(cur, a);
    if (a.type !== 'undo' && next.plan !== cur.plan) {
      const token = appStore.update((d) => withPlan(d, next.plan));
      if (token && next.toast && next.toast !== cur.toast) {
        undoRef.current = { id: next.toast.id, token };
        setUndoTok(undoRef.current);
      }
    }
    uiRef.current = next;
    setUi(next);
  }, []);

  // A saved or removed recipe: its toast, whose Undo puts the recipes back (the plan is unchanged).
  const recipeToast = useCallback((text: string, token: UndoToken | null) => {
    dispatch({ type: 'recipeDone', text });
    const id = uiRef.current.toast?.id;
    if (token && id !== undefined) {
      undoRef.current = { id, token };
      setUndoTok(undoRef.current);
    }
  }, [dispatch]);

  // "Tomorrow" on Today links to /plan?day=N. Next keeps this route mounted, so read it on each visit.
  useEffect(() => {
    const day = dayFromUrl();
    if (day !== null && day !== uiRef.current.day) queueMicrotask(() => dispatch({ type: 'goDay', day }));
  }, [dispatch]);

  const [short, setShort] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const hadSheet = useRef(false);

  useEffect(() => {
    if (!s.toast) return;
    const id = s.toast.id;
    const timer = window.setTimeout(() => dispatch({ type: 'dismissToast', id }), TOAST_MS);
    return () => clearTimeout(timer);
  }, [s.toast, dispatch]);

  // A new day or view starts at the top.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [s.day, s.view]);

  // When a sheet closes, focus goes back to what opened it (or its meal, if that dish is gone).
  useEffect(() => {
    const open = s.sheet !== null;
    if (hadSheet.current && !open && s.returnFocus) {
      const key = s.returnFocus;
      const lunch = key.endsWith(':dal') || key.endsWith(':sabzi') ? key.replace(/:(dal|sabzi)$/, ':lunch') : null;
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>(`[data-focus-key="${key}"]`) ??
          (lunch ? document.querySelector<HTMLElement>(`[data-focus-key="${lunch}"]`) : null) ??
          document.querySelector<HTMLElement>('[data-focus-key="shuffle"]');
        el?.focus({ preventScroll: true });
      });
    }
    hadSheet.current = open;
  }, [s.sheet, s.returnFocus]);

  useEffect(() => {
    const el = shell.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setShort(el.clientHeight < SHORT_PX));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ─── Groceries after a change (groceries/needs.ts, the same comparison as Home and /groceries) ───
  const { order, baseline, addons } = doc.week;
  const cmp = useMemo(() => comparisonOf(doc), [doc.week.plan, order, baseline, addons, recipes]); // eslint-disable-line react-hooks/exhaustive-deps
  const [buyOpen, setBuyOpen] = useState(false);
  const barBtn = useRef<HTMLButtonElement>(null);
  const hadBuy = useRef(false);
  // Focus goes back to the bar's button when "For your new meals" closes (if the bar is still there).
  useEffect(() => {
    if (hadBuy.current && !buyOpen) requestAnimationFrame(() => barBtn.current?.focus({ preventScroll: true }));
    hadBuy.current = buyOpen;
  }, [buyOpen]);
  // Before ordering: "See groceries", with a green strip when a change moved the list.
  const beforeOrder = order.status === 'none';
  const showTotal = beforeOrder;
  const news = beforeOrder && cmp && (cmp.added.length || cmp.removed.length)
    ? [cmp.added.length ? pt('news.added', { items: addedText(cmp.added) }) : '', cmp.removed.length ? pt('news.removed', { items: namesText(cmp.removed) }) : ''].filter(Boolean).join(' ')
    : '';
  // After buying: the black bar, collecting every change until it is ordered (gone again if undone).
  // Not while an order waits for its answer: Home asks about that first.
  const toBuy = useMemo(() => (order.status === 'bought' && cmp ? cmp.toBuy : []), [order.status, cmp]);
  const spare = order.status === 'bought' && cmp ? cmp.spare : [];
  const bar = order.status === 'bought' && (toBuy.length > 0 || spare.length > 0);
  const buyFor = useMemo(
    () => (order.status === 'bought' ? (ids: readonly string[]): BuyNeeds => altNeeds(appStore.getDoc(), planOf(appStore.getDoc()) ?? plan, s.sheet?.type === 'swap' ? s.sheet.day : 0, s.sheet?.type === 'swap' ? s.sheet.slot : 'dinner', ids) : null),
    [order.status, plan, s.sheet],
  );

  const sendNew = (ticked: readonly GroceryItem[], unticked: readonly GroceryItem[]) => {
    setBuyOpen(false);
    const token = appStore.update((d) => {
      const w = d.week;
      const home = { ...(w.order.home ?? {}) };
      for (const i of unticked) home[i.id] = (home[i.id] ?? 0) + i.packs;
      return unticked.length ? { ...d, week: { ...w, order: { ...w.order, home } } } : d;
    });
    if (ticked.length) push(router, '/groceries');
    else recipeToast(pt('toast.buy.done'), token);
  };

  const sheetOpen = s.sheet !== null || buyOpen;
  const over = useMemo(() => budgetText(budgetLevel(s.plan)), [s.plan]);
  const anim = s.tick % 2 ? 'wp-b' : 'wp-a';
  const isDay = s.view === 'day';
  const close = () => dispatch({ type: 'closeSheet' });

  const recipeOpen = s.sheet?.type === 'recipe' ? recipeDish(s.plan, s.sheet.day, s.sheet.slot, recipes) : null;

  const toast = s.toast && { ...s.toast, undo: s.toast.undo && undoTok?.id === s.toast.id && appStore.canUndo(undoTok.token) ? s.toast.undo : null };

  const devTools = DEV && (
    <button
      type="button"
      onClick={() => { clearProfile(); clearDraft(); appStore.clear(); router.replace('/'); }}
      className="mx-auto mt-4 h-11 rounded-full border-0 bg-card px-5 text-[14px] font-semibold text-ink"
    >
      {pt('dev.restart')}
    </button>
  );

  // The design has no CSS reset: text without its own line-height is "normal", not preflight's 1.5.
  return (
    <div ref={shell} className="relative mx-auto flex h-full w-full max-w-[430px] flex-col overflow-hidden leading-[normal] text-ink">
      {/* The intro's thali, turning a little with every day. */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-[190px] -right-[170px] size-[400px] opacity-50">
        <div className="size-full transition-transform duration-1000 ease-[cubic-bezier(0.3,1.3,0.4,1)] motion-reduce:transition-none" style={{ transform: `rotate(${s.day * 52}deg)` }}>
          <Image src={thali} alt="" sizes="400px" className="size-full" draggable={false} loading="eager" />
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(200deg,transparent_35%,var(--color-paper)_72%)]" />
      </div>
      <div inert={sheetOpen} className="relative flex min-h-0 flex-1 flex-col">
        <div className="shrink-0 px-5 pt-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <BackArrow label={pt('back.home')} onClick={() => goBack(router, '/')} />
              <h1 className="m-0 min-w-0 text-[25px] leading-[1.2] font-extrabold tracking-[-1.1px] whitespace-nowrap max-[374px]:text-[22px] max-[374px]:tracking-[-0.9px]">{pt('title.anon')}</h1>
            </div>
            <div role="group" aria-label={pt('view.label')} className="glass flex shrink-0 rounded-[24px] p-1">
              {(['day', 'week'] as const).map((v) => {
                const on = s.view === v;
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={on}
                    onClick={() => dispatch({ type: v === 'day' ? 'showDay' : 'showWeek' })}
                    className="relative h-10 rounded-[20px] border-0 px-4 text-[14px] font-bold before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']"
                    style={{ background: on ? 'var(--color-ink)' : 'transparent', color: on ? 'var(--color-paper)' : 'var(--color-ink)' }}
                  >
                    {pt(v === 'day' ? 'view.day' : 'view.week')}
                  </button>
                );
              })}
            </div>
          </div>
          <Link href={ONBOARDING_FROM_PLAN} onClick={() => notePush(ONBOARDING_FROM_PLAN)} className="inline-flex h-11 items-center gap-[7px] text-[14px] font-medium text-muted no-underline">
            {subtitle(s.plan, household)}
            <PencilIcon />
          </Link>
        </div>

        {isDay && <DayStrip plan={s.plan} current={s.day} onGo={(day) => dispatch({ type: 'goDay', day })} />}

        <div ref={scroller} className={`wp-scroll min-h-0 flex-1 basis-0 overscroll-contain ${sheetOpen ? 'overflow-hidden' : 'overflow-y-auto'}`}>
          {isDay ? (
            <DayView
              plan={s.plan}
              day={s.day}
              addons={doc.week.addons}
              anim={anim}
              reminded={s.reminded[s.day] === true}
              devTools={devTools}
              handlers={{
                onSwap: (slot, returnFocus) => dispatch({ type: 'openSwap', day: s.day, slot, returnFocus }),
                onRestore: (row) => row.action.type === 'restore' && dispatch({ type: 'restore', day: s.day, meal: row.action.meal }),
                onShuffle: () => dispatch({ type: 'shuffle' }),
                onCook: (returnFocus) => dispatch({ type: 'openCook', returnFocus }),
                onRemind: () => dispatch({ type: 'remind', day: s.day }),
                onNext: () => dispatch({ type: 'goDay', day: s.day + 1 }),
              }}
            />
          ) : (
            <WeekView plan={s.plan} onGo={(day) => dispatch({ type: 'goDay', day })} />
          )}
          {/* No bar below after setup: the content clears the home indicator itself. */}
          <div aria-hidden="true" style={{ height: 'env(safe-area-inset-bottom)' }} />
        </div>

        {showTotal && news && (
          <div role="status" className="-mb-[30px] shrink-0 rounded-t-[30px] bg-ink text-paper px-[22px] pt-3 pb-[42px] text-[14px] leading-[1.4]">
            <b>{pt('news.updated')}</b> {news}
          </div>
        )}
        {showTotal && <TotalBar over={over} />}
        {!showTotal && bar && (
          <div role="status" className="wp-a box-border shrink-0 rounded-t-[30px] bg-bar pt-4 pr-4 pl-5" style={{ paddingBottom: 'calc(22px + env(safe-area-inset-bottom))' }}>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[18px] leading-[1.2] font-extrabold tracking-[-0.4px]">
                  {toBuy.length ? pt(toBuy.length === 1 ? 'bar.title.one' : 'bar.title.other', { n: toBuy.length }) : pt('bar.title.none')}
                </div>
                <div className="mt-[3px] text-[14px] leading-[1.35] text-muted">
                  {toBuy.length ? cap(namesText(toBuy)) : pt(spare.length === 1 ? 'bar.spare.one' : 'bar.spare.other', { items: cap(namesText(spare)) })}
                </div>
              </div>
              <button
                ref={barBtn}
                type="button"
                onClick={() => setBuyOpen(true)}
                className="h-14 shrink-0 rounded-[28px] border-0 bg-go px-[22px] text-[16px] font-bold text-dark"
              >
                {pt('bar.see')}
              </button>
            </div>
          </div>
        )}
      </div>

      <UndoToast toast={toast} onUndo={() => dispatch({ type: 'undo' })} bottom={showTotal ? (news ? 166 : 106) : bar ? 112 : 24} />

      <AnimatePresence>
        {s.sheet?.type === 'swap' && (
          <SwapSheet
            key="swap"
            plan={s.plan}
            day={s.sheet.day}
            slot={s.sheet.slot}
            filter={s.filter}
            query={s.query}
            short={short}
            onFilter={(filter) => dispatch({ type: 'filter', filter })}
            onQuery={(query) => dispatch({ type: 'query', query })}
            onPick={(dishId) => dispatch({ type: 'pick', dishId })}
            onSkip={() => dispatch({ type: 'skip' })}
            onNever={() => dispatch({ type: 'never' })}
            mine={!!recipeDish(s.plan, s.sheet.day, s.sheet.slot, recipes)?.mine}
            buyFor={buyFor}
            onRecipe={() => dispatch({ type: 'openRecipe' })}
            onClose={close}
          />
        )}
        {s.sheet?.type === 'recipe' && recipeOpen && (
          <RecipeSheet
            key="recipe"
            dishes={[recipeOpen.dish]}
            people={household.members.length}
            onToast={recipeToast}
            onClose={() => dispatch({ type: 'closeRecipe' })}
          />
        )}
        {buyOpen && <BuySheet key="buy" items={toBuy} spare={spare} onSend={sendNew} onClose={() => setBuyOpen(false)} />}
        {s.sheet?.type === 'cook' && <CookSheet key="cook" plan={s.plan} day={s.sheet.day} recipes={recipes} addons={doc.week.addons} onClose={close} />}
      </AnimatePresence>
    </div>
  );
}

/** The dish a swap sheet is about, and whether the household's own recipe for it is on. */
function recipeDish(plan: PlanState, day: number, slot: SwapSlot, recipes: Readonly<Record<string, MyRecipe>>) {
  const dish = planSource.currentDish(plan, day, slot);
  return dish ? { dish, mine: recipes[dish.id]?.on === true } : null;
}

function dayFromUrl(): number | null {
  const raw = new URLSearchParams(window.location.search).get('day');
  const n = raw === null ? NaN : Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= 6 ? n : null;
}
