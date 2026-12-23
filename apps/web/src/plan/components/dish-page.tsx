'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKey, type PointerEvent as ReactPointer } from 'react';
import { flushSync } from 'react-dom';
import type { Meal } from '@mealapp/core';
import { GROCERY_PHOTOS } from '@/groceries/grocery-photos';
import type { LanguageCode } from '@/i18n/first-run';
import { cap, dayMealText, inLanguage, madeText, mealTabs, mealText, nameIn, pageText, tagsFor } from '../first-week';
import { skipKey } from '../keys';
import { mealCard, originalChoice, otherChoices, ownChoices, slotsOf, type Choice } from '../meal-cards';
import { roundCalories } from '../nutrition';
import { planSource as src } from '../source';
import type { MealSlot, PlanState, SwapSlot } from '../types';
import { budgetLevel } from '../view';
import { useSize } from './fit';
import { animate, calm, middleOf } from './plate-motion';
import { CutleryIcon, RoundPlate, WarnIcon, dishFood, mealFood, type Food } from './round-plate';

/** Where the big plate is, for the small one to come back from. */
export interface From { at: [number, number]; size: number }

const BUDGET_RANK = { ok: 0, little: 1, over: 2 } as const;
/** How far a swipe on the plate goes before the next dish rolls in. */
const SWIPE_PX = 44;
const FOCUSABLE = 'button:not([disabled])';
const EATING: readonly MealSlot[] = ['breakfast', 'lunch', 'dinner'];

type List = SwapSlot | 'more';
/** What has been tried so far: a thali's dal and sabzi apart, or one whole dish in its place. */
interface Tried { parts: Partial<Record<SwapSlot, string>>; whole: Choice | null; state: PlanState | null }

/**
 * One meal on a page of its own: the plate, what is in it, and a row of small plates to change it with. A small
 * plate (or a swipe) rolls that dish in; nothing is saved until the green button. The dishes offered are
 * the ones that fit the day; the other meals' dishes are one tap further.
 */
