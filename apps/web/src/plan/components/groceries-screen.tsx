'use client';

import Link from 'next/link';
import { pt } from '@/i18n/plan';
import { planSource } from '../source';
import { loadPlan } from '../storage';
import { useMounted } from '../use-mounted';
import { dayDishes, dayInfo, dinnerText, isSkipped, lunchText, totals } from '../view';

const { household, state: freshPlan } = planSource.getWeekPlan();

/** Placeholder for the grocery list: proves the saved plan is readable here, day by day. */
export function GroceriesScreen() {
  return useMounted() ? <Groceries /> : null;
}

function Groceries() {
  const plan = loadPlan(freshPlan);
  const { total, under } = totals(plan, household);
  const line = (day: number, meal: 'breakfast' | 'snack', name: string | undefined) =>
    isSkipped(plan, day, meal) ? `${name ?? ''} (${pt('groceries.skipped')})` : name ?? '';

  return (
    <main className="mx-auto min-h-dvh max-w-[430px] bg-[#EFEDE7] px-5 pt-5 pb-[calc(24px+env(safe-area-inset-bottom))] text-[#14140F]">
      <Link href="/plan" className="inline-flex h-11 items-center text-[14px] font-semibold text-[#5A5A50] no-underline">
        ← {pt('groceries.back')}
      </Link>
      <h1 className="m-0 text-[28px] leading-[1.2] font-extrabold tracking-[-1.1px]">{pt('groceries.title')}</h1>
      <p className="mt-2 text-[15px] leading-[1.5] text-[#5A5A50]">{pt('groceries.body')}</p>
      <div className="mt-4 rounded-[26px] bg-white px-5 py-4">
        <div className="text-[20px] leading-[1.2] font-extrabold tracking-[-0.7px]">{total}</div>
        <div className="mt-[2px] text-[13px] font-medium text-[#2C5233]">{under}</div>
      </div>
      <ol className="mt-3 flex list-none flex-col gap-2 p-0">
        {plan.week.days.map((_, n) => {
          const d = dayDishes(plan, n);
          return (
            <li key={n} className="rounded-[26px] px-5 py-4" style={{ background: dayInfo(plan, n).color }}>
              <div className="text-[13px] font-semibold text-[#3F3F36]">{dayInfo(plan, n).full}</div>
              <div className="mt-1 text-[14px] leading-[1.5]">{line(n, 'breakfast', d.breakfast?.name)}</div>
              <div className="text-[16px] leading-[1.35] font-bold tracking-[-0.4px]">{lunchText(plan, n)}</div>
              <div className="text-[14px] leading-[1.5]">{line(n, 'snack', d.snack?.name)}</div>
              <div className="text-[14px] leading-[1.5] text-[#3F3F36]">{dinnerText(plan, n)}</div>
            </li>
          );
        })}
      </ol>
    </main>
  );
}
