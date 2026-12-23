'use client';

import { AnimatePresence, LazyMotion, MotionConfig, domMax } from 'framer-motion';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { introFontVar } from '@/first-run/intro-font';
import { useVisualViewportVars } from '@/first-run/use-visual-viewport';
import { Plate } from '@/home/components/plate';
import { formatPaise } from '@/i18n';
import { WEEKDAYS_EN } from '@/i18n/plan';
import { wt } from '@/i18n/want';
import { useMoment } from '@/clock/use-moment';
import { BackArrow } from '@/nav/back-arrow';
import { goBack, leaveTo, notePush, setFlash } from '@/nav/nav';
import { CloseButton, Sheet } from '@/plan/components/sheet';
import { currentHousehold } from '@/plan/household';
import { planSource } from '@/plan/source';
import type { PlanDish } from '@/plan/types';
import { useMounted } from '@/plan/use-mounted';
import { appStore } from '@/store/app-store';
import type { AppDoc, WayKey, Who } from '@/store/doc';
import { useAppDoc } from '@/store/use-app-doc';
import { applyWay, extraCost, matchWant, wayRows, type Now, type WayRow } from '../apply';
import { FOODS, WAYS, type FoodKey } from '../placeholder';
import { applyWhen, dishCost, dishMeta, whenOptions, whenToast, type WhenOption } from '../view';

/** Who this week is planned for: the plan's household, or the onboarding answers before there is a plan. */
const householdOf = (doc: AppDoc) => doc.week.plan?.household ?? currentHousehold();
const FOOD_KEYS = Object.keys(FOODS) as FoodKey[];
const WAY_KEYS = Object.keys(WAYS) as WayKey[];
const isFood = (k: string | null): k is FoodKey => !!k && (FOOD_KEYS as string[]).includes(k);
const isWay = (k: string | null): k is WayKey => !!k && (WAY_KEYS as string[]).includes(k);
const picOf = (svg: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${svg}</svg>`)}`;
const low = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/**
 * "Want something specific?" (design/home-reference-v4.html, the `ask` page): type what you want or
 * pick a food or a way of eating. `?food=fish` and `?way=protein` open a result directly (the chips on
 * Home). A food result picks a dish, then a meal; a way of eating lists exactly which meals change.
 */
export function WantScreen() {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <Shell />
      </MotionConfig>
    </LazyMotion>
  );
}

function Shell() {
  const mounted = useMounted();
  useVisualViewportVars();
  return (
    <div className={`page fixed inset-x-0 top-0 ${introFontVar}`} style={{ height: 'var(--vvh, 100dvh)', transform: 'translate3d(0, var(--vv-top, 0px), 0)' }}>
      {mounted && <Want />}
    </div>
  );
}

function Want() {
  const router = useRouter();
  const params = useSearchParams();
  const doc = useAppDoc();
  const moment = useMoment();
  // Result pages pushed from the pick page, so finishing can step back over them.
  const depth = useRef(0);
  const food = params.get('food');
  const way = params.get('way');
  const mode: { kind: 'pick' } | { kind: 'food'; key: FoodKey } | { kind: 'way'; key: WayKey } =
    isFood(food) ? { kind: 'food', key: food } : isWay(way) ? { kind: 'way', key: way } : { kind: 'pick' };

  if (!doc || !moment) return null;
  const plan = doc.week.plan;
  const dayIdx = plan ? plan.week.days.findIndex((d) => d.date === moment.iso) : -1;
  const now: Now = { day: dayIdx >= 0 ? dayIdx : moment.weekday, minutes: moment.minutes };

  const open = (href: string) => {
    depth.current += 1;
    router.push(href);
  };
  const back = () => {
    if (mode.kind === 'pick') return goBack(router, '/');
    if (depth.current > 0) {
      depth.current -= 1;
      router.back();
    } else router.replace('/want');
  };
  /** One change to the shared store; home shows the toast, with Undo. */
  const finish = (fn: (d: AppDoc) => AppDoc, text: string) => {
    const token = appStore.update(fn);
    setFlash(text, token);
    leaveTo(router, '/', depth.current);
  };

  return (
    <div className="relative mx-auto flex h-full w-full max-w-[430px] flex-col overflow-hidden leading-[normal] text-ink" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      {mode.kind === 'pick' && <Pick onBack={back} onOpen={open} />}
      {mode.kind === 'food' && <FoodResult key={mode.key} doc={doc} now={now} food={mode.key} onBack={back} onFinish={finish} />}
      {mode.kind === 'way' && <WayResult key={mode.key} doc={doc} now={now} way={mode.key} onBack={back} onFinish={finish} />}
    </div>
  );
}

