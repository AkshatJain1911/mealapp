'use client';

import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { ht } from '@/i18n/home';
import { notePush } from '@/nav/nav';
import type { PlateOf } from '../plate';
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
  const cls = `${pillBtn} ${yes ? 'bg-[#B8E0A8] px-5 text-[#14140F]' : 'bg-[#3A3A31] px-[18px] text-[#EFEDE7]'}`;
  const href = b.href;
  if (href) return <Link href={href} className={cls} onClick={() => { notePush(href); b.onClick?.(); }}>{b.label}</Link>;
  return <button type="button" onClick={b.onClick} className={cls}>{b.label}</button>;
}

/** The one thing to do, on a dark card. */
export function TaskCard({ task, style }: { task: TaskModel; style?: CSSProperties }) {
  return (
    <div className="rounded-[28px] bg-[#14140F] py-4 pr-4 pl-5 text-[#EFEDE7]" style={style}>
      <div className="text-[17px] leading-[1.25] font-bold tracking-[-0.3px]">{task.title}</div>
      <div className="mt-[3px] text-[14px] leading-[1.4] text-[#BDBBB0]">{task.sub}</div>
      <div className="mt-[13px] flex flex-wrap gap-2">
        <TaskBtn b={task.yes} yes />
        <TaskBtn b={task.no} yes={false} />
      </div>
    </div>
  );
}

export const SendIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" stroke="#14140F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const RecipeIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 4h11l3 3v13H5zM9 10h6M9 14h6" stroke="#14140F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The next meal: a big plate, its name and what it comes with, then Start cooking or something else. */
export function MealCard({ when, name, meta, plate, mine, onSend, onRecipe, onCook, onMood }: {
  when: string;
  name: string;
  meta: string;
  plate: PlateOf;
  /** The household's own recipe is on for this meal. */
  mine: boolean;
  onSend: () => void;
  onRecipe: (() => void) | null;
  onCook: () => void;
  onMood: (() => void) | null;
}) {
  return (
    <div className="relative rounded-[34px] bg-[#FAD2BC] pt-5 pr-[18px] pb-[18px] pl-[22px]">
      <div className="flex items-center justify-between">
        <div className="text-[15px] font-bold text-[#3F3F36]">{when}</div>
        <button type="button" onClick={onSend} aria-label={ht('meal.send')} className="flex size-[46px] items-center justify-center rounded-full border-0 bg-[rgba(255,255,255,0.6)]">
          <SendIcon />
        </button>
      </div>
      <Plate of={plate} size={204} ring className="mx-auto -mt-3" />
      <h2 className="mt-4 mb-0 text-[30px] leading-[1.08] font-extrabold tracking-[-1.2px]">{name}</h2>
      <div className="mt-1 flex items-center justify-between gap-3">
        <div className="text-[15px] leading-[1.35] text-[#3F3F36]">{meta}</div>
        {onRecipe && (
          <button
            type="button"
            onClick={onRecipe}
            className="flex h-11 shrink-0 items-center gap-[7px] rounded-[22px] border-0 px-[15px] text-[14px] font-bold text-[#14140F]"
            style={{ background: mine ? '#B8E0A8' : 'rgba(255,255,255,0.62)' }}
          >
            <RecipeIcon />
            {ht(mine ? 'meal.my_recipe' : 'meal.recipe')}
          </button>
        )}
      </div>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onCook} className="h-14 flex-1 basis-0 rounded-[28px] border-0 px-2 text-[16px] font-bold text-[#EFEDE7] bg-[#14140F]">
          {ht('meal.cook')}
        </button>
        {onMood && (
          <button type="button" onClick={onMood} className="h-14 flex-1 basis-0 rounded-[28px] border-0 bg-[rgba(255,255,255,0.62)] px-2 text-[16px] font-bold text-[#14140F]">
            {ht('meal.mood')}
          </button>
        )}
      </div>
    </div>
  );
}

/** A meal eaten out: what happens to its food, and a way back. */
export function OutCard({ text, onBack }: { text: string; onBack: (() => void) | null }) {
  return (
    <div className="rounded-[34px] bg-[#C5D9F2] px-[22px] pt-[26px] pb-5">
      <h2 className="m-0 text-[30px] leading-[1.08] font-extrabold tracking-[-1.2px]">{ht('out.title')}</h2>
      <p className="mt-2 mb-0 text-[15px] leading-[1.45] text-[#34404F]">{text}</p>
      {onBack && (
        <button type="button" onClick={onBack} className="mt-[18px] h-[52px] rounded-[26px] border-0 bg-[rgba(255,255,255,0.65)] px-6 text-[15px] font-bold text-[#14140F]">
          {ht('out.back')}
        </button>
      )}
    </div>
  );
}

export type RateChoice = 'love' | 'ok' | 'never';

