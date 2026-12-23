import { formatPaise } from '@/i18n';
import { gt } from '@/i18n/groceries';
import type { GroceryItem } from '../types';
import { Aisle } from './aisle';

/** Oil, salt, masalas: the week uses them, but they start left out. Tapping one writes it into the list. */
export function BasicsCard({ basics, on, priceOf, onToggle }: {
  basics: readonly GroceryItem[];
  on: (id: string) => boolean;
  /** At the selected app, paise; null when not known. */
  priceOf: (id: string) => number | null;
  onToggle: (id: string) => void;
}) {
  if (!basics.length) return null;
  return (
    <Aisle id="basics" title={gt('basics.title')}>
      <p className="-mt-3 mb-2 px-1 text-[13px] leading-[1.45] text-muted">{gt('basics.body')}</p>
      <div className="flex flex-wrap items-center gap-x-4 px-1">
        {basics.map((b) => {
          const ticked = on(b.id);
          const price = priceOf(b.id);
          return (
            <button key={b.id} type="button" onClick={() => onToggle(b.id)} aria-pressed={ticked} className="flex min-h-[46px] items-center gap-[7px] border-0 bg-transparent p-0 text-left">
              <span data-cart-src={b.id} aria-hidden="true" className={`gr-t grid size-[22px] shrink-0 place-items-center rounded-full ${ticked ? 'bg-coriander text-coriander-ink' : 'bg-ink/12 text-ink'}`}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d={ticked ? 'M4 12.500 9.500 18 20 6.500' : 'M12 4v16M4 12h16'} />
                </svg>
              </span>
              <span className={`gr-t text-[17px] font-medium tracking-[-0.5px] ${ticked ? 'text-ink' : 'text-ink/60'}`}>{b.name}</span>
              {ticked && price !== null ? <span className="text-[11.5px] font-semibold text-ink/85 tabular-nums">{formatPaise(price)}</span> : null}
            </button>
          );
        })}
      </div>
    </Aisle>
  );
}
