'use client';

import Link from 'next/link';
import { wt } from '@/i18n/want';
import { notePush } from '@/nav/nav';

export interface OnRow {
  id: string;
  text: string;
  onOff: () => void;
}

const CHIPS: readonly { label: string; href: string }[] = [
  { label: wt('chip.fish'), href: '/want?food=fish' },
  { label: wt('chip.protein'), href: '/want?way=protein' },
  { label: wt('chip.jain'), href: '/want?way=jain' },
  { label: wt('chip.chicken'), href: '/want?food=chicken' },
];

/**
 * The purple "Want something specific?" card on Home (design/home-reference-v4.html). What is on
 * (a way of eating, each "Every Friday") sits at the top with Turn off; meals that still break the
 * way's rule link to Your week. The chips go straight to a result.
 */
export function WantCard({ on, choice }: { on: readonly OnRow[]; choice: { n: number; href: string } | null }) {
  return (
    <div className="overflow-hidden rounded-[30px] bg-[#DCD2F0] pt-2 pb-[18px] pl-5">
      {on.map((r) => (
        <div key={r.id} className="mt-2 mr-4 mb-1 flex items-center justify-between gap-[10px] rounded-[22px] bg-[rgba(255,255,255,0.6)] py-[10px] pr-2 pl-4">
          <span className="text-[14px] leading-[1.3] font-bold">{r.text}</span>
          <button type="button" onClick={r.onOff} className="h-11 shrink-0 rounded-[22px] border-0 bg-white px-4 text-[14px] font-bold whitespace-nowrap text-[#14140F]">
            {wt('card.off')}
          </button>
        </div>
      ))}
      {choice && choice.n > 0 && (
        <Link href={choice.href} onClick={() => notePush(choice.href)} className="mt-1 mr-4 mb-1 flex min-h-11 items-center justify-between gap-[10px] rounded-[22px] bg-[#F6E2A0] py-2 pr-4 pl-4 text-[14px] font-bold text-[#14140F] no-underline">
          {wt(choice.n === 1 ? 'card.choice.one' : 'card.choice.other', { n: choice.n })}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0"><path d="M5 12h13M12 5l7 7-7 7" stroke="#14140F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </Link>
      )}
      <Link href="/want" onClick={() => notePush('/want')} className="flex min-h-12 w-full items-center justify-between pr-5 text-left text-[#14140F] no-underline">
        <span className="text-[20px] font-extrabold tracking-[-0.6px]">{wt('card.title')}</span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7" stroke="#14140F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </Link>
      <div className="wp-scroll mt-1 flex gap-[7px] overflow-x-auto pr-4">
        {CHIPS.map((c) => (
          <Link key={c.href} href={c.href} onClick={() => notePush(c.href)} className="flex h-[46px] shrink-0 items-center rounded-[23px] bg-[rgba(255,255,255,0.65)] px-[17px] text-[15px] font-bold whitespace-nowrap text-[#14140F] no-underline">
            {c.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
