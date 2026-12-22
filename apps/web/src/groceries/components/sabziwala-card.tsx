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
    <div className="gr-in mt-[6px] rounded-[28px] bg-[#B8E0A8] p-[18px]">
      <div className="flex h-[46px] flex-wrap gap-[6px] overflow-hidden">
        {buying.slice(0, 6).map((i) => (
          <GroceryIcon key={i.id} icon={i.icon} size={46} radius={16} tint="rgba(255,255,255,0.6)" />
        ))}
      </div>
      <div className="mt-[14px] text-[19px] leading-[1.2] font-extrabold tracking-[-0.5px]">{gt('local.title', { items: items(buying.length) })}</div>
      <div className="mt-1 text-[14px] leading-[1.4] text-[#2B4030]">{gt('local.body')}</div>
      <div className="mt-[14px] flex gap-2">
        <button type="button" onClick={onSend} className="h-12 rounded-[24px] border-0 bg-[#14140F] px-[22px] text-[15px] font-bold text-[#EFEDE7]">
          {gt('local.send')}
        </button>
        <button type="button" onClick={onPutBack} className="h-12 rounded-[24px] border-0 bg-[rgba(255,255,255,0.6)] px-[18px] text-[15px] font-bold text-[#14140F]">
          {gt('local.back')}
        </button>
      </div>
    </div>
  );
}
