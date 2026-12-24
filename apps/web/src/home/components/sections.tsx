import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import type { Diet } from '@mealapp/core';
import { GROCERY_PHOTOS } from '@/groceries/grocery-photos';
import { ht } from '@/i18n/home';
import { wt } from '@/i18n/want';
import { DISH_PHOTOS } from '@/plan/food-looks';
import type { PlanDish } from '@/plan/types';
import { ingredientName } from '../dishes';
import { Btn, type TaskButton } from './cards';
import { Go } from './go';
import { Icon } from './icons';
import { Mosaic } from './mosaic';

/** One part of the page: it rises in the first time it is scrolled to. */
export function Part({ title, href, children }: { title?: string; href?: string; children: ReactNode }) {
  const head = title && <h2 className="m-0 text-[20px] leading-[1.2] font-semibold tracking-[-0.6px]">{title}</h2>;
  return (
    <m.section initial={{ opacity: 0, y: 26 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }} transition={{ duration: 0.5, ease: [0.2, 0.9, 0.3, 1] }} className="mt-8">
      {head && (href
        ? <Go href={href} className="mb-3 flex min-h-8 items-center justify-between px-5 text-ink no-underline">{head}<Icon name="arrow" size={19} /></Go>
        : <div className="mb-3 flex min-h-8 items-center px-5">{head}</div>)}
      {children}
    </m.section>
  );
}

/** Opens "Want something specific?", suggesting one thing after another. */
export function SearchBar({ diet }: { diet: Diet }) {
  const still = useReducedMotion();
  const words = [ht('search.light'), ...(diet === 'nonveg' ? [ht('search.fish')] : []), ht('search.paneer'), ht('search.protein'), ht('search.jain')];
  const [i, setI] = useState(0);
  useEffect(() => {
    if (still) return;
    const t = window.setInterval(() => setI((n) => n + 1), 2600);
    return () => window.clearInterval(t);
  }, [still]);
  return (
    <Go href="/want" aria-label={wt('card.title')} className="mx-5 flex h-[52px] items-center gap-3 rounded-full bg-[#1E1E1B] px-[18px] text-[15px] text-muted no-underline max-[374px]:h-[46px]">
      <Icon name="search" size={20} />
      <span>{ht('search.try')}</span>
      <span className="relative -ml-2 h-6 flex-1 overflow-hidden">
        <AnimatePresence initial={false}>
          <m.span key={i} initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -22, opacity: 0 }} transition={{ duration: 0.35 }} className="absolute inset-0 leading-6 font-semibold text-ink">{words[i % words.length]}</m.span>
        </AnimatePresence>
      </span>
    </Go>
  );
}

/** What is left to buy, and the way to Groceries. `have`: "I have everything". */
export function ShopPanel({ title, sub, items, order, have }: { title: string; sub: string; items: readonly string[]; order: TaskButton; have: TaskButton | null }) {
  const photos = items.filter((id) => GROCERY_PHOTOS[id]).slice(0, 12);
  return (
    <section className="mx-3 overflow-hidden rounded-[32px] bg-[#1D5A33] py-5">
      <div className="flex items-center justify-between gap-3 px-5">
        <div className="min-w-0">
          <h2 className="m-0 text-[21px] leading-[1.2] font-semibold tracking-[-0.6px] max-[374px]:text-[18px]">{title}</h2>
          <p className="mt-[2px] mb-0 text-[13px] leading-[1.35] text-white/80">{sub}</p>
        </div>
        <Btn b={order} className={`h-[46px] rounded-full px-[18px] text-[14px] font-semibold whitespace-nowrap ${items.length ? 'bg-cta text-cta-ink' : 'bg-black/25 text-ink'}`} />
      </div>
      {photos.length > 0 && (
        <div aria-hidden="true" className="wp-scroll mt-4 flex gap-3 overflow-x-auto px-5">
          {photos.map((id, n) => (
            <span key={id} className="w-[70px] shrink-0 text-center">
              <m.img src={GROCERY_PHOTOS[id]!.src} alt="" draggable={false} initial={{ y: -50, rotate: -50, opacity: 0 }} whileInView={{ y: 0, rotate: 0, opacity: 1 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 230, damping: 15, delay: Math.min(n, 5) * 0.07 }} className="size-[70px] rounded-full object-cover" />
              <span className="mt-[7px] block truncate text-[12.5px] font-medium text-white/90 first-letter:uppercase">{ingredientName(id)}</span>
            </span>
          ))}
        </div>
      )}
      {have && <Btn b={have} className="mt-3 -mb-2 ml-2 h-11 bg-transparent px-3 text-[14px] font-semibold text-ink" />}
    </section>
  );
}

