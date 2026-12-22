import { formatPaise } from '@/i18n';

/*
 * Illustrative screens for the feature carousel: drawn in HTML, not screenshots, so they stay sharp,
 * weigh nothing and can be translated later. All figures are examples, never live prices, and the
 * savings screen says so on screen. Text here is decorative (the slide caption carries the meaning).
 * TODO(i18n): mock copy is English.
 */

const rs = (rupees: number) => formatPaise(rupees * 100);

function MockHeader({ title, dark = false, eyebrow }: { title: string; dark?: boolean; eyebrow?: string }) {
  const circle = dark ? 'bg-white/10 text-white' : 'bg-card text-ink';
  return (
    <div className="flex items-center justify-between">
      <span className={`grid size-[26px] place-items-center rounded-full ${circle}`}>
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none"><path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      <span className="text-center leading-tight">
        {eyebrow && <span className={`block text-[6.5px] font-bold tracking-[0.12em] ${dark ? 'text-white/50' : 'text-muted'}`}>{eyebrow}</span>}
        <span className="text-[11px] font-bold">{title}</span>
      </span>
      <span className={`size-[26px] rounded-full ${dark ? '' : circle}`} />
    </div>
  );
}

const Label = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <p className={`text-[7px] font-bold tracking-[0.1em] text-muted ${className}`}>{children}</p>
);

