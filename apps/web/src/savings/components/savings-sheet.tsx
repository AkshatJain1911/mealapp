'use client';

import { formatPaise } from '@/i18n';
import { MONTHS_SHORT } from '@/i18n/plan';
import { st } from '@/i18n/savings';
import { CloseButton, Sheet } from '@/plan/components/sheet';
import type { SavingsSummary } from '../model';

const STORE_NAME: Readonly<Record<string, string>> = { swiggy: 'Instamart', blinkit: 'Blinkit', zepto: 'Zepto' };
const weekLabel = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS_SHORT[Number(iso.slice(5, 7)) - 1] ?? ''}`;

/**
 * Money saved, in full: the total since the first saving, the last four weeks (only weeks since the
 * household started, so a new one sees one to four bars), where this week's savings came from, and
 * how the estimate is made.
 */
export function SavingsSheet({ s, people, onClose }: { s: SavingsSummary; people: number; onClose: () => void }) {
  const top = Math.max(1, ...s.weeks.map((w) => w.paise));
  const each = s.dinners.count ? Math.round(s.dinners.paise / s.dinners.count) : 0;
  const app = s.app.entries[s.app.entries.length - 1];
  const appNote = !app ? st('sheet.app.none')
    : app.vs ? st('sheet.app.vs', { store: STORE_NAME[app.store ?? ''] ?? app.store ?? '', vs: STORE_NAME[app.vs] ?? app.vs })
      : st('sheet.app.store', { store: STORE_NAME[app.store ?? ''] ?? app.store ?? '' });
  return (
    <Sheet
      label={st('sheet.label')}
      onClose={onClose}
      className="rounded-t-[34px] bg-sheet px-[18px] pt-6"
      style={{ maxHeight: 'calc(100% - 24px)', overflowY: 'auto', paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}
    >
      {(grab) => (
        <>
          <div {...grab} className="flex items-start justify-between gap-3 pl-1">
            <div>
              <div className="text-[56px] leading-none font-bold tracking-[-2.6px] text-go">{formatPaise(s.total)}</div>
              <div className="mt-[6px] text-[17px] font-bold">{st('sheet.since', { month: s.since })}</div>
            </div>
            <CloseButton onClose={onClose} />
          </div>
          {s.total > 0 && (
            <div aria-hidden="true" className="mt-5 grid h-[156px] items-end gap-2" style={{ gridTemplateColumns: `repeat(${Math.max(1, s.weeks.length)}, minmax(0, 1fr))` }}>
              {s.weeks.map((w) => (
                <div key={w.week_of} className="text-center">
                  <div className="text-[14px] font-bold">{formatPaise(w.paise)}</div>
                  <div className={`grow-up mx-auto mt-[5px] max-w-[72px] rounded-[18px] ${w.current ? 'bg-go' : 'bg-track'}`} style={{ height: Math.max(8, Math.round((104 * w.paise) / top)) }} />
                  <div className="mt-[6px] text-[13px] font-semibold text-muted">{w.current ? st('sheet.this_week') : weekLabel(w.week_of)}</div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-5 rounded-[28px] bg-card px-[18px] py-[6px]">
            <div className="flex min-h-[58px] items-center justify-between gap-3">
              <span>
                <span className="block text-[15px] font-bold">{s.dinners.count ? st(s.dinners.count === 1 ? 'sheet.dinners.one' : 'sheet.dinners.other', { n: s.dinners.count }) : st('sheet.dinners.other', { n: 0 })}</span>
                <span className="mt-px block text-[13px] text-muted">{s.dinners.count ? st('sheet.dinners.each', { amount: formatPaise(each) }) : st('sheet.dinners.none')}</span>
              </span>
              <span className="text-[17px] font-extrabold">{formatPaise(s.dinners.paise)}</span>
            </div>
            {/* Only for orders from when several apps were compared. */}
            {s.app.paise > 0 && (
              <div className="flex min-h-[58px] items-center justify-between gap-3">
                <span>
                  <span className="block text-[15px] font-bold">{st('sheet.app')}</span>
                  <span className="mt-px block text-[13px] text-muted">{appNote}</span>
                </span>
                <span className="text-[17px] font-extrabold">{formatPaise(s.app.paise)}</span>
              </div>
            )}
          </div>
          <p className="mx-[6px] mt-[14px] mb-0 text-[13px] leading-[1.5] text-muted">
            <b>{st('sheet.how')}</b> {people === 1 ? st('sheet.how.text_one') : st('sheet.how.text', { n: people })}
          </p>
        </>
      )}
    </Sheet>
  );
}
