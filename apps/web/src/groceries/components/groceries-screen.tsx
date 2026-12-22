'use client';

import { AnimatePresence, LazyMotion, MotionConfig, domMax } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import { gt } from '@/i18n/groceries';
import { useVisualViewportVars } from '@/first-run/use-visual-viewport';
import { loadPlan, planVersion, subscribePlan } from '@/plan/storage';
import type { PlanState } from '@/plan/types';
import { useHousehold } from '@/plan/use-household';
import { buildGroceryList } from '../build-list';
import { GROUPS } from '../catalog';
import { fillable, inCart, isOn, qtyOf, rowModel, screenModel, type QuoteState, type StoreRef } from '../compare';
import { REFERENCE_LIST } from '../reference-list';
import { shareRows } from '../share';
import { FROM_PLAN_KEY } from '../nav';
import { initialState, reducer } from '../state';
import { loadGroceries, saveGroceries } from '../storage';
import { createProviders, groceryConfig, type GroceryConfig } from '../store/config';
import type { QuoteItem, StoreId, StoreProvider } from '../store/types';
import type { GroceryList } from '../types';
import { BasicsCard } from './basics-card';
import { CartSheet } from './cart-sheet';
import { GroceryGroup } from './grocery-group';
import { Money } from './money';
import { ShareListSheet } from './share-list-sheet';
import { StorePicker } from './store-picker';

const TOAST_MS = 4000;

export function GroceriesScreen() {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <Shell />
      </MotionConfig>
    </LazyMotion>
  );
}

function Shell() {
  const plan = useSavedPlan();
  useVisualViewportVars();
  return (
    <div className="fixed inset-x-0 top-0 bg-[#EFEDE7]" style={{ height: 'var(--vvh, 100dvh)', transform: 'translate3d(0, var(--vv-top, 0px), 0)' }}>
      {/* A new week or household starts again from what is saved. */}
      {plan && <Groceries key={`${plan.week.week_of}|${JSON.stringify(plan.household)}`} plan={plan} />}
    </div>
  );
}

/**
 * The plan as /plan saved it, following every change. With none (a link straight here, a new week, new
 * answers), /plan makes one. The household and plan are re-read when Next shows this route again, just
 * after its effects run, so the redirect waits a moment for them.
 */
function useSavedPlan(): PlanState | null {
  const router = useRouter();
  const household = useHousehold();
  useSyncExternalStore(subscribePlan, planVersion, () => 0);
  const plan = household ? loadPlan(household) : null;
  const missing = household !== null && plan === null;
  useEffect(() => {
    if (!missing) return;
    const t = window.setTimeout(() => router.replace('/plan'), 50);
    return () => clearTimeout(t);
  }, [missing, router]);
  return plan;
}

const sigOf = (list: GroceryList) => `${list.week_of}|${[...list.items, ...list.basics].map((i) => `${i.id}:${i.packs}`).join(',')}`;

const quoteItems = (list: GroceryList): (QuoteItem & { seed_pack_paise: number | null })[] =>
  [...list.items, ...list.basics].map((i) => ({ id: i.id, name: i.name, unit: i.unit, pack_size: i.pack_size, packs: i.packs, seed_pack_paise: i.seed_pack_paise }));

