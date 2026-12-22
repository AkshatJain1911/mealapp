'use client';

import Link from 'next/link';
import { FROM_PLAN_KEY } from '@/groceries/nav';
import { pt } from '@/i18n/plan';
import { ArrowIcon } from './icons';

/** The week's estimated total against the budget, and the way to the grocery list. */
export function TotalBar({ total, under, over }: { total: string; under: string; over: boolean }) {
  return (
    <div
      className="box-border flex shrink-0 items-center justify-between gap-3 rounded-t-[30px] bg-white pt-[14px] pr-4 pl-[22px]"
      style={{ height: 'calc(96px + env(safe-area-inset-bottom))', paddingBottom: 'calc(22px + env(safe-area-inset-bottom))' }}
    >
      <div>
        <div className="text-[20px] leading-[1.2] font-extrabold tracking-[-0.7px]">{total}</div>
        <div className={`mt-[2px] text-[13px] font-medium ${over ? 'text-[#A8321F]' : 'text-[#2C5233]'}`}>{under}</div>
      </div>
      <Link
        href="/groceries"
        onClick={() => {
          try {
            sessionStorage.setItem(FROM_PLAN_KEY, '1');
          } catch {
            // Without session storage, Back on groceries links to /plan instead of going back.
          }
        }}
        className="flex h-[58px] shrink-0 items-center gap-[9px] rounded-[29px] bg-[#14140F] px-[22px] text-[16px] font-bold text-[#EFEDE7] no-underline"
      >
        {pt('total.groceries')}
        <ArrowIcon size={18} color="#EFEDE7" width={2.4} />
      </Link>
    </div>
  );
}
