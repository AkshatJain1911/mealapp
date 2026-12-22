'use client';

import Link from 'next/link';
import { pt } from '@/i18n/plan';
import { ArrowIcon } from './icons';

/** The week's estimated total against the budget, and the way to the grocery list. Sits on the bottom bar. */
export function TotalBar({ total, under }: { total: string; under: string }) {
  return (
    <div className="box-border flex h-[78px] shrink-0 items-center justify-between gap-3 rounded-t-[30px] bg-white pt-3 pr-4 pb-[10px] pl-[22px]">
      <div>
        <div className="text-[20px] leading-[1.2] font-extrabold tracking-[-0.7px]">{total}</div>
        <div className="mt-[2px] text-[13px] font-medium text-[#2C5233]">{under}</div>
      </div>
      <Link
        href="/groceries"
        className="flex h-[54px] shrink-0 items-center gap-[9px] rounded-[27px] bg-[#14140F] px-[22px] text-[16px] font-bold text-[#EFEDE7] no-underline"
      >
        {pt('total.groceries')}
        <ArrowIcon size={18} color="#EFEDE7" width={2.4} />
      </Link>
    </div>
  );
}
