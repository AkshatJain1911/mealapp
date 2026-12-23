import { isUnplanned } from '../from-today';
import type { PlanState } from '../types';
import { dayInfo, dinnerText, lunchText, weekPlate } from '../view';
import { Thali } from './thali';

/** All seven days at a glance; tapping one opens it. Fits 390×844 without scrolling. */
export function WeekView({ plan, onGo }: { plan: PlanState; onGo: (day: number) => void }) {
  return (
    <div className="wp-list wp-a flex flex-col gap-[6px] px-5 pt-[2px] pb-[14px]">
      {plan.week.days.map((_, n) => {
        const info = dayInfo(plan, n);
        return (
          <button
            key={n}
            type="button"
            onClick={() => onGo(n)}
            className="box-border flex min-h-[74px] w-full items-center gap-[13px] bg-card rounded-[26px] border-0 py-[5px] pr-[14px] pl-2 text-left text-ink"
            style={{ opacity: isUnplanned(plan, n) ? 0.5 : 1 }}
          >
            {isUnplanned(plan, n) ? <span aria-hidden="true" className="box-border size-[58px] shrink-0 rounded-full border-[1.5px] border-dashed border-muted" /> : <Thali dishes={weekPlate(plan, n)} size={58} />}
            <span className="min-w-0 flex-1 basis-0">
              <span className="block text-[13px] font-semibold text-muted">{info.full}</span>
              <span className="mt-px block text-[16px] leading-[1.25] font-bold tracking-[-0.4px]">{lunchText(plan, n)}</span>
              <span className="mt-[3px] block text-[13px] leading-[1.3] text-soft">{dinnerText(plan, n)}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
