import { gt, items } from '@/i18n/groceries';
import { GROCERY_PHOTOS } from '../grocery-photos';
import type { GroceryItem } from '../types';

/** Veg and fruit taken out of the cart for the sabziwala: a Hindi list to send, or put them back. */
export function SabziwalaCard({ buying, onSend, onPutBack }: {
  buying: readonly GroceryItem[];
  onSend: () => void;
  onPutBack: () => void;
}) {
  return (
    <div className="gr-in px-1 pb-2">
      <div className="flex h-[38px] pl-[8px]">
        {buying.filter((i) => i.id in GROCERY_PHOTOS).slice(0, 9).map((i) => (
          // eslint-disable-next-line @next/next/no-img-element -- already the size it is shown at
          <img key={i.id} src={GROCERY_PHOTOS[i.id]!.src} alt="" className="-ml-[8px] size-[38px] rounded-full object-cover shadow-[0_0_0_2.5px_var(--a-bg)]" />
        ))}
      </div>
      <div className="mt-3 text-[21px] leading-[1.2] font-medium tracking-[-0.7px]">{gt('local.title', { items: items(buying.length) })}</div>
      <div className="mt-1 text-[13px] leading-[1.45] opacity-80">{gt('local.body')}</div>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onSend} className="h-11 rounded-full border-0 bg-(--a-ink) px-5 text-[14px] font-semibold text-(--a-bg)">{gt('local.send')}</button>
        <button type="button" onClick={onPutBack} className="h-11 rounded-full border-0 bg-(--a-soft) px-5 text-[14px] font-semibold text-(--a-ink)">{gt('local.back')}</button>
      </div>
    </div>
  );
}
