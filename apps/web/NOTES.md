# apps/web: UI notes (branch `ui`)

**Checkouts.** This work lives in `C:\Users\User\mealapp-ui`, a git worktree of `C:\Users\User\mealapp` (the main checkout, on `main`, used by another session; don't switch its branch). They share one `.git`. This worktree has its own `node_modules` (`npm install` at its root). The first-run work is merged into `main` (PR #4). The week plan is merged into `main` too. The groceries screen, Today, the app flow and my recipes are only on `origin/ui` until merged. CLAUDE.md belongs to the other session, so read it but don't edit it. `design/` at the worktree root holds design files: `weekplan-screens.png` (six target states), `groceries-screens.png` (nine), `home-screens.png` (13), `flow-screens.png` (the app flow, eight states), and their sources (a custom template format: read them, don't run them). The **v3** sources (`home-reference-v3.html`, `weekplan-reference-v3.html`, `groceries-reference-v3.html`) replace every older version for sizes and wording. `bottom-bar-screens.png` is obsolete (the bar is gone).

**Run it.** `cd apps/web && npx next dev -H 0.0.0.0 -p 3001` (port 3000 is the other session's server). On the iPhone, same Wi-Fi: `http://<PC LAN IP>:3001` (was `192.168.1.7`; check with `ipconfig`). `allowedDevOrigins` in `next.config.ts` allows `192.168.*.*` and `10.*.*.*`; without it the page never hydrates and sticks on the splash. Windows Firewall already allows Node inbound. Tests: `npm test` (vitest, `src/**/*.test.ts`). Browser checks (dev server up): `node scripts/stage1-check.mjs`, `node scripts/cross-page-check.mjs --recipe`, `node scripts/groceries-swap-check.mjs`; screenshots: `node scripts/home-screenshots.mjs <dir> [--small]`, `node scripts/recipe-screenshots.mjs <dir> [--small]`. Photo reading: copy `.env.example` to `.env.local` and set `ANTHROPIC_API_KEY` (server only); without it the route returns the sample. The app flow: `node scripts/flow-check.mjs [--only=name]` (every setup and back-button scenario, fresh storage each), `node scripts/flow-screenshots.mjs <dir> [base] [--small]` (the eight states of `flow-screens.png`), `node scripts/compare-flow.mjs <dir> [--save]` (mean pixel difference per state against the design, with side-by-side diffs). Screenshots of the six plan states at 390×844 and 360×640: `node scripts/screenshots.mjs [outDir]` (playwright-core driving the installed Chrome; dev server must be up). Typecheck with `npm run typecheck` (runs `next typegen` first; plain `tsc` misses `LayoutProps`). Next 16 differs from training data: read `node_modules/next/dist/docs/` (see AGENTS.md).

## First run

**Files** (all under `src/`):
- `app/page.tsx`: `/` is the first-run flow, then home. After the name it goes to `/onboarding` (household questions, from main), whose last answer starts the week's setup at `/plan` (there is no summary page; see Flow and navigation). The plan's subtitle (✎) opens `/onboarding?from=plan`: the questions start over with the answers filled in, and the last one returns to the plan, which plans the rest of the week again for the new answers. The cuisine question starts on "A bit of everything" and is optional in the saved draft, so people set up before it existed keep their plan and find it through ✎.
- `first-run/first-run.tsx`: phases boot → splash → language → features → name → home. `home` renders home, which sends an unfinished setup back to its step. The splash shows once per visit (module flag). Splash timeline; persistent header; bowl progress (Continue on language fills 1, Continue on name fills 2 and 3).
- `first-run/thali.tsx`: the small logo in the header, whose bowls fill as progress.
- `first-run/welcome/`: the welcome and language screen. `plate-photo.tsx` is the thali photo, one element from the logo screen through to Continue; `welcome-screen.tsx` has two moments over it (founder's call): "What's cooking today?" alone for 2.5 s (a tap skips it; not shown again on coming back), then "Choose your language" and the tiles. A new language needs `welcome.title` and `language.title` in its file.
- `first-run/screens.tsx`: Name and age. (The Home placeholder is gone; "Restart onboarding" is a dev-only button at the bottom of the plan's day view; it clears the profile, the onboarding draft and the plan.)
- `first-run/features/`: carousel (`features-screen.tsx`) and its three animated scenes: `cook-scene.tsx` (a dish missing one ingredient, bought on Instamart), `spin-scene.tsx` (a prize wheel of dinners: a finger taps Spin twice as a demo, each result goes to its day, then the week fills; the button is real and a tap takes over), `savings-scene.tsx` (takeaway boxes against home plates and the budget line). `count.tsx` is the rolling amount. Words are `scene.*` in `i18n/first-run/`.
- `first-run/ui.tsx`: Screen, Heading, PrimaryButton, Choice (radio in label), BackButton.
- `first-run/storage.ts`: localStorage key `mealapp.first-run.v1` {language, name, age?, completed}; in-memory fallback when storage throws. `completed` → returning users get a ~0.3 s splash, then Today.
- `first-run/use-visual-viewport.ts`: fixed shell sized to the visual viewport (`--vvh`, `--vv-top`) so the iOS keyboard can't cover the input or Continue. Reference-counted: Next keeps a left route mounted but hidden (`cacheComponents`), and its cleanup could otherwise unlock the next route.
- `i18n/first-run/*.ts`: one file per language (en hi ta te bn mr kn gu); `ft()` falls back to English.
- `app/globals.css`: colour tokens (paper, ink, muted, mint, sky, peach…). `app/layout.tsx`: Inter + six Noto Sans faces, not preloaded.

## Week plan (`/plan`)

Ported from `design/weekplan-reference.html` (the six states are in `design/weekplan-screens.png`). Merged into `main`. Every size, colour, radius and string comes from the HTML file, as arbitrary Tailwind values (`rounded-[26px]`); don't round them to Tailwind defaults.

**Files** (under `src/`)
- `plan/types.ts`: `PlanSource`, the only thing components talk to; `plan/source.ts` points it at `planner-source.ts` (core's planner over the seed data). Functions are pure and take the state explicitly. `PlanState` = the household it was planned for + core `Week` + picks + skipped + never + spins, which is exactly what Undo restores.
- `plan/planner-source.ts`: `makePlan` runs `planWeek` on the dataset only; every swap is re-checked with `validateDay` and re-costed with `groceryList` (whole packs, so deltas jump). Shuffle and "never" also keep the day's theme, the season and the weekly meat/fish limit. Its catalogue also holds the recipes only a household's own pick puts in a plan (`wants/placeholder.ts`: the "Want something specific?" dishes, every no-onion-or-garlic version, and the design week's fixtures, so plans saved before the real planner still read); `dish(id)` draws any of them. `plan/visuals.ts`: colour, fleck and shape per dish id (a test fails if a dish has none).
- `DayDishes.main` is the meal the thali card shows: lunch, or dinner when lunch isn't planned. One-dish main meals (biryani, chole-puri) use the `dal` or `sabzi` place.
- `plan/household.ts`: `currentHousehold()` reads the onboarding answers outside React (the store plans new weeks with it); before they are all in it is the design's household (PLACEHOLDER). `plan/use-household.ts`: the same as a hook (unfinished setups go to `/`). `plan/week.ts`: IST dates.
- `plan/mock-source.ts`, `plan/mock-data.ts`: the design's fixed week, now only a test fixture: `plan.test.ts` and ui's logic tests (`vi.mock('@/plan/source')`) run on it; `planner-source.test.ts` and `store/real-plan.test.ts` cover the real planner. `plan/keys.ts`: pick/skip keys (`"0:sabzi"`, `"0:lunch"`).
- `plan/view.ts`: everything the screen shows, as pure functions (rows, lunch card, day minutes, strip dots, soak, filters, deltas, totals, and `cookExtras` for the cook's message). `plan/plate.ts`: `thali()`/`mini()` disc maths.
- `plan/reducer.ts`: the one reducer (view, day, sheet, filter, query, toast, reminders). The plan itself lives in the shared store (see Data and storage). `plan/use-mounted.ts`: gate for storage reads. `plan/trade.ts`: day trades for Today (`canTrade` keeps the planner's day rules and never breaks a leftover dinner). `plan/from-today.ts`: plan the rest of a week from now.
- `plan/components/`: WeekPlanScreen, DayStrip, DayView, WeekView, MealRow, LunchCard, ExpandCard, Thali, MiniPlate, Sheet (shared: slide, drag-to-close from the header, Escape, focus trap; the page behind is `inert`), SwapSheet, CookSheet, PlanningLoader, UndoToast, TotalBar, icons.
- `i18n/plan.ts`: English copy (`pt()`); the cook's message is in `i18n/cook/`. `app/plan/page.tsx`, `app/groceries/page.tsx`.
- Size and speed: the planner and dataset add ~21 KB gzipped to `/plan`. At 6× CPU slowdown a typical week plans in ~1.2 s and a very tight budget in ~3.7 s, behind the loader on `/plan` (`planning-loader.tsx`, at least 9 s, founder's choice, CSS-only motion so it keeps moving while planning blocks the page); after that the week is read from the store. Home plans without the loader in three rare cases: the preview when there is no plan this week, next week's preview on Sunday, and the store's new week on the first open of a Monday (see "Merge with main (Dec 2026)").

**Behaviour**
- Alternatives: same kind as the slot (with a dal on the plate, a dry sabzi swaps for a dry one; without one, any sabzi), not already in the week, not "never", paneer at most once in the week. Order is best fit (in season first). Each shows the whole week's change, re-totalled; a carried-forward sabzi counts twice.
- Carry-forward: a dinner that is a plate of the lunch sabzi is the same batch. Swapping the lunch sabzi changes both; the sheet says so before the tap, and the toast says "Changed for lunch and dinner". Swapping only the dinner away from a dry sabzi on a rice lunch toasts "X is now only for lunch…" (not in the design; asked for).
- Filters: Best fit, Quicker, Lighter, High protein, Cheaper. One that would show nothing is hidden (the active one stays). Search applies on top of the filter.
- "Not cooking": the cost goes, the row stays greyed ("Tap to add it back"), and a carried dinner whose lunch is skipped says "Cooked fresh". "Never suggest": the dish is gone for good and the best-fit alternative goes in.
- Shuffle keeps the user's picks, carried-forward dinners, the leftovers night and skipped meals.
- Every change toasts with Undo for 6.5 s, restoring plan, picks, skips and never together.
- Soak reminder the day before a rajma, kala chana or lobia lunch, unless that lunch is skipped. "Remind me" only toggles its label.
- Cook sheet: see "The cook's message" below.
- The swap sheet has a Recipe button ("My recipe" when the household's own is on) that opens the recipe sheet; closing it returns to the swap sheet.

**Where it departs from the reference HTML** (each on purpose)
- Send on WhatsApp opens wa.me; the reference only toasted.
- "Never suggest" puts in the best-fit alternative; the reference took the first in catalogue order.
- Shuffle keeps the leftovers night; the reference could shuffle it away.
- The subtitle's ✎ goes to `/onboarding?from=plan` (the answers, then back to the plan); the reference linked a budget page that doesn't exist.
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

Ported from `design/groceries-reference.html` (the nine states are in `design/groceries-screens.png`); header, bottom panel and toast from `groceries-reference-v3.html`. Opened by "See groceries" on `/plan` during setup, or from home after it (see Flow and navigation). On `ui`, no PR.

**Files** (under `src/groceries/`)
- `build-list.ts`: `buildGroceryList(plan, {members})`, pure. Per day it drops skipped meals and asks core's `cookingFor()` what is cooked (re-based recipes, the 90 g / 250 g batch floors, linear staples, sub-linear oil and masala, a base and the lunch sides per sitting, and a carried-forward sabzi as **one batch for both sittings**). It sums each ingredient over the week with its dishes, days and slots, then rounds up to whole packs. "About 2 kg left for next week" is shown only for monthly-cadence items and is worked out from pack minus need. Sorted by group, then the design's order.
- `catalog.ts`: shopper names, Hindi, group, icon, pack style per ingredient. `types.ts`: `GroceryItem`, `GroceryList`.
- `placeholder-data.ts`: **PLACEHOLDER.** Recipes for the design's dishes that packages/data lacks, so the tests can run on the design's fixed week. The real planner never plans or suggests them, but they are in its catalogue (through `wants/placeholder.ts`) so a plan saved before the real planner still reads, costs and lists. `real-plan.test.ts` checks the list against real weeks: same ingredients, amounts and cost as the plan.
- `reference-list.ts`: the design's fixed 32 items, 10 basics and prices, for `?list=reference` and the tests.
- `store/types.ts`: `StoreProvider` {getQuote(items), fillCart(items, {signal, onItem})}; a `StoreQuote` has per-item prices (paise), unavailable ids, fees, delivery minutes, `checked_at`. `store/mock.ts`: Instamart, Blinkit, Zepto mocks on the design's prices (other items: seed price × a per-app factor). `store/config.ts`: which apps, and the switches below.
- `compare.ts`: totals, cheapest, and every line the screen shows (`screenModel`, `rowModel`, `readyRows`), all pure. `state.ts`: the reducer. Ticks, quantities, basics, sabziwala and the chosen app live in the shared store's week. `share.ts`: Hindi list and wa.me URL. After "bought", bought packs come off the list and fully covered items show "Already have it".
- `components/`: GroceriesScreen, StorePicker, GroceryGroup, GroceryRow, SabziwalaCard, BasicsCard, ShareListSheet, CartSheet (both on the plan's `Sheet`), GroceryIcon (the reference's SVG icons, shape for shape), Money (counts to a new total over 250 ms).
- `i18n/groceries.ts`: all copy (`gt()`). `groceries.test.ts`. `scripts/groceries-screenshots.mjs`, `scripts/groceries-swap-check.mjs`.
- The list follows the shared store, so it changes with swaps made on Today or /plan, and with own recipes switched on. With new onboarding answers it sends the user to /plan, which plans again.

**Switches**: live Instamart unless the address has `?stores=swiggy`, `?sim=…` or `?list=reference`, which use the mock stores (no prices are shown with them). `?sim=slow`, `fail-all`, `runout` make them misbehave.

**Rules** (tested): total = ticked items × quantity + that app's fees (handling ₹12/15/13; ₹30 delivery under ₹199). Cheapest = fewest missing, then lowest total; an app missing items never wins, and the sub line names what it lacks. First load selects the cheapest (or the saved app), then never switches by itself: "Save ₹X on Zepto" is offered instead, only between apps missing the same number. No highlight in an open row when every app charges the same. Basics start unticked. A failed app shows "Couldn't check" and retries on tap; all failing turns the order button into Try again. An item that runs out mid-fill is shown in the ready summary and counts as missing at that app from then on.

**Where it departs from the reference** (each on purpose or asked for)
- Totals count to the new value; states the design lacks (loading, failed, all failed, ran out, empty, 1 and 2 apps) use new copy, marked in `i18n/groceries.ts`.
- "Open Instamart to pay" marks the order "sent to app" and opens home, which asks whether it went through and shows that it was a demo. Nothing is assumed ordered.
- Opened from home with everything bought (and nothing ticked again): "You have everything", no app cards, no order button, no bottom panel (new copy; the design has no such state). Ticking an item again brings them back for that item only.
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

## Merge with main (Dec 2026)

main's real planner, onboarding wiring, dishes and cook languages met ui's shared store, money saved and "Want something specific?". Choices made in the merge:
- **The week**: ui's "this week, planned from today" is kept (not main's "next Monday"). `/plan` plans behind main's loader when there is no plan or the onboarding answers changed, and keeps meals already past, cooked or eaten out (`replanWeek` in `wants/apply.ts`, `replanFromNow` in `plan/from-today.ts`), with repeats and the way of eating put back on top.
- **One store**: main's `plan/storage.ts` is gone; the plan lives in `mealapp.v2` (now v4, plans carry their household). main's `mealapp.plan.v1` is migrated like ui's v1 and removed after read-back.
- **Plan layout**: main's rows that open into cards; ui's "just me" lines and notes sit in the opened card and under the lunch card.
- **Catalogue**: the planner plans and suggests only packages/data dishes. The "Want something specific?" recipes, the no-onion-or-garlic versions and the design week's fixtures are in its catalogue only so a household's own pick (or a plan saved before the merge) reads, costs and lists. Two want recipes (prawn masala, sabudana khichdi) are now in the dataset and the dataset's versions win.
- **Cook's message**: main's 8 languages. ui's extra lines (a dish for one person, no onion or garlic, a note, the household's own recipe) are in all 8 (`extra` and `notes` in `i18n/cook/<lang>.ts`), machine-written like the rest.
- **Next week** on Home is a real plan now (the "Placeholder" badge is gone).
- **Plans without the loader** (rare, synchronous, ~1–2 s on a phone): Home's preview when this week has no plan, next week's preview on Sunday, and the store's new week on the first open of a week. Moving these behind a loader or a worker is the next speed fix.
- `/groceries` with stale answers sends the user to `/plan` to plan again first.
- **Dinner as the main meal**: on the day a week is planned after lunch, and every day for a household that doesn't plan lunch, main's planner puts dinner in the dal and sabzi places. ui's code assumed the main meal was lunch: the store threw such a week away on reload, Today showed no dinner, and "Want …" for everyone replaced the dinner thali whole. Today's "Not feeling this?" offered nothing for it, and a day trade could swap it with another day's light dinner. Now all of these treat that dinner as lunch is treated (the dal stays; it trades only with another main-meal dinner). Tested in `store/real-plan.test.ts`.
- The protein tag read ingredients from the dataset only, so the vrat dishes (kuttu atta) threw on `/want?way=vrat`. It reads the want ingredients too; a test draws every dish in the catalogue.
- **Cooking steps**: every dish has some. `home/steps/more-steps.ts` holds the ~95 the other two files don't cover: drafts, to be checked by someone who cooks. The bread or rice is its own last step, from the meal's real base (none for a dish on its own).
- **Tonight, with no plan** (`tonightChoices`): dataset dinners this household eats that day (diet, veg days, cuisines, season), nothing that must soak overnight.
- **No onion or garlic, vrat**: the salad and sambar beside those meals drop onion and garlic too (`cookingFrom` in `planner-source.ts`, used by the grocery list, the cost and the cook's message).
- Browser scripts: main's onboarding has no summary, meals start closed (the scripts open the card first), and swaps pick the real planner's alternatives instead of the design week's names.

## Flow and navigation (`nav/`)

There is no bottom bar (removed with its component). From `design/flow-screens.png` and the v3 references.

**Setup**, once a week: onboarding (first time only) → `/plan` → home (founder decision, Dec 2026: groceries are no longer a step; home leads to them).
- `/plan` during setup: the loader, then the first look at the week (`first-week-screen.tsx`): "Your week is done", seven plates, no prices, one button. "Looks good" finishes setup and opens home in place of the page; the week stays on screen until home is up.
- The step is saved in the shared store (`week.setup`: `plan` / `done`; null only in older saves with no plan). Until it is done, opening `/` goes to the week. Saves left at the old groceries step count as done.
- A household with a saved plan from before this (v2 without the field, or v1) counts as done.
- Every new week opens the same way, without onboarding: the week, "Looks good", home. Straight after the last week it is already planned; after a break `/plan` makes it behind the loader. Home's "Plan the rest of this week" is only for older saves (and the dev panel).

**After setup** the app always opens on home.
- **Installable** (Dec 2026): "Add to Home Screen" gives the app its own icon and opens it full screen (`app/manifest.ts`, `appleWebApp` in `app/layout.tsx`). `node scripts/app-icons.mjs` draws the icons (the thali logo on lime). On an iPhone the installed app keeps its own storage, so setup is done once more there. Android installs only from an https address (or localhost); over the Wi-Fi address it makes a plain shortcut. No service worker: nothing works offline yet.
- Home is a full page with a bar at the bottom (Home, Your week, Groceries with the number of items, Craving). The bar is on home only: the pages it opens have a back arrow to home.
- `/plan` from home: back arrow, "Your week" (25 px; 22 px below 375 px so it stays on one line beside the toggle), no total bar. Changes save as they are made, as before.
- `/groceries` from home: back arrow to home. Only what is still needed is priced and ordered (bought packs come off, as before).
- Sunday's "Look at next week" opens `/next-week` (`home/components/next-week-screen.tsx`, the former sheet's content, read only, PLACEHOLDER data) with a back arrow to home.
- Toasts and safe areas moved into the bar's space: home toast 12 px above the bar, Your week 24, the setup plan 106 (above the total bar), groceries 134 (24 when all bought); `env(safe-area-inset-bottom)` is now on the total bar, the groceries panel and the bottom of home, Your week and Next week.

**Back button** (Android back, iPhone swipe-back) matches the arrows:
- Pages with an arrow are pushed on top of their parent (`nav.push`, or `notePush` in a Link's onClick). The arrow (`goBack`) is a real history back when the page was pushed from that parent in this tab (remembered in sessionStorage `mealapp.nav.parents`, so it survives a reload); otherwise it replaces to the parent.
- Forward through setup replaces. The browser still keeps the earlier entries (onboarding questions, setup pages), so `nav/back-guard.tsx` passes over the ones behind the user (`flow.ts isStale`): setup pages (tagged `?setup=1` in the URL) once setup is done, and the onboarding questions reached from another page once all are answered (unless opened from the plan). Its popstate listener is added at module load in the capture phase, so it runs before Next's router and stops it drawing the skipped page; it then calls `history.back()` again. Back from home therefore leaves the app, as on an app's home screen. With nothing before the entry it puts the right page back (`entryHref`) after 600 ms. A full page load onto such an entry (Back past a reload) is skipped the same way, behind a cover. Forward (iPhone swipe-forward) onto such an entry is also skipped.
- The page's version (setup or not) comes from the store, never the URL; the tag only marks history.

**Files**: `nav/flow.ts` (pure rules: `setupOpen`, `inSetup`, `entryHref`, `isStale`; tested in `flow.test.ts`), `nav/nav.ts` (`push`, `goBack`, `startSetup`, `resumeSetup`, `finishSetup`, `tagSetupUrl`, and a one-shot message for home), `nav/back-guard.tsx` (in the root layout), `nav/back-arrow.tsx`.

**Verification**
- `npm test`: setup step saved, read back, migrated (old save with a plan → done; without → not started; v1 → done), rolled over (next week → plan; after a break → none); the flow rules; the two home cards' text; "all bought" and ordering only what is still needed.
- `node scripts/flow-check.mjs` in Chrome at 390×844: setup to home to paying; Back at every step; closing halfway; a new week and one after a break; an existing saved plan; a swap showing on home; groceries before and after buying; next week; the answers from ✎; Back past a reload.
- `compare-flow.mjs` against `flow-screens.png` at 390×844, mean difference: plan day 2.0, plan week 1.9, setup groceries 4.0, home 1.9, Your week 1.9, groceries from home 4.0. The rest is content that already differed from the design: dates (21–27 Dec, not 28 Dec–3 Jan), sample prices, "44 items" and "(sample prices)" in the task (home not ordered: 15.4), khichdi 12 min, and Sunday's placeholder week with four tiles (31.5). Navigation elements (cards, arrows, bars, "I'll order later") line up. At 360×640 nothing clips; the groceries title wraps to two lines between its buttons.

**Open**
- iPhone swipe-back from home shows Safari's snapshot of the skipped setup page for a moment before leaving. Untested on a real iPhone.
- Home's demo-payment note is a toast after a page change (`setFlash`); it is lost if the user reloads first.
- "Opened from home" groceries shows the same "Untick what you already have" line; it doesn't count bought items separately.

## Today (`/`)

**Redesigned Dec 2026** (founder: "not enough on it", after turning down a turning table, a card stack and a winding road): top to bottom, greeting and send to cook, a search bar (opens `/want`), anything that needs an answer (cream card), the week in a strip (tap a day to see its meals), that day's meals side by side (opens on the next one), what is left to buy, "Or make this tonight", "In the mood for", the next three days. No prices. Behaviour is still that of `design/home-reference.html` (the "Try different moments" panel is the dev panel, development builds only).

**Files** (under `src/`)
- `clock/meal-times.ts`: when each meal is next (breakfast until 11:00, lunch until 16:00, dinner until 21:30, then "How was the …?"). `clock/clock.ts`: IST moment, dev override.
- `home/model.ts`: next meal, greeting (by the clock), `dayMeals` (every meal of a day and whether it is next, later, over, to be rated, eaten out or skipped), what is left to buy (`shopText`), and the one task card (`pickTask` priority: did your order go through → out of stock → skipped meal → items needed → soak). "Not ordered" and "new items" are the green groceries panel, always there.
- `home/choices.ts`: "Not feeling this?": swap with another day (`plan/trade.ts`), cook from what's at home (only what's on this week's list or ticked as had; "Made with basics" when nothing is bought), something new (what's missing and its cost, added to the list), eating out. Moods filter all of them; every choice has Undo.
- `home/order.ts`: order status (none / sent / bought). `home/cooking.ts`: cooking steps (app's, or the household's recipe). `home/steps/`: 16 dishes word for word from the design, 44 placeholder dishes (rajma, chole and kala chana soaked, then pressure cooked until completely soft).
- `home/components/`: HomeScreen (all the logic), `day-meals.tsx` (DayStrip, MealRail, DayOff), `sections.tsx` (SearchBar, ShopPanel, Ideas, Moods, NextDays, HomeNav), `cards.tsx` (TaskCard, WeekCard), `mosaic.tsx` and `food-photos.ts` (a meal's pictures: its dishes that have a photo, then its ingredients), MoodSheet, CookingMode (one step at a time, wake lock, finishing marks the meal cooked), NextWeekScreen (`/next-week`, read-only), DevPanel.
- "Or make this tonight" (`dinnerIdeas` in `home/choices.ts`) lists only dinners the planner's rules allow; a tap swaps at once, with Undo.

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

**Files**: `wants/placeholder.ts` (every new dish, price, diet swap and care note: PLACEHOLDER), `wants/apply.ts` (pure logic), `wants/view.ts` (screen text), `wants/components/` (WantScreen; home's part is `Moods` in `home/components/sections.tsx`), `i18n/want.ts`.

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
| `mealapp.v2` | localStorage | `store/app-store.ts`, shape in `store/doc.ts` | `AppDoc` {v: 4, week, never, ratings, recipes, savings, repeats, ways} (the key name stayed when the document went to v3, then v4) |
| `mealapp.v2.backup` | localStorage | `store/app-store.ts` | the saved text from before an upgrade; removed once the upgraded document has been written and read back correctly |
| `mealapp.v2.unreadable` | localStorage | `store/app-store.ts` | saved text that couldn't be read, or whose week's plan no longer checks out, kept rather than overwritten |
| `mealapp.first-run.v1` | localStorage | `first-run/storage.ts` | `{language, name, age?, completed}` |
| `mealapp.onboarding.v1` | localStorage | `app/onboarding/draft-store.ts` | onboarding answers (`OnboardingDraft`: goals, members, budget, diet, veg_days, cuisines, slots); each field sanitised on read. The plan's household comes from them |
| `mealapp.cook-language.v1` | localStorage | `plan/cook-language.ts` | language of the cook's message |
| `mealapp.sunday.later` | localStorage | `home/components/home-screen.tsx` | the day "Remind me this evening" was tapped on Sunday |
| `mealapp.dev.clock` | localStorage | `clock/clock.ts` | dev only: `{weekday, minutes}`; ignored in production |
| `mealapp.nav.parents` | sessionStorage | `nav/nav.ts` | per tab: which page each pushed page was opened from, for the back arrows |
| `mealapp.recipe.typed.<dish>` | sessionStorage | `recipes/components/recipe-sheet.tsx` | recipe text being typed, until saved |
| `mealapp.plan.v1`, `mealapp.groceries.v1` | localStorage | `store/doc.ts` (`migrateV1`) | v1, from the plan and grocery screens before the one store (the design's week, or on main the real planner's week with its household); read once, removed after a good migration |

**`AppDoc`**
- `week`: `WeekDoc` for the current IST week: `plan` (`PlanState` or null), grocery `picks` and `store`, `order` {status none / sent / bought, sent (kind main or extra, saving, baseline before, home packs), bought packs, missing, history, home}, `baseline`, `addons` (just me), `way` (the active way of eating and the exact meals it changed), `cooked`, `started`, `out`, `asked`, `rated`, `soaked`, `need`, `tonight`, `setup` (the setup step: `plan` / `groceries` / `done`, or null; kept last so old saves keep their key order; a save without it reads as done with a plan, null without).
- `never`: dishes never to suggest (the same list /plan uses). `ratings`: "Loved it" / "It was okay", kept for the planner.
- `recipes`: one `MyRecipe` per dish id {serves 1–12, ingredients, steps, on, saved_at}.
- `savings`: one entry per saving, keyed so it counts once. `repeats`: "Every Friday" picks. `ways`: a way of eating kept "from now on".

**How it works**
- `useAppDoc()` (useSyncExternalStore) everywhere; `appStore.update(fn)` writes and notifies every screen in the tab (Next keeps hidden routes mounted) and other tabs (`storage` event).
- Undo: `update()` returns a token; `undo(token)` works only while nothing else has changed since (`canUndo`), so an Undo never wipes a later change; it only reverses its own.
- A new week: if the last plan was last week, a fresh week is planned for the household the onboarding answers describe (the planner leaves the "never" dishes out); after a gap the plan is null and Today offers to plan from today. `never`, `ratings` and `recipes` carry over.
- New onboarding answers: `/plan` sees the plan's household no longer matches, plans the rest of the week again behind the loader, and keeps meals already past, cooked or eaten out. `/groceries` sends the user to `/plan` first.
- Storage missing or throwing: the document lives in memory for the visit and v1 is left alone.
- **Migration**: on the first load, a saved v1 week (`mealapp.plan.v1`: the design's week, or main's real plan with its household) becomes THIS week (same choices, this week's dates; a plan without a household gets the onboarding one). The document is written, read back and validated, and only then are the v1 keys removed; if anything fails, v1 stays and the app carries on.
- **v2 → v3** (Dec 2026): before upgrading, the saved v2 text is copied to `mealapp.v2.backup`. The v3 document is written, read back and checked, and only then is the backup removed. If a backup is there on load (an upgrade was interrupted), it is the source. Each week gets its baseline; savings, repeats and ways start empty. Tested with a document saved by the previous version (`groceries/needs.test.ts`).
- **v2, v3 → v4** (Dec 2026, the merge with main): plans now carry the household they were planned for. The same backup-then-read-back rule; a plan saved without one is kept whole and gets the household the onboarding answers describe now (so it isn't planned again). Tested with v2 and v3 documents (`groceries/needs.test.ts`) and with main's `mealapp.plan.v1` (`store/real-plan.test.ts`).
- A week whose saved plan no longer checks out (a dish gone from the dataset) starts again; its saved text goes to `mealapp.v2.unreadable` first.
- The dev "Restart onboarding" on /plan clears everything, v1 included.

## First run: non-obvious decisions
- Framer Motion (v15) breaks CLAUDE.md's 50 KB rule; the user asked for it. It's loaded via `LazyMotion` + `domMax` (needed for `layoutId`), `m.*` only (`strict`).
- **Photo**: `thali.webp` (100 KB) comes from Unsplash, photo `1727404679933-99daa2a7573a`, free Unsplash licence (no credit required, commercial use allowed). It was cropped square around the plate, its blacks lifted to the page colour (`#0b0b0a`) and its rim faded to transparent. Change that page colour and the photo needs redoing.
- **Setup questions** (`/onboarding`) use the dark look too: `OnboardingShell` keeps the intro's thali in the corner, turning with each question; `Tile` and `Choice` (`ui.tsx`) are the glass choices, white when picked, with a plate photo (`src/photos/`) (`*_PHOTOS` in `steps.tsx`). No meat, fish or egg on the cuisine tiles: vegetarian homes see that screen. The budget compares with delivered meals at an assumed ₹300 each. Animations are CSS only (`tile-in`, `tick-in`, `bar-in`).
- **The dark look** (user's choice, Dec 2026: photo-led, near-black, glass tiles, one coriander-green accent; drawn food was rejected as cartoonish) covers the intro, the setup questions, the loader, `/plan`, `/groceries`, Today and Next week with their sheets (cooking mode, savings, "Not feeling this?"); only Want is still light. On Today the next meal is the hero, lit by its dish's colour (`glowOf`), and its button is the one green one; tasks use white buttons. Pieces used by both (`Sheet`, `BackArrow`, `UndoToast`, `CookSheet`, `RecipeSheet`) take their colours from tokens with light values in `@theme` and dark ones in `.night`, so a screen turns dark by getting `.night` (and `useNightPage` for the space behind it); never put a hex colour in them. `.daylight` turns the tokens light again inside a white, chosen card. `.night` in `globals.css` re-points the colour tokens, so utilities like `text-ink` and `bg-card` follow, and sets Manrope for Latin (Indian scripts fall through to Noto). `.glass` is the tile; `bg-coriander` is only for the main action; what is chosen is white.
- The intro shell uses `overflow-clip`, not `hidden`: a hidden box can still be scrolled sideways by focus, which shifted the whole page.
- The welcome screen has no header; the plate is behind the whole intro and fades out after Continue.
- Until it is touched, the language question goes once round the eight languages, turning the plate each time (once per visit; none under reduced motion). Only the headline changes: the chosen language, Continue and the screen-reader text don't. Swiping the plate picks the next language.
- Already set up? In development, `/?intro` (or “Play the welcome screen again” in home's dev sheet) replays the intro and keeps everything saved.
- The Tamil headline is set smaller so it stays on two lines at 320 px.
- `Choice` sets `tabIndex={-1}` on its label, or `whileTap` makes the label a second tab stop.
- **Grocery photos** (`photos/groceries/`, 46 squares, 373 KB in all, loaded as they scroll in; `groceries/grocery-photos.ts` maps them by ingredient id) are from Unsplash (free licence): potato `1518977676601` lmablankers, onion `1782546079922` chimp_9608, tomato `1524593166156` tomhermans, cauliflower `1784043437088` enginakyurt, cabbage `1668120082831` eprouzet, green-peas `1632640110804` catiaclimovich, spinach `1576045057995` fruitorvegetable, carrot `1763534315367` nka907, capsicum `1585159079680` alli_st, french-beans `1574963835594` connave, okra `1558408525` fruitorvegetable, brinjal `1683543122945` enginakyurt, ginger `1758055660285` enginakyurt, garlic `1767978647808` martinscardoso_unsplash, green-chilli `1576763595295` vipul_88, coriander-leaves `1723810315251` rashedpaykary, curry-leaves `1623048839784` jordanl, lemon `1590502593747` phumthiti, cucumber `1449300079323` harshalhirve, banana `1768672991601` couleuroriginal, apple `1560806887` cenali, orange `1653989544938` amtinky, coconut `1580984969071` louishansel, mooli `1585369496178` ninjason, shakarkandi `1730815048561` glenhayoge, mushroom `1783578871902` allysphotos, sweet-corn `1641914086759` paoalchapar, milk `1517448931760` kimleary, curd `1571212515416` micheile, paneer `1722635940350` riosamba, eggs `1556889473` picoftasty, chicken `1624364543842` towfiqu999999, fish `1734255676233` summan, prawns `1504309250229` etiennegirardet, rice `1686820740687` misiks, toor-dal `1701166175567` jaspreetsinghkalsi, masoor-dal `1770617476260` msaimakin, chana-dal `1612869538502` chaurasia, moong-whole `1788629531508` zoshuacolah, rajma `1612504258838` othentikisra, kabuli-chana `1644432757699` karyna_panchenko, kala-chana `1788629906609` zoshuacolah, peanuts `1766997246116` msaimakin, makhana `1710421576768` focusbreathing, bread `1598373182308` color0911, pav `1776099536340` farrop. The paneer photo is tofu, which looks the same; replace it when a real one turns up. No photo yet for lauki, methi, turai, tinda, atta, besan, moong dal, dry poha and the rest: they keep the drawn icon. Never use a lookalike for a dal.
- **`/groceries` as a shop** (Dec 2026; replaces the big basket and plain list, which the founder rejected, as they did a tile grid): each aisle is a card in its own colour (`aisle.tsx`), and the next one slides up over it on scroll (`aisle-stack.tsx`: sticky, with `top` measured because a tall aisle sticks by its bottom edge; don't put a `relative` class on an aisle, it cancels the sticky). Tapping a photo strikes the item out and tapping again throws it into the small cart in the bar (`grocery-item.tsx`, `grocery-cart.tsx`); tapping a price opens the amount and what it is for (`item-detail.tsx`). It opens **by dish** while the week is being bought (`by-dish.ts`, `dish-shop.tsx`, founder's ask): pick a dish, see what it takes and buy more or less of each; "All items" is the aisles. A base (rice, atta) and a pairing (sambar with idli) count for the dishes on that plate; dahi, salad and papad are "Lunch sides". Packs are shared between dishes, so a line says how many others use it. The stepper moves one pack at a time (`picks.extra`; the older `picks.qty` multiplied the suggestion and is only read). Prices still to come show as a pulsing bar. Tapping the cart lists what's in it, with the same steppers (`cart-items-sheet.tsx`); once filled, "See 36 items" lists what went in. Ordering fills a drawn cart (`cart-scene.tsx`, one canvas; the falling and piling is `cart-physics.ts`, no library): each item falls in once the store confirms it, the receipt waits until all have landed, and "Open … to pay" drives the cart off before going on (0.7 s: if that ever opens a new tab, open it on the tap itself, or Safari may block it). Prices are samples until Swiggy is connected. Photos are 224 px (373 KB in all, lazy). This page's own words are English only so far.
- **Swiggy Instamart only** (founder's decision, Dec 2026: Blinkit and Zepto have no API). `LIVE_STORES` in `groceries/store/config.ts` is the one switch; no screen names the other two or claims "cheapest". The comparing code, its mocks and its tests stay for when another app opens up: `?stores=swiggy,zepto` still shows the app cards. A saved choice of Zepto or Blinkit is ignored; old orders still show the right name.
- **Live prices in this design** (Dec 2026, the merge with main's live Instamart): the header strip names the app ("Powered by Instamart", Swiggy's rule) and says what is needed: connect, pick an address, or change it. Until it is connected no amount shows anywhere and the big button is "Connect Instamart". Then each item has its price and the product's own name, and the steppers move by Instamart's own packs (`stepOf`, `liveCount`). Instamart takes the whole list in one go, so the cart waits empty, then everything falls in; "Open Instamart to pay" is a real link followed at once (a link opened after an animation is blocked by Safari), so the cart drives off only with a mock store.
- `scripts/flow-check.mjs` answers `/api/swiggy` itself, so nothing reaches Swiggy. Checked against a pretend Instamart only; real results and a real cart are still to be tried with a signed-in account.
- **Food on `/plan`** (`plan/food-looks.ts`): dishes with a photo of exactly that dish show it (`DISH_PHOTOS`, 15 of 145); the rest are bowls in the dish's own colour with a real texture over them (`photos/texture-*.webp`, 2–6 KB grey crops of our own photos, blended with `overlay`). Today and the other light screens still draw flat discs (`food()` in `plate.ts`). The bhurji photo is left out until someone confirms it is paneer.
- **Loader** (`planning-loader.tsx`): a ring of eight real dishes (no chicken for veg and egg homes) slows to a stop while the person's own days land in the middle one by one, then the week's total. It is given the finished plan before it is saved, and keeps `REVEAL_MS` for the reveal however long planning took.
- Dish photos on the wheel and the setup tiles (`photos/`, 300 px round cut-outs, 15–23 KB) are from Unsplash (free licence, no credit needed): dosa `1727404496374` sangam sharma, palak paneer `1589647363585` Kanwardeep Kaur, khichdi `1630409349416` Mario Raj, bhurji `1657186618738` Vimal Venugopal, pav bhaji `1753357303396` Pavan Reddy, rajma `1602873520153` P.O.sitive Negative, pulao `1789992252165` Zoshua Colah, paratha `1708783741187` Rimsha Noor, dhokla `1714799263291` Mustafa Fatemi, luchi `1676700310660` Avik Ghosh, egg curry `1647061027528` Kalyani Akella, chicken curry `1631292784640` Sushmita Chatterjee, poha `1789991184412` Zoshua Colah, samosa and chai `1732519970445` prajakta bagade (samosa is not a dish the planner has). TODO: the site calls the bhurji only "a pan of food"; someone should confirm it is paneer, not egg.
- Feature scenes are drawn at 350×420 and scaled to fit; each plays once when shown and holds its last frame (`still` = that frame, for reduced motion, except `cook-scene`). Prices are examples and say so; Heights in the savings scene are to scale. Savings compares against ordering in, never groceries (decision 4), labelled "Example" (3 people, 7 dinners, ₹300 vs ₹80 a plate).
- **Setup questions** (founder's review, Dec 2026): no Skip anywhere, so goals need at least one answer. Goal icons act out their choice when picked (`IconTile`, `act-*` in globals.css). People sit round a table, each with a different dish as big as their portion (`Table` in `steps.tsx`; it ignores taps because its turned layers reach over the + and - buttons). `budget-step.tsx`: the slider travels from 800 to the suggested amount by itself; `paise` is the answer from the start, `shown` only the drawing, so an early Continue saves the right amount. The comparison is meals for the same money, ordered in (300 rupees) against cooked (80), the intro's figures, marked as rough.
- The carousel autoplays once (each slide stays until its scene has ended; the bar under it shows how long) and stops on touch, key or focus. The heading's own mount focus is excluded, or autoplay never starts.
- Colour tokens were moved a few RGB units to the spec values; `/onboarding` uses the same tokens.

## Unfinished or untested
- iOS keyboard behaviour is untested on a real iPhone (only faked by shrinking the viewport in Chrome). That includes the recipe text boxes: the sheet sits in the `--vvh` shell, so it shrinks above the keyboard, and a focused box scrolls itself into view.
- The intro is translated into all eight languages by machine; no native speaker has checked it.
- The plan's copy is English only. Soaking for Monday's meals falls on the Sunday before the week, which the screen doesn't show. Milk, fruit and other essentials aren't in the total. "Remind me" only toggles its label. The autoplay has no pause control.

## The cook's message

`cook-message.ts` writes the day as a WhatsApp message in any of the 8 languages; the cook sheet shows exactly that text. Names and phrases are in `src/i18n/cook/<lang>.ts`, one lazy chunk each, so only the picked language is downloaded. English and Hindi dish names come from the dataset; **a new dish, base or side needs a name in the other six** (`cook-message.test.ts` fails otherwise). An ingredient missing from a catalogue is left out of the message on purpose (spices, oil). Amounts are core's batches (`cookDay` in `planner-source.ts`), so they match the groceries, batch floors included. The language is remembered in `mealapp.cook-language.v1`; the default is the app's language, or Hindi when the app is in English. Translations are machine-written and need a native speaker's review. The household's own additions (`cookExtras` in `plan/view.ts`: a dish for one person, no onion or garlic, a note, its own recipe scaled to the household) are written in English and Hindi only (`extra` in `i18n/cook/hi.ts`); other languages use the English lines.
