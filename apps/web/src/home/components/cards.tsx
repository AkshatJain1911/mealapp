'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ht } from '@/i18n/home';
import { notePush } from '@/nav/nav';
import { GROCERY_PHOTOS } from '@/groceries/grocery-photos';
import { glowOf, type PlateOf } from '../plate';
import { Plate } from './plate';

/** A task button: a link (opened on top of home, with a back arrow to it) or an action. */
export interface TaskButton {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface TaskModel {
  title: string;
  sub: string;
  yes: TaskButton;
  no: TaskButton;
  /** Above the meal card (something that needs an answer) or below it. */
  first: boolean;
}

const pillBtn = 'flex h-[46px] items-center rounded-[23px] border-0 text-[15px] font-bold no-underline';

function TaskBtn({ b, yes }: { b: TaskButton; yes: boolean }) {
  const cls = `${pillBtn} ${yes ? 'bg-ink px-5 text-paper' : 'bg-card px-[18px] text-ink'}`;
  const href = b.href;
  if (href) return <Link href={href} className={cls} onClick={() => { notePush(href); b.onClick?.(); }}>{b.label}</Link>;
  return <button type="button" onClick={b.onClick} className={cls}>{b.label}</button>;
}

/** The one thing to do. White, not green: green is kept for the meal's own button. */
export function TaskCard({ task }: { task: TaskModel }) {
  return (
    <div className="glass rounded-[28px] py-4 pr-4 pl-5">
      <div className="text-[17px] leading-[1.25] font-bold tracking-[-0.3px]">{task.title}</div>
      <div className="mt-[3px] text-[14px] leading-[1.4] text-muted">{task.sub}</div>
      <div className="mt-[13px] flex flex-wrap gap-2">
        <TaskBtn b={task.yes} yes />
        <TaskBtn b={task.no} yes={false} />
      </div>
    </div>
  );
}

export const SendIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const RecipeIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 4h11l3 3v13H5zM9 10h6M9 14h6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Three wisps over a hot plate (still under reduced motion). */
const Steam = () => (
  <span aria-hidden="true" className="steam pointer-events-none absolute inset-x-0 top-[6%] mx-auto block h-[46%] w-[56%]">
    <i /><i /><i />
  </span>
);

/** The next meal: a big plate lit by its own food, its name and what it comes with, then Start cooking or something else. */
export function MealCard({ when, name, meta, plate, mine, onRecipe, onCook, onMood }: {
  when: string;
  name: string;
  meta: string;
  plate: PlateOf;
  /** The household's own recipe is on for this meal. */
  mine: boolean;
  onRecipe: (() => void) | null;
  onCook: () => void;
  onMood: (() => void) | null;
}) {
  const small = 'glass flex h-[50px] flex-1 basis-0 items-center justify-center gap-[7px] rounded-[25px] border-0 px-2 text-[15px] font-bold text-ink';
  return (
    <section className="relative px-1 pt-3 pb-3 text-center">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-4 -top-10 h-[430px] opacity-45"
        style={{ background: `radial-gradient(closest-side, ${glowOf(plate)}, transparent)` }}
      />
      <div key={name} className="plate-in relative mx-auto flex size-[264px] items-center justify-center max-[374px]:size-[204px]">
        <span className="block shrink-0 rounded-full shadow-[0_26px_50px_rgb(0_0_0/0.55)] max-[374px]:scale-[0.77]"><Plate of={plate} size={264} ring /></span>
        <Steam />
      </div>
      <div className="relative mt-5 text-[14px] font-semibold text-muted">{when}</div>
      <h2 className="relative mt-1 mb-0 text-[32px] leading-[1.08] font-bold tracking-[-1.2px] text-balance max-[374px]:text-[27px]">{name}</h2>
      <div className="relative mt-2 text-[15px] leading-[1.35] text-muted">{meta}</div>
      <button type="button" onClick={onCook} className="relative mt-5 h-[60px] w-full rounded-[30px] border-0 bg-cta px-2 text-[17px] font-bold text-cta-ink">
        {ht('meal.cook')}
      </button>
      {(onRecipe || onMood) && (
        <div className="relative mt-2 flex gap-2">
          {onRecipe && (
            <button type="button" onClick={onRecipe} className={small}>
              <RecipeIcon />
              {ht(mine ? 'meal.my_recipe' : 'meal.recipe')}
            </button>
          )}
          {onMood && <button type="button" onClick={onMood} className={small}>{ht('meal.mood')}</button>}
        </div>
      )}
    </section>
  );
}

/** A meal eaten out: what happens to its food, and a way back. */
export function OutCard({ text, onBack }: { text: string; onBack: (() => void) | null }) {
  return (
    <div className="glass rounded-[34px] px-[22px] pt-[26px] pb-5">
      <h2 className="m-0 text-[30px] leading-[1.08] font-extrabold tracking-[-1.2px]">{ht('out.title')}</h2>
      <p className="mt-2 mb-0 text-[15px] leading-[1.45] text-muted">{text}</p>
      {onBack && (
        <button type="button" onClick={onBack} className="mt-[18px] h-[52px] rounded-[26px] border-0 bg-ink px-6 text-[15px] font-bold text-paper">
          {ht('out.back')}
        </button>
      )}
    </div>
  );
}

export type RateChoice = 'love' | 'ok' | 'never';

/** After dinner: how was it? One tap, saved for the planner. */
export function RateCard({ dish, plate, rated, onRate }: { dish: string; plate: PlateOf; rated: RateChoice | null; onRate: (r: RateChoice) => void }) {
  const options: { r: RateChoice; label: string; main: boolean }[] = [
    { r: 'love', label: ht('rate.love'), main: true },
    { r: 'ok', label: ht('rate.ok'), main: false },
    { r: 'never', label: ht('rate.never'), main: false },
  ];
  return (
    <div className="glass rounded-[34px] pt-[26px] pr-5 pb-5 pl-[22px]">
      <div className="flex items-center justify-between gap-[14px]">
        <h2 aria-live="polite" className="m-0 text-[30px] leading-[1.08] font-extrabold tracking-[-1.2px]">
          {rated ? ht('rate.done') : ht('rate.ask', { dish })}
        </h2>
        <Plate of={plate} size={92} />
      </div>
      <p className="mt-[10px] mb-0 text-[15px] leading-[1.45] text-muted">
        {ht(rated === 'love' ? 'rate.text.love' : rated === 'ok' ? 'rate.text.ok' : rated === 'never' ? 'rate.text.never' : 'rate.text.ask')}
      </p>
      {!rated && (
        <div className="mt-[18px] grid grid-cols-3 gap-[7px]">
          {options.map((o) => (
            <button
              key={o.r}
              type="button"
              onClick={() => onRate(o.r)}
              className={`h-14 rounded-[28px] border-0 px-1 text-[15px] font-bold ${o.main ? 'bg-cta text-cta-ink' : 'bg-card text-ink'}`}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export interface WeekRow {
  day: string;
  food: string;
  plate: PlateOf;
}

/** Sunday (next week is ready) and no plan (plan the rest of this week). */
export function WeekCard({ title, text, rows, go, alt, children }: {
  title: string;
  text: string;
  rows: WeekRow[];
  go: TaskButton;
  alt?: TaskButton;
  children?: ReactNode;
}) {
  const goCls = 'mt-4 flex h-[58px] w-full items-center justify-center rounded-[29px] border-0 bg-cta text-[16px] font-bold text-cta-ink no-underline';
  return (
    <div className="glass rounded-[34px] pt-[26px] pr-5 pb-5 pl-[22px]">
      <h2 className="m-0 text-[31px] leading-[1.08] font-extrabold tracking-[-1.2px]">{title}</h2>
      <p className="mt-2 mb-0 text-[15px] leading-[1.45] text-muted">{text}</p>
      {children}
      <div className="mt-[18px] flex flex-col gap-[5px]">
        {rows.map((d) => (
          <div key={d.day} className="flex min-h-[52px] items-center gap-3 rounded-[26px] bg-card py-[5px] pr-[14px] pl-[6px]">
            <Plate of={d.plate} size={42} />
            <span className="w-9 shrink-0 text-[14px] font-bold">{d.day}</span>
            <span className="text-[14px] text-soft">{d.food}</span>
          </div>
        ))}
      </div>
      {go.href ? (
        <Link href={go.href} className={goCls} onClick={() => notePush(go.href!)}>{go.label}</Link>
      ) : (
        <button type="button" onClick={go.onClick} className={goCls}>{go.label}</button>
      )}
      {alt && (
        <button type="button" onClick={alt.onClick} className="mt-[6px] h-12 w-full border-0 bg-transparent text-[15px] font-bold text-ink">
          {alt.label}
        </button>
      )}
    </div>
  );
}

export interface TileModel {
  key: string;
  label: string;
  name: string;
  plate: PlateOf;
  faded: boolean;
}

/** Today's other meals, in one row (two rows of two when all four are shown). */
export function Tiles({ tiles }: { tiles: TileModel[] }) {
  return (
    <div className={`grid gap-[7px] ${tiles.length === 4 ? 'grid-cols-2' : 'grid-cols-3'}`}>
      {tiles.map((r) => (
        <div key={r.key} className="glass rounded-[24px] px-3 max-[359px]:px-2 pt-[13px] pb-[14px]" style={{ opacity: r.faded ? 0.55 : 1 }}>
          <Plate of={r.plate} size={60} />
          <div className="mt-[9px] text-[12px] font-semibold text-muted">{r.label}</div>
          <div className="mt-px text-[14px] leading-[1.25] font-bold tracking-[-0.2px] wrap-anywhere max-[359px]:text-[12px]">{r.name}</div>
        </div>
      ))}
    </div>
  );
}

const DoorArrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 12h13M12 5l7 7-7 7" stroke="var(--color-muted)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const doorCls = 'glass box-border flex min-h-[132px] flex-col justify-between gap-[10px] rounded-[26px] px-4 py-[15px] text-ink no-underline';

/** The way to Your week and Groceries, at the bottom of home, each with what's next there: its plate, and what to buy. */
export function Doors({ week, shop, plate, items }: { week: string; shop: string; plate: PlateOf; items: readonly string[] }) {
  const door = (href: string, picture: ReactNode, title: string, text: string) => (
    <Link href={href} onClick={() => notePush(href)} className={doorCls}>
      <span className="flex items-center justify-between">{picture}<DoorArrow /></span>
      <span>
        <span className="block text-[16px] font-bold tracking-[-0.3px]">{title}</span>
        <span className="mt-[2px] block text-[13px] leading-[1.35] text-muted">{text}</span>
      </span>
    </Link>
  );
  const photos = [...items, 'tomato', 'onion', 'spinach'].filter((id, i, all) => GROCERY_PHOTOS[id] && all.indexOf(id) === i).slice(0, 3);
  return (
    <div className="grid grid-cols-2 gap-[7px]">
      {door('/plan', <Plate of={plate} size={50} />, ht('doors.week'), week)}
      {door(
        '/groceries',
        <span aria-hidden="true" className="flex">
          {photos.map((id, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- already the size it is shown at
            <img key={id} src={GROCERY_PHOTOS[id]!.src} alt="" width={44} height={44} loading="lazy" decoding="async" draggable={false} className={`size-11 rounded-full border-2 border-paper ${i ? '-ml-4' : ''} ${i === 2 ? 'max-[359px]:hidden' : ''}`} />
          ))}
        </span>,
        ht('doors.shop'),
        shop,
      )}
    </div>
  );
}
