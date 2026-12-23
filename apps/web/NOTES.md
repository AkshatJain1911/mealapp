# apps/web: UI notes (branch `ui`)

**Checkouts.** This work lives in `C:\Users\User\mealapp-ui`, a git worktree of `C:\Users\User\mealapp` (the main checkout, on `main`, used by another session; don't switch its branch). They share one `.git`. This worktree has its own `node_modules` (`npm install` at its root). The first-run work is merged into `main` (PR #4). The week plan is merged into `main` too. The groceries screen, Today, the app flow and my recipes are only on `origin/ui` until merged. CLAUDE.md belongs to the other session, so read it but don't edit it. `design/` at the worktree root holds design files: `weekplan-screens.png` (six target states), `groceries-screens.png` (nine), `home-screens.png` (13), `flow-screens.png` (the app flow, eight states), and their sources (a custom template format: read them, don't run them). The **v3** sources (`home-reference-v3.html`, `weekplan-reference-v3.html`, `groceries-reference-v3.html`) replace every older version for sizes and wording. `bottom-bar-screens.png` is obsolete (the bar is gone).

**Run it.** `cd apps/web && npx next dev -H 0.0.0.0 -p 3001` (port 3000 is the other session's server). On the iPhone, same Wi-Fi: `http://<PC LAN IP>:3001` (was `192.168.1.7`; check with `ipconfig`). `allowedDevOrigins` in `next.config.ts` allows `192.168.*.*` and `10.*.*.*`; without it the page never hydrates and sticks on the splash. Windows Firewall already allows Node inbound. Tests: `npm test` (vitest, `src/**/*.test.ts`). Browser checks (dev server up): `node scripts/stage1-check.mjs`, `node scripts/cross-page-check.mjs --recipe`, `node scripts/groceries-swap-check.mjs`; screenshots: `node scripts/home-screenshots.mjs <dir> [--small]`, `node scripts/recipe-screenshots.mjs <dir> [--small]`. Photo reading: copy `.env.example` to `.env.local` and set `ANTHROPIC_API_KEY` (server only); without it the route returns the sample. The app flow: `node scripts/flow-check.mjs [--only=name]` (every setup and back-button scenario, fresh storage each), `node scripts/flow-screenshots.mjs <dir> [base] [--small]` (the eight states of `flow-screens.png`), `node scripts/compare-flow.mjs <dir> [--save]` (mean pixel difference per state against the design, with side-by-side diffs). Screenshots of the six plan states at 390×844 and 360×640: `node scripts/screenshots.mjs [outDir]` (playwright-core driving the installed Chrome; dev server must be up). Typecheck with `npm run typecheck` (runs `next typegen` first; plain `tsc` misses `LayoutProps`). Next 16 differs from training data: read `node_modules/next/dist/docs/` (see AGENTS.md).

## First run

**Files** (all under `src/`):
- `app/page.tsx`: `/` is the first-run flow, then home. After the name it goes to `/onboarding` (household questions, from main), whose summary starts the week's setup at `/plan` (see Flow and navigation). The plan's subtitle (✎) opens `/onboarding?from=plan`, which returns to the plan.
- `first-run/first-run.tsx`: phases boot → splash → language → features → name → home. `home` renders home, which sends an unfinished setup back to its step. The splash shows once per visit (module flag). Splash timeline; persistent header; bowl progress (Continue on language fills 1, Continue on name fills 2 and 3).
- `first-run/thali.tsx`: logo SVG and its colours (`THALI`); props `filled`, `assemble` (splash build), `initialFilled`.
- `first-run/screens.tsx`: Language, Name and age. (The Home placeholder is gone; "Restart onboarding" is a dev-only button at the bottom of the plan's day view; it clears the profile, the onboarding draft and the plan.)
- `first-run/features/`: carousel (`features-screen.tsx`), HTML mocks of Cart, Spin and Savings (`mocks.tsx`), `phone-frame.tsx`.
- `first-run/ui.tsx`: Screen, Heading, PrimaryButton, Choice (radio in label), BackButton.
- `first-run/storage.ts`: localStorage key `mealapp.first-run.v1` {language, name, age?, completed}; in-memory fallback when storage throws. `completed` → returning users get a ~0.3 s splash, then Today.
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
- `plan/reducer.ts`: the one reducer (view, day, sheet, filter, query, toast, reminders). The plan itself lives in the shared store (see Data and storage). `plan/use-mounted.ts`: gate for storage reads. `plan/trade.ts`: day trades for Today (`canTrade` keeps the planner's day rules and never breaks a leftover dinner). `plan/from-today.ts`: plan the rest of a week from now.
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
- Cook sheet: the day in Hindi, skipped meals left out, the "make it for both" line when lunch and dinner share a sabzi, and each switched-on own recipe (ingredients adjusted, steps as written); the button opens `wa.me/?text=` (no cook number yet).
- The swap sheet has a Recipe button ("My recipe" when the household's own is on) that opens the recipe sheet; closing it returns to the swap sheet.

**Where it departs from the reference HTML** (each on purpose)
- Send on WhatsApp opens wa.me; the reference only toasted.
- "Never suggest" puts in the best-fit alternative; the reference took the first in catalogue order.
- Shuffle keeps the leftovers night; the reference could shuffle it away.
- The subtitle's ✎ goes to `/onboarding?from=plan` (the answers, then back to the plan); the reference linked a budget page that doesn't exist.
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
- `/onboarding` answers don't feed the plan; the household is mocked (the next task, above).
- Plan copy is English only (TODO(i18n)).
- The onboarding summary's button still says "Go to home", which now opens the plan.

## Groceries (`/groceries`)

Ported from `design/groceries-reference.html` (the nine states are in `design/groceries-screens.png`); header, bottom panel and toast from `groceries-reference-v3.html`. Opened by "See groceries" on `/plan` during setup, or from home after it (see Flow and navigation). On `ui`, no PR.

**Files** (under `src/groceries/`)
- `build-list.ts`: `buildGroceryList(plan, {members})`, pure. Per day it drops skipped meals and asks core's `cookingFor()` what is cooked (re-based recipes, the 90 g / 250 g batch floors, linear staples, sub-linear oil and masala, a base and the lunch sides per sitting, and a carried-forward sabzi as **one batch for both sittings**). It sums each ingredient over the week with its dishes, days and slots, then rounds up to whole packs. "About 2 kg left for next week" is shown only for monthly-cadence items and is worked out from pack minus need. Sorted by group, then the design's order.
- `catalog.ts`: shopper names, Hindi, group, icon, pack style per ingredient. `types.ts`: `GroceryItem`, `GroceryList`.
- `placeholder-data.ts`: **PLACEHOLDER.** Recipes for the 20 plan dishes packages/data lacks (two are in the default week: poori sabzi, guava and orange) and 9 missing ingredients with made-up pack prices (mushrooms only for own recipes). The header lists them all. Replace when the dataset has them.
- `reference-list.ts`: the design's fixed 32 items, 10 basics and prices, for `?list=reference` and the tests.
- `store/types.ts`: `StoreProvider` {getQuote(items), fillCart(items, {signal, onItem})}; a `StoreQuote` has per-item prices (paise), unavailable ids, fees, delivery minutes, `checked_at`. `store/mock.ts`: Instamart, Blinkit, Zepto mocks on the design's prices (other items: seed price × a per-app factor). `store/config.ts`: which apps, and the switches below.
- `compare.ts`: totals, cheapest, and every line the screen shows (`screenModel`, `rowModel`, `readyRows`), all pure. `state.ts`: the reducer. Ticks, quantities, basics, sabziwala and the chosen app live in the shared store's week. `share.ts`: Hindi list and wa.me URL. After "bought", bought packs come off the list and fully covered items show "Already have it".
- `components/`: GroceriesScreen, StorePicker, GroceryGroup, GroceryRow, SabziwalaCard, BasicsCard, ShareListSheet, CartSheet (both on the plan's `Sheet`), GroceryIcon (the reference's SVG icons, shape for shape), Money (counts to a new total over 250 ms).
- `i18n/groceries.ts`: all copy (`gt()`). `groceries.test.ts`. `scripts/groceries-screenshots.mjs`, `scripts/groceries-swap-check.mjs`.
- The list follows the shared store, so it changes with swaps made on Today or /plan, and with own recipes switched on.

**Switches**: `NEXT_PUBLIC_GROCERY_STORES=swiggy,zepto` (build-time; default all three). Per visit: `?stores=swiggy`, `?sim=slow`, `?sim=fail-blinkit`, `?sim=fail-all`, `?sim=runout` (paneer runs out mid-fill), `?list=reference` (the design's list; doesn't save).

**Rules** (tested): total = ticked items × quantity + that app's fees (handling ₹12/15/13; ₹30 delivery under ₹199). Cheapest = fewest missing, then lowest total; an app missing items never wins, and the sub line names what it lacks. First load selects the cheapest (or the saved app), then never switches by itself: "Save ₹X on Zepto" is offered instead, only between apps missing the same number. No highlight in an open row when every app charges the same. Basics start unticked. A failed app shows "Couldn't check" and retries on tap; all failing turns the order button into Try again. An item that runs out mid-fill is shown in the ready summary and counts as missing at that app from then on.

**Where it departs from the reference** (each on purpose or asked for)
- "Sample prices" under the title while mocks are in use (moves the title up ~8 px against the PNG).
- Totals count to the new value; states the design lacks (loading, failed, all failed, ran out, empty, 1 and 2 apps) use new copy, marked in `i18n/groceries.ts`.
- "Open Instamart to pay" marks the order "sent to app" and opens home, which asks whether it went through and shows that it was a demo. Nothing is assumed ordered.
- Opened from home with everything bought (and nothing ticked again): "You have everything", no app cards, no order button, no bottom panel (new copy; the design has no such state). Ticking an item again brings them back for that item only.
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

## Next task: household and diet from onboarding

Out of scope so far (asked to be left for next). `/onboarding` saves members, budget, diet, veg days and slots in `mealapp.onboarding.v1`, but every screen still takes the household from `planSource.getWeekPlan()` (the mock: 3 people, veg, ₹1,800 a head). Wire the onboarding answers into the plan source (members → people and portions, diet and veg days → the pool, slots → which meals exist, budget → totals), then remove `MOCK_HOUSEHOLD`.

## Flow and navigation (`nav/`)

There is no bottom bar (removed with its component). From `design/flow-screens.png` and the v3 references.

**Setup**, once a week: onboarding (first time only) → `/plan` → `/groceries` → home.
- `/plan` during setup: "{name}'s week", no back arrow, the total bar (96 px) with "See groceries".
- `/groceries` during setup: back arrow to `/plan`, "I'll order later" under the order button.
- Setup is done after "Open … to pay" (home then asks "Did your order go through?") or "I'll order later" (home shows "N items to get"). Both replace the page with home.
- The step is saved in the shared store (`week.setup`: `plan` / `groceries` / `done`, or null when there is no plan). Until it is done, opening `/` goes back to that step; at the groceries step `/plan` goes underneath first, so the back arrow and Back both return to it. Swaps and ticks were already saved as made.
- A household with a saved plan from before this (v2 without the field, or v1) counts as done.
- A new week straight after the last starts setup again at the new plan, without onboarding. After a break there is no plan: home's "Plan the rest of this week" (or "Plan the rest of this week?" after "just tonight") starts the same path.

**After setup** the app always opens on home.
- Home ends with two cards, "Your week" ("Tomorrow: paneer bhurji", "Tomorrow: rava upma" after dinner, "See or change it" on Sunday) and "Groceries" ("N items to get", what a new pick needs first, else "All bought"). They replace the old "Tomorrow" row; hidden with no plan.
- `/plan` from home: back arrow, "Your week" (25 px; 22 px below 375 px so it stays on one line beside the toggle), no total bar. Changes save as they are made, as before.
- `/groceries` from home: back arrow to home, no "I'll order later", the panel's bottom padding 22 px. Only what is still needed is priced and ordered (bought packs come off, as before).
- Sunday's "Look at next week" opens `/next-week` (`home/components/next-week-screen.tsx`, the former sheet's content, read only, PLACEHOLDER data) with a back arrow to home.
- Toasts and safe areas moved into the bar's space: home toast 20 px from the bottom, Your week 24, the setup plan 106 (above the total bar), groceries 134 (24 when all bought); `env(safe-area-inset-bottom)` is now on the total bar, the groceries panel and the bottom of home, Your week and Next week.

**Back button** (Android back, iPhone swipe-back) matches the arrows:
- Pages with an arrow are pushed on top of their parent (`nav.push`, or `notePush` in a Link's onClick). The arrow (`goBack`) is a real history back when the page was pushed from that parent in this tab (remembered in sessionStorage `mealapp.nav.parents`, so it survives a reload); otherwise it replaces to the parent.
- Forward through setup replaces. The browser still keeps the earlier entries (onboarding questions, setup pages), so `nav/back-guard.tsx` passes over the ones behind the user (`flow.ts isStale`): setup pages (tagged `?setup=1` in the URL) once setup is done, and the onboarding questions reached from another page once all are answered (unless opened from the plan). Its popstate listener is added at module load in the capture phase, so it runs before Next's router and stops it drawing the skipped page; it then calls `history.back()` again. Back from home therefore leaves the app, as on an app's home screen. With nothing before the entry it puts the right page back (`entryHref`) after 600 ms. A full page load onto such an entry (Back past a reload) is skipped the same way, behind a cover. Forward (iPhone swipe-forward) onto such an entry is also skipped.
- The page's version (setup or not) comes from the store, never the URL; the tag only marks history.

**Files**: `nav/flow.ts` (pure rules: `setupStep`, `inSetup`, `entryHref`, `isStale`; tested in `flow.test.ts`), `nav/nav.ts` (`push`, `goBack`, `startSetup`, `resumeSetup`, `finishSetup`, `markStep`, `tagSetupUrl`, and a one-shot message for home), `nav/back-guard.tsx` (in the root layout), `nav/back-arrow.tsx`.

**Verification**
- `npm test`: setup step saved, read back, migrated (old save with a plan → done; without → not started; v1 → done), rolled over (next week → plan; after a break → none); the flow rules; the two home cards' text; "all bought" and ordering only what is still needed.
- `node scripts/flow-check.mjs`: 171 checks in Chrome at 390×844, all passing: the full setup path from the last onboarding question to paying; Back and the arrow at every step (plan step, groceries step, home after paying and after "later", Your week, Groceries, Next week, the answers from ✎); closing halfway at each step (a shuffle and an untick survive, `/` reopens the step, Back from a reopened groceries goes to the plan); "I'll order later"; an existing saved plan; a swap of Thursday's lunch in Your week showing on home's card; groceries before buying, after "I have everything" and with one item out of stock; a new week; no plan → setup again; Back past a reload.
- `compare-flow.mjs` against `flow-screens.png` at 390×844, mean difference: plan day 2.0, plan week 1.9, setup groceries 4.0, home 1.9, Your week 1.9, groceries from home 4.0. The rest is content that already differed from the design: dates (21–27 Dec, not 28 Dec–3 Jan), sample prices, "44 items" and "(sample prices)" in the task (home not ordered: 15.4), khichdi 12 min, and Sunday's placeholder week with four tiles (31.5). Navigation elements (cards, arrows, bars, "I'll order later") line up. At 360×640 nothing clips; the groceries title wraps to two lines between its buttons.

**Open**
- Android Chrome skips history entries added without a user tap. Reopening at the groceries step adds `/groceries` on top of `/plan` by itself, so on a real Android phone Back from there may leave instead of going to the plan (the arrow still goes to the plan). Not reproducible in automated Chrome; untested on a phone.
- iPhone swipe-back from home shows Safari's snapshot of the skipped setup page for a moment before leaving. Untested on a real iPhone.
- Home's demo-payment note is a toast after a page change (`setFlash`); it is lost if the user reloads first.
- "Opened from home" groceries shows the same "Untick what you already have" line; it doesn't count bought items separately.

## Today (`/`)

Ported from `design/home-reference.html` (13 states in `design/home-screens.png`; the "Try different moments" panel is the dev panel here, development builds only).

**Files** (under `src/`)
- `clock/meal-times.ts`: when each meal is next (breakfast until 11:00, lunch until 16:00, dinner until 21:30, then "How was the …?"). `clock/clock.ts`: IST moment, dev override.
- `home/model.ts`: next meal, greeting, the meal card, tiles, tomorrow, and the one task card (`pickTask` priority: did your order go through → out of stock → skipped meal → items needed → soak → not ordered).
- `home/choices.ts`: "Not feeling this?": swap with another day (`plan/trade.ts`), cook from what's at home (only what's on this week's list or ticked as had; "Made with basics" when nothing is bought), something new (what's missing and its cost, added to the list), eating out. Moods filter all of them; every choice has Undo.
- `home/order.ts`: order status (none / sent / bought). `home/cooking.ts`: cooking steps (app's, or the household's recipe). `home/steps/`: 16 dishes word for word from the design, 44 placeholder dishes (rajma, chole and kala chana soaked, then pressure cooked until completely soft).
- `home/components/`: HomeScreen, cards (incl. `Doors`, the two cards at the bottom), MoodSheet, CookingMode (one step at a time, wake lock, finishing marks the meal cooked), NextWeekScreen (`/next-week`, read-only placeholder preview), DevPanel.

**Where it departs from the design**
- The trade list shows only trades that keep the day rules: in the design's week that is Sattu paratha (Thu); Friday's noodles are left out by the rice rule.
- Times and names come from the plan: khichdi is 12 min (25 in the design), "How was the moong dal khichdi?".
- Sunday's tiles show all four meals, the snack included.
- "Did you skip lunch?" appears at 19:00 on a fresh day when lunch was never started and uses something that spoils (as specified), so it covers the other tasks in the screenshots.
- A missing item's cost is its pack for the week (₹375 for 5 kg rice).
- "Remind me this evening" says "We’ll show this again at 6 this evening."
- "Never again" on a rating adds to the never list but doesn't swap later meals this week.
- "Move it" (skipped lunch to tomorrow) isn't offered when today's dinner is that lunch carried forward; then the choices are "We ate it" and "Skip it".
- The soak reminder shows after 16:00.
- Saving a recipe after the order went out raises "Get N for {dish}" for what it needs that wasn't ordered (as the design did); before ordering, the items just join the list.

## My recipes

One saved recipe per dish (`recipes/`). The Recipe button on Today's meal card and on each dish's swap sheet on /plan opens `recipes/components/recipe-sheet.tsx`.

- **Adding**: "Take a photo" or "Type or paste". Both always end on "Did we get it right?": unsure lines highlighted (a backdrop copy of the text behind the textarea), how many people it is for (1–6, More up to 12), ingredients and steps editable, items not on the shopping list named. Nothing is saved until "Use this from now on".
- **While on**, it replaces the app's recipe everywhere, every week: the grocery list, "what's at home", the ingredients shown, cooking mode (starts with "Get these ready") and the cook's WhatsApp message. Off keeps it saved. Edit, New photo and Remove (with Undo) are on the sheet.
- **Adjusting** (`scale.ts`): ingredient amounts go from the recipe's people to the household's people (members, not eater units), to the nearest quarter or third; ranges, mixed numbers, unicode fractions, Devanagari digits and aadha / dedh / dhai are read. "Salt to taste", a pinch and lines with no amount stay as written. Amounts inside steps are never changed: a step with one gets "Amounts in this step are for N people."
- **Text** (`parse.ts`): WhatsApp formatting and forwarded-message stamps, bullets, emoji, numbering, headings and verbs in English, Hinglish (verbs at the end: "dho lo", "seeti lagao") and Hindi. Lines it can't place are kept and marked unsure. Amounts are never added.
- **Matching** (`match.ts`, `use.ts`): each ingredient line → a catalogue item and grams/ml/pieces (cup 240 ml, katori 150 ml, tbsp 15, tsp 5, per-item densities and piece weights: kitchen estimates). A line with no amount takes the app's amount for that item, or the least that buys one pack. Water isn't bought. Unmatched lines aren't on the list.
- **Photo**: a file input (camera with `capture="environment"`, or gallery), resized on the phone to 1,568 px JPEG with canvas (`photo.ts`), sent to `POST /api/recipe/read`. Behind `RecipeReader` (`server/recipe-reader.ts`): with `ANTHROPIC_API_KEY`, Claude (`claude-opus-5-5`, structured JSON output, effort medium, told to copy only what's on the page and never invent amounts, and to list unsure lines); server-side refusal fallbacks are on (`fallbacks: "default"`). Without a key, the design's sample comes back, labelled "Sample result". The photo is never stored or logged. Errors: blurry, no recipe, offline, too large (25 MB before resizing, 4 MB after), camera refused (the picker's cancel event; Chrome's Permissions API when already blocked), photo can't be opened. Every one offers "Type it instead", and typed text survives closing the sheet.
- **Dependency**: `@anthropic-ai/sdk`, imported only by the server route, so not in the client bundle. `.env.example` has `ANTHROPIC_API_KEY=` with no value; `.env*` files stay ignored (`!.env.example` lets the example in).

**Open**
- The Claude path is untested against the live API (no key here). The route, the sample, the size limits and every error screen were checked; the request shape is type-checked against the SDK.
- Grocery amounts from an own recipe still go through core's re-basing (a non-standalone dish's main ingredient is capped at the measured portion) and the 90 g / 250 g batch floors, so the list can differ from the recipe's own amounts.
- The cook gets the recipe as written (often English); nothing is translated.
- Switching a recipe on after ordering doesn't raise "items needed" (saving does).
- One recipe per dish: a thali's dal and sabzi are separate recipes, picked with the switch at the top.

## Week changes and groceries (Dec 2026, stage 1)

Ported from `design/weekplan-reference-v4.html` and `groceries-reference-v4.html`.

- **Needed vs bought** (`groceries/needs.ts`, `week-need.ts`): one comparison for every screen. Before the main order it compares the plan with its **baseline** (what the plan needed when it first appeared, or when the main order went out): items added and taken out. After the main order, what's covered is what was bought, plus items ticked off as "have it" at the order (`home` packs), plus items in an order still waiting for an answer. **Spare** is bought minus needed, only up to the baseline, never counting a sent-but-unconfirmed order. Spare splits into what spoils and what keeps.
- **Groceries**: a "New for your changes" group (#E3F1DA) on top after the main order; "You changed your week, so we took out X." before it.
- **/plan**: a strip after a swap ("Added carrots and more potatoes."), and the black bar ("N new items to buy", "Order ₹X", fees included) once the main order is bought. It opens "For your new meals" (`plan/components/buy-sheet.tsx`): tick or untick, the cheapest app for these items, "Order N items on X", then "Open X to pay". The sheet stays on /plan and a toast confirms, as in v4.
- **Orders** (`home/order.ts`): the main order and later ("extra") orders, each with its own history. A sent order is covered only until answered. "Not yet" puts its items back on to-buy. If a later order is cancelled or gets "Not yet", the main order stays bought. Its app saving counts only once it's confirmed.
- **Home**: still one task card. Today's needs first; "N new items to buy" only after that.

**Choices made without asking** (the safest option each time):
- The black bar shows only once the main order is **bought**. While it waits for an answer, nothing on /plan offers a second order, so it can't overwrite the first.
- Items unticked at the main order ("I have it") are recorded as at home, so they don't come back as new.
- Items the app was missing from the main order are still to buy. Home's Groceries card says "N new items to get" only when every one comes from a change to the week, otherwise "N items to get".
- The swap sheet's "Buy ₹X" uses seed estimates, not a live quote.

## Money saved (stage 2)

- `savings/config.ts` holds PLACEHOLDER ordering-in prices per dinner for a tier-1 city: ₹200 / ₹360 / ₹500 / ₹640 for 1–4 people, then +₹130 per extra person. They are low on purpose (decision 4). Every household counts as tier-1 until onboarding asks for a city.
- A cooked dinner saves the ordering price minus the dinner's groceries. That cost uses seed prices per unit, including just-me portions. Only dinners count, and only when cooked (cooking mode's Done, the rating, or "Add ₹X" after dinner time). "We ate out" takes the saving back. A leftovers night never counts.
- The cheapest app saves the difference against the next app. It counts once the main order is confirmed, and only for the main order. Later orders from the sheet carry no app saving.
- Each saving is stored once, by key (`week|day:dinner`, `week|order:id`), so it can't be counted twice. Totals survive new weeks.
- Home's green card counts up over 600 ms, or not at all with reduced motion. With no saving yet, it says what a first home dinner would save, never ₹0. The sheet's chart shows only the weeks since the first saving.

## Want something specific? (stage 3)

Ported from the `ask` page of `design/home-reference-v4.html`. Route `/want`, with a back arrow to home. `/want?food=fish` and `/want?way=protein` open a result directly; Home's chips use them.

**Files**: `wants/placeholder.ts` (every new dish, price, diet swap and care note: PLACEHOLDER), `wants/apply.ts` (pure logic), `wants/view.ts` (screen text), `wants/components/` (WantScreen, WantCard), `i18n/want.ts`.

- **Typing** is matched locally against English, Hindi and Hinglish words (`WORDS`). There is no AI call. A miss says "We don’t have anything for “X” yet…".
- **A dish for everyone**: at lunch it replaces the sabzi and the **dal stays**. If lunch had only a dal, the dish goes next to it (a thali). At dinner it is the dinner, on its base. It is **never carried into dinner**: a dinner that ate the lunch sabzi keeps that sabzi, now cooked fresh, and it stays on the grocery list. So a veg household's fish touches only the meal it picked. Tested.
- **Just me**: one adult portion with no batch floor, stored as an add-on (`week.addons`). It shows on Home's meal card, /plan, the grocery list ("fish curry for you") and the cook's message. One just-me pick per meal; a second replaces the first.
- **Every Friday** is Friday dinner, this week if still to come, then each new week until turned off. Turning it off leaves this week's meal (Undo, or a swap, changes it).
- **Ways of eating**: for everyone, each remaining meal it changes, whole (before → after), with the extra cost. Rows can be unticked. For one person, add-ons, plus notes that buy nothing ("Your dal tadka, made without onion or garlic", sent to the cook in Hindi).
- **Rules that must hold** (no onion or garlic, no gluten, vrat) check **every** remaining meal. A meal that breaks the rule with no replacement is listed under "Needs your choice", linking to that day on /plan. It is never left in silently. Home's purple card shows "N meals need your choice" while the way is on. A dish whose recipe isn't known fails the check.
- **Turn off** restores only the meals still exactly as the way left them, so the user's own swaps stay. The way's add-ons go.
- **From now on** (and "Every {day}" for vrat) is kept in `ways` and put on each new week (`standing.apply`), along with the repeats.
- The care notes, including the diabetes and gluten notes, are word for word from the request. Nothing about calories, weight or body goals.

**Choices made without asking** (the safest option each time):
- Vrat asks which day the household fasts. No day is preselected, and Apply waits for it (CLAUDE.md: fasting days are never hard-coded).
- Gluten flags hing (often cut with wheat flour, as the care note says). So dal tadka, khichdi and kadhi land in "Needs your choice" for a gluten household rather than being called safe.
- For no onion or garlic, kanda poha and uttapam have no version without them, so they need a choice.
- The veg note shows only for a `veg` household. An `egg` household adding fish gets no note.
- Just-me "lighter" and "diabetes-friendly" notes change the cook's message but not the groceries.
- A paneer pick can go past the weekly paneer cap (one sitting). It's the user's explicit choice.
- A standalone dish (paneer pulao, vrat meals) is offered for dinner only.
- "When?" lists the next open meal, then the rest of this week's dinners, then Every Friday. Lunches after today aren't listed, to keep the sheet short.
- A way with nothing to change this week can still be turned on, when it has choices or is "From now on". It then says it starts with next week's plan.
- Only one way of eating is on at a time. Choosing another turns the first off.
- A dish's "About ₹X extra to buy" is priced at its first possible meal, from seed estimates per unit.
- The vrat rule is a whitelist of ingredients (`VRAT_OK`). "Rules differ from home to home" is shown with it.

**Still to build**
- **Allergies** belong in onboarding as a household setting (nuts, dairy, gluten, shellfish…) that filters every plan. They are not part of "Want something specific?". Not built.
- Hindi for the just-me notes in the cook's message: the note itself is English (TODO(i18n)).
- The cooking mode doesn't show a just-me dish's steps; the cook's message and the meal card name it.

## Data and storage

There is no backend: everything lives in this browser, in **one store** shared by Today, Week and Groceries (`store/`).

**Keys**

| Key | Where | Owner (file) | Holds |
|---|---|---|---|
| `mealapp.v2` | localStorage | `store/app-store.ts`, shape in `store/doc.ts` | `AppDoc` {v: 3, week, never, ratings, recipes, savings, repeats, ways} (the key name stayed when the document went to v3) |
| `mealapp.v2.backup` | localStorage | `store/app-store.ts` | the saved text from before an upgrade; removed once the upgraded document has been written and read back correctly |
| `mealapp.v2.unreadable` | localStorage | `store/app-store.ts` | saved text that couldn't be read, kept rather than overwritten |
| `mealapp.first-run.v1` | localStorage | `first-run/storage.ts` | `{language, name, age?, completed}` |
| `mealapp.onboarding.v1` | localStorage | `app/onboarding/draft-store.ts` | onboarding answers (not used by the plan yet) |
| `mealapp.sunday.later` | localStorage | `home/components/home-screen.tsx` | the day "Remind me this evening" was tapped on Sunday |
| `mealapp.dev.clock` | localStorage | `clock/clock.ts` | dev only: `{weekday, minutes}`; ignored in production |
| `mealapp.nav.parents` | sessionStorage | `nav/nav.ts` | per tab: which page each pushed page was opened from, for the back arrows |
| `mealapp.recipe.typed.<dish>` | sessionStorage | `recipes/components/recipe-sheet.tsx` | recipe text being typed, until saved |
| `mealapp.plan.v1`, `mealapp.groceries.v1` | localStorage | `store/doc.ts` (`migrateV1`) | v1; read once, removed after a good migration |

**`AppDoc`**
- `week`: `WeekDoc` for the current IST week: `plan` (`PlanState` or null), grocery `picks` and `store`, `order` {status none / sent / bought, sent (kind main or extra, saving, baseline before, home packs), bought packs, missing, history, home}, `baseline`, `addons` (just me), `way` (the active way of eating and the exact meals it changed), `cooked`, `started`, `out`, `asked`, `rated`, `soaked`, `need`, `tonight`, `setup` (the setup step: `plan` / `groceries` / `done`, or null; kept last so old saves keep their key order; a save without it reads as done with a plan, null without).
- `never`: dishes never to suggest (the same list /plan uses). `ratings`: "Loved it" / "It was okay", kept for the planner.
- `recipes`: one `MyRecipe` per dish id {serves 1–12, ingredients, steps, on, saved_at}.
- `savings`: one entry per saving, keyed so it counts once. `repeats`: "Every Friday" picks. `ways`: a way of eating kept "from now on".

**How it works**
- `useAppDoc()` (useSyncExternalStore) everywhere; `appStore.update(fn)` writes and notifies every screen in the tab (Next keeps hidden routes mounted) and other tabs (`storage` event).
- Undo: `update()` returns a token; `undo(token)` works only while nothing else has changed since (`canUndo`), so an Undo never wipes a later change; it only reverses its own.
- A new week: if the last plan was last week, a fresh week is planned (never list applied); after a gap the plan is null and Today offers to plan from today. `never`, `ratings` and `recipes` carry over.
- Storage missing or throwing: the document lives in memory for the visit and v1 is left alone.
- **Migration**: on the first v2 load, a saved v1 week becomes THIS week (same choices, this week's dates). v2 is written, read back and validated, and only then are the v1 keys removed; if anything fails, v1 stays and the app carries on.
- **v2 → v3** (Dec 2026): before upgrading, the saved v2 text is copied to `mealapp.v2.backup`. The v3 document is written, read back and checked, and only then is the backup removed. If a backup is there on load (an upgrade was interrupted), it is the source. Each week gets its baseline; savings, repeats and ways start empty. Tested with a document saved by the previous version (`groceries/needs.test.ts`).
- The dev "Restart onboarding" on /plan clears everything, v1 included.

## First run: non-obvious decisions
- Framer Motion (v15) breaks CLAUDE.md's 50 KB rule; the user asked for it. It's loaded via `LazyMotion` + `domMax` (needed for `layoutId`), `m.*` only (`strict`).
- Splash → header is one shared `layoutId="thali"`. The splash logo sits in its own layer outside AnimatePresence, or the handoff turns into a crossfade. `SplashStack` is drawn twice (mint layer and logo layer) so the logo lines up with the text. Only the copy's text is `invisible`; hiding the wrapper hid the logo.
- The header logo mounts full (`initialFilled`) and empties mid-move. Mounting empty made the bowls go dark at take-off.
- Feature mocks are HTML, not screenshots: sharp, no image weight. Savings compares against ordering in, never groceries (decision 4), labelled "Example" (3 people, 7 dinners, ₹300 vs ₹80 a plate).
- The carousel autoplays once (4 s a slide) and stops on touch, key or focus. The heading's own mount focus is excluded, or autoplay never starts.
- Colour tokens were moved a few RGB units to the spec values; `/onboarding` uses the same tokens.

## Unfinished or untested
- iOS keyboard behaviour is untested on a real iPhone (only faked by shrinking the viewport in Chrome). That includes the recipe text boxes: the sheet sits in the `--vvh` shell, so it shrinks above the keyboard, and a focused box scrolls itself into view.
- Only the greeting and Continue are translated, and no native speaker has checked them. All else is TODO(i18n), including the feature captions and mocks.
- Two captions overclaim against CLAUDE.md, pending the user's call. Cart: "order from the cheapest" only works for Instamart (Zepto and Blinkit are deep link or list). Spin: "with the groceries you already have" (the spinner isn't pantry-aware).
- Bundle size isn't measured. The autoplay has no pause control. (Week-plan open items are in its section.)