export interface Idea {
  dish: PlanDish;
  photos: readonly string[];
  meta: string;
  onPick: () => void;
}

/** Other dinners for tonight: a tap makes the change (with Undo). */
export const Ideas = ({ ideas }: { ideas: readonly Idea[] }) => (
  <div className="wp-scroll flex gap-3 overflow-x-auto px-5">
    {ideas.map((x) => (
      <button key={x.dish.id} type="button" onClick={x.onPick} className="press-pop flex w-[142px] shrink-0 flex-col items-start border-0 bg-transparent p-0 text-left text-ink">
        <Mosaic photos={DISH_PHOTOS[x.dish.id] ? x.photos.slice(0, 1) : x.photos} zoom={1} className="h-[142px] w-full rounded-[26px]" />
        <span className="mt-[9px] line-clamp-2 text-[15px] leading-[1.22] font-semibold tracking-[-0.3px]">{x.dish.name}</span>
        <span className="mt-[2px] block text-[13px] text-muted">{x.meta}</span>
      </button>
    ))}
  </div>
);

export interface OnRow {
  id: string;
  text: string;
  onOff: () => void;
}

const MOODS: readonly { label: string; photo: string; href: string; for?: readonly Diet[]; without?: true }[] = [
  { label: wt('chip.fish'), photo: 'fish', href: '/want?food=fish', for: ['nonveg'] },
  { label: wt('chip.chicken'), photo: 'chicken-curry', href: '/want?food=chicken', for: ['nonveg'] },
  { label: wt('chip.paneer'), photo: 'palak-paneer', href: '/want?food=paneer' },
  { label: wt('chip.egg'), photo: 'eggs', href: '/want?food=egg', for: ['egg', 'nonveg'] },
  { label: wt('chip.light'), photo: 'moong-dal-khichdi', href: '/want?way=light' },
  { label: wt('chip.protein'), photo: 'rajma', href: '/want?way=protein' },
  { label: wt('chip.jain'), photo: 'onion', href: '/want?way=jain', without: true },
  { label: wt('chip.vrat'), photo: 'potato', href: '/want?way=vrat' },
];

