'use client';

import { gt, items } from '@/i18n/groceries';
import { CloseButton, Sheet } from '@/plan/components/sheet';
import { shareUrl, type ShareRow } from '../share';

/** The list in Hindi with quantities; the button opens WhatsApp with it as text. */
export function ShareListSheet({ which, rows, onClose }: {
  which: 'veg' | 'all';
  rows: readonly ShareRow[];
  onClose: () => void;
}) {
  const title = gt(which === 'veg' ? 'share.veg' : 'share.all');
  return (
    <Sheet
      label={title}
      onClose={onClose}
      className="flex max-h-[min(740px,calc(100%-24px))] flex-col rounded-t-[34px] bg-sheet px-5 pt-[22px]"
      style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}
    >
      {(grab) => (
        <>
          <div {...grab} className="flex shrink-0 items-start gap-3">
            <div className="flex-1 basis-0">
              <h2 className="m-0 text-[25px] leading-[1.15] font-extrabold tracking-[-0.9px]">{title}</h2>
              <p className="mt-[5px] mb-0 text-[14px] leading-[1.4] text-muted">{gt('share.note', { items: items(rows.length) })}</p>
            </div>
            <CloseButton onClose={onClose} />
          </div>
          <div lang="hi" className="gr-scroll mt-4 min-h-0 overflow-y-auto overscroll-contain rounded-[28px] bg-card px-5 py-2">
            {rows.map((r) => (
              <div key={r.id} className="flex min-h-[38px] items-center justify-between gap-3 text-[16px] leading-[1.4]">
                <span className="font-bold">{r.name}</span>
                <span className="text-muted">{r.pack}</span>
              </div>
            ))}
          </div>
          <a
            href={shareUrl(rows)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="mt-[14px] grid h-[60px] w-full shrink-0 place-items-center rounded-[30px] bg-cta text-[17px] font-bold text-cta-ink no-underline"
          >
            {gt('share.send')}
          </a>
        </>
      )}
    </Sheet>
  );
}
