'use client';

import Link from 'next/link';
import { pt } from '@/i18n/plan';
import { GROCERIES_SETUP } from '@/nav/flow';
import { notePush } from '@/nav/nav';
import { ArrowIcon } from './icons';

/**
 * The week's estimated total against the budget, and the next setup step, the grocery list. Only
 * during setup; it sits at the bottom of the screen, above the home indicator.
 */
export function TotalBar({ total, under }: { total: string; under: string }) {
  return (
    <div
      className="box-border flex shrink-0 items-center justify-between gap-3 rounded-t-[30px] bg-white pt-[14px] pr-4 pl-[22px]"
      style={{ height: 'calc(96px + env(safe-area-inset-bottom))', paddingBottom: 'calc(22px + env(safe-area-inset-bottom))' }}
    >
      <div>
        <div className="text-[20px] leading-[1.2] font-extrabold tracking-[-0.7px]">{total}</div>
        <div className="mt-[2px] text-[13px] font-medium text-[#2C5233]">{under}</div>
      </div>
      <Link
        href={GROCERIES_SETUP}
        onClick={() => notePush(GROCERIES_SETUP)}
        className="flex h-[58px] shrink-0 items-center gap-[9px] rounded-[29px] bg-[#14140F] px-[22px] text-[16px] font-bold text-[#EFEDE7] no-underline"
      >
        {pt('total.groceries')}
        <ArrowIcon size={18} color="#EFEDE7" width={2.4} />
      </Link>
    </div>
  );
}
