# apps/web: UI notes (branch `ui`)

**Checkouts.** This work lives in `C:\Users\User\mealapp-ui`, a git worktree of `C:\Users\User\mealapp` (the main checkout, on `main`, used by another session; don't switch its branch). They share one `.git`. This worktree has its own `node_modules` (`npm install` at its root). The first-run work is merged into `main` (PR #4). This notes file came after the merge, so it's only on `origin/ui` until merged too. CLAUDE.md belongs to the other session, so read it but don't edit it. `design/` at the worktree root holds design files: `weekplan-screens.png` (six target states) and `weekplan-reference.html` (the design's source, a custom template format: read it, don't run it).

**Run it.** `cd apps/web && npx next dev -H 0.0.0.0 -p 3001` (port 3000 is the other session's server). On the iPhone, same Wi-Fi: `http://<PC LAN IP>:3001` (was `192.168.1.7`; check with `ipconfig`). `allowedDevOrigins` in `next.config.ts` allows `192.168.*.*` and `10.*.*.*`; without it the page never hydrates and sticks on the splash. Windows Firewall already allows Node inbound. Tests: `npm test` (vitest, `src/**/*.test.ts`). Screenshots of the six plan states at 390×844 and 360×640: `node scripts/screenshots.mjs [outDir]` (playwright-core driving the installed Chrome; dev server must be up). Typecheck with `npm run typecheck` (runs `next typegen` first; plain `tsc` misses `LayoutProps`). Next 16 differs from training data: read `node_modules/next/dist/docs/` (see AGENTS.md).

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

**Week plan** (`/plan`, `src/plan/`, ported from `design/weekplan-reference.html`)
- `types.ts`: `PlanSource`, the only thing components talk to; `source.ts` points it at `mock-source.ts`. Swap in the real planner there. Functions are pure and take the state explicitly (`getAlternatives(state, day, slot)`), because state lives in the reducer.
- `mock-data.ts`: the design's dishes and week, on core's `Week`/`Day`/`Meal` shapes. Every price, time and the budget are PLACEHOLDERS from the design file (dish cost unit × ₹2; ₹640 essentials; ₹28 lunch sides; ₹5,400 budget).
- `mock-source.ts`: alternatives (right kind, not in the week, not "never", paneer once a week, in-season first), whole-week deltas by re-totalling, linked carry-forward, skip/restore, never, shuffle. `view.ts`: everything the screen shows (copy via `i18n/plan.ts`). `reducer.ts`: one reducer; each change keeps the previous plan state as the toast's Undo (6.5 s). `storage.ts`: `mealapp.plan.v1`, memory fallback. `plate.ts`: `thali()`/`mini()` maths.
- `components/`: WeekPlanScreen, DayStrip, DayView, WeekView, MealRow, LunchCard, Thali, MiniPlate, Sheet (shared: slide, drag-to-close from the header, Escape, focus trap; the page behind is `inert`), SwapSheet, CookSheet, UndoToast, TotalBar, groceries-screen (stock page reading the same saved plan).
- Not in the design, as asked: the dry-sabzi toast when only a rice-day dinner is swapped away from a carried dry sabzi; the bowl scale-out/in on the thali (`Thali animate`). Under reduced motion, MotionConfig drops the transforms and CSS drops the rise-in.
- The plan shell is `leading-[normal]`: the design has no reset, so unstyled line-heights are `normal`, not preflight's 1.5. Without it every card was ~5 px taller.
- Swap search on a short screen (keyboard up, shell < 600 px): the sheet goes full height and hides its two action buttons while the input is focused; blur restores them 250 ms late so a tap on a result lands first.
- Hit areas: the 41 px day buttons at 360 wide and the 40 px Day/Week toggles get pseudo-element extensions to 44 px+.
- `next.config.ts` turns off the dev indicator (it covered the budget line).
- Core mismatches (core unchanged): no visual fields on Dish (colour, fleck, shape); no per-dish sitting cost or "re-price an edited week" call; UI tags light/protein/in-season/paneer vs core weight/derived protein/seasons; UI kinds vs course+texture+meal_slots (rajma, kala chana, lobia are `legume` in core, the dal slot here); no skipped/picks/never in core; leftovers night is a shape with no dish, drawn as a pseudo-dish; carry-forward is inferred (dinner plate of the lunch sabzi), as core does; lunch base by a mock rule, not `Dish.bases`; sides and minutes are mock constants; alternatives don't run `validateDay`.

**Non-obvious decisions**
- Framer Motion (v15) breaks CLAUDE.md's 50 KB rule; the user asked for it. It's loaded via `LazyMotion` + `domMax` (needed for `layoutId`), `m.*` only (`strict`).
- Splash → header is one shared `layoutId="thali"`. The splash logo sits in its own layer outside AnimatePresence, or the handoff turns into a crossfade. `SplashStack` is drawn twice (mint layer and logo layer) so the logo lines up with the text. Only the copy's text is `invisible`; hiding the wrapper hid the logo.
- The header logo mounts full (`initialFilled`) and empties mid-move. Mounting empty made the bowls go dark at take-off.
- Feature mocks are HTML, not screenshots: sharp, no image weight. Savings compares against ordering in, never groceries (decision 4), labelled "Example" (3 people, 7 dinners, ₹300 vs ₹80 a plate).
- The carousel autoplays once (4 s a slide) and stops on touch, key or focus. The heading's own mount focus is excluded, or autoplay never starts.
- Colour tokens were moved a few RGB units to the spec values; `/onboarding` uses the same tokens.

**Unfinished or untested**
- iOS keyboard behaviour is untested on a real iPhone (only faked by shrinking the viewport in Chrome), for first run and the swap sheet's search.
- Only the greeting and Continue are translated, and no native speaker has checked them. All else is TODO(i18n), including the feature captions and mocks.
- Two captions overclaim against CLAUDE.md, pending the user's call. Cart: "order from the cheapest" only works for Instamart (Zepto and Blinkit are deep link or list). Spin: "with the groceries you already have" (the spinner isn't pantry-aware).
- `/onboarding` doesn't feed the plan (household is mocked). `/groceries` is a stock page. "Remind me" only toggles its label. Hindi in the cook sheet renders in Noto Sans Devanagari, slightly wider than the design's system font. Bundle size isn't measured. The autoplay has no pause control.
