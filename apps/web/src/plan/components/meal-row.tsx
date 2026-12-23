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
export function MealRow({ row, open, onToggle, onPress }: {
  row: RowModel;
  open: boolean;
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
        className="box-border flex w-full items-center gap-[14px] bg-card rounded-[28px] border-0 py-3 pr-[14px] pl-3 text-left text-ink"
      >
        <RowBody row={row} />
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-paper"><SwapIcon /></span>
      </button>
    );
  }

  const swap = () => onPress(row, row.focusKey);
  const swapLabel = pt('swap.title', { dish: row.name });
  return (
    <ExpandCard
      open={open} label={`${row.label}: ${row.name}. ${row.meta}`} onToggle={onToggle}
      closed={<>
        <RowBody row={row} />
        <button
          type="button" aria-label={swapLabel} data-focus-key={open ? undefined : row.focusKey} onClick={swap}
          className="pointer-events-auto relative flex size-[34px] shrink-0 items-center justify-center rounded-full border-0 bg-paper before:absolute before:-inset-[7px] before:content-['']"
        >
          <SwapIcon />
        </button>
      </>}
      opened={<>
        <div className="min-w-0 flex-1 basis-0">
          <div className="flex items-center gap-[5px] whitespace-nowrap text-[13px] font-semibold text-soft">
            {card.label}
            <ChevronIcon className="shrink-0 rotate-180" />
          </div>
          <button
            type="button" data-focus-key={open ? row.focusKey : undefined} aria-label={swapLabel} onClick={swap}
            className="pointer-events-auto mt-2 flex min-h-[52px] w-full items-center gap-[9px] rounded-[18px] border-0 bg-paper px-3 py-[6px] text-left text-ink"
          >
            <span aria-hidden="true" className="box-border size-[14px] shrink-0 rounded-full border-2 border-white" style={{ background: plate.dish.color }} />
            <span className="min-w-0 flex-1 basis-0 text-[16px] leading-[1.2] font-bold tracking-[-0.4px]">{row.name}</span>
            <SwapIcon className="shrink-0" />
          </button>
          {card.detail && <div className="mt-[10px] text-[13px] leading-[1.4] text-soft">{card.detail}</div>}
        </div>
        <span className={`transition-transform duration-500 ease-[cubic-bezier(0.2,1.2,0.4,1)] motion-reduce:transition-none ${open ? '' : '-rotate-90 scale-75'}`}>
          <Plate discs={mealDiscs(plate.dish, card.base, 148)} size={148} ring animate />
        </span>
      </>}
    />
  );
}

function RowBody({ row }: { row: RowModel }) {
  return (
    <>
      <MiniPlate dish={row.plate?.dish ?? null} carry={row.plate?.carry} size={60} />
      <span className="min-w-0 flex-1 basis-0" aria-hidden={row.card ? true : undefined}>
        <span className="flex items-center gap-[5px] text-[13px] font-semibold text-muted">
          {row.label}
          {row.card && <ChevronIcon className="shrink-0" />}
        </span>
        <span className="mt-px block text-[17px] leading-[1.25] font-bold tracking-[-0.4px]">{row.name}</span>
        <span className="mt-[2px] block text-[13px] text-muted">{row.meta}</span>
      </span>
    </>
  );
}