function Groceries({ plan }: { plan: PlanState }) {
  const { household } = plan;
  const router = useRouter();
  const [cfg] = useState<GroceryConfig>(() => groceryConfig(window.location.search));
  const list = useMemo(() => (cfg.reference ? REFERENCE_LIST : buildGroceryList(plan, plan.household)), [cfg.reference, plan]);
  const sig = sigOf(list);
  const providers = useMemo(() => createProviders(cfg, [...list.items, ...list.basics].map((i) => i.id)), [cfg, list]);
  const stores: StoreRef[] = useMemo(() => providers.map((p) => ({ id: p.id, name: p.name })), [providers]);
  const order = useMemo(() => stores.map((s) => s.id), [stores]);

  const [s, dispatch] = useReducer(reducer, null, () => initialState(loadGroceries(list.week_of, cfg.stores)));

  // ─── Quotes: every app in parallel, again whenever the list changes ───
  const fetchQuote = useCallback((p: StoreProvider, signal: AbortSignal) => {
    p.getQuote(quoteItems(list), { signal })
      .then((quote) => dispatch({ type: 'quote', sig, store: p.id, state: { status: 'ok', quote }, list, order }))
      .catch(() => {
        if (!signal.aborted) dispatch({ type: 'quote', sig, store: p.id, state: { status: 'error' }, list, order });
      });
  }, [list, sig, order]);

  useEffect(() => {
    const ac = new AbortController();
    providers.forEach((p) => fetchQuote(p, ac.signal));
    return () => ac.abort();
  }, [providers, fetchQuote]);

  const retry = (id: StoreId, say = true) => {
    const p = providers.find((x) => x.id === id);
    if (!p) return;
    dispatch({ type: 'quoteStart', sig, store: id });
    if (say) dispatch({ type: 'toast', text: gt('toast.retry', { store: p.name }) });
    fetchQuote(p, new AbortController().signal);
  };

  const quotes = useMemo(() => {
    const m = new Map<StoreId, QuoteState>();
    for (const id of order) m.set(id, (s.quotes.sig === sig && s.quotes.byStore[id]) || { status: 'loading' });
    return m;
  }, [order, s.quotes, sig]);

  // ─── Saving: this week's choices, for items still on the list ───
  useEffect(() => {
    if (!cfg.reference) saveGroceries(list, s.picks, s.store);
  }, [cfg.reference, list, s.picks, s.store]);

  useEffect(() => {
    if (!s.toast) return;
    const id = s.toast.id;
    const t = window.setTimeout(() => dispatch({ type: 'dismissToast', id }), TOAST_MS);
    return () => clearTimeout(t);
  }, [s.toast]);

  const budget = household.budget_per_person_weekly_paise * household.members.length;
  const model = screenModel({ list, picks: s.picks, stores, quotes, selected: s.store, budget_paise: budget, firstLoadDone: s.firstLoadDone });
  const sel = model.sel;
  const shop = stores.find((x) => x.id === sel)!.name;
  const selQuote = quotes.get(sel);
  const byId = useMemo(() => new Map([...list.items, ...list.basics].map((i) => [i.id, i])), [list]);

  // ─── Filling the cart: one run at a time; closing the sheet aborts it ───
  const latest = useRef({ providers, picks: s.picks });
  useEffect(() => {
    latest.current = { providers, picks: s.picks };
  });
  const runId = s.cart?.phase === 'filling' ? s.cart.run : null;
  const runStore = s.cart?.store;
  const runItems = s.cart?.items;
  useEffect(() => {
    if (runId === null || !runStore || !runItems) return;
    const { providers: ps, picks } = latest.current;
    const p = ps.find((x) => x.id === runStore);
    if (!p) return;
    const ac = new AbortController();
    p.fillCart(runItems.map((id) => ({ id, qty: qtyOf(picks, id) })), {
      signal: ac.signal,
      // Something running out shows in the sheet ("Ran out just now"), not as a toast over it.
      onItem: (event) => dispatch({ type: 'fillItem', run: runId, event }),
    })
      .then((result) => dispatch({ type: 'fillDone', run: runId, result }))
      .catch(() => {
        if (!ac.signal.aborted) dispatch({ type: 'fillFailed', run: runId });
      });
    return () => ac.abort();
  }, [runId, runStore, runItems]);

  // ─── Focus: back to what opened a sheet when it closes ───
  const opener = useRef<HTMLElement | null>(null);
  const orderBtn = useRef<HTMLButtonElement>(null);
  const hadSheet = useRef(false);
  useEffect(() => {
    const open = s.sheet !== null;
    if (open && !hadSheet.current) opener.current = document.activeElement as HTMLElement | null;
    if (!open && hadSheet.current) {
      const el = opener.current?.isConnected ? opener.current : orderBtn.current;
      requestAnimationFrame(() => el?.focus({ preventScroll: true }));
    }
    hadSheet.current = open;
  }, [s.sheet]);

  const onOrder = () => {
    if (model.allFailed) {
      providers.forEach((p) => retry(p.id, false));
      return;
    }
    if (!model.canOrder || selQuote?.status !== 'ok') return;
    dispatch({ type: 'order', store: sel, items: fillable(list, s.picks, selQuote.quote).map((i) => i.id) });
  };

  const onBack = (e: MouseEvent) => {
    let fromPlan = false;
    try {
      fromPlan = sessionStorage.getItem(FROM_PLAN_KEY) === '1';
      sessionStorage.removeItem(FROM_PLAN_KEY);
    } catch {
      // No session storage: the link navigates normally.
    }
    if (fromPlan && window.history.length > 1) {
      e.preventDefault();
      router.back();
    }
  };

  const vegItems = list.items.filter((i) => i.section === 'veg' && isOn(s.picks, i));
  const sheetOpen = s.sheet !== null;
  const rows = (id: string) => list.items.filter((i) => i.section === id).map((i) => rowModel(i, s.picks, stores, quotes, sel));
  const sample = providers.some((p) => p.sample);
  const handlers = {
    onToggle: (id: string) => dispatch({ type: 'toggle', id }),
    onMore: (id: string) => dispatch({ type: 'more', id }),
    onLess: (id: string) => dispatch({ type: 'less', id }),
    onPlus: (id: string) => dispatch({ type: 'plus', id }),
  };
  const notSold = selQuote?.status === 'ok' ? inCart(list, s.picks).filter((i) => selQuote.quote.prices[i.id] === undefined || selQuote.quote.unavailable.includes(i.id)) : [];
  // Items that ran out during this run are reported as "ran out", not as "not sold".
  const ranOut = new Set(s.cart?.ranOut ?? []);

  // The design has no CSS reset: text without its own line-height is "normal", not preflight's 1.5.
  return (
    <div
      className="relative mx-auto flex h-full w-full max-w-[430px] flex-col overflow-hidden bg-[#EFEDE7] leading-[normal] text-[#14140F]"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div inert={sheetOpen} className="flex min-h-0 flex-1 flex-col">
        <div className={`gr-scroll min-h-0 flex-1 basis-0 overscroll-contain ${sheetOpen ? 'overflow-hidden' : 'overflow-y-auto'}`}>
          <div className="px-5 pt-4">
            <div className="flex items-center justify-between">
              <a
                href="/plan"
                onClick={onBack}
                aria-label={gt('back')}
                className="flex size-[46px] items-center justify-center rounded-full bg-white"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M19 12H5M12 19l-7-7 7-7" stroke="#14140F" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
              <div className="flex min-w-0 flex-col items-center px-1 text-center text-balance">
                <div className="text-[15px] font-bold">{gt('title', { range: list.label })}</div>
                {sample && <div className="mt-px text-[11px] font-semibold text-[#8A887C]">{gt('sample')}</div>}
              </div>
              <button
                type="button"
                onClick={() => dispatch({ type: 'share', which: 'all' })}
                aria-label={gt('share_all')}
                className="flex size-[46px] items-center justify-center rounded-full border-0 bg-white"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" stroke="#14140F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            <h1 className="mt-[18px] mb-0 text-[30px] leading-[1.1] font-extrabold tracking-[-1.2px]">{model.head}</h1>
            <p className="mt-[6px] mb-0 text-[14px] leading-[1.4] text-[#5A5A50]">{model.sub}</p>
          </div>

          <StorePicker cards={model.cards} onPick={(store) => dispatch({ type: 'pick', store })} onRetry={(id) => retry(id)} />

          <div className="px-5 pb-7">
            <div className="flex items-center justify-between gap-[10px] px-[2px] pt-[2px] text-[13px] font-medium text-[#5A5A50]">
              <span>{gt('untick')}</span>
              <span>{model.eta}</span>
            </div>

            {GROUPS.map((g) => {
              const r = rows(g.id);
              if (!r.length) return null;
              return (
                <GroceryGroup
                  key={g.id}
                  id={g.id}
                  rows={r}
                  open={s.open}
                  local={s.picks.local}
                  handlers={handlers}
                  onLocal={() => dispatch({ type: 'toLocal' })}
                  onSendVeg={() => dispatch({ type: 'share', which: 'veg' })}
                  onPutBack={() => dispatch({ type: 'unlocal' })}
                />
              );
            })}

            <BasicsCard
              basics={list.basics}
              on={(id) => s.picks.basics[id] === true}
              priceOf={(id) => (selQuote?.status === 'ok' ? selQuote.quote.prices[id] ?? null : null)}
              onToggle={(id) => dispatch({ type: 'basic', id })}
            />
          </div>
        </div>

        <div
          className="box-border flex shrink-0 items-center justify-between gap-[10px] rounded-t-[30px] bg-white pt-[14px] pr-[14px] pl-5"
          style={{ height: 'calc(100px + env(safe-area-inset-bottom))', paddingBottom: 'calc(22px + env(safe-area-inset-bottom))' }}
        >
          <div className="min-w-0">
            <div className="text-[21px] leading-[1.2] font-extrabold tracking-[-0.8px]">
              {model.me ? <Money paise={model.total} /> : '₹—'}
            </div>
            {model.better && (
              <button
                type="button"
                onClick={() => dispatch({ type: 'pick', store: model.better!.store })}
                className="relative -ml-2 min-h-[30px] rounded-[12px] border-0 bg-[#B8E0A8] px-[9px] py-[2px] text-left text-[13px] font-bold text-[#14140F] before:absolute before:inset-x-0 before:-inset-y-[7px] before:content-['']"
              >
                {model.better.text}
              </button>
            )}
            {model.share && <div className="mt-px text-[13px] font-medium text-[#5A5A50]">{model.share}</div>}
            {model.calm && <div className={`${model.share ? 'mt-px' : 'mt-[2px]'} text-[13px] font-medium text-[#2C5233]`}>{model.calm}</div>}
          </div>
          <button
            ref={orderBtn}
            type="button"
            onClick={onOrder}
            disabled={!model.canOrder}
            className="gr-t h-[60px] shrink-0 rounded-[30px] border-0 px-[22px] max-[374px]:px-4 text-[16px] font-bold text-[#EFEDE7]"
            style={{ background: model.canOrder ? '#14140F' : '#8A887C' }}
          >
            {model.orderText}
          </button>
        </div>
      </div>

      <div role="status" className="pointer-events-none absolute inset-x-4 z-50" style={{ bottom: 'calc(110px + env(safe-area-inset-bottom))' }}>
        {s.toast && (
          <div key={s.toast.id} className="gr-in box-border flex min-h-14 items-center rounded-[26px] bg-[#14140F] px-5 py-2 text-[14px] leading-[1.35] font-semibold text-[#EFEDE7]">
            {s.toast.text}
          </div>
        )}
      </div>

      <AnimatePresence>
        {s.sheet?.type === 'share' && (
          <ShareListSheet
            key="share"
            which={s.sheet.which}
            rows={shareRows(s.sheet.which === 'veg' ? vegItems : inCart(list, s.picks), s.picks)}
            onClose={() => dispatch({ type: 'closeSheet' })}
          />
        )}
        {s.sheet?.type === 'cart' && s.cart && selQuote?.status === 'ok' && (
          <CartSheet
            key="cart"
            run={s.cart}
            byId={byId}
            quote={selQuote.quote}
            shop={shop}
            notSold={notSold.filter((i) => !ranOut.has(i.id))}
            picks={s.picks}
            onCancel={() => dispatch({ type: 'closeSheet' })}
            onPay={() => {
              dispatch({ type: 'closeSheet' });
              dispatch({ type: 'toast', text: gt('toast.demo_pay', { store: shop }) });
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
