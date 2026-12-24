'use client';

import Link from 'next/link';
import { pt } from '@/i18n/plan';
import { notePush } from '@/nav/nav';
import { ArrowIcon } from './icons';

/** The grocery list, until the week's groceries are ordered. Over the budget it says so; within it, nothing about money. */
export function TotalBar({ over }: { over: string }) {
  return (
    <div className="relative box-border shrink-0 rounded-t-[30px] bg-bar px-4 pt-[14px]" style={{ paddingBottom: 'calc(22px + env(safe-area-inset-bottom))' }}>
      {over && <p role="status" className="mx-[6px] mt-0 mb-[10px] text-[14px] leading-[1.3] font-bold text-warn">{over}</p>}
      <Link
        href="/groceries"
        onClick={() => notePush('/groceries')}
        className="flex h-[58px] items-center justify-center gap-[9px] rounded-[29px] bg-cta px-[22px] text-[17px] font-bold text-cta-ink no-underline"
      >
        {pt('total.groceries')}
        <ArrowIcon size={18} color="var(--color-cta-ink)" width={2.4} />
      </Link>
    </div>
  );
}
