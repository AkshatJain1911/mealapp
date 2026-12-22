'use client';

import { AnimatePresence, LazyMotion, MotionConfig, domMax } from 'framer-motion';
import type { Household } from '@mealapp/core';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useReducer, useRef, useState } from 'react';
import { clearDraft } from '@/app/onboarding/draft-store';
import { pt } from '@/i18n/plan';
import { clearProfile, loadProfile } from '@/first-run/storage';
import { clearGroceries } from '@/groceries/storage';
import { useVisualViewportVars } from '@/first-run/use-visual-viewport';
import { TOAST_MS, initialUi, reducer } from '../reducer';
import { clearPlan, loadPlan, newPlan, savePlan } from '../storage';
import type { PlanState } from '../types';
import { useHousehold } from '../use-household';
import { subtitle, totals } from '../view';
import { dayIndex, istToday } from '../week';
import { CookSheet } from './cook-sheet';
import { DayStrip } from './day-strip';
import { DayView } from './day-view';
import { PencilIcon } from './icons';
import { LOADER_MS, PlanningLoader } from './planning-loader';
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
  return (
    <div className="fixed inset-x-0 top-0 bg-[#EFEDE7]" style={{ height: 'var(--vvh, 100dvh)', transform: 'translate3d(0, var(--vv-top, 0px), 0)' }}>
      {/* New answers (edited from the pencil) are a new household: start again from storage. */}
      {household && <PlanFor key={JSON.stringify(household)} household={household} />}
    </div>
  );
}

/** The saved plan, or a new one behind the loader, which gets a first paint before planning blocks the page. */
function PlanFor({ household }: { household: Household }) {
  const [plan, setPlan] = useState(() => loadPlan(household));
  useEffect(() => {
    if (plan) return;
    const start = Date.now();
    let timer = window.setTimeout(() => {
      const made = newPlan(household);
      timer = window.setTimeout(() => setPlan(made), Math.max(0, LOADER_MS - (Date.now() - start)));
    }, 100);
    return () => clearTimeout(timer);
  }, [plan, household]);
  if (plan) return <Plan initial={plan} />;
  return <PlanningLoader />;
}

function Plan({ initial }: { initial: PlanState }) {
  const router = useRouter();
  const household = initial.household;
  const [s, dispatch] = useReducer(reducer, null, () => initialUi(initial, dayIndex(initial.week.week_of, istToday())));
  const [name] = useState(() => loadProfile().name.trim());
  const [short, setShort] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const hadSheet = useRef(false);

  useEffect(() => {
    savePlan(s.plan);
  }, [s.plan]);

  useEffect(() => {
    if (!s.toast) return;
    const id = s.toast.id;
    const timer = window.setTimeout(() => dispatch({ type: 'dismissToast', id }), TOAST_MS);
    return () => clearTimeout(timer);
  }, [s.toast]);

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

  const sheetOpen = s.sheet !== null;
  const { total, under, over } = totals(s.plan, household);
  const anim = s.tick === 0 ? '' : s.tick % 2 ? 'wp-a' : 'wp-b';
  const isDay = s.view === 'day';
  const close = () => dispatch({ type: 'closeSheet' });

  const devTools = process.env.NODE_ENV === 'development' && (
    <button
      type="button"
      onClick={() => { clearProfile(); clearDraft(); clearPlan(); clearGroceries(); router.replace('/'); }}
      className="mx-auto mt-4 h-11 rounded-full border-0 bg-white px-5 text-[14px] font-semibold text-[#14140F]"
    >
      {pt('dev.restart')}
    </button>
  );

  // The design has no CSS reset: text without its own line-height is "normal", not preflight's 1.5.
  return (
    <div ref={shell} className="relative mx-auto flex h-full w-full max-w-[430px] flex-col overflow-hidden bg-[#EFEDE7] leading-[normal] text-[#14140F]">
      <div inert={sheetOpen} className="flex min-h-0 flex-1 flex-col">
        <div className="shrink-0 px-5 pt-5">
          <div className="flex items-center justify-between gap-3">
            <h1 className="m-0 min-w-0 text-[28px] leading-[1.2] font-extrabold tracking-[-1.1px]">
              {name ? pt('title.named', { name }) : pt('title.anon')}
            </h1>
            <div role="group" aria-label={pt('view.label')} className="flex shrink-0 rounded-[24px] bg-[#DEDCD4] p-1">
              {(['day', 'week'] as const).map((v) => {
                const on = s.view === v;
                return (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={on}
                    onClick={() => dispatch({ type: v === 'day' ? 'showDay' : 'showWeek' })}
                    className="relative h-10 rounded-[20px] border-0 px-4 text-[14px] font-bold text-[#14140F] before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']"
                    style={{ background: on ? '#FFFFFF' : 'transparent' }}
                  >
                    {pt(v === 'day' ? 'view.day' : 'view.week')}
                  </button>
                );
              })}
            </div>
          </div>
          <Link href="/onboarding" className="inline-flex h-11 items-center gap-[7px] text-[14px] font-medium text-[#5A5A50] no-underline">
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
        </div>

        <TotalBar total={total} under={under} over={over} />
      </div>

      <UndoToast toast={s.toast} onUndo={() => dispatch({ type: 'undo' })} />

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
            onClose={close}
          />
        )}
        {s.sheet?.type === 'cook' && <CookSheet key="cook" plan={s.plan} day={s.sheet.day} onClose={close} />}
      </AnimatePresence>
    </div>
  );
}
