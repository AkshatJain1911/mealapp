import { gt } from '@/i18n/groceries';

/** Less, how much, more: a pack at a time. The amount itself is shown, so what + does is never a guess. */
export function PackStepper({ amount, item, onLess, onPlus }: { amount: string; item: string; onLess: () => void; onPlus: () => void }) {
  const button = 'press-pop grid h-11 w-9 shrink-0 place-items-center border-0 bg-transparent p-0 text-[19px] font-semibold text-inherit';
  return (
    <div className="flex h-11 shrink-0 items-center rounded-full bg-(--a-soft,rgb(255_255_255/0.1))">
      <button type="button" onClick={onLess} aria-label={`${gt('row.less')}, ${item}`} className={button}>&minus;</button>
      <span key={amount} aria-live="polite" className="amount-pop line-clamp-2 max-w-[78px] min-w-[46px] text-center text-[13px] leading-[1.3] font-bold tabular-nums">{amount}</span>
      <button type="button" onClick={onPlus} aria-label={`${gt('row.more')}, ${item}`} className={button}>+</button>
    </div>
  );
}
