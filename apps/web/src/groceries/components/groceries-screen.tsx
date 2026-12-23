'use client';

import { AnimatePresence, LazyMotion, MotionConfig, domMax } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { gt, items as countText } from '@/i18n/groceries';
import { introFontVar } from '@/first-run/intro-font';
import { useVisualViewportVars } from '@/first-run/use-visual-viewport';
import { BackArrow } from '@/nav/back-arrow';
import { PLAN_SETUP, inSetup } from '@/nav/flow';
import { finishSetup, goBack, markStep, setFlash, tagSetupUrl } from '@/nav/nav';
import { useNightPage } from '@/nav/use-night-page';
import { emptyPlanFor } from '@/plan/from-today';
import { sameHousehold } from '@/plan/household';
import { useHousehold } from '@/plan/use-household';
import { appStore } from '@/store/app-store';
import { planOf, type AppDoc } from '@/store/doc';
import { sendOrder } from '@/home/order';
import { useAppDoc } from '@/store/use-app-doc';
import { GROUPS } from '../catalog';
import { byDish } from '../by-dish';
import { allBought, fillable, inCart, isOn, packsOf, rowModel, screenModel, storeSum, type QuoteState, type StoreRef } from '../compare';
import { namesText } from '../needs';
import { REFERENCE_LIST } from '../reference-list';
import { shareRows } from '../share';
import { initialState, reducer, type Action, type GroceryState } from '../state';
import { createProviders, groceryConfig, type GroceryConfig } from '../store/config';
import type { QuoteItem, StoreId, StoreProvider } from '../store/types';
import type { GroceryItem, GroceryList } from '../types';
import { baselineNow, comparisonOf } from '../week-need';
import { ItemAisle } from './aisle';
import { AisleStack } from './aisle-stack';
import { BasicsCard } from './basics-card';
import { CartItemsSheet } from './cart-items-sheet';
import { CartSheet } from './cart-sheet';
import { GroceryCart, throwInCart } from './grocery-cart';
import { DishShop } from './dish-shop';
import { DeliveryStrip } from './delivery-strip';
import { ItemDetail } from './item-detail';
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
  const household = useHousehold();
  const doc = useAppDoc();
  const router = useRouter();
  // New onboarding answers make a new plan, and /plan makes it.
  const plan = doc?.week.plan ?? null;
  const stale = household !== null && plan !== null && !sameHousehold(plan.household, household);
  useEffect(() => {
    if (stale) router.replace('/plan');
  }, [stale, router]);
  useVisualViewportVars();
  useNightPage();
  return (
    <div className={`night fixed inset-x-0 top-0 ${introFontVar}`} style={{ height: 'var(--vvh, 100dvh)', transform: 'translate3d(0, var(--vv-top, 0px), 0)' }}>
      {/* null while hydrating: storage is read on the first client render. */}
      {household && !stale && <Groceries />}
    </div>
  );
}

const sigOf = (list: GroceryList) => `${list.week_of}|${[...list.items, ...list.basics].map((i) => `${i.id}:${i.packs}`).join(',')}`;

const quoteItems = (list: GroceryList): (QuoteItem & { seed_pack_paise: number | null })[] =>
  [...list.items, ...list.basics].map((i) => ({ id: i.id, name: i.name, unit: i.unit, pack_size: i.pack_size, packs: i.packs, seed_pack_paise: i.seed_pack_paise }));

function Groceries() {
  const doc = useAppDoc();
  return doc ? <GroceriesBody doc={doc} /> : null;
}

/**
 * The list follows the shared plan; ticks, quantities and the chosen app are saved in the shared
 * store, so Today sees them too. `?list=reference` (the design's list) neither reads nor writes them.
 *
 * Two versions (nav/flow.ts). During setup: back to the plan, and "I'll order later" under the order
 * button; ordering or "later" finishes setup and opens home. After setup, opened from home: back to
 * home; only what is still needed is priced and ordered, and when everything is bought it says so.
 */