export function DishPage({ plan, day, meal, first, lang, height, width, from, onClose, onKeep, onOut }: {
  plan: PlanState;
  day: number;
  meal: MealSlot;
  /** This meal as the week came. */
  first: Meal | undefined;
  lang: LanguageCode;
  height: number;
  width: number;
  /** The small plate it opens from. */
  from: () => From | null;
  onClose: (from: From | null) => void;
  onKeep: (next: PlanState, from: From | null) => void;
  onOut: () => void;
}) {
  const t = useMemo(() => inLanguage(lang), [lang]);
  const slots = slotsOf(plan, day, meal);
  const [list, setList] = useState<List>(slots[0]!);
  const [tried, setTried] = useState<Tried>({ parts: {}, whole: null, state: null });
  const [was, setWas] = useState<Food[]>([]);
  const page = useRef<HTMLDivElement>(null);
  const hero = useRef<HTMLSpanElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const swiping = useRef<{ end: () => void } | null>(null);

  const compact = height < 760;
  /** The plate takes what the words leave. It never grows back while the page is open, so it holds still from dish to dish. */
  const [middle, space] = useSize();
  const [info, words] = useSize();
  const [most, setMost] = useState(0);
  if (words && words.h > most) setMost(words.h);
  const big = Math.max(96, Math.min(280, space && most ? space.h - most : height - (compact ? 442 : 540)));
  /** Little room across: a narrow phone, or a language with longer words than English. */
  const narrow = width < 360 || lang !== 'en';
  const small = compact ? 60 : 70;

  const out = plan.skipped[skipKey(day, meal)] === true;
  const state = tried.state ?? plan;
  const card = mealCard(state, day, meal)!;
  const { name, sub } = pageText(lang, card);

  // ─── The dishes to choose from ───
  /** The week a part is chosen in: with the other part of the thali as it has been tried. */
  const other = slots.find((s) => s !== list);
  const otherId = other && list !== 'more' ? tried.parts[other] : undefined;
  const own = useMemo(() => {
    if (list === 'more') return [];
    let base = plan;
    try {
      if (other && otherId) base = src.applySwap(plan, day, other, otherId).state;
    } catch { /* no longer fits: from the plan as it is */ }
    return ownChoices(base, day, meal, list);
  }, [plan, day, meal, list, other, otherId]);
  const others = useMemo(() => (list === 'more' ? otherChoices(plan, day, meal) : []), [plan, day, meal, list]);
  const original = useMemo(() => originalChoice(plan, day, meal, first), [plan, day, meal, first]);
  const choices: Choice[] = list === 'more' ? others
    : [...(tried.whole && tried.whole.key !== original?.key ? [tried.whole] : []), ...own.slice(0, 1), ...(original ? [original] : []), ...own.slice(1)];
  const isOn = (c: Choice) => (tried.whole ? tried.whole.key === c.key
    : list !== 'more' && !c.key.includes(':') && (tried.parts[list] ? tried.parts[list] === c.dish.id : c.now));
  const at = choices.findIndex(isOn);
  const tags = tagsFor(choices, useMemo(() => mealCard(plan, day, meal)?.facts ?? null, [plan, day, meal]));

  /** Bring the chosen small plate to the middle of the row. */
  const reveal = () => {
    const r = rail.current;
    const b = r?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (r && b) r.scrollTo({ left: b.offsetLeft - r.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: calm() ? 'auto' : 'smooth' });
  };

  /** The new dish rolls in from `way`, and the old one out the other side, from where a swipe left it. */
  const pick = (c: Choice, way: number, dragged = 0) => {
    if (isOn(c)) return;
    const before = mealFood(card);
    const whole = c.key.includes(':');
    flushSync(() => {
      setWas(before);
      setTried(whole ? { parts: {}, whole: c, state: c.state }
        : { whole: null, state: c.state, parts: { ...(tried.whole ? {} : tried.parts), [list]: c.now ? undefined : c.dish.id } });
    });
    const turn = (x: number, r: number) => `translateX(${x}px) rotate(${r}deg)`;
    const far = big + 40;
    animate(hero.current, [{ transform: turn(way * far, way * 200) }, { transform: 'none' }], 480);
    animate(ghost.current, [{ transform: turn(dragged, dragged * 0.6), opacity: 1 }, { transform: turn(-way * far, -way * 200), opacity: 1 }], 380, 'cubic-bezier(.4,.1,.6,1)');
    reveal();
  };

  const grab = (e: ReactPointer) => {
    if (e.button || swiping.current) return;
    const x0 = e.clientX;
    const id = e.pointerId;
    let x = 0;
    const turned = () => `translateX(${x}px) rotate(${x * 0.6}deg)`;
    const move = (v: PointerEvent) => {
      if (v.pointerId !== id) return;
      x = v.clientX - x0;
      if (hero.current) hero.current.style.transform = turned();
    };
    const finish = (v: PointerEvent | null) => {
      if (v && v.pointerId !== id) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      swiping.current = null;
      if (hero.current) hero.current.style.transform = '';
      const next = v?.type === 'pointerup' && Math.abs(x) > SWIPE_PX ? choices[at + (x < 0 ? 1 : -1)] : undefined;
      if (next) pick(next, x < 0 ? 1 : -1, x);
      else if (x) animate(hero.current, [{ transform: turned() }, { transform: 'none' }], 300);
    };
    swiping.current = { end: () => finish(null) };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  };

  // ─── Opening and closing ───
  const spot = (): From | null => (hero.current ? { at: middleOf(hero.current), size: big } : null);
  const close = useRef<() => void>(() => {});
  /** The phone's back button closes this page, not the week: it has a history entry of its own while it is open. */
  const pushed = useRef(false);
  const leave = (then: () => void) => {
    if (pushed.current) {
      pushed.current = false;
      window.history.back();
    }
    then();
  };
  useLayoutEffect(() => {
    const small = from();
    const h = hero.current;
    if (small && h) {
      const [x, y] = middleOf(h);
      animate(h, [{ transform: `translate(${small.at[0] - x}px,${small.at[1] - y}px) scale(${small.size / big})` }, { transform: 'none' }], 420);
    }
    page.current?.focus({ preventScroll: true });
    return () => swiping.current?.end();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    close.current = () => onClose(spot());
  });
  useEffect(() => {
    // One entry, whether or not React runs this twice in development.
    if (!(window.history.state as { dishPage?: true } | null)?.dishPage) window.history.pushState({ ...(window.history.state as object | null), dishPage: true }, '');
    pushed.current = true;
    const onPop = () => {
      if (!pushed.current) return;
      pushed.current = false;
      close.current();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const show = (l: List) => {
    flushSync(() => setList(l));
    if (rail.current) rail.current.scrollLeft = 0;
    reveal();
  };
  const onKeyDown = (e: ReactKey) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      leave(() => onClose(spot()));
      return;
    }
    if (e.key !== 'Tab' || !page.current) return;
    const items = [...page.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const edge = e.shiftKey ? items[0] : items[items.length - 1];
    if (document.activeElement !== edge && !(e.shiftKey && document.activeElement === page.current)) return;
    e.preventDefault();
    (e.shiftKey ? items[items.length - 1] : items[0])?.focus();
  };

  // ─── The page ───
  const changed = tried.whole !== null || Object.values(tried.parts).some(Boolean);
  const home = useMemo(() => (out ? src.restoreMeal(state, day, meal).state : state), [out, state, day, meal]);
  const level = useMemo(() => budgetLevel(home), [home]);
  /** Only a dish that makes the budget worse says so: a week that is over already says it once, on the week. */
  const worse = useMemo(() => BUDGET_RANK[level] > BUDGET_RANK[budgetLevel(plan)], [level, plan]);
  const elsewhere = EATING.filter((m) => m !== meal && plan.household.slots.includes(m)).map((m) => mealText(t, m));
  const moreName = elsewhere.length > 1 ? t('week.list', { a: elsewhere[0]!, b: elsewhere[1]!.toLowerCase() }) : elsewhere[0] ?? '';
  const lists: { id: List; name: string }[] = [
    ...(slots.length > 1 ? [{ id: 'dal' as const, name: t('dish.dal') }, { id: 'sabzi' as const, name: t('dish.sabzi') }] : [{ id: slots[0]!, name: mealText(t, meal) }]),
    ...(moreName && mealTabs(plan)[0] !== 'snack' ? [{ id: 'more' as const, name: moreName }] : []),
  ];
  const f = card.facts;
  const facts = f ? [
    { v: t('dish.about', { n: roundCalories(f.kcal) }), k: t('dish.calories') },
    { v: t('dish.grams', { n: Math.round(f.protein_g) }), k: t('dish.protein') },
    { v: t('dish.mins', { n: f.mins }), k: t('dish.cook') },
  ] : [];
  const long = name.length > 24 ? 0.68 : name.length > 17 ? 0.82 : 1;
  const title = dayMealText(t, plan, day, meal);

  return (
    <div
      ref={page}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="fw-up absolute inset-0 z-10 box-border flex flex-col overflow-hidden bg-[radial-gradient(circle_at_50%_200px,#33322a_0,#171713_260px,#0b0b0a_420px)] px-5 outline-none"
      style={{ paddingTop: `calc(${compact ? 10 : 18}px + env(safe-area-inset-top))`, paddingBottom: `calc(${compact ? 14 : 24}px + env(safe-area-inset-bottom))` }}
    >
      <div className="flex shrink-0 items-center justify-between pl-1">
        <h2 className="m-0 text-[17px] leading-[24px] font-bold tracking-[-0.3px] text-soft">{title}</h2>
        <button type="button" onClick={() => leave(() => onClose(spot()))} aria-label={t('dish.close')} className="grid size-11 shrink-0 place-items-center rounded-full border-0 bg-white/12 p-0">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-ink)" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>

      <div ref={middle} className="wp-scroll -mx-5 flex min-h-0 flex-1 basis-0 flex-col overflow-x-hidden overflow-y-auto">
        <div onPointerDown={grab} className="relative flex shrink-0 touch-pan-y justify-center select-none" >
          <span ref={ghost} className="pointer-events-none absolute top-0 left-1/2 opacity-0" style={{ marginLeft: -big / 2 }}><RoundPlate food={was} size={big} /></span>
          <span ref={hero} className="relative block"><RoundPlate food={mealFood(card)} size={big} lift="0 30px 50px rgb(0 0 0 / 0.55)" /></span>
        </div>
        <div ref={info} className="shrink-0">
          <div aria-live="polite" className="relative mx-6 shrink-0" style={{ paddingTop: compact ? 12 : 22 }}>
            <p className="m-0 font-extrabold tracking-[-0.047em]" style={{ fontSize: Math.round((compact ? 31 : 36) * long), lineHeight: lang === 'en' ? 1.17 : 1.35 }}>{name}</p>
            <div className="flex min-h-[42px] items-center gap-3" style={{ marginTop: compact ? 5 : 8 }}>
              {card.made.length > 0 && (
                <span aria-hidden="true" className="flex shrink-0 pl-2">
                  {card.made.map((id) => (
                    // eslint-disable-next-line @next/next/no-img-element -- already small
                    <img key={id} src={GROCERY_PHOTOS[id]!.src} alt="" width={42} height={42} draggable={false} className="-ml-2 box-border block size-[42px] rounded-full border-2 border-[#12120f] object-cover" />
                  ))}
                </span>
              )}
              <span className="min-w-0 text-[14px] leading-[19px] font-medium text-soft">
                {sub && <span className="block font-bold text-ink">{sub}</span>}
                {card.made.length > 0 && <span className="block">{madeText(lang, card.made)}</span>}
              </span>
            </div>
          </div>
          <div className={`relative mx-6 flex min-h-[44px] shrink-0 ${narrow ? 'gap-5' : 'gap-[30px]'}`} style={{ marginTop: compact ? 10 : 18 }}>
            {facts.map((x) => (
              <span key={x.k}>
                <span className={`block leading-[26px] font-extrabold whitespace-nowrap ${narrow ? 'text-[18px] tracking-[-0.4px]' : 'text-[22px] tracking-[-0.8px]'}`}>{x.v}</span>
                <span className="block text-[13px] leading-[18px] font-medium text-soft">{x.k}</span>
              </span>
            ))}
          </div>
          <div className="relative mx-6 mt-2 flex min-h-[20px] items-center">
            {worse && (
              <p role="status" className="m-0 flex items-center gap-[7px] text-[14px] leading-[19px] font-bold text-warn"><WarnIcon />{t(level === 'little' ? 'dish.over_little' : 'dish.over')}</p>
            )}
          </div>
        </div>
      </div>

      <div role="group" aria-label={t('dish.lists')} className="wp-scroll -mx-5 flex shrink-0 gap-5 overflow-x-auto px-6">
        {lists.map((l) => (
          <button
            key={l.id}
            type="button"
            aria-pressed={list === l.id}
            onClick={() => show(l.id)}
            className={`h-11 shrink-0 border-0 bg-transparent p-0 font-bold tracking-[-0.3px] whitespace-nowrap ${l.id === 'more' ? 'text-[14px]' : 'text-[17px]'} ${list === l.id ? 'text-ink' : 'text-[#a3a299]'}`}
          >
            {l.name}
          </button>
        ))}
      </div>
      <div ref={rail} role="group" aria-label={t('dish.choices')} className="wp-scroll -mx-5 flex shrink-0 overflow-x-auto overscroll-x-contain px-4 pt-1">
        {choices.map((o, i) => {
          const on = isOn(o);
          const tag = o.now && !out ? t('dish.now') : tags.has(o.key) ? t(`dish.${tags.get(o.key)!}`) : '';
          return (
            <button
              key={o.key}
              type="button"
              aria-pressed={on}
              onClick={() => pick(o, i > at ? 1 : -1)}
              className={`flex w-[88px] shrink-0 flex-col items-center border-0 bg-transparent p-0 text-center ${on ? 'text-ink' : 'text-[#d8d7d0]'}`}
            >
              <span className="block rounded-full p-[3px]" style={{ boxShadow: on ? '0 0 0 2.5px var(--color-ink)' : undefined }}>
                <RoundPlate food={dishFood(o.dish, slots.length > 1 && !o.key.includes(':') ? null : o.base)} size={small} lift="0 4px 10px rgb(0 0 0 / 0.4)" />
              </span>
              <span className="mt-[7px] block h-[34px] w-full px-[3px]">
                <span className="line-clamp-2 text-[13px] leading-[17px] font-bold tracking-[-0.3px]">{nameIn(lang, o.dish)}</span>
              </span>
              <span className={`block h-[17px] w-full truncate leading-[17px] font-medium text-soft ${lang === 'en' ? 'text-[13px]' : 'text-[11.5px]'}`}>{tag}</span>
            </button>
          );
        })}
      </div>

      <div className="flex shrink-0 gap-2" style={{ marginTop: compact ? 6 : 12 }}>
        <button
          type="button"
          aria-pressed={out}
          onClick={() => leave(() => (out ? onKeep(src.restoreMeal(plan, day, meal).state, spot()) : onOut()))}
          className={`flex max-w-[50%] shrink-0 items-center justify-center gap-2 rounded-full border-0 px-[18px] leading-[1.15] font-bold ${lang === 'en' ? 'text-[15.5px]' : 'text-[14px]'} ${out ? 'bg-ink text-paper' : 'bg-white/12 text-ink'}`}
          style={{ height: compact ? 52 : 58 }}
        >
          <CutleryIcon size={18} />
          {t('week.out')}
        </button>
        <button
          type="button"
          onClick={() => leave(() => (changed || out ? onKeep(home, spot()) : onClose(spot())))}
          className={`min-w-0 flex-1 basis-0 rounded-full border-0 bg-cta px-2 leading-[1.15] font-bold text-cta-ink ${lang === 'en' ? 'text-[17px]' : 'text-[15px]'}`}
          style={{ height: compact ? 52 : 58 }}
        >
          {cap(t(changed ? 'dish.have' : out ? 'dish.home' : 'dish.keep'))}
        </button>
      </div>
    </div>
  );
}
