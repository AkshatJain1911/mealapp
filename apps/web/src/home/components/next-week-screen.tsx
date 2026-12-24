'use client';

import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { addDaysIso } from '@/clock/clock';
import { introFontVar } from '@/first-run/intro-font';
import { useVisualViewportVars } from '@/first-run/use-visual-viewport';
import { ht } from '@/i18n/home';
import { BackArrow } from '@/nav/back-arrow';
import { goBack } from '@/nav/nav';
import { useNightPage } from '@/nav/use-night-page';
import { Thali } from '@/plan/components/thali';
import { currentHousehold } from '@/plan/household';
import { planSource } from '@/plan/source';
import { useMounted } from '@/plan/use-mounted';
import { dayName } from '@/plan/week';
import { dayDishes, dayInfo, dinnerText, lunchText } from '@/plan/view';
import { freshPlan } from '@/store/doc';
import { useAppDoc } from '@/store/use-app-doc';

/**
 * Next week, read only, all seven days: the last day's "Look at next week", opened on top of home with a
 * back arrow to it. The planner's own week: the same answers and "never" list plan the same week when
 * it starts, when the store makes it for real.
 */
export function NextWeekScreen() {
  const mounted = useMounted();
  useVisualViewportVars();
  useNightPage();
  return (
    <div className={`night fixed inset-x-0 top-0 ${introFontVar}`} style={{ height: 'var(--vvh, 100dvh)', transform: 'translate3d(0, var(--vv-top, 0px), 0)' }}>
      {mounted && <NextWeek />}
    </div>
  );
}

function NextWeek() {
  const router = useRouter();
  const doc = useAppDoc();
  const weekOf = doc?.week.week_of;
  const never = doc?.never;
  const household = doc?.week.plan?.household;
  const plan = useMemo(() => {
    if (!weekOf || !never) return null;
    const who = household ?? currentHousehold();
    return freshPlan(addDaysIso(weekOf, 7), (w, nv) => planSource.makePlan(who, w, nv), never);
  }, [weekOf, never, household]);
  if (!plan) return null;
  return (
    <div className="relative mx-auto flex h-full w-full max-w-[430px] flex-col overflow-hidden leading-[normal] text-ink" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="shrink-0 px-4 pt-5">
        <div className="flex items-center gap-3 pl-1">
          <BackArrow label={ht('next.back')} onClick={() => goBack(router, '/')} />
          <h1 className="m-0 text-[25px] leading-[1.2] font-extrabold tracking-[-1.1px]">{ht('next.title')}</h1>
        </div>
        <p className="mt-2 mb-0 pl-[6px] text-[14px] leading-[1.4] text-muted">{ht('next.line', { day: dayName(plan.week.week_of, 0) })}</p>
      </div>
      <div className="wp-scroll wp-list wp-a mt-4 flex min-h-0 flex-1 basis-0 flex-col gap-[6px] overflow-y-auto overscroll-contain px-4" style={{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }}>
        {plan.week.days.map((_, i) => {
          const info = dayInfo(plan, i);
          const dinner = dinnerText(plan, i);
          return (
            <div key={i} className="flex min-h-[70px] shrink-0 items-center gap-3 rounded-[24px] glass py-2 pr-4 pl-[10px]">
              <Thali dishes={dayDishes(plan, i)} size={60} clip />
              <div className="min-w-0">
                <div className="text-[13px] font-bold text-muted">{`${info.full} ${info.date}`}</div>
                <div className="text-[16px] leading-[1.3] font-bold tracking-[-0.3px]">{lunchText(plan, i)}</div>
                {dinner && <div className="mt-px text-[13px] text-muted">{dinner}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
