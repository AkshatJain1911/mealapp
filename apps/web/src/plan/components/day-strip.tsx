import type { PlanState } from '../types';
import { isUnplanned } from '../from-today';
import { dayInfo, weekPlate } from '../view';
import { Thali } from './thali';

/** Seven days, each with its main meal on a tiny plate. Hit areas reach into the gaps (44px+ at 360). */
export function DayStrip({ plan, current, onGo }: { plan: PlanState; current: number; onGo: (day: number) => void }) {
  return (
    <div className="grid shrink-0 grid-cols-7 gap-[5px] px-5 pt-[2px] pb-[14px]">
      {plan.week.days.map((_, n) => {
        const info = dayInfo(plan, n);
        const on = n === current;
        return (
          <button
            key={n}
            type="button"
            aria-label={info.full}
            aria-pressed={on}
            onClick={() => onGo(n)}
            className={`relative flex h-[92px] flex-col items-center rounded-[22px] border-0 px-0 pt-2 transition-colors duration-200 before:absolute before:inset-y-0 before:-inset-x-[3px] before:content-[''] motion-reduce:transition-none ${on ? 'daylight bg-white' : 'bg-transparent text-ink'}`}
          >
            <span className="text-[12px] font-semibold text-muted">{info.short}</span>
            <span className="text-[18px] leading-[1.2] font-extrabold tracking-[-0.4px]">{info.date}</span>
            <span className={`mt-[5px] transition-transform duration-300 ease-[cubic-bezier(0.2,1.4,0.4,1)] motion-reduce:transition-none ${on ? 'scale-110 rotate-[50deg]' : ''} ${isUnplanned(plan, n) ? 'opacity-30' : ''}`}>
              {isUnplanned(plan, n) ? <span className="block size-[32px] rounded-full border-[1.5px] border-dashed border-current" /> : <Thali dishes={weekPlate(plan, n)} size={32} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}
