'use client';

import { pt } from '@/i18n/plan';
import type { PlanHousehold, PlanState } from '../types';
import { cookMenu, dayInfo, whatsappUrl } from '../view';
import { MiniPlate } from './mini-plate';
import { CloseButton, Sheet } from './sheet';
import { Thali } from './thali';

/** The day's menu in Hindi, as the cook gets it, with a button that opens WhatsApp with it as text. */
export function CookSheet({ plan, day, household, onClose }: {
  plan: PlanState;
  day: number;
  household: PlanHousehold;
  onClose: () => void;
}) {
  const menu = cookMenu(plan, day, household);
  return (
    <Sheet
      label={pt('cook.label')}
      onClose={onClose}
      className="flex max-h-[calc(100%-24px)] flex-col rounded-t-[34px] bg-[#EFEDE7] px-5 pt-[22px]"
      style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}
    >
      {(grab) => (
        <>
          <div {...grab} className="flex shrink-0 items-start gap-3">
            <div className="flex-1 basis-0">
              <h2 className="m-0 text-[25px] leading-[1.15] font-extrabold tracking-[-0.9px]">{pt('cook.title', { day: dayInfo(plan, day).full })}</h2>
              <p className="mt-[5px] mb-0 text-[14px] leading-[1.4] text-[#5A5A50]">{pt('cook.body')}</p>
            </div>
            <CloseButton onClose={onClose} />
          </div>
          <div lang="hi" className="wp-scroll mt-[18px] min-h-0 shrink overflow-y-auto overscroll-contain rounded-[28px] bg-white p-5">
            <div className="text-[22px] leading-[1.35] font-bold">{menu.day}</div>
            <div className="text-[15px] leading-[1.5] text-[#5A5A50]">{menu.people}</div>
            <div className="mt-4 flex flex-col gap-[13px]">
              {menu.rows.map((r) => (
                <div key={r.slot} className="flex items-center gap-[13px]">
                  {r.plate.kind === 'thali' ? (
                    <Thali dishes={r.plate.dishes} size={48} clip />
                  ) : (
                    <MiniPlate dish={r.plate.dish} carry={r.plate.carry} size={48} />
                  )}
                  <div className="min-w-0">
                    <div className="text-[14px] leading-[1.4] text-[#5A5A50]">{r.slot}</div>
                    <div className="text-[18px] leading-[1.4] font-bold">{r.food}</div>
                  </div>
                </div>
              ))}
            </div>
            {menu.note && (
              <div className="mt-4 rounded-[18px] bg-[#DCF0D2] px-4 py-3 text-[15px] leading-[1.5] font-semibold text-[#16301A]">{menu.note}</div>
            )}
          </div>
          <a
            href={whatsappUrl(menu)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="mt-[14px] grid h-[60px] w-full shrink-0 place-items-center rounded-[30px] bg-[#14140F] text-[17px] font-bold text-[#EFEDE7] no-underline"
          >
            {pt('cook.send')}
          </a>
        </>
      )}
    </Sheet>
  );
}
