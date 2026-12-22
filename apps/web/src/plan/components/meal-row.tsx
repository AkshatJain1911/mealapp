import type { RowModel } from '../view';
import { SwapIcon } from './icons';
import { MiniPlate } from './mini-plate';

/** Breakfast, snack or dinner, or a meal that isn't being cooked (greyed, tap to add it back). */
export function MealRow({ row, onPress }: { row: RowModel; onPress: (row: RowModel, focusKey: string) => void }) {
  return (
    <button
      type="button"
      data-focus-key={row.focusKey}
      onClick={() => onPress(row, row.focusKey)}
      className="box-border flex w-full items-center gap-[14px] rounded-[26px] border-0 bg-white py-3 pr-[14px] pl-3 text-left text-[#14140F]"
    >
      <MiniPlate dish={row.plate?.dish ?? null} carry={row.plate?.carry} size={60} background={row.plate ? '#14140F' : '#DEDCD4'} />
      <span className="min-w-0 flex-1 basis-0">
        <span className="block text-[13px] font-semibold text-[#5A5A50]">{row.label}</span>
        <span className="mt-px block text-[17px] leading-[1.25] font-bold tracking-[-0.4px]">{row.name}</span>
        <span className="mt-[2px] block text-[13px] text-[#5A5A50]">{row.meta}</span>
      </span>
      <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-[#EFEDE7]">
        <SwapIcon />
      </span>
    </button>
  );
}
