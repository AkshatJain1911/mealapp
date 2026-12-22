import type { PlanState } from '../types';
import { dayInfo, stripDots } from '../view';

/** Seven days. The two dots are the day's dish colours. Hit areas reach into the gaps (44px+ at 360). */
export function DayStrip({ plan, current, onGo }: { plan: PlanState; current: number; onGo: (day: number) => void }) {
  return (
    <div className="grid shrink-0 grid-cols-7 gap-[5px] px-5 pt-[2px] pb-[14px]">
      {plan.week.days.map((_, n) => {
        const info = dayInfo(plan, n);
        const [c1, c2] = stripDots(plan, n);
        const on = n === current;
        return (
          <button
            key={n}
            type="button"
            aria-label={info.full}
            aria-pressed={on}
            onClick={() => onGo(n)}
            className="relative flex h-[68px] flex-col items-center justify-center gap-[2px] rounded-[22px] border-0 p-0 before:absolute before:inset-y-0 before:-inset-x-[3px] before:content-['']"
            style={{ background: on ? '#14140F' : 'transparent', color: on ? '#EFEDE7' : '#14140F' }}
          >
            <span className="text-[12px] font-semibold" style={{ color: on ? '#BDBBB0' : '#5A5A50' }}>{info.short}</span>
            <span className="text-[18px] leading-[1.2] font-extrabold tracking-[-0.4px]">{info.date}</span>
            <span className="mt-[2px] flex gap-[3px]">
              <span className="size-[7px] rounded-full" style={{ background: c1 }} />
              <span className="size-[7px] rounded-full" style={{ background: c2 }} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