/** Feature 1: the same list priced on three platforms, cheapest first. */
export function CartMock() {
  const platforms = [
    { name: 'Instamart', total: 2140, note: '12 min', best: true },
    { name: 'Zepto', total: 2268, note: `+${rs(128)}` },
    { name: 'Blinkit', total: 2310, note: `+${rs(170)}` },
  ];
  const items = [
    { name: 'Toor dal', sub: '1 kg · 6 dal meals', price: 184, swatch: '#F1E9D6' },
    { name: 'Methi', sub: '250 g · in season', price: 28, swatch: '#E3EED9' },
    { name: 'Paneer', sub: '200 g · Thursday', price: 96, swatch: '#E9E2F0' },
  ];
  return (
    <div className="flex h-full flex-col bg-paper px-3.5 pt-8 pb-3.5 text-ink">
      <MockHeader title="Your list" />
      <Label className="mt-4">CHEAPEST RIGHT NOW</Label>
      <div className="mt-1.5 grid grid-cols-3 gap-1.5">
        {platforms.map((p) => (
          <div key={p.name} className={`rounded-[12px] px-2 py-2 ${p.best ? 'bg-mint' : 'bg-card'}`}>
            <p className="text-[7.5px] font-bold">{p.name}</p>
            <p className={`mt-0.5 text-[14px] font-extrabold tracking-[-0.02em] ${p.best ? '' : 'text-ink/70'}`}>{rs(p.total)}</p>
            <p className="text-[6.5px] text-muted">{p.note}</p>
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2 rounded-[14px] bg-peach px-2.5 py-2.5">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#F3B590] text-[11px] font-bold text-peach-ink">₹</span>
        <span className="leading-tight">
          <span className="block text-[8.5px] font-bold">{rs(170)} cheaper than Blinkit</span>
          <span className="block text-[7px] text-peach-ink/80">Same 34 items, checked just now</span>
        </span>
      </div>
      <div className="mt-3.5 flex items-center justify-between">
        <Label>BUYING THIS WEEK · 34</Label>
        <span className="text-[7.5px] font-bold">See all</span>
      </div>
      <div className="mt-1.5 space-y-1.5">
        {items.map((i) => (
          <div key={i.name} className="flex items-center gap-2 rounded-[12px] bg-card px-2 py-2">
            <span className="size-[22px] shrink-0 rounded-[7px]" style={{ background: i.swatch }} />
            <span className="flex-1 leading-tight">
              <span className="block text-[8.5px] font-bold">{i.name}</span>
              <span className="block text-[6.5px] text-muted">{i.sub}</span>
            </span>
            <span className="text-[8.5px] font-bold">{rs(i.price)}</span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1.5 rounded-[12px] border border-track px-2.5 py-2 text-[7px] text-muted">
        <span aria-hidden="true">✓</span> Atta, rice, oil and masalas already in your kitchen
      </div>
      <div className="flex-1" />
      <div className="flex h-10 items-center rounded-full bg-ink pr-1 pl-3.5 text-white">
        <span className="flex-1 text-[8.5px] font-bold">Fill Instamart cart</span>
        <span className="mr-2 text-[8.5px] font-bold">{rs(2140)}</span>
        <span className="grid size-8 place-items-center rounded-full bg-mint text-ink">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none"><path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
      </div>
    </div>
  );
}

/** Feature 2: the spinner's reveal, with the running week budget under it. */
export function SpinMock() {
  return (
    <div className="flex h-full flex-col bg-ink px-3.5 pt-8 pb-3.5 text-white">
      <MockHeader title="Dinner" eyebrow="TUESDAY" dark />
      <div className="mt-4 rounded-[18px] bg-mint px-3.5 pt-3 pb-3.5 text-leaf-ink">
        <div className="flex gap-1">
          {['ONE-POT', '40 MIN'].map((c) => (
            <span key={c} className="rounded-full bg-leaf-ink/10 px-2 py-0.5 text-[6px] font-bold tracking-[0.08em]">{c}</span>
          ))}
        </div>
        <p className="mt-2.5 text-[23px] leading-[1.02] font-extrabold tracking-[-0.035em] text-ink">Moong dal khichdi</p>
        <p className="mt-1.5 text-[7.5px] leading-snug text-leaf-muted">With papad and a spoon of ghee. One pot, nothing to plan around it.</p>
        <div className="mt-3 flex items-end justify-between border-t border-leaf-ink/15 pt-2.5">
          <span>
            <span className="block text-[6px] font-bold tracking-[0.1em] text-leaf-muted">FOR 3 PEOPLE</span>
            <span className="block text-[18px] font-extrabold tracking-[-0.02em] text-ink">{rs(72)}</span>
          </span>
          <span className="grid size-9 place-items-center rounded-full bg-leaf-ink text-mint">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        </div>
      </div>
      <div className="mt-2 rounded-[14px] bg-white/[0.07] px-3 py-2.5">
        <div className="flex justify-between text-[6px] font-bold tracking-[0.1em] text-white/50">
          <span>WEEK SO FAR</span><span className="tracking-normal">of {rs(5400)}</span>
        </div>
        <p className="mt-0.5 text-[14px] font-extrabold tracking-[-0.02em]">
          {rs(1485)} <span className="text-[7px] font-semibold tracking-normal text-mint">{rs(3915)} left</span>
        </p>
        <div className="mt-1.5 h-[5px] rounded-full bg-white/10"><div className="h-full w-[27.5%] rounded-full bg-mint" /></div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-1.5">
        <span className="grid h-9 place-items-center rounded-full border border-white/25 text-[8.5px] font-bold">Spin again</span>
        <span className="grid h-9 place-items-center rounded-full bg-mint text-[8.5px] font-bold text-ink">Keep it</span>
      </div>
      <p className="mt-2.5 text-center text-[7px] text-mint/70">1 of 14 dinners you could cook this week</p>
    </div>
  );
}

/**
 * Feature 3: home cooking against ordering in (CLAUDE.md decision 4: never against groceries).
 * Example household: 3 people, 7 dinners, at the midpoints of the researched ranges:
 * delivered ₹200–400 a plate (₹300), cooked ₹60–100 (₹80).
 */
const PEOPLE = 3;
const DINNERS = 7;
const DELIVERED = 300;
const COOKED = 80;
const BUDGET = 5400; // the household's weekly budget: ₹1,800 a head for 3
export function SavingsMock() {
  const ordering = PEOPLE * DINNERS * DELIVERED;
  const cooking = PEOPLE * DINNERS * COOKED;
  return (
    <div className="flex h-full flex-col bg-paper px-3.5 pt-8 pb-3.5 text-ink">
      <MockHeader title="This week" />
      <div className="mt-4 rounded-[18px] bg-mint px-3.5 py-3 text-leaf-ink">
        <p className="text-[6.5px] font-bold tracking-[0.1em] text-leaf-muted">YOU KEPT</p>
        <p className="mt-0.5 text-[30px] leading-none font-extrabold tracking-[-0.04em] text-ink">{rs(ordering - cooking)}</p>
        <p className="mt-1 text-[7.5px] text-leaf-muted">by cooking dinner instead of ordering in</p>
      </div>
      <div className="mt-2 rounded-[16px] bg-card px-3 py-3">
        <Label>DINNERS · {PEOPLE} PEOPLE</Label>
        {[
          { name: 'Ordering in', total: ordering, bar: 'bg-peach', pct: 100 },
          { name: 'Cooking at home', total: cooking, bar: 'bg-mint', pct: Math.round((cooking / ordering) * 100) },
        ].map((r) => (
          <div key={r.name} className="mt-2">
            <div className="flex justify-between text-[8px] font-bold"><span>{r.name}</span><span>{rs(r.total)}</span></div>
            <div className="mt-1 h-[9px] rounded-full bg-paper"><div className={`h-full rounded-full ${r.bar}`} style={{ width: `${r.pct}%` }} /></div>
          </div>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <div className="rounded-[14px] bg-peach px-2.5 py-2">
          <p className="text-[6.5px] font-bold text-peach-ink/80">Delivered</p>
          <p className="text-[13px] font-extrabold tracking-[-0.02em]">{rs(DELIVERED)}</p>
          <p className="text-[6.5px] text-peach-ink/70">a plate</p>
        </div>
        <div className="rounded-[14px] bg-sky px-2.5 py-2">
          <p className="text-[6.5px] font-bold text-sky-ink/80">Home-cooked</p>
          <p className="text-[13px] font-extrabold tracking-[-0.02em]">{rs(COOKED)}</p>
          <p className="text-[6.5px] text-sky-ink/70">a plate</p>
        </div>
      </div>
      <div className="mt-2 rounded-[14px] bg-card px-3 py-2.5">
        <div className="flex justify-between text-[7.5px] font-bold"><span>Budget this week</span><span>{rs(BUDGET)}</span></div>
        <p className="mt-0.5 text-[6.5px] text-muted">Dinners {rs(cooking)} · {rs(BUDGET - cooking)} to spare</p>
      </div>
      <div className="mt-2 flex items-center justify-between rounded-[14px] bg-ink px-3 py-2.5 text-white">
        <span className="text-[7.5px] font-bold">Over a month</span>
        <span className="text-[12px] font-extrabold tracking-[-0.02em] text-mint">{rs(Math.round(((ordering - cooking) * 30) / 7 / 10) * 10)} kept</span>
      </div>
      <div className="flex-1" />
      <p className="text-center text-[6.5px] leading-snug text-muted">
        Example: {PEOPLE} people, {DINNERS} dinners. Delivery runs {rs(200)}–{rs(400)} a plate, home-cooked {rs(60)}–{rs(100)}.
      </p>
    </div>
  );
}