/** After dinner: how was it? One tap, saved for the planner. */
export function RateCard({ dish, plate, rated, onRate }: { dish: string; plate: PlateOf; rated: RateChoice | null; onRate: (r: RateChoice) => void }) {
  const options: { r: RateChoice; label: string; dark: boolean }[] = [
    { r: 'love', label: ht('rate.love'), dark: true },
    { r: 'ok', label: ht('rate.ok'), dark: false },
    { r: 'never', label: ht('rate.never'), dark: false },
  ];
  return (
    // v4: yellow, so it doesn't read as the green money-saved card above it.
    <div className="rounded-[34px] bg-[#F6E2A0] pt-[26px] pr-5 pb-5 pl-[22px]">
      <div className="flex items-center justify-between gap-[14px]">
        <h2 aria-live="polite" className="m-0 text-[30px] leading-[1.08] font-extrabold tracking-[-1.2px]">
          {rated ? ht('rate.done') : ht('rate.ask', { dish })}
        </h2>
        <Plate of={plate} size={84} />
      </div>
      <p className="mt-[10px] mb-0 text-[15px] leading-[1.45] text-[#4A421F]">
        {ht(rated === 'love' ? 'rate.text.love' : rated === 'ok' ? 'rate.text.ok' : rated === 'never' ? 'rate.text.never' : 'rate.text.ask')}
      </p>
      {!rated && (
        <div className="mt-[18px] grid grid-cols-3 gap-[7px]">
          {options.map((o) => (
            <button
              key={o.r}
              type="button"
              onClick={() => onRate(o.r)}
              className="h-14 rounded-[28px] border-0 px-1 text-[15px] font-bold"
              style={{ background: o.dark ? '#14140F' : 'rgba(255,255,255,0.62)', color: o.dark ? '#EFEDE7' : '#14140F' }}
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
export function WeekCard({ tone, title, text, rows, go, alt, children }: {
  tone: 'sunday' | 'noplan';
  title: string;
  text: string;
  rows: WeekRow[];
  go: TaskButton;
  alt: TaskButton;
  children?: ReactNode;
}) {
  const goCls = 'mt-4 flex h-[58px] w-full items-center justify-center rounded-[29px] border-0 bg-[#14140F] text-[16px] font-bold text-[#EFEDE7] no-underline';
  return (
    <div className="rounded-[34px] pt-[26px] pr-5 pb-5 pl-[22px]" style={{ background: tone === 'sunday' ? '#DCD2F0' : '#C5D9F2' }}>
      <h2 className="m-0 text-[31px] leading-[1.08] font-extrabold tracking-[-1.2px]">{title}</h2>
      <p className="mt-2 mb-0 text-[15px] leading-[1.45] text-[#3F3F36]">{text}</p>
      {children}
      <div className="mt-[18px] flex flex-col gap-[5px]">
        {rows.map((d) => (
          <div key={d.day} className="flex min-h-[52px] items-center gap-3 rounded-[26px] bg-[rgba(255,255,255,0.55)] py-[5px] pr-[14px] pl-[6px]">
            <Plate of={d.plate} size={42} background={d.plate.kind === 'empty' ? 'rgba(20,20,15,0.14)' : '#14140F'} />
            <span className="w-9 shrink-0 text-[14px] font-bold">{d.day}</span>
            <span className="text-[14px] text-[#3F3F36]">{d.food}</span>
          </div>
        ))}
      </div>
      {go.href ? (
        <Link href={go.href} className={goCls} onClick={() => notePush(go.href!)}>{go.label}</Link>
      ) : (
        <button type="button" onClick={go.onClick} className={goCls}>{go.label}</button>
      )}
      <button type="button" onClick={alt.onClick} className="mt-[6px] h-12 w-full border-0 bg-transparent text-[15px] font-bold text-[#14140F]">
        {alt.label}
      </button>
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

/** Today's other meals, three to a row. */
export function Tiles({ tiles }: { tiles: TileModel[] }) {
  return (
    <div className="grid grid-cols-3 gap-[7px]">
      {tiles.map((r) => (
        <div key={r.key} className="rounded-[24px] bg-white px-3 pt-[13px] pb-[14px]" style={{ opacity: r.faded ? 0.7 : 1 }}>
          <Plate of={r.plate} size={48} />
          <div className="mt-[9px] text-[12px] font-semibold text-[#5A5A50]">{r.label}</div>
          <div className="mt-px text-[14px] leading-[1.25] font-bold tracking-[-0.2px]">{r.name}</div>
        </div>
      ))}
    </div>
  );
}

const DoorArrow = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 12h13M12 5l7 7-7 7" stroke="#5A5A50" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const doorCls = 'box-border flex min-h-[112px] flex-col justify-between gap-[10px] rounded-[26px] bg-white px-4 py-[15px] text-[#14140F] no-underline';

/** The way to Your week and Groceries, at the bottom of home, each with what's next there. */
export function Doors({ week, shop }: { week: string; shop: string }) {
  const door = (href: string, icon: ReactNode, title: string, text: string) => (
    <Link href={href} onClick={() => notePush(href)} className={doorCls}>
      <span className="flex items-center justify-between">{icon}<DoorArrow /></span>
      <span>
        <span className="block text-[16px] font-bold tracking-[-0.3px]">{title}</span>
        <span className="mt-[2px] block text-[13px] leading-[1.35] text-[#5A5A50]">{text}</span>
      </span>
    </Link>
  );
  return (
    <div className="grid grid-cols-2 gap-[7px]">
      {door(
        '/plan',
        <svg width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 6h16v14H4zM4 10.5h16M8 3v4M16 3v4" stroke="#14140F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>,
        ht('doors.week'),
        week,
      )}
      {door(
        '/groceries',
        <svg width="23" height="23" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M5 8h14l1 12H4zM8.5 8V7a3.5 3.5 0 0 1 7 0v1" stroke="#14140F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>,
        ht('doors.shop'),
        shop,
      )}
    </div>
  );
}

export const Logo = () => (
  <svg width="46" height="46" viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="50" fill="#14140F" />
    <circle cx="50" cy="50" r="43" fill="none" stroke="#3A3A31" strokeWidth="2.5" />
    <circle cx="50" cy="30" r="15" fill="#8CCB76" stroke="#F6F3EA" strokeWidth="3" />
    <circle cx="31" cy="62" r="15" fill="#F29B6C" stroke="#F6F3EA" strokeWidth="3" />
    <circle cx="69" cy="62" r="15" fill="#86B4EA" stroke="#F6F3EA" strokeWidth="3" />
  </svg>
);
