'use client';

import { ht } from '@/i18n/home';
import { CloseButton, Sheet } from '@/plan/components/sheet';
import { Thali } from '@/plan/components/thali';
import type { PlanState } from '@/plan/types';
import { dayDishes, dayInfo, dinnerText, lunchText } from '@/plan/view';

/** Next week, read only, all seven days. PLACEHOLDER: the mock's week, re-dated; the planner can't make next week yet. */
export function NextWeekSheet({ plan, onClose }: { plan: PlanState; onClose: () => void }) {
  return (
    <Sheet
      label={ht('next.title')}
      onClose={onClose}
      className="flex h-[min(744px,calc(100%-24px))] flex-col rounded-t-[34px] bg-[#EFEDE7] px-4 pt-[22px]"
      style={{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }}
    >
      {(grab) => (
        <>
          <div {...grab} className="flex items-start gap-3 pl-[6px]">
            <div className="min-w-0 flex-1 basis-0">
              <div className="flex items-center gap-2">
                <h2 className="m-0 text-[26px] leading-[1.12] font-extrabold tracking-[-1px]">{ht('next.title')}</h2>
                <span className="rounded-[10px] bg-[#F6E2A0] px-2 py-[3px] text-[12px] font-bold">{ht('next.placeholder')}</span>
              </div>
              <p className="mt-1 mb-0 text-[14px] leading-[1.4] text-[#5A5A50]">{ht('next.line')}</p>
            </div>
            <CloseButton onClose={onClose} />
          </div>
          <div className="wp-scroll mt-4 flex min-h-0 flex-1 basis-0 flex-col gap-[6px] overflow-y-auto overscroll-contain">
            {plan.week.days.map((_, i) => {
              const info = dayInfo(plan, i);
              const dinner = dinnerText(plan, i);
              return (
                <div key={i} className="flex min-h-[70px] shrink-0 items-center gap-3 rounded-[24px] bg-white py-2 pr-4 pl-[10px]">
                  <Thali dishes={dayDishes(plan, i)} size={52} clip />
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-[#5A5A50]">{`${info.full} ${info.date}`}</div>
                    <div className="text-[16px] leading-[1.3] font-bold tracking-[-0.3px]">{lunchText(plan, i)}</div>
                    {dinner && <div className="mt-px text-[13px] text-[#5A5A50]">{dinner}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </Sheet>
  );
}
