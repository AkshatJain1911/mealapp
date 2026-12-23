'use client';

import Link from 'next/link';
import { pt } from '@/i18n/plan';
import { GROCERIES_SETUP } from '@/nav/flow';
import { notePush } from '@/nav/nav';
import { ArrowIcon } from './icons';

/**
 * The week's estimated total against the budget, and the grocery list. During setup, and after it
 * until the week's groceries are ordered; it sits at the bottom of the screen, above the home indicator.
 */
export function TotalBar({ total, under, over, href = GROCERIES_SETUP }: { total: string; under: string; over: boolean; href?: string }) {
  return (
    <div
      className="relative box-border flex shrink-0 items-center justify-between gap-3 rounded-t-[30px] bg-bar pt-[14px] pr-4 pl-[22px]"
      style={{ height: 'calc(96px + env(safe-area-inset-bottom))', paddingBottom: 'calc(22px + env(safe-area-inset-bottom))' }}
    >
      <div>
        <div className="text-[20px] leading-[1.2] font-extrabold tracking-[-0.7px] whitespace-nowrap max-[340px]:text-[17px]">{total}</div>
        <div className={`mt-[2px] text-[13px] font-medium max-[340px]:text-[11.5px] ${over ? 'text-bad' : 'text-good'}`}>{under}</div>
      </div>
      <Link
        href={href}
        onClick={() => notePush(href)}
        className="flex h-[58px] shrink-0 items-center gap-[9px] rounded-[29px] bg-cta px-[22px] max-[340px]:px-4 max-[340px]:text-[15px] text-[16px] font-bold text-cta-ink no-underline"
      >
        {pt('total.groceries')}
        <ArrowIcon size={18} color="var(--color-cta-ink)" width={2.4} />
      </Link>
    </div>
  );
}