function Top({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex shrink-0 items-center justify-between px-5 pt-4">
      <BackArrow label={wt('page.back')} onClick={onBack} />
    </div>
  );
}

function Scroll({ children, bottom = 28 }: { children: ReactNode; bottom?: number }) {
  return (
    <div className="wp-scroll min-h-0 flex-1 basis-0 overflow-y-auto overscroll-contain px-5 pt-[14px]" style={{ paddingBottom: `calc(${bottom}px + env(safe-area-inset-bottom))` }}>
      {children}
    </div>
  );
}

const H1 = ({ children }: { children: ReactNode }) => <h1 className="m-0 text-[32px] leading-[1.08] font-extrabold tracking-[-1.3px]">{children}</h1>;
const H2 = ({ children, top = 26 }: { children: ReactNode; top?: number }) => (
  <h2 className="m-0 text-[19px] font-extrabold tracking-[-0.5px]" style={{ marginTop: top }}>{children}</h2>
);
const Arrow = ({ color = 'var(--color-muted)', size = 18 }: { color?: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
    <path d="M5 12h13M12 5l7 7-7 7" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// ─── Pick: type, or choose a food or a way of eating ──────────────────────────────────────────

function Pick({ onBack, onOpen }: { onBack: () => void; onOpen: (href: string) => void }) {
  const [text, setText] = useState('');
  const [miss, setMiss] = useState('');
  const find = () => {
    const t = text.trim();
    if (!t) return;
    const hit = matchWant(t);
    if (!hit) return setMiss(wt('page.miss', { text: t }));
    onOpen(hit.kind === 'food' ? `/want?food=${hit.key}` : `/want?way=${hit.key}`);
  };
  return (
    <>
      <Top onBack={onBack} />
      <Scroll>
        <H1>{wt('page.title')}</H1>
        <form className="mt-4 flex gap-[7px]" onSubmit={(e) => { e.preventDefault(); find(); }}>
          <label htmlFor="want-ask" className="sr-only">{wt('page.label')}</label>
          <input
            id="want-ask"
            type="text"
            value={text}
            onChange={(e) => { setText(e.target.value); setMiss(''); }}
            placeholder={wt('page.placeholder')}
            enterKeyHint="search"
            autoComplete="off"
            className="box-border h-14 min-w-0 flex-1 basis-0 rounded-[28px] border-0 bg-card px-5 font-[inherit] text-[16px] font-medium text-ink"
          />
          <button type="submit" className="h-14 shrink-0 rounded-[28px] border-0 bg-cta px-[22px] text-[16px] font-bold text-cta-ink">{wt('page.find')}</button>
        </form>
        <div role="status">
          {miss && <div className="mt-[10px] rounded-[20px] bg-note px-[18px] py-[13px] text-[14px] leading-[1.45]">{miss}</div>}
        </div>
        <H2>{wt('page.foods')}</H2>
        <div className="mt-[10px] grid grid-cols-3 gap-[7px]">
          {FOOD_KEYS.map((k) => (
            <button key={k} type="button" onClick={() => onOpen(`/want?food=${k}`)} className="flex h-[118px] flex-col items-center justify-center gap-[7px] rounded-[26px] border-0 bg-tile pb-1 text-[15px] font-bold text-ink">
              {/* eslint-disable-next-line @next/next/no-img-element -- an inline SVG data URL, from the design */}
              <img src={picOf(FOODS[k].pic)} alt="" width={62} height={62} className="block" />
              {FOODS[k].label}
            </button>
          ))}
        </div>
        <H2>{wt('page.ways')}</H2>
        <div className="mt-[10px] flex flex-col gap-[6px]">
          {WAY_KEYS.map((k) => (
            <button key={k} type="button" onClick={() => onOpen(`/want?way=${k}`)} className="flex min-h-16 w-full items-center justify-between gap-3 rounded-[24px] border-0 bg-card py-[10px] pr-[18px] pl-5 text-left font-bold text-ink">
              <span>
                <span className="block text-[16px] tracking-[-0.3px]">{WAYS[k].label}</span>
                <span className="mt-px block text-[13px] font-medium text-muted">{WAYS[k].hint}</span>
              </span>
              <Arrow />
            </button>
          ))}
        </div>
      </Scroll>
    </>
  );
}

function WhoCard({ who, setWho, text }: { who: Who; setWho: (w: Who) => void; text: string }) {
  return (
    <div className="mt-4 rounded-[28px] bg-card pt-[14px] pr-4 pb-4 pl-[18px]">
      <div className="text-[15px] font-bold">{wt('who.title')}</div>
      <Segments value={who} options={[['all', wt('who.all')], ['me', wt('who.me')]]} onPick={setWho} />
      <div className="mt-[10px] text-[14px] leading-[1.4] text-muted">{text}</div>
    </div>
  );
}

function Segments<T extends string>({ value, options, onPick }: { value: T; options: readonly (readonly [T, string])[]; onPick: (v: T) => void }) {
  return (
    <div className="mt-[10px] grid grid-cols-2 gap-[6px]">
      {options.map(([v, label]) => {
        const on = v === value;
        return (
          <button key={v} type="button" aria-pressed={on} onClick={() => onPick(v)} className="h-12 rounded-[24px] border-0 px-2 text-[15px] font-bold" style={{ background: on ? 'var(--color-cta)' : 'var(--color-paper)', color: on ? 'var(--color-cta-ink)' : 'var(--color-ink)' }}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

// ─── A food: who, then a dish, then when ──────────────────────────────────────────────────────

function FoodResult({ doc, now, food, onBack, onFinish }: {
  doc: AppDoc; now: Now; food: FoodKey; onBack: () => void; onFinish: (fn: (d: AppDoc) => AppDoc, text: string) => void;
}) {
  const f = FOODS[food];
  const [who, setWho] = useState<Who>('all');
  const [dish, setDish] = useState<PlanDish | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const dishes = useMemo(() => f.dishes.map((id) => planSource.dish(id)).filter((d): d is PlanDish => !!d), [f]);
  const costs = useMemo(() => new Map(dishes.map((d) => [d.id, dishCost(doc, now, d.id, who)])), [dishes, doc, now.day, now.minutes, who]); // eslint-disable-line react-hooks/exhaustive-deps
  const options = useMemo(() => (dish ? whenOptions(doc, now, dish.id, who) : []), [dish, doc, now.day, now.minutes, who]); // eslint-disable-line react-hooks/exhaustive-deps
  const household = householdOf(doc);
  const vegNote = f.nonveg && household.diet === 'veg' ? wt('veg.note', { food: low(f.label) }) : '';
  const close = () => {
    setDish(null);
    opener.current?.focus();
  };
  const pick = (o: WhenOption) => {
    if (!dish) return;
    const text = whenToast(doc, dish.id, who, o);
    onFinish((d) => applyWhen(d, now, dish.id, who, o), text);
  };

  return (
    <>
      <div inert={!!dish} className="flex min-h-0 flex-1 flex-col">
        <Top onBack={onBack} />
        <Scroll>
          <H1>{f.title}</H1>
          <WhoCard who={who} setWho={setWho} text={wt(who === 'me' ? 'who.food.me' : 'who.food.all', { n: household.members.length })} />
          {vegNote && <div className="mt-2 rounded-[22px] bg-note px-[18px] py-[13px] text-[14px] leading-[1.45]">{vegNote}</div>}
          <div className="mt-4 flex flex-col gap-2">
            {dishes.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={(e) => { opener.current = e.currentTarget; setDish(d); }}
                className="flex min-h-[104px] w-full items-center gap-[15px] rounded-[30px] border-0 bg-card py-3 pr-4 pl-3 text-left font-bold text-ink"
              >
                <Plate of={{ kind: 'dish', dish: d, carry: false }} size={80} />
                <span className="min-w-0 flex-1 basis-0">
                  <span className="block text-[19px] leading-[1.2] font-extrabold tracking-[-0.6px]">{d.name}</span>
                  <span className="mt-[3px] block text-[14px] leading-[1.35] font-medium text-muted">{dishMeta(d)}</span>
                  <span className="mt-[3px] block text-[14px] text-cta">{costs.get(d.id)}</span>
                </span>
              </button>
            ))}
          </div>
        </Scroll>
      </div>
      <AnimatePresence>
        {dish && (
          <Sheet
            key="when"
            label={wt('when.title', { dish: low(dish.name) })}
            onClose={close}
            className="flex flex-col rounded-t-[34px] bg-sheet px-4 pt-[22px]"
            style={{ maxHeight: 'calc(100% - 24px)', paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }}
          >
            {(grab) => (
              <>
                <div className="flex shrink-0 items-center gap-3 pl-[6px]" {...grab}>
                  <h2 className="m-0 flex-1 basis-0 text-[26px] leading-[1.12] font-extrabold tracking-[-1px]">{wt('when.title', { dish: low(dish.name) })}</h2>
                  <CloseButton onClose={close} />
                </div>
                <div className="wp-scroll mt-4 flex min-h-0 flex-col gap-[6px] overflow-y-auto overscroll-contain">
                  {options.map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => pick(o)}
                      className="flex min-h-[66px] w-full shrink-0 items-center justify-between gap-3 rounded-[26px] border-0 px-5 py-[10px] text-left font-bold"
                      style={{ background: o.primary ? 'var(--color-cta)' : 'var(--color-card)', color: o.primary ? 'var(--color-cta-ink)' : 'var(--color-ink)' }}
                    >
                      <span className="shrink-0 text-[17px] whitespace-nowrap">{o.label}</span>
                      <span className="text-right text-[14px] font-medium" style={{ color: o.primary ? 'var(--color-on-ink)' : 'var(--color-muted)' }}>{o.note}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </Sheet>
        )}
      </AnimatePresence>
    </>
  );
}

// ─── A way of eating: who, how long, exactly what changes ─────────────────────────────────────

function WayResult({ doc, now, way, onBack, onFinish }: {
  doc: AppDoc; now: Now; way: WayKey; onBack: () => void; onFinish: (fn: (d: AppDoc) => AppDoc, text: string) => void;
}) {
  const w = WAYS[way];
  const vrat = w.check === 'vrat';
  const [who, setWho] = useState<Who>('all');
  const [span, setSpan] = useState<'week' | 'always'>('week');
  // Vrat: the household says which day it fasts (never assumed). The rest of the week is the default.
  const [day, setDay] = useState<number | null>(null);
  const [dropped, setDropped] = useState<readonly string[]>([]);
  const from = now; // only meals still to come; "from now on" reaches new weeks through standing.apply
  const rows = useMemo(() => (vrat && day === null ? [] : wayRows(doc, way, who, from, day)), [doc, way, who, from.day, from.minutes, day, vrat]); // eslint-disable-line react-hooks/exhaustive-deps
  const changes = rows.filter((r) => r.kind !== 'choice');
  const choices = rows.filter((r) => r.kind === 'choice');
  const kept = changes.filter((r) => !dropped.includes(r.id));
  const args = { key: way, who, span, dropped, now: from, day: vrat ? day : null };
  const extra = useMemo(() => (kept.length ? extraCost(doc, applyWay(doc, args)) : 0), [doc, who, span, dropped, day, rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const ready = !vrat || day !== null;
  const canApply = ready && (kept.length > 0 || choices.length > 0 || span === 'always');
  const applyText = !ready ? wt('vrat.day')
    : kept.length === 0 ? (canApply ? wt('apply.on') : wt('apply.none'))
      : kept.length === 1 ? wt('apply.one') : wt('apply.other', { n: kept.length });
  const reset = () => setDropped([]);
  const flip = (id: string) => setDropped((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
  const dayName = day !== null ? WEEKDAYS_EN[day] ?? '' : '';
  const apply = () => {
    if (!canApply) return;
    const n = kept.length;
    const text = [
      n ? wt(n === 1 ? 'toast.applied.one' : 'toast.applied.other', { n }) : '',
      choices.length ? wt(choices.length === 1 ? 'card.choice.one' : 'card.choice.other', { n: choices.length }) + '.' : '',
    ].filter(Boolean).join(' ') || wt('toast.later');
    onFinish((d) => applyWay(d, args), text);
  };

  return (
    <>
      <Top onBack={onBack} />
      <Scroll bottom={24}>
        <H1>{w.title}</H1>
        <WhoCard who={who} setWho={(x) => { setWho(x); reset(); }} text={wt(who === 'me' ? 'who.way.me' : 'who.way.all', { n: householdOf(doc).members.length })} />
        {vrat && (
          <div className="mt-2 rounded-[28px] bg-card pt-[14px] pr-4 pb-4 pl-[18px]">
            <div className="text-[15px] font-bold">{wt('vrat.day')}</div>
            <div className="mt-[10px] grid grid-cols-4 gap-[6px]">
              {WEEKDAYS_EN.map((name, i) => {
                const on = i === day;
                return (
                  <button key={name} type="button" aria-pressed={on} onClick={() => { setDay(i); reset(); }} className="h-12 rounded-[24px] border-0 text-[15px] font-bold" style={{ background: on ? 'var(--color-cta)' : 'var(--color-paper)', color: on ? 'var(--color-cta-ink)' : 'var(--color-ink)' }}>
                    {name.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {ready && (
          <div className="mt-2 rounded-[28px] bg-card pt-[14px] pr-4 pb-4 pl-[18px]">
            <div className="text-[15px] font-bold">{wt('span.title')}</div>
            <Segments
              value={span}
              options={vrat
                ? [['week', wt('span.this_day', { day: dayName })], ['always', wt('span.every_day', { day: dayName })]]
                : [['week', wt('span.week')], ['always', wt('span.always')]]}
              onPick={(s) => { setSpan(s); reset(); }}
            />
          </div>
        )}
        {ready && (
          <>
            <H2 top={22}>{wt(who === 'me' ? 'change.title_me' : 'change.title')}</H2>
            <div className="mt-[10px] flex flex-col gap-[7px]">
              {changes.length === 0 && <p className="m-0 rounded-[26px] bg-card px-5 py-4 text-[15px] leading-[1.4] font-semibold">{wt('change.none')}</p>}
              {changes.map((r) => <ChangeRow key={r.id} r={r} who={who} on={!dropped.includes(r.id)} onFlip={() => flip(r.id)} />)}
            </div>
            {choices.length > 0 && (
              <>
                <H2 top={22}>{wt('choice.title')}</H2>
                <div className="mt-[10px] flex flex-col gap-[7px]">
                  {choices.map((r) => <ChoiceRow key={r.id} r={r} />)}
                </div>
              </>
            )}
            {w.care && <p className="mx-1 mt-[14px] mb-0 text-[14px] leading-[1.5] text-muted">{w.care}</p>}
          </>
        )}
      </Scroll>
      <div className="box-border flex shrink-0 items-center justify-between gap-3 rounded-t-[30px] bg-card pt-[14px] pr-4 pl-[22px]" style={{ minHeight: 96, paddingBottom: 'calc(22px + env(safe-area-inset-bottom))' }}>
        <div>
          <div className="text-[20px] font-extrabold tracking-[-0.7px]">{extra > 0 ? wt('bar.more', { amount: formatPaise(extra) }) : wt('bar.none')}</div>
          <div className="mt-[2px] text-[13px] text-muted">{wt('bar.on')}</div>
        </div>
        <button
          type="button"
          onClick={apply}
          disabled={!canApply}
          className="h-[58px] shrink-0 rounded-[29px] border-0 px-6 text-[16px] font-bold text-cta-ink"
          style={{ background: canApply ? 'var(--color-cta)' : 'var(--color-off)' }}
        >
          {applyText}
        </button>
      </div>
    </>
  );
}

function ChangeRow({ r, who, on, onFlip }: { r: WayRow; who: Who; on: boolean; onFlip: () => void }) {
  const from = who === 'me' ? wt('change.family', { what: low(r.fromText) }) : wt('change.instead', { what: low(r.fromText) });
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      onClick={onFlip}
      className="flex min-h-[84px] w-full items-center gap-[13px] rounded-[26px] border-0 py-[11px] pr-4 pl-3 text-left font-bold text-ink"
      style={{ background: on ? 'var(--color-card)' : 'var(--color-dim)', opacity: on ? 1 : 0.7 }}
    >
      {r.toDish ? <Plate of={{ kind: 'dish', dish: r.toDish, carry: false }} size={58} /> : <Plate of={{ kind: 'empty' }} size={58} />}
      <span className="min-w-0 flex-1 basis-0">
        <span className="block text-[13px] font-semibold text-muted">{r.when}</span>
        <span className="mt-px block text-[17px] leading-[1.25] tracking-[-0.4px]">{r.toText}</span>
        <span className="mt-[2px] block text-[13px] font-medium text-muted">{from}</span>
      </span>
      <span aria-hidden="true" className="box-border flex size-7 shrink-0 items-center justify-center rounded-[10px] border-2 border-solid" style={{ borderColor: on ? 'var(--color-cta)' : 'var(--color-off)', background: on ? 'var(--color-cta)' : 'transparent' }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M4 12.5 9.5 18 20 6.5" stroke="var(--color-cta-ink)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
    </button>
  );
}

function ChoiceRow({ r }: { r: WayRow }) {
  const href = `/plan?day=${r.day}`;
  return (
    <div className="flex min-h-[84px] items-center gap-[13px] rounded-[26px] bg-note py-[11px] pr-3 pl-3">
      {r.toDish ? <Plate of={{ kind: 'dish', dish: r.toDish, carry: false }} size={58} /> : <Plate of={{ kind: 'empty' }} size={58} />}
      <span className="min-w-0 flex-1 basis-0">
        <span className="block text-[13px] font-semibold text-muted">{r.when}</span>
        <span className="mt-px block text-[14px] leading-[1.35] font-semibold">{wt('choice.text', { what: low(r.toText) })}</span>
      </span>
      <Link href={href} onClick={() => notePush(href)} className="flex h-11 shrink-0 items-center rounded-[22px] bg-card px-4 text-[14px] font-bold text-ink no-underline">
        {wt('choice.go')}
      </Link>
    </div>
  );
}
