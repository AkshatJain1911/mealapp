# apps/web: UI notes (branch `ui`)

**Checkouts.** This work lives in `C:\Users\User\mealapp-ui`, a git worktree of `C:\Users\User\mealapp` (the main checkout, on `main`, used by another session; don't switch its branch). They share one `.git`. This worktree has its own `node_modules` (`npm install` at its root). The first-run work is merged into `main` (PR #4). The week plan is merged into `main` too. The groceries screen is only on `origin/ui` until merged. CLAUDE.md belongs to the other session, so read it but don't edit it. `design/` at the worktree root holds design files: `weekplan-screens.png` (six target states), `groceries-screens.png` (nine), and their sources `weekplan-reference.html` and `groceries-reference.html` (a custom template format: read them, don't run them).

**Run it.** `cd apps/web && npx next dev -H 0.0.0.0 -p 3001` (port 3000 is the other session's server). On the iPhone, same Wi-Fi: `http://<PC LAN IP>:3001` (was `192.168.1.7`; check with `ipconfig`). `allowedDevOrigins` in `next.config.ts` allows `192.168.*.*` and `10.*.*.*`; without it the page never hydrates and sticks on the splash. Windows Firewall already allows Node inbound. Tests: `npm test` (vitest, `src/**/*.test.ts`). Screenshots of the six plan states at 390×844 and 360×640: `node scripts/screenshots.mjs [outDir]` (playwright-core driving the installed Chrome; dev server must be up). Typecheck with `npm run typecheck` (runs `next typegen` first; plain `tsc` misses `LayoutProps`). Next 16 differs from training data: read `node_modules/next/dist/docs/` (see AGENTS.md).

## First run

**Files** (all under `src/`):
- `app/page.tsx`: `/` is the first-run flow. After the name it goes to `/onboarding` (household questions, from main), whose last answer opens `/plan` (there is no summary page). Returning users with setup done go straight to `/plan`. The plan's subtitle (✎) also links to `/onboarding`, which then starts over with the answers filled in. The cuisine question starts on "A bit of everything" and is optional in the saved draft, so people set up before it existed keep their plan and find it through ✎.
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

**Files** (`src/plan/`)
- `types.ts`: `PlanSource`, the only thing components talk to; `source.ts` points it at `planner-source.ts` (core's planner over the seed data). Functions are pure and take the state explicitly (`getAlternatives(state, day, slot)`), because state lives in the reducer. `PlanState.household` is who the week was planned for.
- `planner-source.ts`: `makePlan` runs `planWeek`; every swap is re-checked with `validateDay` and re-costed with `groceryList` (whole packs, so deltas jump). Shuffle and "never" also keep the day's theme, the season and the weekly meat/fish limit. `visuals.ts`: colour, fleck and shape per dish id (a test fails if a dish has none).
- `DayDishes.main` is the meal the thali card shows: lunch, or dinner when lunch isn't planned. One-dish main meals (biryani, chole-puri) use the `dal` or `sabzi` place.
- `use-household.ts` turns the onboarding draft into a `Household` (unfinished setups go to `/`). `storage.ts`: `mealapp.plan.v1`; plans again when the answers change or the week is over, keeping the "never" list. `week.ts`: IST dates; a new plan starts on the coming Monday.
- `mock-source.ts`, `mock-data.ts`: the design's fixed week, now only the fixture for `plan.test.ts`. `planner-source.test.ts` covers the real one. `view.ts`: everything the screen shows (copy via `i18n/plan.ts`). `reducer.ts`: one reducer; each change keeps the previous plan state as the toast's Undo (6.5 s). `plate.ts`: `thali()`/`mini()` maths.
- `components/`: WeekPlanScreen, DayStrip, DayView, WeekView, MealRow, LunchCard, Thali, MiniPlate, Sheet (shared: slide, drag-to-close from the header, Escape, focus trap; the page behind is `inert`), SwapSheet, CookSheet, UndoToast, TotalBar.
- Size and speed: the planner and dataset add ~21 KB gzipped to `/plan`. At 6× CPU slowdown a typical week plans in ~1.2 s and a very tight budget in ~3.7 s, behind the loader (`planning-loader.tsx`, at least 9 s, founder's choice, CSS-only motion so it keeps moving while planning blocks the page); after that the week is read from storage.

**Behaviour**
- Alternatives: same kind as the slot (with a dal on the plate, a dry sabzi swaps for a dry one; without one, any sabzi), not already in the week, not "never", paneer at most once in the week. Order is best fit (in season first). Each shows the whole week's change, re-totalled; a carried-forward sabzi counts twice.
- Carry-forward: a dinner that is a plate of the lunch sabzi is the same batch. Swapping the lunch sabzi changes both; the sheet says so before the tap, and the toast says "Changed for lunch and dinner". Swapping only the dinner away from a dry sabzi on a rice lunch toasts "X is now only for lunch…" (not in the design; asked for).
- Filters: Best fit, Quicker, Lighter, High protein, Cheaper. One that would show nothing is hidden (the active one stays). Search applies on top of the filter.
- "Not cooking": the cost goes, the row stays greyed ("Tap to add it back"), and a carried dinner whose lunch is skipped says "Cooked fresh". "Never suggest": the dish is gone for good and the best-fit alternative goes in.
- Shuffle keeps the user's picks, carried-forward dinners, the leftovers night and skipped meals.
- Every change toasts with Undo for 6.5 s, restoring plan, picks, skips and never together.
- Soak reminder the day before a rajma, kala chana or lobia lunch, unless that lunch is skipped. "Remind me" only toggles its label.
- Cook sheet: see "The cook's message" below.

**Where it departs from the reference HTML** (each on purpose)
- Send on WhatsApp opens wa.me; the reference only toasted.
- "Never suggest" puts in the best-fit alternative; the reference took the first in catalogue order.
- Shuffle keeps the leftovers night; the reference could shuffle it away.
- The subtitle's ✎ goes to `/onboarding`; the reference linked a budget page that doesn't exist.
- Every meal, lunch included, is a row that opens into a card on a tap and closes on another (`ExpandCard`, not in the reference; asked for). The ⇆ button swaps in both states; closed lunch has a down arrow instead, since its dal and sabzi are swapped separately. Which are open is not saved.
- Thali bowls scale out and back in on a swap (`Thali animate`, ~250 ms spring), not in the reference. `LunchCard` is keyed by day, so changing day doesn't bounce every bowl.
- On a short screen (keyboard up, shell < 600 px), focusing search makes the swap sheet full height and hides its two action buttons. Blur restores them 250 ms late, so a tap on a result lands first.
- Hit areas: the 41 px day buttons at 360 wide and the 40 px Day/Week toggles get pseudo-element extensions to 44 px+.

**Gotchas**
- The plan shell is `leading-[normal]`. The design has no CSS reset, so unstyled line-heights are `normal`, not preflight's 1.5. Without it every card was ~5 px taller.
- `cacheComponents` keeps a route you navigate away from mounted but hidden. On `/groceries`, `/plan` is still in the DOM (two totals), and that hidden route's effect cleanups run late. That is why `use-visual-viewport.ts` is reference-counted.
- Storage is read after hydration (`useHousehold()` is null until then) in a lazy `useState`/`useReducer` init, not setState in an effect: the lint rule `react-hooks/set-state-in-effect` fails the latter.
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

**Open**
- iOS keyboard handling for the swap search is untested on a real iPhone.
- Plan copy is English only (TODO(i18n)).

## Groceries (`/groceries`)

Ported from `design/groceries-reference.html` (the nine states are in `design/groceries-screens.png`). "See groceries" on `/plan` opens it. Back is `router.back()` when the plan opened it (a sessionStorage flag, `groceries/nav.ts`), so the plan keeps its scroll and view; otherwise it links to `/plan`. On `ui`, no PR.

**Files** (under `src/groceries/`)
- `build-list.ts`: `buildGroceryList(plan, {members})`, pure. Per day it drops skipped meals and asks core's `cookingFor()` what is cooked (re-based recipes, the 90 g / 250 g batch floors, linear staples, sub-linear oil and masala, a base and the lunch sides per sitting, and a carried-forward sabzi as **one batch for both sittings**). It sums each ingredient over the week with its dishes, days and slots, then rounds up to whole packs. "About 2 kg left for next week" is shown only for monthly-cadence items and is worked out from pack minus need. Sorted by group, then the design's order.
- `catalog.ts`: shopper names, Hindi, group, icon, pack style per ingredient. `types.ts`: `GroceryItem`, `GroceryList`.
- `placeholder-data.ts`: **test fixture**, not in the app. Recipes for the design's dishes that packages/data lacks, so `groceries.test.ts` can run on the design's fixed week. The real planner only plans dishes from packages/data. `real-plan.test.ts` checks the list against real weeks: same ingredients, amounts and cost as the plan.
- `reference-list.ts`: the design's fixed 32 items, 10 basics and prices, for `?list=reference` and the tests.
- `store/types.ts`: `StoreProvider` {getQuote(items), fillCart(items, {signal, onItem})}; a `StoreQuote` has per-item prices (paise), unavailable ids, fees, delivery minutes, `checked_at`. `store/mock.ts`: Instamart, Blinkit, Zepto mocks on the design's prices (other items: seed price × a per-app factor). `store/config.ts`: which apps, and the switches below.
- `compare.ts`: totals, cheapest, and every line the screen shows (`screenModel`, `rowModel`, `readyRows`), all pure. `state.ts`: the reducer. `storage.ts`: `mealapp.groceries.v1` per week (ticks, quantities, basics, sabziwala, chosen app), pruned to items still on the list. `share.ts`: Hindi list and wa.me URL.
- `components/`: GroceriesScreen, StorePicker, GroceryGroup, GroceryRow, SabziwalaCard, BasicsCard, ShareListSheet, CartSheet (both on the plan's `Sheet`), GroceryIcon (the reference's SVG icons, shape for shape), Money (counts to a new total over 250 ms).
- `i18n/groceries.ts`: all copy (`gt()`). `groceries.test.ts`. `scripts/groceries-screenshots.mjs`, `scripts/groceries-swap-check.mjs`.
- Plan side: `plan/storage.ts` gained `planVersion()`/`subscribePlan()`, so the list follows swaps through `useSyncExternalStore` even while Next keeps `/groceries` mounted but hidden. The dev "Restart onboarding" also clears grocery state.

**Switches**: `NEXT_PUBLIC_GROCERY_STORES=swiggy,zepto` (build-time; default all three). Per visit: `?stores=swiggy`, `?sim=slow`, `?sim=fail-blinkit`, `?sim=fail-all`, `?sim=runout` (paneer runs out mid-fill), `?list=reference` (the design's list; doesn't save).

**Rules** (tested): total = ticked items × quantity + that app's fees (handling ₹12/15/13; ₹30 delivery under ₹199). Cheapest = fewest missing, then lowest total; an app missing items never wins, and the sub line names what it lacks. First load selects the cheapest (or the saved app), then never switches by itself: "Save ₹X on Zepto" is offered instead, only between apps missing the same number. No highlight in an open row when every app charges the same. Basics start unticked. A failed app shows "Couldn't check" and retries on tap; all failing turns the order button into Try again. An item that runs out mid-fill is shown in the ready summary and counts as missing at that app from then on.

**Where it departs from the reference** (each on purpose or asked for)
- "Sample prices" under the title while mocks are in use (moves the title up ~8 px against the PNG).
- Totals count to the new value; states the design lacks (loading, failed, all failed, ran out, empty, 1 and 2 apps) use new copy, marked in `i18n/groceries.ts`.
- "Open Instamart to pay" toasts that it's a demo. Nothing is ever shown as ordered.
- Below 375 px the order button's padding drops to 16 px so "Save ₹X on …" stays on one line; the sabziwala card shows only the icons that fit whole.

**Verification**
- `npm test`: 26 grocery tests (default week; swap, skip and undo change the list; carried sabzi bought once; leftovers night buys nothing; household scaling; pack rounding and leftover notes; the design's totals ₹3,357 / ₹3,563 / ₹3,325 and after each change; missing never wins; cheapest changes after unticking without auto-switching; sabziwala on/off restores ticks and quantities; fees; empty cart; one/all failing; 1 and 2 apps; row highlights; run-out; share text).
- `node scripts/groceries-swap-check.mjs`: /plan → /groceries → Back → swap the lunch sabzi → /groceries changes; Back keeps the swap; a fresh load agrees. This and the screenshots script plan a week first (`scripts/seed.mjs`).
- `node scripts/groceries-screenshots.mjs <dir> [base] [w] [h]` (env `STATES=list,flip`): the nine design states plus `x-*` extras. Mean pixel difference against the PNG at 390×844: 1.1–2.5 for eight states (the top band is the "Sample prices" label), 4.8 for the share sheet (Noto Sans Devanagari is wider than the design's system font; rows line up). At 360×640 nothing clips or overlaps.

**Open**
- Staples are bought as whole packs in this week's cart (atta 5 kg, rice 5 kg), so the total is above the plan's. The budget line compares only the week's share (`StoreSum.week`: fresh things in full, monthly staples by the amount used) and the bar says "₹X is for this week". Nothing remembers last week's leftover atta: the user has to untick it. How the monthly run (CLAUDE.md decision 5) shows here still needs a product call.
- All three mocks fill a cart. Per CLAUDE.md only Instamart can be automated; Blinkit and Zepto would get a copyable list or deep link. `canAutomate` is on the provider, but no design exists for that state.
- Daily milk, morning tea, fruit and eggs (the essentials) aren't in the plan, so the list misses them.
- `@mealapp/data` + core in the client bundle: ~126 KB minified, ~26 KB gzipped (esbuild of `build-list.ts`). Over CLAUDE.md's ~50 KB line; moving the list to a server route would remove it.
- Provider shape vs CLAUDE.md's `GroceryProvider` (packages/providers is empty): no `search()` or `deepLink()`; pincode is optional in options, not an argument; `fillCart` with progress and abort instead of `addToCart(items, auth)`; ids are swiggy/blinkit/zepto only.
- Prices for volatile produce say "Price changes week to week." in the open row only.
- The plan's total and the week's share here differ a little: the plan includes the basics (oil, masalas), which start unticked here, and this screen adds app fees and uses the mock stores' prices.

## Data and storage (read before merging the stores)

There is no backend: everything lives in this browser. Each screen owns its own store, and they share data only through the plan's localStorage entry. The next task merges them into one store.

**Keys**

| Key | Where | Owner (file) | Holds | Valid when |
|---|---|---|---|---|
| `mealapp.first-run.v1` | localStorage | `first-run/storage.ts` | `{language, name, age?, completed}` | always; `completed` skips the intro |
| `mealapp.onboarding.v1` | localStorage | `app/onboarding/draft-store.ts` | onboarding answers (`OnboardingDraft`: goals, members, budget, diet, veg_days, slots) | each field is sanitised on read; bad fields are asked again |
| `mealapp.plan.v1` | localStorage | `plan/storage.ts` | `PlanState`: household + core `Week` + `picks` + `skipped` + `never` + `spins` | the household matches the onboarding answers, the week isn\'t over and `isUsable` passes; else a new week is planned |
| `mealapp.cook-language.v1` | localStorage | `plan/cook-language.ts` | language of the cook\'s message | always |
| `mealapp.groceries.v1` | localStorage | `groceries/storage.ts` | `{week_of, picks: {off, qty, basics, local}, store}` | same `week_of` as the list; else empty. Saved with only the ids on the current list |
| `mealapp.groceries.from-plan` | sessionStorage | `groceries/nav.ts` | `'1'` when "See groceries" opened the page | read and removed on the first render of `/groceries`; it makes Back call `router.back()` |

Every localStorage store probes storage first and falls back to a module-level in-memory copy when it throws (disabled, private mode, quota). That copy lasts for the visit only.

**How /plan stores its data.** `useHousehold()` turns the onboarding answers into a `Household`. `loadPlan(household)` returns the saved plan, or null, and then `newPlan(household)` plans one behind the loader. `savePlan(plan)` runs in an effect on every change. It never re-reads: it doesn't follow edits made in another tab. Undo state, the open sheet, the filter and the toast live in the reducer only and are not saved.

**How /groceries gets the plan.** `useSavedPlan()` calls the same `loadPlan(household)` and re-runs it when `planVersion()` changes (`useSyncExternalStore`). `savePlan` and `clearPlan` notify subscribers in the same tab, and a `storage` event covers other tabs. This is what makes a swap on `/plan` reach the list while Next keeps `/groceries` mounted but hidden (`cacheComponents`). With no usable plan it goes to `/plan`, which makes one; with unfinished setup, to `/`. The list itself (`buildGroceryList(plan, household)`) is derived on every plan change and is never stored. Price quotes live in the screen's reducer only, keyed by a signature of `week_of` + item ids and packs; they are fetched again when it changes.

**How /groceries stores its own data.** The reducer starts from `loadGroceries(week_of, stores)` and an effect calls `saveGroceries(list, picks, store)` on every change. A saved app that is no longer in the config is dropped. Picks are keyed by ingredient id (`potato`, `atta`), so they survive any plan change that keeps the ingredient, and `qty` multiplies the suggested amount (`qty: 2` on onions = 2 x 3 kg). `?list=reference` neither reads nor writes. The cart run, the open row, sheets and toasts are not saved.

**Shared and not shared**
- Both screens take the household from the onboarding answers.
- A week change empties both: a new week is planned, and grocery picks for another `week_of` are ignored.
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
- The plan's copy is English only. Soaking for Monday's meals falls on the Sunday before the week, which the screen doesn't show. Milk, fruit and other essentials aren't in the total. "Remind me" only toggles its label. The autoplay has no pause control.

## The cook's message

`cook-message.ts` writes the day as a WhatsApp message in any of the 8 languages; the cook sheet shows exactly that text. Names and phrases are in `src/i18n/cook/<lang>.ts`, one lazy chunk each, so only the picked language is downloaded. English and Hindi dish names come from the dataset; **a new dish, base or side needs a name in the other six** (`cook-message.test.ts` fails otherwise). An ingredient missing from a catalogue is left out of the message on purpose (spices, oil). Amounts are core's batches (`cookDay` in `planner-source.ts`), so they match the groceries, batch floors included. The language is remembered in `mealapp.cook-language.v1`; the default is the app's language, or Hindi when the app is in English. Translations are machine-written and need a native speaker's review.
