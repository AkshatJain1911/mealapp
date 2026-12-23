import { useState } from 'react';
import { pt } from '@/i18n/plan';
import type { Addon } from '@/store/doc';
import { addonLines } from '@/wants/view';
import { isUnplanned } from '../from-today';
import type { PlanState, SwapSlot } from '../types';
import { dayInfo, dayMeta, lunchModel, lunchText, mealRows, soakFor, type RowModel } from '../view';
import { ArrowIcon, SendIcon, ShuffleIcon } from './icons';
import { LunchCard } from './lunch-card';
import { MealRow } from './meal-row';

export interface DayViewHandlers {
  onSwap: (slot: SwapSlot, focusKey: string) => void;
  onRestore: (row: RowModel) => void;
  onShuffle: () => void;
  onCook: (focusKey: string) => void;
  onRemind: () => void;
  onNext: () => void;
}

/** One day: its theme and cooking time, the soak reminder, breakfast, the thali lunch, snack, dinner. */
export function DayView({ plan, day, anim, reminded, devTools, handlers, addons = [] }: {
  plan: PlanState;
  day: number;
  /** "Just me" portions: shown under their meal. */
  addons?: readonly Addon[];
  /** 'wp-a' / 'wp-b' alternate to replay the rise-in on each change; '' on first paint. */
  anim: string;
  reminded: boolean;
  devTools?: React.ReactNode;
  handlers: DayViewHandlers;
}) {
  /** Meals opened into cards, by "day:slot". All start closed. */
  const [open, setOpen] = useState<Readonly<Record<string, boolean>>>({});
  const info = dayInfo(plan, day);
  const soak = soakFor(plan, day);
  const withAddons = (r: RowModel): RowModel => {
    const meal = r.action.type === 'swap' ? r.action.slot : r.action.meal;
    const x = addonLines(addons, day, meal);
    return x.length ? { ...r, meta: [r.meta, ...x].filter(Boolean).join('. ') } : r;
  };
  const raw = mealRows(plan, day);
  const rows = { before: raw.before.map(withAddons), after: raw.after.map(withAddons) };
  const lunch0 = lunchModel(plan, day);
  const lunchExtra = lunch0 ? addonLines(addons, day, lunch0.dishes.main) : [];
  const lunch = lunch0 && lunchExtra.length ? { ...lunch0, sides: [lunch0.sides, ...lunchExtra].join('. ') } : lunch0;
  const next = day + 1 < plan.week.days.length ? day + 1 : null;
  const press = (row: RowModel, key: string) => (row.action.type === 'swap' ? handlers.onSwap(row.action.slot, key) : handlers.onRestore(row));

  const toggle = (key: string) => setOpen((o) => ({ ...o, [key]: !o[key] }));
  const lunchKey = `${day}:main`;
  const meal = (r: RowModel) => (
    <MealRow key={r.focusKey} row={r} open={open[r.focusKey] === true} onPress={press}
      onToggle={() => toggle(r.focusKey)} />
  );

  return (
    <div className={`wp-list flex flex-col gap-[10px] px-5 pt-1 pb-7 ${anim}`}>
      <div className="mb-1 flex items-center justify-between">
        <div>
          <h2 className="m-0 text-[22px] leading-[1.2] font-extrabold tracking-[-0.7px]">{info.full}</h2>
          <div className="mt-[2px] text-[14px] font-medium text-muted">{dayMeta(plan, day)}</div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={handlers.onShuffle} aria-label={pt('day.shuffle')} data-focus-key="shuffle" className="flex size-[46px] items-center justify-center rounded-full bg-card border-0">
            <ShuffleIcon />
          </button>
          <button type="button" onClick={() => handlers.onCook('cook')} aria-label={pt('day.cook')} data-focus-key="cook" className="flex size-[46px] items-center justify-center rounded-full bg-card border-0">
            <SendIcon />
          </button>
        </div>
      </div>

      {soak && (
        <div className="flex items-center gap-3 bg-card rounded-[24px] py-3 pr-3 pl-[18px]">
          <div className="grow">
            <div className="text-[15px] font-bold">{pt('soak.title', { what: soak.what })}</div>
            <div className="mt-[2px] text-[13px] text-muted">{pt('soak.body', { meals: soak.meals })}</div>
          </div>
          <button type="button" onClick={handlers.onRemind} aria-pressed={reminded} className="h-11 shrink-0 rounded-[22px] border-0 bg-cta px-4 text-[14px] font-bold text-paper">
            {pt(reminded ? 'soak.reminded' : 'soak.remind')}
          </button>
        </div>
      )}

      {isUnplanned(plan, day) && (
        <div className="bg-card rounded-[24px] px-5 py-4 text-[15px] leading-[1.4] text-soft">
          {pt('day.unplanned', { day: dayInfo(plan, plan.week.days.findIndex((_, i) => !isUnplanned(plan, i))).full })}
        </div>
      )}
      {rows.before.map(meal)}
      {lunch && <LunchCard key={day} day={day} model={lunch} open={open[lunchKey] === true} onToggle={() => toggle(lunchKey)} onSwap={handlers.onSwap} />}
      {rows.after.map(meal)}

      {next !== null && (
        <button type="button" onClick={handlers.onNext} className="flex min-h-[56px] w-full items-center gap-[10px] border-0 bg-transparent px-[6px] py-2 text-left text-ink">
          <span className="min-w-0 flex-1 basis-0">
            <span className="block text-[15px] font-bold">{pt('day.next', { day: dayInfo(plan, next).full })}</span>
            <span className="mt-[2px] block text-[13px] text-muted">{lunchText(plan, next)}</span>
          </span>
          <ArrowIcon size={20} color="var(--color-ink)" width={2.2} />
        </button>
      )}
      {devTools}
    </div>
  );
}
