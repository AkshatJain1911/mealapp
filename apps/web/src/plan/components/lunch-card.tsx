import { pt } from '@/i18n/plan';
import type { LunchModel } from '../view';
import { SwapIcon } from './icons';
import { Thali } from './thali';

/** The thali lunch. Dal and sabzi are separate buttons, so each is swapped on its own. */
export function LunchCard({ day, model, color, onSwap }: {
  day: number;
  model: LunchModel;
  color: string;
  onSwap: (slot: 'dal' | 'sabzi', focusKey: string) => void;
}) {
  return (
    <div className="rounded-[30px] py-[18px] pr-4 pl-5" style={{ background: color }}>
      <div className="flex items-center gap-[10px]">
        <div className="min-w-0 flex-1 basis-0">
          <div className="text-[13px] font-semibold text-[#3F3F36]">{pt('lunch.label', { mins: model.mins })}</div>
          <div className="mt-2 flex flex-col gap-[6px]">
            {model.items.map((i) => {
              const key = `${day}:${i.slot}`;
              return (
                <button
                  key={i.slot}
                  type="button"
                  data-focus-key={key}
                  onClick={() => onSwap(i.slot, key)}
                  className="-ml-2 flex min-h-[52px] items-center gap-[9px] rounded-[18px] border-0 bg-[rgba(255,255,255,0.55)] px-2 py-[6px] text-left text-[#14140F]"
                >
                  <span aria-hidden="true" className="box-border size-[14px] shrink-0 rounded-full border-2 border-white" style={{ background: i.dish.color }} />
                  <span className="min-w-0 flex-1 basis-0 text-[16px] leading-[1.2] font-bold tracking-[-0.4px]">{i.dish.name}</span>
                  <SwapIcon className="shrink-0" />
                </button>
              );
            })}
          </div>
          <div className="mt-[10px] text-[13px] leading-[1.4] text-[#3F3F36]">{model.sides}</div>
        </div>
        <Thali dishes={model.dishes} size={148} ring animate />
      </div>
    </div>
  );
}
