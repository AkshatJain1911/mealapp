import { gt, items } from '@/i18n/groceries';
import type { GroceryItem } from '../types';
import { GroceryIcon } from './grocery-icon';

/** Veg and fruit taken out of the cart for the sabziwala: a Hindi list to send, or put them back. */
export function SabziwalaCard({ buying, onSend, onPutBack }: {
  buying: readonly GroceryItem[];
  onSend: () => void;
  onPutBack: () => void;
}) {
  return (
    <div className="gr-in mt-[6px] glass rounded-[28px] p-[18px]">
      <div className="flex h-[46px] flex-wrap gap-[6px] overflow-hidden">
        {buying.slice(0, 6).map((i) => (
          <GroceryIcon key={i.id} id={i.id} icon={i.icon} size={46} radius={16} tint={i.tint} />
        ))}
      </div>
      <div className="mt-[14px] text-[19px] leading-[1.2] font-extrabold tracking-[-0.5px]">{gt('local.title', { items: items(buying.length) })}</div>
      <div className="mt-1 text-[14px] leading-[1.4] text-muted">{gt('local.body')}</div>
      <div className="mt-[14px] flex gap-2">
        <button type="button" onClick={onSend} className="h-12 rounded-[24px] border-0 bg-ink px-[22px] text-[15px] font-bold text-paper">
          {gt('local.send')}
        </button>
        <button type="button" onClick={onPutBack} className="h-12 rounded-[24px] border-0 bg-card px-[18px] text-[15px] font-bold text-ink">
          {gt('local.back')}
        </button>
      </div>
    </div>
  );
}
