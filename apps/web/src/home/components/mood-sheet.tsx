'use client';

import { ht } from '@/i18n/home';
import { CloseButton, Sheet } from '@/plan/components/sheet';
import { MOODS, type Mood } from '../dishes';
import type { PlateOf } from '../plate';
import { Plate } from './plate';

export interface ChoiceRow {
  key: string;
  name: string;
  meta: string;
  plate: PlateOf;
  right: string;
  onPick: () => void;
}

export interface ChoiceGroup {
  title: string;
  note: string;
  rows: ChoiceRow[];
}

/** "Not feeling this?": swap with another day, cook from what's at home, something new, or eat out. */
export function MoodSheet({ title, mood, onMood, groups, onEatOut, onClose }: {
  title: string;
  mood: Mood;
  onMood: (m: Mood) => void;
  groups: ChoiceGroup[];
  onEatOut: (() => void) | null;
  onClose: () => void;
}) {
  return (
    <Sheet
      label={title}
      onClose={onClose}
      className="flex h-[min(744px,calc(100%-24px))] flex-col rounded-t-[34px] bg-[#EFEDE7] pt-[22px]"
    >
      {(grab) => (
        <>
          <div {...grab} className="flex items-center gap-3 pr-4 pl-[22px]">
            <h2 className="m-0 flex-1 basis-0 text-[26px] leading-[1.12] font-extrabold tracking-[-1px]">{title}</h2>
            <CloseButton onClose={onClose} />
          </div>
          <div role="group" aria-label={ht('sheet.moods')} className="flex shrink-0 gap-[7px] px-[22px] pt-[14px] pb-1">
            {MOODS.map((m) => {
              const on = m === mood;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onMood(m)}
                  className="h-11 rounded-[22px] border-0 px-4 text-[14px] font-bold"
                  style={{ background: on ? '#14140F' : '#FFFFFF', color: on ? '#EFEDE7' : '#14140F' }}
                >
                  {ht(`mood.${m}`)}
                </button>
              );
            })}
          </div>
          <div className="wp-scroll min-h-0 flex-1 basis-0 overflow-y-auto overscroll-contain px-4" style={{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}>
            {groups.map((g) => (
              <section key={g.title} className="mt-4">
                <h3 className="mx-[6px] my-0 text-[17px] font-extrabold tracking-[-0.4px]">{g.title}</h3>
                <p className="mx-[6px] mt-px mb-2 text-[13px] leading-[1.4] text-[#5A5A50]">{g.note}</p>
                <div className="flex flex-col gap-[6px]">
                  {g.rows.map((o) => (
                    <button
                      key={o.key}
                      type="button"
                      onClick={o.onPick}
                      className="box-border flex min-h-[70px] w-full items-center gap-[13px] rounded-[24px] border-0 bg-white py-2 pr-4 pl-[10px] text-left text-[#14140F]"
                    >
                      <Plate of={o.plate} size={52} />
                      <span className="min-w-0 flex-1 basis-0">
                        <span className="block text-[17px] leading-[1.25] font-bold tracking-[-0.4px]">{o.name}</span>
                        <span className="mt-[2px] block text-[13px] text-[#5A5A50]">{o.meta}</span>
                      </span>
                      {o.right && <span className="shrink-0 text-[14px] font-bold text-[#2C5233]">{o.right}</span>}
                    </button>
                  ))}
                </div>
              </section>
            ))}
            {onEatOut && (
              <button type="button" onClick={onEatOut} className="mt-4 min-h-[60px] w-full rounded-[30px] border-2 border-solid border-[#D3D0C6] bg-transparent text-[16px] font-bold text-[#14140F]">
                {ht('eat_out')}
              </button>
            )}
          </div>
        </>
      )}
    </Sheet>
  );
}
