'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKey, type PointerEvent as ReactPointer } from 'react';
import { flushSync } from 'react-dom';
import { savedLanguage } from '@/first-run/storage';
import { GROCERIES_SETUP } from '@/nav/flow';
import { notePush } from '@/nav/nav';
import { appStore } from '@/store/app-store';
import { planOf, withPlan, type AppDoc } from '@/store/doc';
import { cap, dayMealText, dayText, inLanguage, mealTabs, mealText, plateDay, PLATE_ROWS, plateText, weekLine } from '../first-week';
import { wholeWeek } from '../from-today';
import { skipKey } from '../keys';
import { mealCard } from '../meal-cards';
import { planSource as src } from '../source';
import { swapDays } from '../swap-days';
import type { MealSlot, PlanState } from '../types';
import { weekdayAt } from '../week';
import { DishPage } from './dish-page';
import { FitLine, useSize } from './fit';
import { animate, calm, middleOf } from './plate-motion';
import { CutleryIcon, RoundPlate, WarnIcon, mealFood } from './round-plate';

const TOAST_MS = 5000;
/** A press that moves this far is a drag, not a tap. */
const DRAG_PX = 8;
/** How near a dragged plate must come to another day's to trade places with it. */
const REACH_PX = 64;
const GAP = 8;
/** A weekday breakfast this long is worth a word when a swap puts it there. */
const SLOW_BREAKFAST_MINS = 50;
const LIME = 'var(--color-coriander)';

interface Toast { text: string; sub: string }

/** The day above a plate and the two lines under it. */
const LABELS = 61;
const MIN_PLATE = 56;

/** Everything but the plates, by screen height: a tall screen, one with the browser's bars, a small one. */
function chromeFor(h: number) {
  if (h >= 800) return { top: 30, title: 36, tab: 44, tabsTop: 14, rowsTop: 13, status: 56, bottom: 24, button: 58 };
  if (h >= 700) return { top: 20, title: 33, tab: 44, tabsTop: 12, rowsTop: 11, status: 46, bottom: 18, button: 56 };
  return { top: 14, title: 29, tab: 40, tabsTop: 9, rowsTop: 8, status: 42, bottom: 14, button: 52 };
}

/**
 * The first look at a planned week, during setup: it is done, and one tap accepts it. Seven plates, Monday
 * to Sunday, one meal
 * at a time; right after planning it shows each meal once by itself. Drag a plate onto another day to
 * trade them; tap one to change its dish or eat out (dish-page.tsx). Every change is saved as it is made.
 *
 * Money is mentioned only when the week goes over the budget. After setup, "Your week" has the details.
 */
