'use client';

/**
 * DEVELOPMENT ONLY: set the day, the time and the situation, to see every state of Today. Rendered
 * only when NODE_ENV is development (DEV in clock.ts), so production builds drop it. Not user-facing,
 * so its labels are not translated.
 */
import { clearDraft } from '@/app/onboarding/draft-store';
import { setDevClock, weekdayOfIso } from '@/clock/clock';
import { clearProfile } from '@/first-run/storage';
import { appStore } from '@/store/app-store';
import { CloseButton, Sheet } from '@/plan/components/sheet';
import { WEEKDAYS_SHORT } from '@/i18n/plan';

export type Situation = 'bought' | 'order' | 'asked' | 'missing' | 'missed' | 'sunday' | 'noplan' | 'fresh';

const TIMES: readonly [number, string][] = [[8 * 60, 'Morning'], [13 * 60, 'Lunch time'], [19 * 60, 'Evening'], [22 * 60, 'After dinner']];
const SITUATIONS: readonly [Situation, string][] = [
  ['bought', 'Groceries bought'],
  ['order', 'Plan made, not ordered yet'],
  ['asked', 'Just back from Instamart'],
  ['missing', 'Something was out of stock'],
  ['missed', 'Skipped lunch (17:00)'],
  ['sunday', 'Last day, time for next week'],
  ['noplan', 'Back after a break, no plan'],
  ['fresh', 'Fresh plan, nothing done today'],
];

const pill = (on: boolean) => ({ background: on ? 'var(--color-ink)' : 'var(--color-card)', color: on ? 'var(--color-paper)' : 'var(--color-ink)' });
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export function DevPanel({ days, iso, minutes, overridden, onClock, onReal, onSituation, onClose }: {
  /** The household's week, which can start on any weekday, and today in it. */
  days: readonly string[];
  iso: string;
  minutes: number;
  overridden: boolean;
  onClock: (iso: string, minutes: number) => void;
  onReal: () => void;
  onSituation: (s: Situation) => void;
  onClose: () => void;
}) {
  return (
    <Sheet label="Dev: try different moments" onClose={onClose} className="flex max-h-[calc(100%-24px)] flex-col rounded-t-[34px] bg-sheet px-5 pt-[22px]" style={{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }}>
      {(grab) => (
        <>
          <div {...grab} className="flex items-center gap-3">
            <div className="min-w-0 flex-1 basis-0">
              <h2 className="m-0 text-[22px] font-extrabold tracking-[-0.7px]">Try different moments</h2>
              <div className="mt-1 text-[13px] text-muted">Development only. {overridden ? `Clock set to ${WEEKDAYS_SHORT[weekdayOfIso(iso)]} ${hhmm(minutes)}.` : 'Real clock.'}</div>
            </div>
            <CloseButton onClose={onClose} />
          </div>
          <div className="wp-scroll mt-3 min-h-0 overflow-y-auto">
            {/* Everything goes: name, answers, plan, orders. The way to test the app as a new user. */}
            <button
              type="button"
              onClick={() => {
                clearProfile();
                clearDraft();
                appStore.clear();
                setDevClock(null);
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                window.location.assign('/');
              }}
              className="mb-2 min-h-[56px] w-full rounded-[25px] border-0 bg-ink px-5 py-2 text-left text-[14px] font-bold text-paper"
            >
              Start again as a new user
              <span className="block text-[12px] font-medium opacity-70">Clears your name, answers, plan and orders</span>
            </button>
            {/* A full reload on purpose: the intro starts from a fresh page. */}
            {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination */}
            <button type="button" onClick={() => window.location.assign('/?intro')} className="mb-4 min-h-[56px] w-full rounded-[25px] border-0 bg-card px-5 py-2 text-left text-[14px] font-bold text-ink">
              Replay only the welcome screens
              <span className="block text-[12px] font-medium text-muted">Keeps your answers, so the questions are skipped</span>
            </button>
            <div className="text-[15px] font-bold">Day</div>
            <div className="mt-2 grid grid-cols-7 gap-1">
              {days.map((d) => (
                <button key={d} type="button" aria-pressed={d === iso} onClick={() => onClock(d, minutes)} className="h-11 rounded-[22px] border-0 text-[13px] font-bold" style={pill(d === iso)}>{WEEKDAYS_SHORT[weekdayOfIso(d)]}</button>
              ))}
            </div>
            <div className="mt-4 text-[15px] font-bold">Time</div>
            <div className="mt-2 grid grid-cols-2 gap-[7px]">
              {TIMES.map(([m, label]) => (
                <button key={m} type="button" aria-pressed={m === minutes} onClick={() => onClock(iso, m)} className="h-12 rounded-[24px] border-0 text-[14px] font-bold" style={pill(m === minutes)}>{`${label} (${hhmm(m)})`}</button>
              ))}
            </div>
            <label className="mt-2 flex h-12 items-center gap-3 text-[14px] font-semibold">
              Exact time
              <input type="time" value={hhmm(minutes)} onChange={(e) => { const [h, m] = e.target.value.split(':').map(Number); if (Number.isFinite(h) && Number.isFinite(m)) onClock(iso, h! * 60 + m!); }} className="h-11 rounded-[14px] border-0 bg-card px-3 text-[16px]" />
            </label>
            <button type="button" onClick={onReal} className="h-11 rounded-[22px] border-0 bg-card px-4 text-[14px] font-bold">Use the real clock</button>
            <div className="mt-4 text-[15px] font-bold">What’s going on</div>
            <div className="mt-2 flex flex-col gap-[7px]">
              {SITUATIONS.map(([s, label]) => (
                <button key={s} type="button" onClick={() => onSituation(s)} className="h-[50px] rounded-[25px] border-0 bg-card px-5 text-left text-[14px] font-bold text-ink">{label}</button>
              ))}
            </div>
          </div>
        </>
      )}
    </Sheet>
  );
}
