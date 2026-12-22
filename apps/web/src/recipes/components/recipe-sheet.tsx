'use client';

import { useState } from 'react';
import { appSteps } from '@/home/dishes';
import { ht } from '@/i18n/home';
import { CloseButton, Sheet } from '@/plan/components/sheet';
import type { PlanDish } from '@/plan/types';

/** A dish's recipe. A thali has two dishes: a switch at the top picks which. */
export function RecipeSheet({ dishes, people, onClose }: { dishes: PlanDish[]; people: number; onClose: () => void }) {
  const [at, setAt] = useState(0);
  const dish = dishes[Math.min(at, dishes.length - 1)]!;
  return (
    <Sheet
      label={dish.name}
      onClose={onClose}
      className="flex h-[min(744px,calc(100%-24px))] flex-col rounded-t-[34px] bg-[#EFEDE7] px-4 pt-[22px]"
      style={{ paddingBottom: 'calc(22px + env(safe-area-inset-bottom))' }}
    >
      {(grab) => (
        <>
          <div {...grab} className="flex items-center gap-3 pl-[6px]">
            <h2 className="m-0 flex-1 basis-0 text-[26px] leading-[1.12] font-extrabold tracking-[-1px]">{dish.name}</h2>
            <CloseButton onClose={onClose} />
          </div>
          {dishes.length > 1 && (
            <div role="group" aria-label={ht('rec.which_dish')} className="mt-3 flex gap-[7px] pl-[6px]">
              {dishes.map((d, k) => (
                <button key={d.id} type="button" aria-pressed={k === at} onClick={() => setAt(k)} className="h-11 rounded-[22px] border-0 px-4 text-[14px] font-bold" style={{ background: k === at ? '#14140F' : '#FFFFFF', color: k === at ? '#EFEDE7' : '#14140F' }}>
                  {d.name}
                </button>
              ))}
            </div>
          )}
          <div className="wp-scroll mt-4 flex min-h-0 flex-1 basis-0 flex-col gap-[10px] overflow-y-auto overscroll-contain">
            <div className="shrink-0 rounded-[30px] bg-white p-5">
              <div className="text-[17px] font-extrabold tracking-[-0.4px]">{ht('rec.app', { n: people })}</div>
              <ol className="mt-[14px] mb-0 list-decimal pl-[22px] text-[15px] leading-[1.5] text-[#2A2A22]">
                {appSteps(dish.id).map((t, k) => <li key={k} className="mb-2 pl-1">{t}</li>)}
              </ol>
            </div>
          </div>
        </>
      )}
    </Sheet>
  );
}