export function FirstWeekScreen({ plan, today, arrive }: { plan: PlanState; today: string; arrive: boolean }) {
  const lang = savedLanguage();
  const t = useMemo(() => inLanguage(lang), [lang]);
  const whole = useMemo(() => wholeWeek(plan), [plan]);
  const tabs = useMemo(() => mealTabs(whole), [whole]);
  const [tab, setTab] = useState<MealSlot>(tabs[0]!);
  const meal = tabs.includes(tab) ? tab : tabs[0]!;
  // Cleared when it has played: Next hides this page and shows it again on Back, which would restart it.
  const [motion, setMotion] = useState<'deal' | 'flip' | null>(arrive ? 'deal' : null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [root, size] = useSize();
  const [plates, area] = useSize();
  const tour = useRef({ on: arrive, timers: [] as number[] });
  const drag = useRef<{ end: () => void } | null>(null);
  const moved = useRef(false);
  /** The thalis the week came with, to get back to after trying one dish instead. */
  const [first, setFirst] = useState<Record<string, PlanState['week']['days'][number]['meals'][MealSlot]>>(
    () => Object.fromEntries(plan.week.days.flatMap((d, i) => Object.entries(d.meals).map(([m, x]) => [`${i}:${m}`, x]))),
  );

  // ─── Each meal shown once ───
  const stopTour = useCallback(() => {
    tour.current.on = false;
    tour.current.timers.forEach(clearTimeout);
    tour.current.timers = [];
  }, []);
  const show = useCallback((m: MealSlot) => {
    setTab(m);
    setMotion('flip');
    setToast(null);
  }, []);
  useEffect(() => {
    const at = tour.current;
    if (!at.on || calm()) return;
    at.timers = tabs.slice(1).map((m, i, all) => window.setTimeout(() => {
      show(m);
      if (i === all.length - 1) at.on = false;
    }, 3000 + i * 2700));
    return () => at.timers.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!motion) return;
    const timer = window.setTimeout(() => setMotion(null), motion === 'deal' ? 1900 : 1000);
    return () => clearTimeout(timer);
  }, [motion, meal]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => () => drag.current?.end(), []);

  // ─── The plates ───
  /** The days that can still be changed. The rest are behind us: faded, and they stay put. */
  const days = plan.week.days.flatMap((d, i) => (d.meals[meal] && d.date >= today ? [i] : []));
  const cards = useMemo(() => new Map(plan.week.days.map((d, i) => [i, mealCard(d.meals[meal] ? plan : whole, i, meal)])), [plan, whole, meal]);
  const line = useMemo(() => weekLine(t, plan), [t, plan]);
  const c = chromeFor(size?.h ?? 844);
  const w = size?.w ?? 390;
  const cell = Math.min(118, Math.floor((w - 32 - 2 * GAP) / 3));
  /** What the plates may use: the title, the tabs and the button are always on screen, however long a translation is. */
  const room = Math.floor(((area?.h ?? 0) - 2 * GAP) / 3) - LABELS;
  const plate = Math.max(MIN_PLATE, Math.min(cell - 6, area ? room : cell));
  const tight = area !== null && room < MIN_PLATE;

  const cellEl = (n: number) => root.current?.querySelector<HTMLElement>(`[data-cell="${n}"]`) ?? null;
  const foodEl = (n: number) => root.current?.querySelector<HTMLElement>(`[data-food="${n}"]`) ?? null;
  const dayEl = (n: number) => root.current?.querySelector<HTMLElement>(`[data-day="${n}"]`) ?? null;
  const gap = (a: number, b: number): [number, number] => {
    const [x, y] = middleOf(cellEl(a)!);
    const [p, q] = middleOf(cellEl(b)!);
    return [p - x, q - y];
  };

  /** Saves the swap. False: a veg day is in the way, and the toast says so. */
  const swap = (a: number, b: number): boolean => {
    const r = swapDays(appStore.getDoc(), a, b, meal);
    if (!r) return false;
    if (!r.ok) {
      setToast({ text: t('week.veg_day', { day: dayText(t, plan, r.vegDay) }), sub: '' });
      return false;
    }
    const next = planOf(r.doc)!;
    const mate = r.meals.find((m) => m !== meal);
    const slow = meal !== 'breakfast' ? undefined : [a, b].find((d) =>
      weekdayAt(next.week.week_of, d) < 5 && !next.skipped[skipKey(d, meal)] && (mealCard(next, d, meal)?.facts?.mins ?? 0) >= SLOW_BREAKFAST_MINS);
    const [p, q] = a < b ? [a, b] : [b, a];
    flushSync(() => {
      appStore.update(() => r.doc);
      setFirst((f) => ({ ...f, ...Object.fromEntries(r.meals.flatMap((m) => [[`${a}:${m}`, f[`${b}:${m}`]], [`${b}:${m}`, f[`${a}:${m}`]]])) }));
      setToast({
        text: t('week.swapped', { a: dayText(t, next, p), b: dayText(t, next, q) }),
        sub: mate ? t(mate === 'lunch' ? 'week.swapped.lunch' : 'week.swapped.dinner')
          : slow !== undefined ? t('week.slow', { day: dayText(t, next, slow), n: mealCard(next, slow, meal)!.facts!.mins }) : '',
      });
    });
    return true;
  };

  const slide = (n: number, x: number, y: number, scale: number) =>
    animate(foodEl(n), [{ transform: `translate(${x}px,${y}px) scale(${scale})` }, { transform: 'none' }], 300, 'cubic-bezier(.2,1.1,.35,1)');

  /** The plate follows the finger; the plate it is over glides to the free place. Straight to the DOM: no render per move. */
  const down = (e: ReactPointer, n: number) => {
    if (e.button || drag.current) return;
    moved.current = false;
    const x0 = e.clientX;
    const y0 = e.clientY;
    const id = e.pointerId;
    let spots: { d: number; at: [number, number] }[] = [];
    let on = false;
    let to = -1;
    let x = 0;
    let y = 0;
    const rest = (d: number) => {
      const f = foodEl(d);
      if (!f) return;
      f.style.transition = 'none';
      f.style.transform = '';
      f.style.zIndex = '';
      cellEl(d)!.style.zIndex = '';
      dayEl(d)!.style.color = '';
    };
    const over = (d: number, yes: boolean) => {
      const f = foodEl(d);
      const spot = spots.find((s) => s.d === d);
      if (!f || !spot) return;
      f.style.transition = calm() ? 'none' : 'transform 240ms cubic-bezier(.2,1.1,.35,1)';
      f.style.transform = yes ? `translate(${-spot.at[0]}px,${-spot.at[1]}px)` : 'none';
      dayEl(d)!.style.color = yes ? LIME : '';
    };
    const move = (v: PointerEvent) => {
      if (v.pointerId !== id) return;
      x = v.clientX - x0;
      y = v.clientY - y0;
      if (!on) {
        if (Math.hypot(x, y) < DRAG_PX) return;
        on = true;
        moved.current = true;
        setMotion(null);
        spots = days.filter((d) => d !== n).map((d) => ({ d, at: gap(n, d) }));
      }
      const f = foodEl(n)!;
      f.style.transition = 'none';
      f.style.zIndex = '5';
      f.style.transform = `translate(${x}px,${y}px) scale(1.12)`;
      cellEl(n)!.style.zIndex = '5';
      const [hit] = spots.map((s) => ({ d: s.d, far: Math.hypot(s.at[0] - x, s.at[1] - y) })).sort((p, q) => p.far - q.far);
      const next = hit && hit.far < REACH_PX ? hit.d : -1;
      if (next === to) return;
      if (to >= 0) over(to, false);
      if (next >= 0) {
        over(next, true);
        try { navigator.vibrate?.(8); } catch { /* not allowed here */ }
      }
      to = next;
    };
    const finish = (v: PointerEvent | null) => {
      if (v && v.pointerId !== id) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      drag.current = null;
      if (!on) return;
      window.setTimeout(() => { moved.current = false; }, 60); // the click that ends a drag isn't a tap
      const spot = spots.find((s) => s.d === to);
      const back = () => {
        rest(n);
        if (to >= 0) rest(to);
        slide(n, x, y, 1.12);
      };
      if (v?.type !== 'pointerup' || !spot) return back();
      const [a, b] = spot.at;
      const now = new DOMMatrixReadOnly(getComputedStyle(foodEl(to)!).transform);
      if (!swap(n, to)) return back();
      rest(n);
      rest(to);
      slide(to, x - a, y - b, 1.12);
      slide(n, now.e + a, now.f + b, 1);
    };
    drag.current = { end: () => finish(null) };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  };

  /** Without a pointer: the arrow keys move the plate a day at a time. */
  const key = (e: ReactKey, n: number) => {
    const step = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0;
    const to = step ? days[days.indexOf(n) + step] : undefined;
    if (to === undefined) return;
    e.preventDefault();
    const [a, b] = gap(n, to);
    if (!swap(n, to)) return;
    slide(to, -a, -b, 1);
    slide(n, a, b, 1);
    cellEl(to)?.focus({ preventScroll: true });
  };

  // ─── One plate up close ───
  /** Where the big plate was, for the small one to come back from. */
  const land = (n: number, from: { at: [number, number]; size: number } | null) => {
    const el = foodEl(n)?.firstElementChild as HTMLElement | null;
    const box = cellEl(n);
    if (!el || !box) return;
    box.focus({ preventScroll: true });
    if (!from) return;
    const [x, y] = middleOf(el);
    box.style.zIndex = '5';
    const done = () => { box.style.zIndex = ''; };
    const a = animate(el, [{ transform: `translate(${from.at[0] - x}px,${from.at[1] - y}px) scale(${from.size / plate})` }, { transform: 'none' }], 520);
    if (a) a.onfinish = done;
    else done();
  };
  const change = (fn: (d: AppDoc) => AppDoc, said: Toast | null, n: number, from: { at: [number, number]; size: number } | null) => {
    flushSync(() => {
      appStore.update(fn);
      setOpen(null);
      setToast(said);
    });
    land(n, from);
  };
  const eatOut = (n: number) => change((d) => {
    const p = planOf(d);
    if (!p) return d;
    const next = withPlan(d, src.skipMeal(p, n, meal).state);
    return { ...next, week: { ...next.week, out: { ...next.week.out, [skipKey(n, meal)]: true } } };
  }, { text: cap(t('week.out_done', { meal: dayMealText(t, plan, n, meal) })), sub: cards.get(n)?.leftovers ? '' : t('week.out_done.note') }, n, null);

  const where = (i: number) => {
    const r = PLATE_ROWS.findIndex((x) => x.includes(i));
    const across = (PLATE_ROWS[r]!.length - 1) / 2 - PLATE_ROWS[r]!.indexOf(i);
    const downBy = 1 - r;
    return { '--x': `${across * (cell + GAP)}px`, '--y': `${downBy * (plate + 60 + GAP)}px`, '--r': `${i % 2 ? 260 : -260}deg`, '--i': i } as React.CSSProperties;
  };

  return (
    <div ref={root} lang={lang} onPointerDownCapture={stopTour} onKeyDownCapture={stopTour} className="relative mx-auto h-full w-full max-w-[430px] overflow-hidden text-ink">
      <div
        inert={open !== null}
        className="absolute inset-0 box-border flex flex-col overflow-hidden bg-[radial-gradient(circle_at_50%_50%,#2b2a22_0%,#141410_46%,#0b0b0a_74%)] px-5"
        style={{ paddingTop: `calc(${c.top}px + env(safe-area-inset-top))`, paddingBottom: `calc(${c.bottom}px + env(safe-area-inset-bottom))` }}
      >
        <h1 className="mx-1 my-0 shrink-0 leading-[1.17] font-extrabold tracking-[-0.047em]" style={{ fontSize: c.title }}><FitLine size={c.title} min={24}>{t('week.title')}</FitLine></h1>
        <p role="status" className={`mx-1 mt-[3px] mb-0 flex shrink-0 items-center gap-[7px] text-[16px] leading-[22px] font-bold ${line.warn ? 'text-warn' : 'text-coriander'}`}>
          {line.warn && <WarnIcon />}
          <span className="min-w-0 flex-1"><FitLine size={16} min={13.5}>{line.text}</FitLine></span>
        </p>

        {tabs.length > 1 && (
          <div role="group" aria-label={t('week.tabs')} className="flex shrink-0 gap-1 rounded-[26px] bg-white/10 p-1" style={{ marginTop: c.tabsTop }}>
            {tabs.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={m === meal}
                onClick={() => { if (m !== meal) show(m); }}
                className={`min-w-0 flex-1 basis-0 rounded-[22px] border-0 px-1 text-[15px] leading-[1.15] font-bold ${lang === 'en' ? '' : 'text-[13.5px]'} ${m === meal ? 'bg-ink text-paper' : 'bg-transparent text-ink'}`}
                style={{ height: c.tab }}
              >
                {mealText(t, m)}
              </button>
            ))}
          </div>
        )}

        <div ref={plates} className={`-mx-1 flex min-h-0 flex-1 basis-0 flex-col ${tight ? 'wp-scroll overflow-x-hidden overflow-y-auto' : ''}`} style={{ marginTop: c.rowsTop, gap: GAP }}>
          {PLATE_ROWS.map((row) => (
            <div key={row.join()} className="flex shrink-0 justify-center" style={{ gap: GAP }}>
              {row.map((n) => {
                const card = cards.get(n);
                const live = days.includes(n);
                const out = plan.skipped[skipKey(n, meal)] === true;
                const { name, sub } = out ? { name: t('week.out'), sub: '' } : card ? plateText(lang, card) : { name: '', sub: '' };
                const passed = cap(t('week.gone', { meal: dayMealText(t, plan, n, meal) }));
                return (
                  <button
                    key={n}
                    type="button"
                    data-cell={n}
                    aria-label={live ? t('week.cell', { meal: dayMealText(t, plan, n, meal), dish: [name, sub].filter(Boolean).join(' ') }) : passed}
                    aria-haspopup={live ? 'dialog' : undefined}
                    aria-disabled={!live || undefined}
                    onPointerDown={(e) => { if (live) down(e, n); }}
                    onContextMenu={(e) => e.preventDefault()}
                    onKeyDown={(e) => { if (live) key(e, n); }}
                    onClick={() => {
                      if (moved.current) { moved.current = false; return; }
                      if (!live) return setToast({ text: passed, sub: '' });
                      setToast(null);
                      setOpen(n);
                    }}
                    className="relative flex flex-col items-center border-0 bg-transparent p-0 text-center text-ink select-none"
                    style={{ width: cell, touchAction: tight ? 'pan-y' : 'none', WebkitTouchCallout: 'none', WebkitTapHighlightColor: 'transparent' }}
                  >
                    <span data-day={n} className={`mb-1 block text-[13px] leading-[16px] font-bold whitespace-nowrap ${plan.week.days[n]!.date === today ? 'text-ink' : 'text-muted'} ${live ? '' : 'opacity-60'}`}>{plateDay(t, plan, n, today)}</span>
                    <span data-food={n} className={`relative flex w-full flex-col items-center ${live ? '' : 'opacity-45 saturate-75'}`}>
                      <span data-plate={n} className="relative block">
                        <span className={`block ${motion ? `fw-${motion}` : ''}`} style={where(n)}>
                          <RoundPlate food={out || !card ? [] : mealFood(card)} size={plate} />
                          {out && <span className="absolute inset-0 grid place-items-center text-[#8f8e86]"><CutleryIcon size={Math.round(plate / 3)} /></span>}
                        </span>
                      </span>
                      {/* Two lines in all: a long name takes both, and what it comes with is on its page. */}
                      <span className={`relative mt-[6px] block h-[35px] w-full overflow-hidden ${motion === 'deal' ? 'fw-name' : ''}`} style={{ '--i': n } as React.CSSProperties}>
                        <span
                          className="line-clamp-2 text-[14.5px] leading-[18px] font-bold tracking-[-0.4px]"
                          style={{ color: out ? 'var(--color-soft)' : (card?.dal ? card.picked.dal : card?.picked.dish) ? LIME : undefined }}
                        >
                          {name}
                        </span>
                        <span className="block truncate text-[12.5px] leading-[16px] font-medium text-soft" style={{ color: !out && card?.dal && card.picked.dish ? LIME : undefined }}>{sub}</span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div role="status" className="flex shrink-0 items-center justify-center" style={{ minHeight: c.status }}>
          <p className={`m-0 text-center text-[14px] leading-[20px] ${toast ? 'font-bold' : 'font-medium text-soft'}`}>
            {toast ? toast.text : t('week.hint')}
            {toast?.sub && <span className="block font-medium text-soft">{toast.sub}</span>}
          </p>
        </div>
        <Link
          href={GROCERIES_SETUP}
          onClick={() => notePush(GROCERIES_SETUP)}
          className="mt-1 flex shrink-0 items-center justify-center rounded-full bg-cta text-[18px] font-bold text-cta-ink no-underline"
          style={{ height: c.button }}
        >
          {t('week.go')}
        </Link>
      </div>

      {open !== null && cards.get(open) && (
        <DishPage
          key={`${open}:${meal}`}
          plan={plan}
          day={open}
          meal={meal}
          first={first[`${open}:${meal}`]}
          lang={lang}
          height={size?.h ?? 844}
          width={size?.w ?? 390}
          from={() => { const el = foodEl(open)?.firstElementChild as HTMLElement | null; return el ? { at: middleOf(el), size: plate } : null; }}
          onClose={(from) => { flushSync(() => setOpen(null)); land(open, from); }}
          onKeep={(next, from) => change((d) => withPlan(d, next), null, open, from)}
          onOut={() => eatOut(open)}
        />
      )}
    </div>
  );
}
