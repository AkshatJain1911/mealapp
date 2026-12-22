import { pt } from '@/i18n/plan';
import { mealDiscs } from '../plate';
import type { RowModel } from '../view';
import { ExpandCard } from './expand-card';
import { ChevronIcon, SwapIcon } from './icons';
import { MiniPlate } from './mini-plate';
import { Plate } from './thali';

/**
 * Breakfast, snack or dinner. A tap opens it into a card and another closes it; the arrows
 * swap the dish either way. A meal that isn't being cooked is greyed, and a tap adds it back.
 */
export function MealRow({ row, open, color, onToggle, onPress }: {
  row: RowModel;
  open: boolean;
  /** The day's colour, as on the lunch card. */
  color: string;
  onToggle: () => void;
  onPress: (row: RowModel, focusKey: string) => void;
}) {
  const { card, plate } = row;
  if (!card || !plate) {
    return (
      <button
        type="button"
        data-focus-key={row.focusKey}
        onClick={() => onPress(row, row.focusKey)}
        className="box-border flex w-full items-center gap-[14px] rounded-[26px] border-0 bg-white py-3 pr-[14px] pl-3 text-left text-[#14140F]"
      >
        <RowBody row={row} />
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-[#EFEDE7]"><SwapIcon /></span>
      </button>
    );
  }

  const swap = () => onPress(row, row.focusKey);
  const swapLabel = pt('swap.title', { dish: row.name });
  return (
    <ExpandCard
      open={open} color={color} label={`${row.label}: ${row.name}. ${row.meta}`} onToggle={onToggle}
      closed={<>
        <RowBody row={row} />
        <button
          type="button" aria-label={swapLabel} data-focus-key={open ? undefined : row.focusKey} onClick={swap}
          className="pointer-events-auto relative flex size-[34px] shrink-0 items-center justify-center rounded-full border-0 bg-[#EFEDE7] before:absolute before:-inset-[7px] before:content-['']"
        >
          <SwapIcon />
        </button>
      </>}
      opened={<>
        <div className="min-w-0 flex-1 basis-0">
          <div className="flex items-center gap-[5px] whitespace-nowrap text-[13px] font-semibold text-[#3F3F36]">
            {card.label}
            <ChevronIcon className="shrink-0 rotate-180" />
          </div>
          <button
            type="button" data-focus-key={open ? row.focusKey : undefined} aria-label={swapLabel} onClick={swap}
            className="pointer-events-auto mt-2 -ml-2 flex min-h-[52px] w-[calc(100%+8px)] items-center gap-[9px] rounded-[18px] border-0 bg-[rgba(255,255,255,0.55)] px-2 py-[6px] text-left text-[#14140F]"
          >
            <span aria-hidden="true" className="box-border size-[14px] shrink-0 rounded-full border-2 border-white" style={{ background: plate.dish.color }} />
            <span className="min-w-0 flex-1 basis-0 text-[16px] leading-[1.2] font-bold tracking-[-0.4px]">{row.name}</span>
            <SwapIcon className="shrink-0" />
          </button>
          {card.detail && <div className="mt-[10px] text-[13px] leading-[1.4] text-[#3F3F36]">{card.detail}</div>}
        </div>
        <Plate discs={mealDiscs(plate.dish, card.base, 148)} size={148} ring animate />
      </>}
    />
  );
}

function RowBody({ row }: { row: RowModel }) {
  return (
    <>
      <MiniPlate dish={row.plate?.dish ?? null} carry={row.plate?.carry} size={60} background={row.plate ? '#14140F' : '#DEDCD4'} />
      <span className="min-w-0 flex-1 basis-0" aria-hidden={row.card ? true : undefined}>
        <span className="flex items-center gap-[5px] text-[13px] font-semibold text-[#5A5A50]">
          {row.label}
          {row.card && <ChevronIcon className="shrink-0" />}
        </span>
        <span className="mt-px block text-[17px] leading-[1.25] font-bold tracking-[-0.4px]">{row.name}</span>
        <span className="mt-[2px] block text-[13px] text-[#5A5A50]">{row.meta}</span>
      </span>
    </>
  );
}
