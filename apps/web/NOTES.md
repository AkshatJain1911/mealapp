# apps/web: UI notes (branch `ui`)

**Checkouts.** This work lives in `C:\Users\User\mealapp-ui`, a git worktree of `C:\Users\User\mealapp` (the main checkout, on `main`, used by another session; don't switch its branch). They share one `.git`. This worktree has its own `node_modules` (`npm install` at its root). The first-run work is merged into `main` (PR #4). The week plan is merged into `main` too. The groceries screen is only on `origin/ui` until merged. CLAUDE.md belongs to the other session, so read it but don't edit it. `design/` at the worktree root holds design files: `weekplan-screens.png` (six target states), `groceries-screens.png` (nine), and their sources `weekplan-reference.html` and `groceries-reference.html` (a custom template format: read them, don't run them).

**Run it.** `cd apps/web && npx next dev -H 0.0.0.0 -p 3001` (port 3000 is the other session's server). On the iPhone, same Wi-Fi: `http://<PC LAN IP>:3001` (was `192.168.1.7`; check with `ipconfig`). `allowedDevOrigins` in `next.config.ts` allows `192.168.*.*` and `10.*.*.*`; without it the page never hydrates and sticks on the splash. Windows Firewall already allows Node inbound. Tests: `npm test` (vitest, `src/**/*.test.ts`). Screenshots of the six plan states at 390×844 and 360×640: `node scripts/screenshots.mjs [outDir]` (playwright-core driving the installed Chrome; dev server must be up). Typecheck with `npm run typecheck` (runs `next typegen` first; plain `tsc` misses `LayoutProps`). Next 16 differs from training data: read `node_modules/next/dist/docs/` (see AGENTS.md).

## First run

**Files** (all under `src/`):
- `app/page.tsx`: `/` is the first-run flow. After the name it goes to `/onboarding` (household questions, from main), whose summary returns to `/?at=home`, which redirects to `/plan`. Returning users with setup done go straight to `/plan`. The plan's subtitle (✎) also links to `/onboarding`.
- `first-run/first-run.tsx`: phases boot → splash → language → features → name → home (`home` = `router.replace('/plan')`); splash timeline; persistent header; bowl progress (Continue on language fills 1, Continue on name fills 2 and 3).
- `first-run/thali.tsx`: logo SVG and its colours (`THALI`); props `filled`, `assemble` (splash build), `initialFilled`.
- `first-run/screens.tsx`: Language, Name and age. (The Home placeholder is gone; "Restart onboarding" is a dev-only button at the bottom of the plan's day view; it clears the profile, the onboarding draft and the plan.)
- `first-run/features/`: carousel (`features-screen.tsx`), HTML mocks of Cart, Spin and Savings (`mocks.tsx`), `phone-frame.tsx`.
- `first-run/ui.tsx`: Screen, Heading, PrimaryButton, Choice (radio in label), BackButton.
- `first-run/storage.ts`: localStorage key `mealapp.first-run.v1` {language, name, age?, completed}; in-memory fallback when storage throws. `completed` → returning users get a ~0.3 s splash, then `/plan`.
- `first-run/use-visual-viewport.ts`: fixed shell sized to the visual viewport (`--vvh`, `--vv-top`) so the iOS keyboard can't cover the input or Continue. Reference-counted: Next keeps a left route mounted but hidden (`cacheComponents`), and its cleanup could otherwise unlock the next route.
- `i18n/first-run/*.ts`: one file per language (en hi ta te bn mr kn gu); `ft()` falls back to English.
- `app/globals.css`: colour tokens (paper, ink, muted, mint, sky, peach…). `app/layout.tsx`: Inter + six Noto Sans faces, not preloaded.

## Week plan (`/plan`)

Ported from `design/weekplan-reference.html` (the six states are in `design/weekplan-screens.png`). Merged into `main`. Every size, colour, radius and string comes from the HTML file, as arbitrary Tailwind values (`rounded-[26px]`); don't round them to Tailwind defaults.

**Files** (under `src/`)
- `plan/types.ts`: `PlanSource`, the only thing components talk to; `plan/source.ts` points it at the mock. `PlanState` = core `Week` + picks + skipped + never + spins, which is exactly what Undo restores.
- `plan/mock-data.ts`: the design's 60 dishes and week, on core's `Week`/`Day`/`Meal` shapes (dataset ids where one exists). **Placeholders, not data:** every price (the design's cost unit × ₹2), every cooking time, ₹640 essentials, ₹28 lunch sides, ₹32 carry phulka, the ₹5,400 budget, and the household (3 people, veg, week of 28 Dec 2026).
- `plan/mock-source.ts`: the rules (below). `plan/keys.ts`: pick/skip keys (`"0:sabzi"`, `"0:lunch"`).
- `plan/view.ts`: everything the screen shows, as pure functions (rows, lunch card, day minutes, strip dots, soak, filters, deltas, cook menu, wa.me URL, totals). `plan/plate.ts`: `thali()`/`mini()` disc maths.
- `plan/reducer.ts`: the one reducer (plan, view, day, sheet, filter, query, toast, reminders). `plan/storage.ts`: `mealapp.plan.v1`, validated on load (same week, known dishes), memory fallback when storage throws. `plan/use-mounted.ts`: gate for storage reads.
- `plan/components/`: WeekPlanScreen, DayStrip, DayView, WeekView, MealRow, LunchCard, Thali, MiniPlate, Sheet (shared), SwapSheet, CookSheet, UndoToast, TotalBar, icons.
- `i18n/plan.ts`: English copy (`pt()`) and the cook's Hindi (`ph()`). `app/plan/page.tsx`, `app/groceries/page.tsx`.
- `plan/plan.test.ts` (vitest), `scripts/screenshots.mjs`, `vitest.config.mts`.

**Behaviour** (what the mock implements; the real planner must keep it)
- Alternatives: same kind as the slot (with a dal on the plate, a dry sabzi swaps for a dry one; without one, any sabzi), not already in the week, not "never", paneer at most once in the week. Order is best fit (in season first). Each shows the whole week's change, re-totalled; a carried-forward sabzi counts twice.
- Carry-forward: a dinner that is a plate of the lunch sabzi is the same batch. Swapping the lunch sabzi changes both; the sheet says so before the tap, and the toast says "Changed for lunch and dinner". Swapping only the dinner away from a dry sabzi on a rice lunch toasts "X is now only for lunch…" (not in the design; asked for).
- Filters: Best fit, Quicker, Lighter, High protein, Cheaper. One that would show nothing is hidden (the active one stays). Search applies on top of the filter.
- "Not cooking": the cost goes, the row stays greyed ("Tap to add it back"), and a carried dinner whose lunch is skipped says "Cooked fresh". "Never suggest": the dish is gone for good and the best-fit alternative goes in.
- Shuffle keeps the user's picks, carried-forward dinners, the leftovers night and skipped meals.
- Every change toasts with Undo for 6.5 s, restoring plan, picks, skips and never together.
- Soak reminder the day before a rajma, kala chana or lobia lunch, unless that lunch is skipped. "Remind me" only toggles its label.
- Cook sheet: the day in Hindi, skipped meals left out, the "make it for both" line when lunch and dinner share a sabzi; the button opens `wa.me/?text=` (no cook number yet).

**Where it departs from the reference HTML** (each on purpose)
- Send on WhatsApp opens wa.me; the reference only toasted.
- "Never suggest" puts in the best-fit alternative; the reference took the first in catalogue order.
- Shuffle keeps the leftovers night; the reference could shuffle it away.
- The subtitle's ✎ goes to `/onboarding`; the reference linked a budget page that doesn't exist.
- Thali bowls scale out and back in on a swap (`Thali animate`, ~250 ms spring), not in the reference. `LunchCard` is keyed by day, so changing day doesn't bounce every bowl.
- On a short screen (keyboard up, shell < 600 px), focusing search makes the swap sheet full height and hides its two action buttons. Blur restores them 250 ms late, so a tap on a result lands first.
- Hit areas: the 41 px day buttons at 360 wide and the 40 px Day/Week toggles get pseudo-element extensions to 44 px+.

**Gotchas**
- The plan shell is `leading-[normal]`. The design has no CSS reset, so unstyled line-heights are `normal`, not preflight's 1.5. Without it every card was ~5 px taller.
- `cacheComponents` keeps a route you navigate away from mounted but hidden. On `/groceries`, `/plan` is still in the DOM (two totals), and that hidden route's effect cleanups run late. That is why `use-visual-viewport.ts` is reference-counted.
- Storage is read via `useMounted()` + lazy `useReducer` init, not setState in an effect: the lint rule `react-hooks/set-state-in-effect` fails the latter.
- A closing sheet keeps its last props (AnimatePresence), so it doesn't flash the post-swap state while sliding out.
- Focus returns to the tapped dish (`data-focus-key`). If that dish is gone (lunch skipped), it falls back to the meal's row, then to Shuffle.
- `people()` moved into the `useI18n` hook on main. `view.ts` uses English `t()` for "3 people" because the plan copy is English-only for now.
- Next's dev indicator is off in `next.config.ts`: it covered the budget line.

**Verification**
- `npm test`: 24 tests covering the design's own numbers (₹4,244; ₹4,236 after the swap; −₹8/−₹56/−₹48/Same/+₹8), a linked swap, whole-week deltas for every alternative, skip and restore, undo after each kind of change, the paneer limit, shuffle keeping picks, never, and search with a filter.
- `node scripts/screenshots.mjs <dir>` shoots the six states at 390×844 and 360×640. Against the design PNG the mean pixel difference is 1.2–1.6 (anti-aliasing) for five states and ~5 for the cook sheet. The cook sheet's Hindi is Noto Sans Devanagari, slightly wider than the system font the design was rendered with; row positions match.
- Checked in Chrome by script (not in the repo):
  - the week fits 390×844 without scrolling
  - sheets: focus trap, Escape, backdrop and swipe close; focus returns to the tapped dish
  - inert page behind sheets; reduced motion; the 430 px desktop column
  - persistence across reload; works with localStorage throwing
  - the 6.5 s toast; the full intro → onboarding → `/plan` path
- At 360×640 nothing clips. The title wraps to two lines beside the toggle, and the cook card scrolls inside itself.

**Plugging in the real planner**: implement `PlanSource` over core and point `source.ts` at it. Components and the reducer don't change. Core doesn't have these yet (left unchanged, listed for the planner's owner):
- no colour, fleck or shape on `Dish` for drawing plates
- no per-dish sitting cost, and no "re-price an edited week" call for deltas
- light / protein / in-season / paneer would be derived from weight and ingredients
- UI kinds vs core's course + texture + meal_slots: rajma, kala chana and lobia are `legume` in core but fill the dal slot here
- nothing for skipped meals, picks or the never list
- the leftovers night is a shape with no dish (drawn as a stand-in dish)
- carry-forward is inferred (a dinner plate of the lunch sabzi), as core does
- the lunch base comes from a mock rule, not `Dish.bases`
- sides and minutes are mock constants
- alternatives don't run `validateDay` (rice cap, cook-time cap, variety cap)

**Open**
- iOS keyboard handling for the swap search is untested on a real iPhone.
- `/onboarding` answers don't feed the plan; the household is mocked.
- Plan copy is English only (TODO(i18n)).
- The onboarding summary's button still says "Go to home", which now opens the plan.

## Groceries (`/groceries`)

Ported from `design/groceries-reference.html` (the nine states are in `design/groceries-screens.png`). "See groceries" on `/plan` opens it. Back is `router.back()` when the plan opened it (a sessionStorage flag, `groceries/nav.ts`), so the plan keeps its scroll and view; otherwise it links to `/plan`. On `ui`, no PR.

**Files** (under `src/groceries/`)
- `build-list.ts`: `buildGroceryList(plan, {members})`, pure. Per day it drops skipped meals and asks core's `cookingFor()` what is cooked (re-based recipes, the 90 g / 250 g batch floors, linear staples, sub-linear oil and masala, a base and the lunch sides per sitting, and a carried-forward sabzi as **one batch for both sittings**). It sums each ingredient over the week with its dishes, days and slots, then rounds up to whole packs. "About 2 kg left for next week" is shown only for monthly-cadence items and is worked out from pack minus need. Sorted by group, then the design's order.
- `catalog.ts`: shopper names, Hindi, group, icon, pack style per ingredient. `types.ts`: `GroceryItem`, `GroceryList`.
- `placeholder-data.ts`: **PLACEHOLDER.** Recipes for the 20 plan dishes packages/data lacks (two are in the default week: poori sabzi, guava and orange) and 8 missing ingredients with made-up pack prices. The header lists them all. Replace when the dataset has them.
- `reference-list.ts`: the design's fixed 32 items, 10 basics and prices, for `?list=reference` and the tests.
- `store/types.ts`: `StoreProvider` {getQuote(items), fillCart(items, {signal, onItem})}; a `StoreQuote` has per-item prices (paise), unavailable ids, fees, delivery minutes, `checked_at`. `store/mock.ts`: Instamart, Blinkit, Zepto mocks on the design's prices (other items: seed price × a per-app factor). `store/config.ts`: which apps, and the switches below.
- `compare.ts`: totals, cheapest, and every line the screen shows (`screenModel`, `rowModel`, `readyRows`), all pure. `state.ts`: the reducer. `storage.ts`: `mealapp.groceries.v1` per week (ticks, quantities, basics, sabziwala, chosen app), pruned to items still on the list. `share.ts`: Hindi list and wa.me URL.
- `components/`: GroceriesScreen, StorePicker, GroceryGroup, GroceryRow, SabziwalaCard, BasicsCard, ShareListSheet, CartSheet (both on the plan's `Sheet`), GroceryIcon (the reference's SVG icons, shape for shape), Money (counts to a new total over 250 ms).
- `i18n/groceries.ts`: all copy (`gt()`). `groceries.test.ts`. `scripts/groceries-screenshots.mjs`, `scripts/groceries-swap-check.mjs`.
- Plan side: `plan/storage.ts` gained `planSnapshot()`/`subscribePlan()`, so the list follows swaps through `useSyncExternalStore` even while Next keeps `/groceries` mounted but hidden. The dev "Restart onboarding" also clears grocery state.

**Switches**: `NEXT_PUBLIC_GROCERY_STORES=swiggy,zepto` (build-time; default all three). Per visit: `?stores=swiggy`, `?sim=slow`, `?sim=fail-blinkit`, `?sim=fail-all`, `?sim=runout` (paneer runs out mid-fill), `?list=reference` (the design's list; doesn't save).

**Rules** (tested): total = ticked items × quantity + that app's fees (handling ₹12/15/13; ₹30 delivery under ₹199). Cheapest = fewest missing, then lowest total; an app missing items never wins, and the sub line names what it lacks. First load selects the cheapest (or the saved app), then never switches by itself: "Save ₹X on Zepto" is offered instead, only between apps missing the same number. No highlight in an open row when every app charges the same. Basics start unticked. A failed app shows "Couldn't check" and retries on tap; all failing turns the order button into Try again. An item that runs out mid-fill is shown in the ready summary and counts as missing at that app from then on.

**Where it departs from the reference** (each on purpose or asked for)
- "Sample prices" under the title while mocks are in use (moves the title up ~8 px against the PNG).
- Totals count to the new value; states the design lacks (loading, failed, all failed, ran out, empty, 1 and 2 apps) use new copy, marked in `i18n/groceries.ts`.
- "Open Instamart to pay" toasts that it's a demo. Nothing is ever shown as ordered.
- Below 375 px the order button's padding drops to 16 px so "Save ₹X on …" stays on one line; the sabziwala card shows only the icons that fit whole.

**Verification**
- `npm test`: 26 grocery tests (default week; swap, skip and undo change the list; carried sabzi bought once; leftovers night buys nothing; household scaling; pack rounding and leftover notes; the design's totals ₹3,357 / ₹3,563 / ₹3,325 and after each change; missing never wins; cheapest changes after unticking without auto-switching; sabziwala on/off restores ticks and quantities; fees; empty cart; one/all failing; 1 and 2 apps; row highlights; run-out; share text).
- `node scripts/groceries-swap-check.mjs`: /plan → /groceries → Back → swap aloo methi for gajar matar → /groceries: methi gone, carrots 500 g → 1 kg, potatoes 2 → 1 kg; Back keeps the swap; a fresh load agrees.
- `node scripts/groceries-screenshots.mjs <dir> [base] [w] [h]` (env `STATES=list,flip`): the nine design states plus `x-*` extras. Mean pixel difference against the PNG at 390×844: 1.1–2.5 for eight states (the top band is the "Sample prices" label), 4.8 for the share sheet (Noto Sans Devanagari is wider than the design's system font; rows line up). At 360×640 nothing clips or overlaps.

**Open**
- Staples are bought as whole packs in this week's cart (atta 5 kg, oil, rice), against CLAUDE.md decision 5 (a monthly staples run, amortised). It inflates the weekly total against the budget. Needs a product call on how the monthly run shows here.
- All three mocks fill a cart. Per CLAUDE.md only Instamart can be automated; Blinkit and Zepto would get a copyable list or deep link. `canAutomate` is on the provider, but no design exists for that state.
- Daily milk, morning tea, fruit and eggs (the essentials) aren't in the plan, so the list misses them.
- `@mealapp/data` + core in the client bundle: ~126 KB minified, ~26 KB gzipped (esbuild of `build-list.ts`). Over CLAUDE.md's ~50 KB line; moving the list to a server route would remove it.
- Provider shape vs CLAUDE.md's `GroceryProvider` (packages/providers is empty): no `search()` or `deepLink()`; pincode is optional in options, not an argument; `fillCart` with progress and abort instead of `addToCart(items, auth)`; ids are swiggy/blinkit/zepto only.
- Prices for volatile produce say "Price changes week to week." in the open row only.
- The plan screen's weekly total (mock per-dish costs, ₹4,244 for the default week) and the groceries total (store prices for the packs, about ₹3,430 for the same week) are different numbers for the same week. Nothing reconciles them yet.

## Data and storage (read before merging the stores)

There is no backend: everything lives in this browser. Each screen owns its own store, and they share data only through the plan's localStorage entry. The next task merges them into one store.

**Keys**

| Key | Where | Owner (file) | Holds | Valid when |
|---|---|---|---|---|
| `mealapp.first-run.v1` | localStorage | `first-run/storage.ts` | `{language, name, age?, completed}` | always; `completed` skips the intro |
| `mealapp.onboarding.v1` | localStorage | `app/onboarding/draft-store.ts` | onboarding answers (`OnboardingDraft`: goals, members, budget, diet, veg_days, slots) | each field is sanitised on read; bad fields are asked again |
| `mealapp.plan.v1` | localStorage | `plan/storage.ts` | `PlanState`: core `Week` + `picks` + `skipped` + `never` + `spins` | same `week_of` as the source's fresh week and every dish still known; else the fresh week |
| `mealapp.groceries.v1` | localStorage | `groceries/storage.ts` | `{week_of, picks: {off, qty, basics, local}, store}` | same `week_of` as the list; else empty. Saved with only the ids on the current list |
| `mealapp.groceries.from-plan` | sessionStorage | `groceries/nav.ts` | `'1'` when "See groceries" opened the page | read and removed on the first render of `/groceries`; it makes Back call `router.back()` |

Every localStorage store probes storage first and falls back to a module-level in-memory copy when it throws (disabled, private mode, quota). That copy lasts for the visit only.

**How /plan stores its data.** `WeekPlanScreen` reads `loadPlan(fresh)` once, as the lazy init of its `useReducer`, behind `useMounted()`. It writes `savePlan(plan)` in an effect on every change. It never re-reads: it doesn't follow edits made in another tab. The household and the fresh week come from `planSource.getWeekPlan()` (the mock, `MOCK_HOUSEHOLD`: 3 people, ₹1,800 a head). Undo state, the open sheet, the filter and the toast live in the reducer only and are not saved.

**How /groceries gets the plan.** It never calls `loadPlan`. It subscribes to the saved JSON with `useSyncExternalStore(subscribePlan, planSnapshot)` and parses it with `parsePlan(json, fresh)`, which applies the same validity check. `savePlan` and `clearPlan` notify subscribers in the same tab, and a `storage` event covers other tabs. This is what makes a swap on `/plan` reach the list while Next keeps `/groceries` mounted but hidden (`cacheComponents`). Both screens import the same `plan/storage.ts` module, so the in-memory fallback is shared too. The list itself (`buildGroceryList(plan, household)`) is derived on every plan change and is never stored. Price quotes live in the screen's reducer only, keyed by a signature of `week_of` + item ids and packs; they are fetched again when it changes.

**How /groceries stores its own data.** The reducer starts from `loadGroceries(week_of, stores)` and an effect calls `saveGroceries(list, picks, store)` on every change. A saved app that is no longer in the config is dropped. Picks are keyed by ingredient id (`potato`, `atta`), so they survive any plan change that keeps the ingredient, and `qty` multiplies the suggested amount (`qty: 2` on onions = 2 x 3 kg). `?list=reference` neither reads nor writes. The cart run, the open row, sheets and toasts are not saved.

**Shared and not shared**
- Both screens take the household from `planSource.getWeekPlan()`. The onboarding answers (`mealapp.onboarding.v1`) don't reach either screen yet.
- A week change empties both: the plan falls back to the fresh week, and grocery picks for another `week_of` are ignored.
- The dev-only "Restart onboarding" on `/plan` clears all four localStorage keys (`clearProfile`, `clearDraft`, `clearPlan`, `clearGroceries`).
- `/plan` does not read grocery state, and `/groceries` doesn't write the plan.

**Points for the merge**
- One store would own the plan and the grocery picks together. `/plan` would then subscribe as `/groceries` does now, instead of reading once.
- Keep a `week_of` check on load and the id pruning on save.
- Keep the in-memory fallback, and keep notifying subscribers within the tab: Next keeps hidden routes mounted.
- Undo on `/plan` restores `PlanState` only. If grocery picks join the same state, decide whether Undo should also restore them (today a swap that drops an item quietly loses its tick and quantity).
- Rename keys with a version bump (`.v2`), or migrate `mealapp.plan.v1` and `mealapp.groceries.v1` on first load, so nobody loses a week they've edited.

## First run: non-obvious decisions
- Framer Motion (v15) breaks CLAUDE.md's 50 KB rule; the user asked for it. It's loaded via `LazyMotion` + `domMax` (needed for `layoutId`), `m.*` only (`strict`).
- Splash → header is one shared `layoutId="thali"`. The splash logo sits in its own layer outside AnimatePresence, or the handoff turns into a crossfade. `SplashStack` is drawn twice (mint layer and logo layer) so the logo lines up with the text. Only the copy's text is `invisible`; hiding the wrapper hid the logo.
- The header logo mounts full (`initialFilled`) and empties mid-move. Mounting empty made the bowls go dark at take-off.
- Feature mocks are HTML, not screenshots: sharp, no image weight. Savings compares against ordering in, never groceries (decision 4), labelled "Example" (3 people, 7 dinners, ₹300 vs ₹80 a plate).
- The carousel autoplays once (4 s a slide) and stops on touch, key or focus. The heading's own mount focus is excluded, or autoplay never starts.
- Colour tokens were moved a few RGB units to the spec values; `/onboarding` uses the same tokens.

## Unfinished or untested
- iOS keyboard behaviour is untested on a real iPhone (only faked by shrinking the viewport in Chrome).
- Only the greeting and Continue are translated, and no native speaker has checked them. All else is TODO(i18n), including the feature captions and mocks.
- Two captions overclaim against CLAUDE.md, pending the user's call. Cart: "order from the cheapest" only works for Instamart (Zepto and Blinkit are deep link or list). Spin: "with the groceries you already have" (the spinner isn't pantry-aware).
- Bundle size isn't measured. The autoplay has no pause control. (Week-plan open items are in its section.)
