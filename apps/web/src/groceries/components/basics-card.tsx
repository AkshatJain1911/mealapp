import { formatPaise } from '@/i18n';
import { gt } from '@/i18n/groceries';
import type { GroceryItem } from '../types';

/** Oil, salt, masalas: the week uses them, but they start unticked. Tapping one adds it to the cart. */
export function BasicsCard({ basics, on, priceOf, onToggle }: {
  basics: readonly GroceryItem[];
  on: (id: string) => boolean;
  /** At the selected app, paise; null when not known. */
  priceOf: (id: string) => number | null;
  onToggle: (id: string) => void;
}) {
  if (!basics.length) return null;
  return (
    <section className="mt-7 rounded-[30px] bg-card px-[18px] py-5">
      <h2 className="m-0 text-[20px] font-extrabold tracking-[-0.6px]">{gt('basics.title')}</h2>
      <p className="mt-1 mb-0 text-[14px] leading-[1.4] text-muted">{gt('basics.body')}</p>
      <div className="mt-[14px] flex flex-wrap gap-[7px]">
        {basics.map((b) => {
          const ticked = on(b.id);
          const price = priceOf(b.id);
          return (
            <button
              key={b.id}
              data-cart-src={b.id}
              type="button"
              onClick={() => onToggle(b.id)}
              aria-pressed={ticked}
              className="gr-t h-11 rounded-[22px] border-0 px-[15px] text-[14px] font-bold"
              style={{ background: ticked ? 'var(--color-ink)' : 'var(--color-card)', color: ticked ? 'var(--color-paper)' : 'var(--color-ink)' }}
            >
              {b.name}
              {ticked && price !== null ? ` ${formatPaise(price)}` : ''}
            </button>
          );
        })}
      </div>
    </section>
  );
}
