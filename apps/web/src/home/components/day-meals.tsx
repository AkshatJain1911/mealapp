import { m } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { ht } from '@/i18n/home';
import { WEEKDAYS_EN } from '@/i18n/plan';
import type { DayMeal } from '../model';
import type { PlateOf } from '../plate';
import { Go } from './go';
import { Icon } from './icons';
import { Mosaic } from './mosaic';
import { Plate } from './plate';

export interface StripDay {
  /** YYYY-MM-DD. */
  date: string;
  /** "Mon", or "Today". */
  label: string;
  gone: boolean;
  /** Nothing was planned (the week was joined later): it can't be opened. */
  empty: boolean;
}

/** The week in a row: tapping a day shows its meals below. */
export function DayStrip({ days, at, onPick }: { days: readonly StripDay[]; at: number; onPick: (day: number) => void }) {
  return (
    <div role="group" aria-label={ht('strip.label')} className="mt-4 grid grid-cols-7 gap-1 px-4 max-[374px]:mt-2">
      {days.map((x, d) => {
        const on = d === at;
        return (
          <button
            key={x.date} type="button" aria-pressed={on} aria-label={`${WEEKDAYS_EN[d]} ${Number(x.date.slice(8))}`} disabled={x.empty} onClick={() => onPick(d)}
            className={`relative flex h-[62px] flex-col items-center justify-center gap-[2px] border-0 bg-transparent max-[374px]:h-[56px] ${on ? 'text-cta-ink' : x.empty ? 'text-off' : x.gone ? 'text-muted' : 'text-ink'}`}
          >
            {on && <m.span layoutId="home-day" className="absolute inset-0 rounded-[22px] bg-cta" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <span className="relative text-[12px] font-medium max-[374px]:text-[11px]">{x.label}</span>
            <span className="relative text-[18px] leading-[1.15] font-semibold">{Number(x.date.slice(8))}</span>
          </button>
        );
      })}
    </div>
  );
}

export type RateChoice = 'love' | 'ok' | 'never';

export interface MealModel extends Pick<DayMeal, 'slot' | 'state'> {
  name: string;
  meta: string;
  photos: readonly string[];
  /** Shown when there is no photo (the leftovers night). */
  plate: PlateOf;
  /** The household's own recipe is on for this meal. */
  mine: boolean;
  onCook: (() => void) | null;
  onRecipe: (() => void) | null;
  /** "Not feeling this?" for a meal today; a link to Your week for the rest. */
  onMood: (() => void) | null;
  changeHref: string | null;
  onBack: (() => void) | null;
  rated: RateChoice | null;
  onRate: ((r: RateChoice) => void) | null;
}

const big = 'press-pop flex h-[50px] flex-1 items-center justify-center rounded-full border-0 px-1 text-[15px] font-semibold whitespace-nowrap no-underline max-[374px]:text-[14px]';
const quiet = 'bg-[#30302C] text-ink';
const round = `press-pop flex size-[50px] shrink-0 items-center justify-center rounded-full border-0 ${quiet}`;

function Rate({ meal }: { meal: MealModel }) {
  const options = [
    { r: 'love', short: ht('rate.love'), full: ht('rate.love') },
    { r: 'ok', short: ht('rate.ok_short'), full: ht('rate.ok') },
    { r: 'never', short: ht('rate.never_short'), full: ht('rate.never') },
  ] as const;
  return options.map((o, i) => (
    <button key={o.r} type="button" aria-label={o.full} onClick={() => meal.onRate?.(o.r)} className={`${big} ${i ? quiet : 'bg-cta text-cta-ink'}`}>{o.short}</button>
  ));
}

function Buttons({ meal: x }: { meal: MealModel }) {
  const recipe = ht(x.mine ? 'meal.my_recipe' : 'meal.recipe');
  if (x.state === 'rate') return x.rated ? null : <Rate meal={x} />;
  return (
    <>
      {x.onBack && <button type="button" onClick={x.onBack} className={`${big} ${quiet}`}>{ht('out.back')}</button>}
      {x.onCook && <button type="button" onClick={x.onCook} className={`${big} ${x.state === 'next' ? 'bg-cta text-cta-ink' : quiet}`}>{ht('meal.cook')}</button>}
      {x.onRecipe && (x.onCook
        ? <button type="button" onClick={x.onRecipe} aria-label={recipe} className={`${round} ${x.mine ? 'text-coriander' : ''}`}><Icon name="book" size={20} /></button>
        : <button type="button" onClick={x.onRecipe} className={`${big} ${quiet}`}>{ht(x.mine ? 'meal.my_recipe' : 'meal.see_recipe')}</button>)}
      {x.onMood && <button type="button" onClick={x.onMood} aria-label={ht('meal.mood')} className={round}><Icon name="swap" size={20} /></button>}
      {x.changeHref && <Go href={x.changeHref} aria-label={ht('meal.change', { meal: ht(`slot.${x.slot}`).toLowerCase() })} className={round}><Icon name="swap" size={20} /></Go>}
    </>
  );
}

/** One day's meals, side by side; it opens on the one that is next. */
export function MealRail({ meals, start }: { meals: readonly MealModel[]; /** The meal to open on. */ start: number }) {
  const rail = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    const el = rail.current;
    const card = el?.children[start] as HTMLElement | undefined;
    if (!el || !card) return;
    el.scrollTo({ left: card.offsetLeft - 20, behavior: first.current ? 'instant' : 'smooth' });
    first.current = false;
  }, [start]);

  return (
    <div ref={rail} className="wp-scroll relative mt-4 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 max-[374px]:mt-2">
      {meals.map((x) => {
        const label = ht(`slot.${x.slot}`);
        const over = x.state === 'past' || x.state === 'out' || x.state === 'skipped';
        const bright = x.state === 'next' || x.state === 'rate';
        const title = x.state === 'rate' ? (x.rated ? ht('rate.done') : ht('rate.ask', { dish: x.name.charAt(0).toLowerCase() + x.name.slice(1) })) : x.state === 'out' ? ht('out.title') : x.state === 'skipped' ? ht('tile.skipped') : x.name;
        const text = x.state === 'rate' ? ht(x.rated ? `rate.text.${x.rated}` : 'rate.text.ask') : x.meta;
        return (
          <article key={x.slot} aria-label={label} className="flex w-[300px] shrink-0 snap-start flex-col overflow-hidden rounded-[30px] bg-[#1E1E1B] max-[374px]:w-[262px]">
            <div className={over ? 'brightness-[0.55]' : ''}>
              {x.photos.length > 0
                ? <Mosaic photos={x.photos} zoom={1.2} className="h-[186px] max-[374px]:h-[104px]" />
                : <span className="flex h-[186px] items-center justify-center overflow-hidden bg-[#2A2A26] max-[374px]:h-[104px]"><Plate of={x.plate} size={150} /></span>}
            </div>
            <div className="flex flex-1 flex-col p-[18px] pt-[14px] max-[374px]:p-[14px] max-[374px]:pt-[11px]">
              <p className={`m-0 flex items-center gap-[5px] text-[13px] font-semibold ${bright ? 'text-coriander' : 'text-muted'}`}>
                {x.state === 'past' && <span className="text-coriander"><Icon name="tick" size={14} /></span>}
                {x.state === 'next' ? ht('meal.next', { meal: label }) : label}
              </p>
              <h2 aria-live={x.state === 'rate' ? 'polite' : undefined} className="mt-[3px] mb-0 line-clamp-3 text-[21px] leading-[1.19] font-semibold tracking-[-0.7px] max-[374px]:text-[19px]">{title}</h2>
              {text && <p className="mt-1 mb-0 text-[13px] leading-[1.4] text-muted">{text}</p>}
              <div className="mt-auto flex gap-2 pt-[14px] empty:hidden max-[374px]:pt-[11px]"><Buttons meal={x} /></div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

/** A day with nothing to cook. */
export function DayOff({ title, text, onBack, href }: { title: string; text: string; onBack: (() => void) | null; href: string | null }) {
  const cls = 'press-pop mt-4 flex h-[46px] items-center rounded-full border-0 bg-[#30302C] px-5 text-[14px] font-semibold text-ink no-underline';
  return (
    <div className="mx-5 mt-4 flex min-h-[200px] flex-col items-center justify-center rounded-[30px] bg-[#1E1E1B] px-6 py-6 text-center">
      <h2 className="m-0 text-[22px] leading-[1.2] font-semibold tracking-[-0.6px]">{title}</h2>
      <p className="mt-[6px] mb-0 max-w-[280px] text-[14px] leading-[1.4] text-muted">{text}</p>
      {onBack ? <button type="button" onClick={onBack} className={cls}>{ht('out.back')}</button> : href && <Go href={href} className={cls}>{ht('week.see')}</Go>}
    </div>
  );
}