function GroceriesBody({ doc }: { doc: AppDoc }) {
  const router = useRouter();
  const setup = inSetup(doc);
  // On each visit (Next re-runs effects when it shows this route again).
  useEffect(() => {
    tagSetupUrl(setup);
    if (setup) markStep('groceries');
  }, [setup]);
  const [cfg] = useState<GroceryConfig>(() => groceryConfig(window.location.search));
  const weekPlan = doc.week.plan;
  const never = doc.never;
  const plan = useMemo(() => planOf({ ...doc, week: { ...doc.week, plan: weekPlan }, never }) ?? emptyPlanFor(doc.week.week_of), [weekPlan, never]); // eslint-disable-line react-hooks/exhaustive-deps
  // One comparison for every screen (needs.ts): what the plan needs against what's bought, sent or at
  // home. Covered items show as "Already have it"; the household's own recipes replace the app's.
  const { order: ord, baseline, addons } = doc.week;
  const recipes = doc.recipes;
  const cmp = useMemo(
    () => (cfg.reference ? null : comparisonOf({ ...doc, week: { ...doc.week, plan } })),
    [cfg.reference, plan, ord, baseline, addons, recipes], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const list = cmp ? cmp.list : REFERENCE_LIST;
  // "New for your changes": before ordering, what changes added; after, everything still to buy.
  const fresh = useMemo(() => {
    if (!cmp) return [] as GroceryItem[];
    return (cmp.mode === 'before' ? cmp.added : cmp.toBuy).map((i) => ({ ...i, uses: i.forText || i.uses }));
  }, [cmp]);
  const freshIds = useMemo(() => new Set(fresh.map((i) => i.id)), [fresh]);
  const changed = cmp?.mode === 'before' && cmp.removed.length ? gt('changed', { items: namesText(cmp.removed) }) : '';
  const household = plan.household;
  const sig = sigOf(list);
  const providers = useMemo(() => createProviders(cfg, [...list.items, ...list.basics].map((i) => i.id)), [cfg, list]);
  const stores: StoreRef[] = useMemo(() => providers.map((p) => ({ id: p.id, name: p.name })), [providers]);
  const order = useMemo(() => stores.map((s) => s.id), [stores]);

  const savedOf = useCallback((d: AppDoc): Pick<GroceryState, 'picks' | 'store'> => ({
    picks: d.week.picks,
    store: d.week.store && cfg.stores.includes(d.week.store) ? d.week.store : null,
  }), [cfg.stores]);
  const [ui, setUi] = useState<GroceryState>(() => initialState(savedOf(doc)));
  const uiRef = useRef(ui);
  const s: GroceryState = cfg.reference ? ui : { ...ui, ...savedOf(doc) };
  const dispatch = useCallback((a: Action) => {
    const cur: GroceryState = cfg.reference ? uiRef.current : { ...uiRef.current, ...savedOf(appStore.getDoc()) };
    const next = reducer(cur, a);
    if (!cfg.reference && (next.picks !== cur.picks || next.store !== cur.store)) {
      appStore.update((d) => ({ ...d, week: { ...d.week, picks: next.picks, store: next.store } }));
    }
    uiRef.current = next;
    setUi(next);
  }, [cfg.reference, savedOf]);

  // ─── Quotes: every app in parallel, again whenever the list changes ───
  const fetchQuote = useCallback((p: StoreProvider, signal: AbortSignal) => {
    p.getQuote(quoteItems(list), { signal })
      .then((quote) => dispatch({ type: 'quote', sig, store: p.id, state: { status: 'ok', quote }, list, order }))
      .catch(() => {
        if (!signal.aborted) dispatch({ type: 'quote', sig, store: p.id, state: { status: 'error' }, list, order });
      });
  }, [list, sig, order, dispatch]);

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

  useEffect(() => {
    if (!s.toast) return;
    const id = s.toast.id;
    const t = window.setTimeout(() => dispatch({ type: 'dismissToast', id }), TOAST_MS);
    return () => clearTimeout(t);
  }, [s.toast, dispatch]);

  const budget = household.budget_per_person_weekly_paise * household.members.length;
  const model = screenModel({ list, picks: s.picks, stores, quotes, selected: s.store, budget_paise: budget, firstLoadDone: s.firstLoadDone });
  // After setup, with every item bought (and nothing ticked again): no prices, no order button.
  const done = !setup && !cfg.reference && allBought(list, s.picks);
  const sel = model.sel;
  const shop = stores.find((x) => x.id === sel)!.name;
  const selQuote = quotes.get(sel);
  const byId = useMemo(() => new Map([...list.items, ...list.basics].map((i) => [i.id, i])), [list]);

  // ─── Filling the cart: one run at a time; closing the sheet aborts it ───
  const latest = useRef({ providers, picks: s.picks, byId });
  useEffect(() => {
    latest.current = { providers, picks: s.picks, byId };
  });
  const runId = s.cart?.phase === 'filling' ? s.cart.run : null;
  const runStore = s.cart?.store;
  const runItems = s.cart?.items;
  useEffect(() => {
    if (runId === null || !runStore || !runItems) return;
    const { providers: ps, picks, byId } = latest.current;
    const p = ps.find((x) => x.id === runStore);
    if (!p) return;
    const ac = new AbortController();
    p.fillCart(runItems.flatMap((id) => (byId.has(id) ? [{ id, qty: packsOf(picks, byId.get(id)!) }] : [])), {
      signal: ac.signal,
      // Something running out shows in the sheet ("Ran out just now"), not as a toast over it.
      onItem: (event) => dispatch({ type: 'fillItem', run: runId, event }),
    })
      .then((result) => dispatch({ type: 'fillDone', run: runId, result }))
      .catch(() => {
        if (!ac.signal.aborted) dispatch({ type: 'fillFailed', run: runId });
      });
    return () => ac.abort();
  }, [runId, runStore, runItems, dispatch]);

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

  const vegItems = list.items.filter((i) => i.section === 'veg' && isOn(s.picks, i));
  const cartItems = inCart(list, s.picks);
  const calm = stores.length === 1 && model.me !== null && !model.empty && !model.allFailed;
  const over = model.me !== null && model.me.week > budget;
  const sheetOpen = s.sheet !== null;
  const rows = (its: readonly GroceryItem[]) => its.map((i) => rowModel(i, s.picks, stores, quotes, sel));
  const sample = providers.some((p) => p.sample);
  const had = (id: string) => byId.get(id)?.have === true;
  /** Oil, salt and masalas are in the cart only when added, so they are taken out another way. */
  const loose = (id: string) => byId.get(id)?.section === 'basic' && !had(id);
  const handlers = {
    onToggle: (id: string) => dispatch({ type: 'toggle', id, have: had(id) }),
    onMore: (id: string) => dispatch({ type: 'more', id }),
    onLess: (id: string) => dispatch({ type: 'less', id, have: had(id), packs: packsOf(s.picks, byId.get(id)!) }),
    onPlus: (id: string) => {
      const item = byId.get(id)!;
      if (isOn(s.picks, item) && !(s.picks.local && item.section === 'veg')) throwInCart(id);
      dispatch({ type: 'plus', id, have: had(id) });
    },
  };
  const notSold = selQuote?.status === 'ok' ? inCart(list, s.picks).filter((i) => selQuote.quote.prices[i.id] === undefined || selQuote.quote.unavailable.includes(i.id)) : [];
  // Items that ran out during this run are reported as "ran out", not as "not sold".
  const ranOut = new Set(s.cart?.ranOut ?? []);

  // By dish while the week is being bought. Once bought, what's left is a few items, not dishes.
  const dishes = useMemo(() => byDish(list), [list]);
  const [picked, setPicked] = useState<'dish' | 'all' | null>(null);
  const [dishAt, setDishAt] = useState('');
  const canDish = dishes.length > 0 && !done;
  const view = !canDish ? 'all' : picked ?? (cmp?.mode === 'before' ? 'dish' : 'all');
  const openItem = view === 'all' && s.open !== null ? byId.get(s.open) : undefined;
  const opened = openItem ? rowModel(openItem, s.picks, stores, quotes, sel) : null;
  const toast = s.toast && (
    <div key={s.toast.id} className="gr-in box-border flex min-h-14 items-center rounded-[26px] bg-ink px-5 py-2 text-[14px] leading-[1.35] font-semibold text-paper">
      {s.toast.text}
    </div>
  );

  // The design has no CSS reset: text without its own line-height is "normal", not preflight's 1.5.
  return (
    <div
      data-cart-host=""
      className="relative mx-auto flex h-full w-full max-w-[430px] flex-col overflow-hidden leading-[normal] text-ink"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div inert={sheetOpen} className="relative flex min-h-0 flex-1 flex-col">
        <div className={`gr-scroll flex min-h-0 flex-1 basis-0 flex-col overscroll-contain ${sheetOpen ? 'overflow-hidden' : 'overflow-y-auto'}`}>
          <div className="shrink-0 px-5 pt-4">
            <div className="flex items-center gap-3">
              {setup
                ? <BackArrow label={gt('back')} onClick={() => goBack(router, PLAN_SETUP)} />
                : <BackArrow label={gt('back.home')} onClick={() => goBack(router, '/')} />}
              <h1 className="m-0 min-w-0 flex-1 text-[26px] leading-[1.1] font-semibold tracking-[-1px]">{done ? gt('head.all_bought') : gt('title')}</h1>
              <button
                type="button"
                onClick={() => dispatch({ type: 'share', which: 'all' })}
                aria-label={gt('share_all')}
                className="flex size-[46px] shrink-0 items-center justify-center rounded-full border-0 bg-ink/10"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" stroke="var(--color-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            {/* One quiet line when all is well; what's going on in words when it isn't. */}
            <div className="mt-3 text-[14px] leading-[1.5] text-muted">
              {done ? gt('sub.all_bought') : calm ? (
                <>
                  <DeliveryStrip eta={model.eta} range={list.label} />
                </>
              ) : (
                <>
                  <div className="text-[16px] font-semibold text-ink">{model.head}</div>
                  <div>{model.sub}</div>
                </>
              )}
            </div>
          </div>

          {!done && stores.length > 1 && <StorePicker cards={model.cards} onPick={(store) => dispatch({ type: 'pick', store })} onRetry={(id) => retry(id)} />}

          {changed && <div className="mt-3 px-5 text-[14px] leading-[1.5] text-good">{changed}</div>}

          {canDish && (
            <div role="group" aria-label={gt('view.label')} className="mx-5 mt-3 flex shrink-0 rounded-full bg-ink/10 p-1">
              {(['dish', 'all'] as const).map((v) => (
                <button key={v} type="button" aria-pressed={view === v} onClick={() => setPicked(v)} className={`gr-t h-10 flex-1 rounded-full border-0 text-[14px] font-semibold ${view === v ? 'bg-ink text-paper' : 'bg-transparent text-ink'}`}>
                  {gt(`view.${v}`)}
                </button>
              ))}
            </div>
          )}

          {view === 'all' && !done && <p className="mx-5 mt-3 mb-0 shrink-0 text-center text-[13px] text-muted">{gt('untick')}</p>}

          {view === 'dish' ? (
            <DishShop
              dishes={dishes}
              at={dishAt}
              onAt={setDishAt}
              rowOf={(l) => rowModel(l.item, s.picks, stores, quotes, sel)}
              local={s.picks.local}
              onToggle={handlers.onToggle}
              onLess={handlers.onLess}
              onPlus={handlers.onPlus}
              onBasic={(id) => dispatch({ type: 'basic', id })}
              basicPrice={(id) => (selQuote?.status === 'ok' ? selQuote.quote.prices[id] ?? null : null)}
            />
          ) : <AisleStack>
            {[{ id: 'new' as const, its: fresh }, ...GROUPS.map((g) => ({ id: g.id, its: list.items.filter((i) => i.section === g.id && !freshIds.has(i.id)) }))].filter((a) => a.its.length > 0).map((a) => (
              <ItemAisle
                key={a.id}
                id={a.id}
                rows={rows(a.its)}
                open={s.open}
                local={s.picks.local}
                onToggle={handlers.onToggle}
                onMore={handlers.onMore}
                onLocal={() => dispatch({ type: 'toLocal' })}
                onSendVeg={() => dispatch({ type: 'share', which: 'veg' })}
                onPutBack={() => dispatch({ type: 'unlocal' })}
              />
            ))}
            {list.basics.length > 0 && (
              <BasicsCard
                basics={list.basics}
                on={(id) => s.picks.basics[id] === true}
                priceOf={(id) => (selQuote?.status === 'ok' ? selQuote.quote.prices[id] ?? null : null)}
                onToggle={(id) => dispatch({ type: 'basic', id })}
              />
            )}
          </AisleStack>}
        </div>

        {!done && (
          <div className="relative z-10 shrink-0 -mt-7 rounded-t-[28px] bg-bar px-5 pt-[14px] shadow-[0_-10px_30px_rgb(0_0_0/0.35)]" style={{ paddingBottom: `calc(${setup ? 4 : 16}px + env(safe-area-inset-bottom))` }}>
            <div role="status" className="pointer-events-none absolute inset-x-4 bottom-full z-50 mb-3">{toast}</div>
            {opened && <ItemDetail row={opened} onAdd={() => handlers.onToggle(opened.item.id)} onLess={() => handlers.onLess(opened.item.id)} onPlus={() => handlers.onPlus(opened.item.id)} onClose={() => handlers.onMore(opened.item.id)} />}
            <div className="flex items-center gap-3">
              <GroceryCart items={cartItems} label={countText(cartItems.length)} onOpen={() => dispatch({ type: 'items', ids: cartItems.map((i) => i.id) })} />
              <div className="min-w-0 flex-1">
                <div className="text-[23px] leading-[1.1] font-semibold tracking-[-0.9px] tabular-nums">{model.me ? <Money paise={model.total} /> : '₹—'}</div>
                {model.better ? (
                  <button type="button" onClick={() => dispatch({ type: 'pick', store: model.better!.store })} className="relative border-0 bg-transparent p-0 text-left text-[13px] font-semibold text-coriander before:absolute before:-inset-x-2 before:-inset-y-[13px] before:content-['']">
                    {model.better.text}
                  </button>
                ) : sample && <div className="mt-[3px] text-[12px] leading-[1.3] whitespace-nowrap text-muted">{gt('sample')}</div>}
              </div>
              <button
                ref={orderBtn}
                type="button"
                onClick={onOrder}
                disabled={!model.canOrder}
                className="gr-t h-[52px] shrink-0 rounded-full border-0 px-[18px] text-[15px] font-semibold tracking-[-0.2px] text-cta-ink max-[374px]:px-[13px] max-[374px]:text-[13.5px]"
                style={{ background: model.canOrder ? 'var(--color-cta)' : 'var(--color-off)' }}
              >
                {model.orderText}
              </button>
            </div>
            {(model.calm || model.share || setup) && (
              <div className="mt-2 flex min-h-11 items-center justify-between gap-3 text-[13px]">
                <span className="min-w-0 text-[12.5px] leading-[1.4]">
                  {model.calm && <span className={`block font-semibold ${over ? 'text-bad' : 'text-good'}`}>{model.calm}</span>}
                  {model.share && <span className="block text-muted">{model.share}</span>}
                </span>
                {setup && !cfg.reference && (
                  <button type="button" onClick={() => finishSetup(router)} className="h-11 shrink-0 border-0 bg-transparent p-0 text-[14px] font-semibold text-ink">
                    {gt('later')}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {done && <div role="status" className="pointer-events-none absolute inset-x-4 z-50" style={{ bottom: 'calc(24px + env(safe-area-inset-bottom))' }}>{toast}</div>}

      <AnimatePresence>
        {s.sheet?.type === 'share' && (
          <ShareListSheet
            key="share"
            which={s.sheet.which}
            rows={shareRows(s.sheet.which === 'veg' ? vegItems : inCart(list, s.picks), s.picks)}
            onClose={() => dispatch({ type: 'closeSheet' })}
          />
        )}
        {s.sheet?.type === 'items' && (
          <CartItemsSheet
            key="items"
            rows={rows(s.sheet.ids.map((id) => byId.get(id)).filter((i) => i !== undefined))}
            total={model.me ? model.total : null}
            sample={sample}
            orderText={model.orderText}
            canOrder={model.canOrder}
            onOrder={onOrder}
            onLess={(id) => (loose(id) && packsOf(s.picks, byId.get(id)!) === 1 ? dispatch({ type: 'basic', id }) : handlers.onLess(id))}
            onPlus={(id) => dispatch({ type: 'plus', id, have: had(id) })}
            onAdd={(id) => (loose(id) ? dispatch({ type: 'basic', id }) : handlers.onToggle(id))}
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
            rowOf={(i) => rowModel(i, s.picks, stores, quotes, sel)}
            onCancel={() => dispatch({ type: 'closeSheet' })}
            onPay={() => {
              // Sent to the app, not bought: home asks whether the order went through.
              const cart = s.cart!;
              const added = cart.added.map((id) => byId.get(id)).filter((x) => x !== undefined);
              const saving = cart.store === model.best ? model.saving_paise : 0;
              const vs = saving > 0 && model.saving_vs ? { saving_vs: model.saving_vs } : {};
              const send = (d: AppDoc): AppDoc => {
                if (!added.length) return d;
                const items = Object.fromEntries(added.map((i) => [i.id, packsOf(s.picks, i)]));
                const missing = [...new Set([...cart.ranOut, ...notSold.map((i) => i.id)])];
                const total = storeSum(selQuote.quote, added, s.picks).total;
                // The main order: what's left out because the household has it counts as covered.
                const main = d.week.order.status === 'none' || (d.week.order.status === 'sent' && (d.week.order.sent?.kind ?? 'main') === 'main');
                const cartIds = new Set(inCart(list, s.picks).map((i) => i.id));
                const home = main ? Object.fromEntries(list.items.filter((i) => !i.have && !cartIds.has(i.id)).map((i) => [i.id, i.packs])) : undefined;
                return sendOrder(d, { store: cart.store, items, missing, total_paise: total, at: new Date().toISOString(), saving_paise: saving, ...vs, ...(home ? { home } : {}) }, baselineNow(d));
              };
              dispatch({ type: 'closeSheet' });
              if (cfg.reference) {
                dispatch({ type: 'toast', text: gt('toast.demo_pay', { store: shop }) });
                return;
              }
              // The demo note is shown on home, which opens next.
              setFlash(gt('toast.demo_pay', { store: shop }));
              if (setup) {
                finishSetup(router, send);
              } else {
                appStore.update(send);
                goBack(router, '/');
              }
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