/** What is on (a way of eating, "Every Friday"), what still needs a choice, and pictures that go straight to a result. */
export function Moods({ diet, on, choice }: { diet: Diet; on: readonly OnRow[]; choice: { n: number; href: string } | null }) {
  return (
    <>
      {(on.length > 0 || (choice && choice.n > 0)) && (
        <div className="mb-4 flex flex-col gap-2 px-5">
          {on.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-[10px] rounded-[24px] bg-[#1E1E1B] py-[9px] pr-[9px] pl-[18px]">
              <span className="text-[14px] leading-[1.3] font-semibold">{r.text}</span>
              <button type="button" onClick={r.onOff} className="h-11 shrink-0 rounded-full border-0 bg-[#30302C] px-4 text-[14px] font-semibold whitespace-nowrap text-ink">{wt('card.off')}</button>
            </div>
          ))}
          {choice && choice.n > 0 && (
            <Go href={choice.href} className="flex min-h-[50px] items-center justify-between gap-[10px] rounded-[24px] bg-note px-[18px] py-2 text-[14px] font-semibold text-note-ink no-underline">
              {wt(choice.n === 1 ? 'card.choice.one' : 'card.choice.other', { n: choice.n })}
              <Icon name="arrow" size={17} />
            </Go>
          )}
        </div>
      )}
      <div className="wp-scroll flex gap-[14px] overflow-x-auto px-5">
        {MOODS.filter((x) => !x.for || x.for.includes(diet)).map((x) => (
          <Go key={x.href} href={x.href} className="press-pop w-[78px] shrink-0 text-center text-[13px] leading-[1.25] font-semibold text-ink no-underline">
            <span className="relative mx-auto mb-2 block size-[74px]">
              {/* eslint-disable-next-line @next/next/no-img-element -- already the size it is shown at */}
              <img src={(DISH_PHOTOS[x.photo] ?? GROCERY_PHOTOS[x.photo])!.src} alt="" loading="lazy" draggable={false} className={`size-full rounded-full object-cover ${x.without ? 'opacity-50' : ''}`} />
              {x.without && <span aria-hidden="true" className="absolute top-1/2 left-1/2 h-1 w-[102%] -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-cta" />}
            </span>
            {x.label}
          </Go>
        ))}
      </div>
    </>
  );
}

export interface AheadDay {
  href: string;
  label: string;
  name: string;
  dinner: string | null;
  photos: readonly string[];
}

export const NextDays = ({ days }: { days: readonly AheadDay[] }) => (
  <div className="flex flex-col gap-1 px-5">
    {days.map((x) => (
      <Go key={x.href} href={x.href} className="flex items-center gap-[14px] py-2 text-ink no-underline">
        <Mosaic photos={x.photos} className="size-[72px] shrink-0 rounded-[20px]" />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] text-muted">{x.label}</span>
          <span className="mt-px block truncate text-[16px] leading-[1.3] font-semibold tracking-[-0.3px]">{x.name}</span>
          {x.dinner && <span className="block truncate text-[13.5px] leading-[1.35] text-soft">{ht('ahead.dinner', { dish: x.dinner })}</span>}
        </span>
      </Go>
    ))}
  </div>
);

/** Height of the bar at the bottom, without the phone's own safe area. */
export const NAV_PX = 76;

/** The bar at the bottom of home. The pages it opens have a back arrow to here. */
export function HomeNav({ toGet, shop }: { toGet: number; shop: string }) {
  const tab = 'relative flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-[3px] text-[11.5px] font-semibold whitespace-nowrap no-underline';
  return (
    <nav aria-label={ht('nav.label')} className="absolute inset-x-0 bottom-0 z-10 flex items-stretch rounded-t-[28px] bg-[#1E1E1B] px-2 shadow-[0_-14px_30px_rgb(0_0_0/0.45)]" style={{ height: `calc(${NAV_PX}px + env(safe-area-inset-bottom))`, paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <span aria-current="page" className={`${tab} text-coriander`}><Icon name="home" size={24} />{ht('nav.home')}</span>
      <Go href="/plan" className={`${tab} text-soft`}><Icon name="week" size={24} />{ht('nav.week')}</Go>
      <Go href="/groceries" aria-label={`${ht('nav.shop')}, ${shop}`} className={`${tab} text-soft`}>
        <span className="relative">
          <Icon name="basket" size={24} />
          {toGet > 0 && <m.span key={toGet} initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 16 }} className="absolute -top-[7px] left-[15px] rounded-full bg-cta px-[6px] text-[11px] leading-[17px] font-bold text-cta-ink">{toGet}</m.span>}
        </span>
        {ht('nav.shop')}
      </Go>
      <Go href="/want" className={`${tab} text-soft`}><Icon name="heart" size={24} />{ht('nav.want')}</Go>
    </nav>
  );
}
