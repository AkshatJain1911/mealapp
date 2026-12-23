import type { LunchModel } from '../view';
import { ExpandCard } from './expand-card';
import { ChevronIcon, SwapIcon } from './icons';
import { Thali } from './thali';

/**
 * The main meal: a row like the others until tapped, then its thali. Dal and sabzi are separate buttons,
 * so each is swapped on its own; that is why the closed row has an arrow to open it, not a swap button.
 */
export function LunchCard({ day, model, color, open, onToggle, onSwap }: {
  day: number;
  model: LunchModel;
  color: string;
  open: boolean;
  onToggle: () => void;
  onSwap: (slot: 'dal' | 'sabzi', focusKey: string) => void;
}) {
  const { row } = model;
  return (
    <ExpandCard
      open={open} color={color} label={`${row.label}: ${row.name}. ${row.meta}`} onToggle={onToggle}
      closed={<>
        <Thali dishes={model.dishes} size={60} clip />
        <span className="min-w-0 flex-1 basis-0" aria-hidden="true">
          <span className="block text-[13px] font-semibold text-[#5A5A50]">{row.label}</span>
          <span className="mt-px block text-[17px] leading-[1.25] font-bold tracking-[-0.4px]">{row.name}</span>
          <span className="mt-[2px] block text-[13px] text-[#5A5A50]">{row.meta}</span>
        </span>
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-[#EFEDE7]"><ChevronIcon /></span>
      </>}
      opened={<>
        <div className="min-w-0 flex-1 basis-0">
          <div className="flex items-center gap-[5px] whitespace-nowrap text-[13px] font-semibold text-[#3F3F36]">
            {model.label}
            <ChevronIcon className="shrink-0 rotate-180" />
          </div>
          <div className="mt-2 flex flex-col gap-[6px]">
            {model.items.map((i) => {
              const key = `${day}:${i.slot}`;
              return (
                <button
                  key={i.slot}
                  type="button"
                  data-focus-key={key}
                  onClick={() => onSwap(i.slot, key)}
                  className="pointer-events-auto -ml-2 flex min-h-[52px] items-center gap-[9px] rounded-[18px] border-0 bg-[rgba(255,255,255,0.55)] px-2 py-[6px] text-left text-[#14140F]"
                >
                  <span aria-hidden="true" className="box-border size-[14px] shrink-0 rounded-full border-2 border-white" style={{ background: i.dish.color }} />
                  <span className="min-w-0 flex-1 basis-0 text-[16px] leading-[1.2] font-bold tracking-[-0.4px]">{i.dish.name}</span>
                  <SwapIcon className="shrink-0" />
                </button>
              );
            })}
          </div>
          {model.sides && <div className="mt-[10px] text-[13px] leading-[1.4] text-[#3F3F36]">{model.sides}</div>}
        </div>
        <Thali dishes={model.dishes} size={148} ring animate />
      </>}
    />
  );
}
