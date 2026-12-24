# CLAUDE.md

Project context for Claude Code. Read this before proposing architecture or writing features.

---

## What we are building

A meal-planning and grocery-cart product for India. The user sets a weekly food budget and some
preferences, the app proposes a week of meals, and the ingredients are pushed into the cheapest
quick-commerce cart available (Swiggy Instamart, Blinkit, or Zepto).

Target customer: urban Indian households in tier-1 cities (Bengaluru, Mumbai, Delhi NCR, Pune,
Hyderabad). Two overlapping segments, both in scope:

- **Flatshares and young professionals, 22-30**, who mostly order in and want to spend less.
- **Households with a part-time cook (bai)**, where the user plans and someone else cooks.

The second segment is the more differentiated one. Existing funded competitors (Anyaa, M) target
affluent families with full-time cooks. Nobody serves three flatmates sharing a part-time bai.

Working name: TBD. Use `mealapp` as the package/module name until renamed.

---

## Decisions already made — do not relitigate these

These came out of market research. Each one overturned an earlier assumption, so they are load-bearing.

### 1. WhatsApp is the spine. Mobile web is the visual surface. No native app in v1.

Indian food apps run ~84% organic installs and have the worst paid-signup conversion of any vertical.
68% of Indian Gen Z want to transact inside chat. The nearest funded competitor is WhatsApp-only.

Equally important: **the cook is already on WhatsApp.** Forwarding a day card to a bai is one tap
from a chat and a context-switch from an app.

But the viral mechanic — a spin/generate/reveal animation for picking meals — cannot be screen-recorded
from a chat thread, and that recording is the entire content strategy. So:

- WhatsApp bot handles onboarding, budget, weekly nudge, cart confirmation, forward-to-cook.
- A **mobile web page** (no install) handles the spinner, meal editing, and the spend dashboard.
- The bot deep-links into the web page and back.

Native app is a later scaling decision, driven by push notifications being free where WhatsApp
conversations are billed. Not now.

### 2. Swiggy Instamart only for now; built so others can be added.

**Changed by the founder, late Dec 2026.** Blinkit and Zepto have no API we can connect to, so the app
offers only Swiggy Instamart: no other store is named, and nothing claims to be the "cheapest cart".
The provider interface and the comparison code stay, so a store can be switched on when it opens up
(`LIVE_STORES` in `apps/web/src/groceries/store/config.ts`). The original reasoning, for that day:

Market share is roughly Blinkit 46%, Swiggy Instamart 24%, Zepto 22%. Building Swiggy-only serves
a quarter of the market.

Swiggy is the **only one with an open developer programme**, so it is the only platform we can automate
in v1. Everything else falls back to a copyable list or a deep link. Architect behind a provider
interface so Blinkit, Zepto, BigBasket and ONDC can be added without touching callers.

### 3. No subscription paywall in v1. Possibly ever.

- India/SEA install-to-paid conversion is ~0.7% (North America: 2.8%).
- Price ceiling is roughly ₹149-299/month. Cannot price above ChatGPT Go at ₹399.
- Annual first-renewal is ~22%.
- RBI e-mandate rules require a pre-debit notification 24h before **every** charge, which the customer
  can cancel before it processes. That is a legally mandated cancellation prompt twelve times a year.
- Zepto Pass went ₹299/mo → ₹19 → ₹1 and was discontinued entirely in Feb 2026. Blinkit runs no
  loyalty programme at all.

**Do not build billing, paywalls, or subscription tiers.** If a monetisation hook is needed, leave a
clean seam and nothing more.

### 4. The money claim is "cheaper than ordering in" — never "cheaper than groceries".

Verified: cooking for one in a tier-1 city costs more than tiffin, and a quick-commerce basket runs
~9% above a value supermarket. So any copy promising grocery savings is false and will churn users.

What *is* true: a delivered meal is ₹200-400, a cooked one is ₹60-100, and ~half of urban Indian
food spend goes outside the home. **All budget framing compares against delivery spend.**

This affects product, not just marketing: the spend dashboard must show delivery and groceries
side by side, because that contrast is the product's argument.

**No prices on the plan, no money saved anywhere** (founder decision, Dec 2026): the budget was given at setup, so the plan
says nothing about money unless the week goes over it, and then only a slight warning, without amounts. The one place with
prices is the groceries page, and only an app's **live** prices: each row, and the total. No live price, no amount. Savings
are still recorded but shown nowhere, which puts the dashboard above on hold.

### 5. Staples monthly, perishables weekly.

42% of metro grocery spend is a monthly stock-up (12-15 items, ₹3,000-4,000); 28% is a weekly refill.
A purely weekly plan fights the user's real rhythm.

- One monthly staples run: atta, rice, dal, oil, masala, pulses.
- Weekly perishables top-up: vegetables, dairy, meat, fresh herbs.
- Budget maths must amortise staples across the month, or weekly totals will look wrong.

### 6. Quantities and costs scale by household size.

The budget is collected **per person per week**, because that is how people think about it
("₹1,500–2,000 a head"). All maths then runs on `per_person × household_size`, and the UI shows
both numbers. ₹1,750/person/week for a flat of three is a ₹5,250 household week, and the cart is
sized for three.

The principle is about calculation, not input: no quantity, cost or portion calculation may
assume a single eater.

---

## What NOT to build

- **Nutrition tracking, macros, calorie counting.** HealthifyMe owns this with 10M+ installs and
  already runs our positioning. Protein preference as a *planning input* is fine; a nutrition product is not.
  A plate's page shows its calories, protein and minutes, to choose one dish over another (founder decision, Dec 2026).
  They are estimates for one adult (`packages/data/src/calories.ts`), never added up over a day, tracked or set against a goal.
- **Recipe import from Instagram/TikTok reels.** Different product, already shipped by others.
- **Native mobile app.** See decision 1.
- **iOS-first anything.** 87.5% of Indian installs are Android. Mobile web must work well on a
  low-end Android device on a patchy connection.
- **Subscription billing.** See decision 3.
- **Full-time-cook / affluent-family positioning.** Two funded competitors are already there.

---

## Architecture

```
apps/
  web/        Next.js (App Router, TypeScript) — the mobile web surface
  bot/        WhatsApp webhook handler + conversation state machine
packages/
  core/       planning engine, budget solver, scaling logic
  providers/  grocery platform adapters behind one interface
  data/       seed dish + ingredient + price datasets
```

Single repo. Keep `core` free of any framework or provider imports — it should be testable in isolation.

### Provider interface

Every grocery platform implements the same shape. Swiggy is the only one that can fulfil
`addToCart` in v1; the rest throw `NotSupported` and the UI degrades to a copyable list.

```ts
interface GroceryProvider {
  readonly id: 'swiggy' | 'blinkit' | 'zepto' | 'bigbasket' | 'ondc';
  readonly canAutomate: boolean;
  search(query: string, pincode: string): Promise<ProductMatch[]>;
  quote(items: BasketItem[], pincode: string): Promise<BasketQuote>;
  addToCart?(items: BasketItem[], auth: ProviderAuth): Promise<CartResult>;
  deepLink(items: BasketItem[]): string;
}
```

The cheapest-cart feature is `quote()` across all providers in parallel, then rank. That comparison
is a headline feature, not a detail — it is the thing nobody else does. (Parked while only Swiggy is
connected: see decision 2.)

### Swiggy MCP integration

**Built for Instamart (Dec 2026)**: live prices and a filled cart. The adapter is `packages/providers/src/swiggy/`, the server
side `apps/web/src/server/swiggy-session.ts` and `app/api/swiggy/*`, the client `groceries/store/instamart.ts`.

- The user signs in on Swiggy's own page (OAuth with PKCE, phone + OTP). The tokens live only in that browser's httpOnly
  cookies, sent only to `/api/swiggy`; nothing is stored on our side or logged. A developer's own Claude or Cursor connection
  to Swiggy can't be reused by the app.
- **Works only at `http://localhost:3000` until Swiggy approves the app**: it refuses any other http address, a phone on the same
  Wi-Fi included. Once an https address is approved, set `SWIGGY_REDIRECT_URI`. `SWIGGY_MCP_URL` points the app at a stand-in.
- **`checkout` is never called.** "Order on Instamart" fills the cart, keeps what the user already had in it, and opens
  Instamart, where they pay. No cart deep link is documented, so it opens Instamart itself. Minimum order ₹99.
- **When Swiggy refuses a signed-in call** (403, seen live in Dec 2026 on every call, with a sign-in a minute old; cause unknown, perhaps
  too many searches), the button still says "Order on Instamart" (founder decision): the same cart animation plays with the list,
  then "Open Instamart" copies the list and opens it, with no prices and nothing marked as ordered. A refusal is never shown as "Not on Instamart". Searches run two at a time.
- `match.ts` picks the cheapest sensible packs that cover the need, by words in the product name. **The word lists are written
  from general knowledge and have not been checked against real Instamart results.**
- Blinkit and Zepto are not named anywhere (decision 2). The mock stores run only in tests and with `?stores=`, `?sim=` or
  `?list=reference`, and show no prices.
- Instamart's packs are its own sizes: one tap on the stepper changes the cart by at least one of them (`stepOf`, `liveCount` in
  `groceries/compare.ts`).

- Endpoints: `mcp.swiggy.com/im` (Instamart), `/food`, `/dineout`
- Developer programme: `mcp.swiggy.com/builders`
- **Build tier**: free, self-serve, localhost only, no approval needed. Start here.
- **Prod tier**: application-based; Swiggy reviews the use case and allowlists an OAuth redirect.
- Coverage is roughly 40,000+ SKUs across four servers and ~66 tools (discovery, menus, carts,
  ordering, tracking).
- Contact for commercial terms: `builders@swiggy.in`

**Important:** OAuth is against the end user's own Swiggy account, and the cart is created in their
account. We never hold their credentials. Treat the MCP client as a per-user authenticated session.

**Unresolved:** no commission, revenue-share or affiliate rate is published anywhere. Do not build
any revenue-tracking logic that assumes one exists.

---

## Data model

Source of truth is the code: `packages/data/src/schema.ts` (dataset) and `packages/core/src/types.ts`
(planning). This summary must be kept in step with them.

### Dataset (`packages/data`, implemented)

```
Ingredient    id, name, name_hi, category (staple|perishable|spice|dairy),
              cadence (monthly|weekly), base_unit (g|ml|piece), typical_pack_size,
              allergens[], protein_g_per_100 (per piece for 'piece'), volatile,
              seasons? (winter|summer|monsoon; vegetables only), season_only? (sarson, fresh peas: not sold out of season),
              family? (gobhi|saag|moong|chana|sooji),
              everyday_staple? (atta, rice, makki atta, idli batter: exempt from the variety cap)
PriceSeed     ingredient_id, provider_id ('estimate'), pack_size, pack_price_paise, as_of, source
Base          id, name, name_hi, kind (rice|roti|puri|makki|bhatura), prep_mins, ingredients[]
Dish          id, name, name_hi, type (veg|egg|nonveg), regions[] (origin first), texture (dry|gravy|standalone),
              course (dal|legume|sabzi|standalone), weight (light|medium|heavy), tags[] (one_pot|stuffed_paratha|fun|special|signature),
              kitchen (punjabi|up|tamil|bengali|… or null), occasion, weekly_cap?, with_papad,
              snack_form? (chaat|drink|roasted|fruit|steamed|namkeen|tempered; snacks only),
              breakfast? { is_sweet, standalone } (breakfast dishes only), pairs_with? (sambar|coconut-chutney|green-chutney)[],
              meal_slots[] (breakfast|lunch|dinner|snack), bases[] (rice|roti|puri|makki), counts_as_rice_meal,
              prep_mins, difficulty, soak_overnight, no_onion_garlic, image_ref, ingredients[]
DishIngredient  ingredient_id, qty_per_serving   (one adult, as purchased: dry dal, raw meat with bone)
Accompaniment   id (dahi|salad|papad|sambar|coconut-chutney|green-chutney), name, name_hi, ingredients[]   (per person per sitting, estimates)
```

- Prices are per **pack**, not per gram, so money stays integer. Per-unit cost is derived in core.
- `volatile` marks produce whose price swings seasonally (onion, tomato, greens). The UI must caveat
  those estimates rather than state them flatly.
- Dish protein and allergens are **derived** from ingredients, never typed in.
- `regions[]` lets one dish serve several cuisine choices without duplicating it (poha is West and
  North; upma South and North). `pan_indian` stands alone and is in every pool.
- `course` is what a dish is at the thali: `dal` (dal tadka, moong, masoor, kadhi, sambar, rasam: the
  wet pulse dish, which decides the base), `legume` (rajma, chole, matki usal: whole-legume curries that take the
  dal's place and decide the base the same way, but are not dals, so the no-dal-at-a-roti-lunch rule
  does not touch chole-puri), or `sabzi` (vegetables, paneer, soya, egg, meat, fish). Every cuisine has
  at least three dals, four veg sabzis and two veg specials, enforced by test.
- `kitchen` is the regional kitchen within a cuisine (Punjabi vs UP within North), for day-by-day rotation.
- `occasion` dishes (dal makhani) appear only on a weekend-special day. `weekly_cap` limits aspirational
  dishes (chole, both biryanis, dal makhani, pav bhaji, misal pav) to once a week.
- Snacks are light standalones whose only slot is `snack`.

### Meals and planning (`packages/core`, implemented)

Lunch is the full plate; dinner is light. Every meal serves every person in the household:

```
Meal      { shape: 'thali',      slot: lunch|dinner, base_id, dal_id, sabzi_id }   dal (or legume curry) + sabzi on ONE base
          { shape: 'plate',      slot, base_id, dish_id }    one dish on one base: sabzi + phulka lunch, sabzi carried forward, bhurji + roti, chole-puri
          { shape: 'standalone', slot, dish_id }             poha, khichdi, dosa, biryani, pav bhaji; every snack
          { shape: 'leftovers',  slot: lunch|dinner }        the weekly no-plan sitting: nothing cooked or ordered
Day       date (IST YYYY-MM-DD), meals: { breakfast?, lunch?, snack?, dinner? }, theme?
Week      week_of (Monday, IST), days: Day[7]
```

- **The main meal is a thali or a sabzi with roti**: a thali is one wet pulse dish (`dal` or `legume`)
  + one `sabzi`-course dish on one base. **Dal at lunch only with rice, in Delhi and UP** (founder rule,
  Dec 2026: dal and roti don't go together at lunch). It comes from the founder's own Delhi household,
  and it has twice proved narrower than first assumed: first taken as national, then as the whole mixed
  wheat-rice belt. It is an explicit state list (`dalNeedsRiceAtLunch`), not derived from the cereal
  regime, which measures how much rice versus wheat a state eats and says nothing about meal
  composition. Everywhere else dal with wheat is a regional signature: maa ki dal with roti in Punjab,
  dal-baati in Rajasthan, dal-bafla in MP, dal-roti beside dal-bhaat in Bihar, dal or kadhi with rotli
  and bhaat in Gujarat, varan or amti with poli in Maharashtra. In Delhi and UP a lunch thali is on rice
  and a roti lunch is sabzi + phulka. It needs a stated home state: every stateless household is
  relaxed, North-only included (Dec 2026). Strict is the minority rule even within the North (Punjab,
  Haryana, Rajasthan, MP and the hill states are relaxed), and the failures are not symmetric: strict
  on a Punjabi household nearly removes its dal; relaxed on a Delhi one puts dal at the odd roti lunch,
  unusual rather than wrong. Since home state is no longer asked (see `home_state` below), the strict rule
  applies to no onboarded household for now. It is lunch only: dal with roti at dinner is fine everywhere, and a
  dinner-main household still has roti thalis. The main meal is lunch, or dinner for a household that does not plan lunch. Only a theme
  that replaces the thali (the weekend special) puts another plate or a standalone in its place.
- **Rice and roti never share a meal**, at the thali too. (The review that introduced the thali asked
  for both; the product decision is one base.)
- **Bases**: the dal or legume curry decides the thali base. Canonical pairings are hard rules in the dataset: rajma,
  kadhi, sambar, rasam, macher jhol → rice; chole → rice, puri or bhatura; sarson ka saag → makki di roti only
  (saag with a wheat phulka is wrong). Rajma with phulka is invalid. A dry sabzi goes with either base
  at a thali. As a plate, texture decides: dry → roti only; gravy → its bases; standalone → none. Puri
  and makki roti are for plates only, never a thali.
- **Dinner** after a thali or sabzi-and-roti lunch is one of: the lunch sabzi **carried forward** with a
  fresh base (one batch, two sittings; what real households do), **one fresh quick dish** (≤ 40 min, not
  a second vegetable sabzi: khichdi, bhurji, dosa, curd rice; not a dal after a thali, but dal with roti
  is fine after a roti lunch), or the leftovers night. Only a sabzi carries forward, never a dal or a
  legume curry.
- **Day rules**, enforced by `validateDay()`: no rice at breakfast. This came from the founder (from
  Delhi) and means plain rice as a base, the same origin as the dal-with-roti rule: rice-based
  tiffins are not rice meals (idli, dosa, appam, puttu, and pongal, which is cooked rice and moong but
  a tiffin all the same). Cuisine choice, not this rule, decides who sees pongal. A tiffin never takes
  the day's rice slot, but its rice and dal count in the quantities and the pulse intake. Rice cap by regime:
  unlimited when rice-led, otherwise one rice-consuming meal a day (a thali or plate on rice, or a
  standalone with `counts_as_rice_meal`: biryani, pulao, khichdi, curd rice, lemon rice; not idli/dosa,
  pav bhaji, thukpa). At most one thali and one wet pulse dish (dal or legume curry) a day. No dal at a
  lunch without rice in a Delhi or UP household. Never dal, two sabzis and a separate dinner
  dish. Lunch + dinner cooking within 120 minutes. No dish twice in a day, except the thali sabzi
  carried forward to dinner. No vegetable family leading two dishes in a day (patta gobhi at lunch,
  gobhi paratha at dinner): the lead vegetable is the largest one ≥ 40 g, grouped by `family`.
  **A dry sabzi at a rice thali lunch must carry forward to dinner** (founder rule, Dec 2026): dry
  sabzi is roti food, so at a dal-chawal lunch it is really cooked for the evening rotis. Dinner is
  that sabzi on roti, or the leftovers night (which eats it). Not applied to rice-led households,
  where poriyal or thoran with sambar-rice is the meal itself.
- Lunch and dinner are linked by these rules, so the planner builds whole days, never lone meals.
- **The first look at a week** (`first-week-screen.tsx`, founder-approved mockup, Dec 2026) is what the user sees when setup
  has planned it: "Your week is done", seven plates, always Monday to Sunday, one meal at a time (Breakfast / Lunch / Dinner), one
  button to accept, "Looks good", which opens **home** (founder decision, late Dec 2026: groceries are not a step of setup, home leads
  to them). Every new week opens the same way, one after a break included; otherwise the app opens on home. The user's work is over at that point; anything more on it is a regression. Drag a plate to trade
  days, tap one for its page (change the dish, or eat out).
  Each plate is labelled "Today", then weekday and date ("Fri 25"), Joined part-way,
  the days already gone still show their dishes, faded and locked (`PlanState.gone`, to look at only: never bought, cooked or counted). No Undo, no prices. The evening snack is planned and bought but has no
  tab. The detailed "Your week" is for after setup. **In a household's first plan ever, all of Sunday is eating out**
  (`start-week.ts`); later weeks don't assume it. "Eating out" is offered only on a plate's own page.
- **Home** (founder-approved, late Dec 2026) is a full page: search, the week in a strip, the day's meals as photo cards, what is left to
  buy, other dinners for tonight, cravings and the next few days, with a bar at the bottom (Home, Your week, Groceries, Craving). The
  founder wants plenty on it, on black with lime, green and cream. No prices.
- **The web plan (`/plan`) runs this planner** (Dec 2026, `apps/web/src/plan/planner-source.ts`): the week comes from the onboarding
  answers, swaps are held to `validateDay()` and re-costed as one shopping list, and changed answers plan the week again.
- How often rice appears depends on the household's cereal regime (see Consumption model). It is a
  weighting with a weekly target, never an exclusion.

```
Household   id, wa_number, cook_wa_number?, away_days?: weekday[] (days expected to be eaten out), members: (large|medium|small)[], slots[] (subset of
            breakfast|lunch|dinner|snack, chosen once at setup), budget_per_person_weekly_paise, diet,
            veg_days?, cuisines: (north|south|east|west)[], kitchens?: Kitchen[], food_region?, home_state?,
            themes?: { weekday: theme | null }, leftovers_day?: weekday | null
```

- `snack` is the optional evening slot (chai time). Snacks are cheap but are bought, so they are in
  the grocery list and the budget.
- `themes` overrides the default themed week per weekday (null switches a day off); `planWeek` takes a
  one-week override on top. `leftovers_day` defaults to Sunday; null removes the leftovers night.

- `members`: one entry per person; household size is `members.length`. Onboarding hint: adult man
  large (1.0), adult woman medium (0.85), child small (0.6).
- `cuisines` and `kitchens`: **asked at onboarding again** (founder decision, late Dec 2026, reversing the earlier one
  to drop the question). The choices (`CUISINE_CHOICES`, any number) are North Indian, Punjabi, South Indian,
  Maharashtrian, Gujarati, Bengali, or a bit of everything, which is preselected and stored as an empty list. The
  answer is optional, so households set up before it stay set up. A broad choice (North, South Indian) is just its
  region. A narrow one takes its region's dishes and favours its kitchen through `kitchens` (`cuisineFit`, a
  weighting): one kitchen alone is too few dishes for a week, so a Maharashtrian week is about 70% Maharashtrian,
  a Gujarati or Punjabi one about half. Swaps list chosen cuisines first and still offer everything.
  Punjabi stays `mixed`, not wheat-led: a cuisine choice is not a home state. Empty = no preference = all. Pan-India dishes are always in the pool. East covers
  Bengal, Odisha, Bihar and the North-East.
- `food_region` (rice_led | wheat_led | mixed) is not asked at onboarding, and neither is `home_state`. It is derived from
  `home_state` when known (see Cereal regime), else from the cuisine choice (South or East only → rice_led,
  anything else, North included → mixed), unless overridden. Only `home_state` can make a household
  wheat-led: North covers UP, Delhi, Bihar and MP, which are mixed.
- `home_state` (optional): the state the household's food comes from, not the city it lives in. Sets
  the cereal regime, the non-veg frequency and the Punjab/Rajasthan/Haryana veg default. **Not asked at
  onboarding** (founder decision, Dec 2026: the question and its Punjab/Haryana/Rajasthan follow-up were
  removed). The planner still supports it, but every onboarded household uses the fallback: rice-led for
  South Indian and Bengali choices alone, `mixed` for the rest.
- Onboarding asks six things, in order: goals, members, budget, diet, cuisines, slots (`core/onboarding.ts`), then opens the
  week. There is no summary page (founder decision, Dec 2026); the plan's pencil reopens the questions, filled in.
  Goals (`budget`, `order_less`, `decide`, `cook`, `groceries`; pick at least one: Skip was removed from every question, founder decision, Dec 2026) are stored only: the
  planner does not read them yet.

- `diet`: **veg** = pure-veg in the Indian sense (no meat, fish or egg), with no veg-days option.
  **egg** = veg + egg. **nonveg** = everything.
- `veg_days?: Weekday[]` only for egg/nonveg households. On a veg day both meat **and** egg are
  excluded, because Indian fasting days typically avoid both.
  Asked inside the diet question (Dec 2026): picking egg or nonveg shows the seven days, none
  marked, and the user marks the days they don't eat it (`veg_days`; not all seven, that is veg). `householdFromDraft` turns the answers into a `Household`.
- Budget is entered per person. All maths runs on `per_person × size` (see decision 6).

### Not yet built (sketch only)

```
Plan        id, household_id, week: Week, status, locked_at
CartQuote   id, plan_id, provider_id, total_paise, line_items, fetched_at
SpendEntry  id, household_id, source (delivery|grocery), paise, occurred_at, raw_ref
Household   later, undecided: protein_target_g, cuisine_prefs[], allergies[]
```

Seed with 40-60 Indian dishes across regions, with honest ingredient quantities. The dataset quality
is most of the product quality — a plan that suggests implausible meals or wrong quantities kills
trust immediately.

**Dataset status:** the current per-serving quantities predate the consumption research and run
high (dal 30–50 g, paneer 60 g, chicken 150 g, 2–3 eggs). They must be re-based to the portions
below before any cart is generated from them.

---

## Consumption model (research-backed)

Sources: ICMR-NIN, NNMB, MoSPI HCES 2023-24, Pew, NFHS.

**Implemented in v1** (`packages/core/src/quantities.ts`, `planner.ts`, `themes.ts`, `season.ts`): pool
filter by diet, veg days and cuisine; day-at-a-time building under the meal-shape rules; thali lunch
and light dinner; regional rice cap and weekly rice target; no vegetable sabzi within 3 days; the
portion table with large/medium/small multipliers; re-basing recipes to measured portions with edible
yields; linear staple and sub-linear oil/spice scaling; 90 g / 250 g batch floors; one main cooking
session a day with a 120-minute cap; themed days; regional-kitchen rotation; heavy/light balance;
weekend specials and the leftovers night; seasonal weighting; day-before soak notes; lunch
accompaniments and papad; the evening snack slot; budget as a ceiling with honest reporting; non-veg
frequency by state; paneer exactly once a week for veg and egg households (a floor and a cap);
parathas kept off most breakfasts; aspirational caps (dal makhani, chole, biryani, pav
bhaji once a week; dal makhani on special days only); standalone portion checks; aggregated grocery
list (perishables in whole packs, staples amortised). Assumptions shown to users live in `assumptions.ts`.

**Deferred** (specified below, not built): day-before prep beyond soaking (batter, setting curd,
marinating), the essentials list, leftovers from batch floors
planned into the next day.

### Order to measured consumption, never to guidelines

ICMR guidelines overstate pulses and vegetables by ~2× and milk by ~2.3× against what households
actually eat. An app ordering to official figures over-orders badly. Every quantity comes from
measured intake. **Never derive a quantity from a recipe's serving count**: two mainstream Indian
recipe sites differ 4× on dal per person.

### Portions per adult, per sitting unless stated

| Item | Portion |
|---|---|
| Roti | 30 g atta each. Man 3, woman 2–3, child 1.5–2. Not a flat 3. |
| Rice | 80 g raw when rice-led; 40 g alongside roti (see conflicts) |
| Dal | 22 g raw (from the higher of two datasets; see assumptions) |
| Primary vegetable | 110–120 g raw, by density: leafy 150 g, gourd 200 g, dense root 100 g |
| Paneer / egg / chicken / fish / mutton | 40 g / 55 g (one egg) / 100 g / 100 g / 80 g |
| Oil | 30 g/day urban, 18 g/day rural |
| Milk | 200 ml/day (not 300) |

Adult women: ×0.85 on every category (measured intake runs 13–15% below men).

### Cook once, eat twice (the biggest correctness issue) — implemented

It means **one main cooking session a day plus at most something short**. The household cooks dal
and sabzi together in the morning and both go to lunch as a thali. Dinner is either the same sabzi
carried forward (one batch ordered for two sittings, never a second batch) or one quick dish of its
own (khichdi, bhurji, dosa, curd rice). Rotis and rice are made fresh for each sitting. Never dal,
two sabzis and a separate dinner dish: that breaks the cook-time cap. Only the sabzi carries forward,
never the dal (`validateDay` rejects any other repeat).

User-facing copy never says "same batch". A carried-forward dinner reads as leftovers from lunch with
fresh rotis, or says nothing.

### Scaling a batch to the household

- Staples: × n, linear.
- Oil: × n^0.8.
- Whole-spice tadka: × 1.3 per doubling.
- Ground masala and salt: × 1.5 per doubling.
- **Hard batch floors, whatever the household size: 90 g dal, 250 g vegetable**, applied per dish.
  A pulse under 5 g a serving is tempering, not a dal (it once made beans poriyal order 4 kg of beans).
  A one-person household still cooks dal for about four and eats it over two days. Never order 22 g
  of dal. Leftovers from a floor are not yet planned into the next day.

### Cereal regime (household region setting)

| Regime | States | Rice at dinner |
|---|---|---|
| rice-only | Odisha, Chhattisgarh, Telangana, Andhra Pradesh, Tamil Nadu, Kerala, Assam, West Bengal | Normal, no penalty |
| wheat-only | Rajasthan, Punjab, Haryana | Weighted down heavily |
| mixed | UP, Delhi, Bihar, MP, Maharashtra, Gujarat, Jharkhand, Karnataka, every unlisted state | Rice most days |

The rice/wheat binary was wrong: Bihar runs 5.5 kg rice and 5 kg wheat per person per month. And
"North" is not wheat-only (HCES 2023-24): Punjab is 0.70 kg rice vs 6.78 kg wheat, but UP is 3.41 vs
5.61. The North-East is rice-led along with Assam. Implemented in `household.ts`.

### Rotation rules for the planner

- **Dal** appears at the thali most days, which now means at a rice lunch (or dal with roti at dinner).
  Measured by **pulse grams per adult per day** (`PlanResult.intake`), not dal sittings, against the
  measured 25 g (HCES) to 45 g (NNMB); below 25 warns `pulse_below_measured` when lunch and dinner are
  both planned. Above that range, pulses outside the thali (pairings included: idli's sambar, chutney)
  are steered down once the week is at 42 g a day (3 g under the ceiling, so weeks don't pile up on it), at breakfast, dinner and chai time; never the
  thali's dal or a meal carrying the day's theme (a special at breakfast excepted). The planner's
  running tally counts pairings as the reported intake does. Wheat-only weeks used to be pulled toward
  pulses while behind 25 g; with dal on roti at lunch they no longer need it. It is a constant: rotate the variety (toor, moong, masoor,
  chana with lauki, sambar, kootu, Gujarati dal, amti), not its presence. A dish is cooked on at most
  2 days a week, and the same dal never within two days of itself (dal tadka Monday, Thursday at the
  earliest); both relax together only when nothing else fits, and only for the meal that needs it. Dal makhani is an occasion dish, outside the rotation (special days only).
- **Toor/arhar is the everyday dal** and is weighted highest at the thali; moong, masoor, chana,
  kadhi and urad rotate underneath it. Kadhi (besan and curd) is a dal for every rule, the Monday
  dal-chawal included. It goes only on rice, so in a wheat-led week, where toor rides on roti, a dal
  that only goes on rice is weighted up at a rice thali: otherwise Punjab weeks never had kadhi-chawal. A dal not yet cooked this week gets a rotation bonus (toor only
  until its two sittings), so the week rotates dals rather than settling on the two that score best.
- **Variety cap across all slots**: a pulse family (toor, moong, masoor, chana, urad, rajma, besan…) or
  a non-staple grain (poha, rava, vermicelli, sattu…) is in at most 2 sittings a week, breakfast and
  snacks included. Moong dal at lunch, moong khichdi and a moong chilla are three moong; kanda poha and
  two poha chivdas are three poha. Rava and vermicelli are one `sooji` family, so rava upma and
  vermicelli upma are two upmas. A pulse or grain counts when ≥ 15 g of the dish. Atta, rice, makki
  atta and idli batter are everyday staples and exempt. **Rice-led households are exempt on toor**:
  sambar and rasam are eaten most days in the South, and capping them left four dal-less days a week.
  Relaxed only when nothing else fits, with a `variety_cap_relaxed` warning. Relaxation goes one meal
  at a time (breakfast, the snack, the light meal, the main meal) before the whole day, so a thin
  breakfast pool never loosens the dal rotation at lunch; warnings name the relaxed slots.
- **Sabzi**: never repeat a vegetable sabzi within 3 days; a 4-day cycle is the professional norm.
- **Rice** is a weighting, never an exclusion, and its weekly target comes from the cereal regime,
  never from dal mechanics (Dec 2026): wheat-only 2–3 (rajma-chawal, dal-chawal, a pulao), mixed 3–5;
  rice-led has no target (below). The one exception is Delhi and UP, the strict dal rule, raised to
  5–6 so rice lunches carry the dal: a workaround for the rule, not cereal data (see open question 11); rice-led has no target and weights roti down
  instead. In mixed households rice at dinner is weighted down (unless it carries the theme) and a dal
  or legume at lunch up, so the day's one rice meal goes where the dal needs it.
  Dal-chawal, the single most common Indian lunch, is guaranteed by the dal theme (below). In 2–3 rice-meal
  weeks (wheat-led) rice meals are spread: rice the day after a rice day is weighted
  down, a dal lunch is pulled toward roti rather than rice, and once the week reaches its
  minimum, further rice that isn't the day's theme is weighted down too, which keeps the last rice
  meal for rajma-chawal at the weekend. Reasoned from real household plans, not measured.
- **Heavy and light**: every dish has a `weight`. Heavy (rajma, chole, paneer gravies, soya, dal
  makhani, biryani, pav bhaji): at most 3 a week at lunch and dinner, at most one a day, steered away
  from consecutive days, with one kept in reserve for each weekend-special day still to come.
  Light dinners (lauki, simple aloo, khichdi, dal-chawal) are preferred.
- **Seasonality**: vegetables carry seasons (winter Nov–Feb: methi, palak, sarson, gajar, gobhi, patta
  gobhi; summer and monsoon: tinda, lauki, bhindi). Vegetable-led dishes in season are weighted up,
  out of season down, never excluded, with one exception: produce marked `season_only` is not sold out
  of season at all, so a dish led by it is a hard out-of-season violation (`validateDay`). Sarson and
  fresh peas (koraishutir kochuri; frozen peas are a separate, all-year item) are marked: sarson ka saag was landing on June weekends as the one non-heavy North special. Methi, gajar,
  gobhi and lauki are in city shops all year and stay a weighting. A dal is never seasonal (lauki in
  chana dal doesn't count).
- **Regional kitchens rotate by day**: each day features a different kitchen from those the pool
  offers, and a kitchen served yesterday is weighted down. This applies within a single cuisine
  (Punjabi vs UP within North; Tamil, Kerala and Udupi within South).
- **Non-veg** defaults to 1 sitting a week, set by state. Kerala, Goa, Assam, Bengal and the
  North-East get 2–3×. Punjab, Rajasthan and Haryana default the household to vegetarian outright
  (a pre-selection; the user's choice wins). Implemented, but it needs `home_state`, which onboarding no
  longer asks (a Bengali-only cuisine choice does give 2–3×). The pull toward it counts only the days that can take it, and on the last
  such day (Sunday without veg days) it beats the theme, so a household that eats meat only on Saturday gets it. Without `home_state`, an
  East-only cuisine choice reads as 2–3×; Kerala and Goa need `home_state`.
- **Diet defaults**: North and Central households default to vegetarian; surface non-veg prominently
  in the South, East and North-East (Hindu vegetarianism is 71% in the North, 18% in the East).
  These are defaults the user can change, never restrictions.

### Themed days (the planning backbone) — implemented

How real Indian planners narrow choices. Default week (configurable per household, overridable per plan):

| Day | Theme | Lands on | Matches |
|---|---|---|---|
| Mon | dal | main meal | thali on rice with an everyday (non-heavy) dal: dal-chawal |
| Tue | protein | either | paneer, egg, soya, chicken or fish, inside the thali or at dinner |
| Wed | one_pot | light meal | khichdi, tehri, pulao, curd rice, lemon rice, bisi bele bath (never dalia: a breakfast) |
| Thu | stuffed_paratha | light meal (else breakfast) | aloo, gobhi, sattu paratha |
| Fri | fun | light meal | noodles, dosa, fried rice, pav bhaji, misal |
| Sat, Sun | special | main meal, replacing the thali (or breakfast) | rajma-chawal, chole-puri, saag with makki roti, biryani, pav bhaji, alur dom-puri, dal makhani; chole bhature or luchi-alur dom in the morning |

- One-pot night is Wednesday, not Tuesday: dal-chawal and the one-pots are both rice, and Monday +
  Tuesday rice followed by five roti days was the wrong shape for the week.
- A special at breakfast (chole bhature, luchi-alur dom) meets the day's theme, as a real weekend
  morning does, but earns no pull toward breakfast: the main meal is where the special is steered.
- One weekend special is preferred to be a home pulse special (rajma-chawal or chole), until one is
  planned. Occasion dishes (dal makhani) don't count toward it.
- **Signature special**: one special day a week gets the cuisine's `signature` dish when the pool has
  one. Rajma-chawal is the North's (and the only one tagged so far). Because rajma only goes on rice,
  weekdays keep one rice meal back for it until it is planned.
- Themes are a strong weighting, not a hard rule: caps, diet and day rules still win. A theme the
  pool can never serve (stuffed paratha in a South Indian kitchen) drops out silently; one that is
  servable but blocked that day raises `theme_unmet`.
- Dal and protein days work inside the thali; only the special (and light themes for households
  that plan just one main meal) replace it.
- The weekday defaults come from published home meal plans, not surveys.

### Weekend and the leftovers night — implemented

Saturday and Sunday lunch are the weekend specials. Sunday dinner (`leftovers_day`) is the weekly
no-plan sitting: nothing cooked, nothing ordered, no base. The app suggests light standalones whose
ingredients the week already buys (khichdi, chilla from staples), and the leftovers from the
week's batch floors are what it eats.

### Fasting days

A user setting, pre-populated by prevalence, **never hard-coded to weekdays**. Surveys show how many
fast (79% of Hindus, 87% of Hindu women) but not on which days; the Tuesday/Saturday pattern has no
survey backing. The existing `veg_days` shape is right for this (implemented).

### Aspirational dishes

If a dish's main ingredient exceeds the measured daily intake of its whole food group, it cannot be
an everyday dish. Paneer butter masala needs ~100 g paneer against 126–225 g of total daily milk
products, so it fails. Cap paneer dishes, chole bhature, dal makhani and biryani at 1× a week each.
Implemented: paneer at 1 sitting a week across all paneer dishes (also the minimum for veg and egg households, where paneer is the primary protein); chole, both biryanis, dal makhani,
pav bhaji and misal pav at 1 day a week each (`weekly_cap`). Chole bhature shares chole's cap.

**Standalone portions** are recipe quantities, but recipes are never trusted unchecked (two mainstream
recipe sites differ 4× on dal per person). Each standalone is checked against the portion table: up
to 2.5× the table figure for its main ingredient (khichdi at 50 g dal against 22 g is fine, because
it is the whole meal), 1.25× for rice and atta. Anything beyond is a restaurant portion and is cut.
Enforced by test.

### Day-before prep — soaking implemented

Surface overnight-prep dishes the day before: rajma, chole, soaked legumes, idli/dosa batter, set
curd, marinated paneer. In households with a cook, this is literally how instruction is given. It is
the highest-value scheduling feature in the research. `planWeek` returns `prep` notes for every
`soak_overnight` dish on the evening before; Monday's falls on the Sunday before the week. Batter,
curd and marinade notes are not built.

### Daily cook time — implemented

Cap at 120 minutes for lunch + dinner (research: 75–120). One dal (~35 min) + one sabzi (~20 min) +
rotis (~20 min) fills most of it, which independently confirms one sabzi per sitting. Counted as
each distinct dish's `prep_mins` plus a fresh base per sitting; breakfast and snack are separate
short jobs and not counted. `prep_mins` includes passive pressure-cooker time, so the cap is
conservative: rajma (60) leaves room only for a quick sabzi and a carried-forward dinner.

### Accompaniments and breakfast pairings — implemented

Lunch comes with dahi or raita (skipped when a dish already carries curd: kadhi, curd rice, paratha
with dahi) and a kachumber salad. Khichdi and pulao come with papad. All are bought and costed.
Quantities (50 g curd, ~75 g salad, 1 papad per person) are estimates.

Every breakfast dish carries `breakfast: { is_sweet, standalone }`. Poha, upma, parathas, thepla and
omelette are standalone. Idli, dosa and chilla are not: they list `pairs_with` (idli and dosa →
sambar and coconut chutney; chilla → hari chutney), and the pairing is bought and served at whatever
sitting the dish lands in. A sweet dish never gets dahi or chutney (no pickle is seeded yet). Dalia
was removed: at home it is the sweet milk-and-jaggery version, not a meal on its own.

**Weekend breakfasts are the effortful ones**: a breakfast taking ≥ 35 minutes with its base (stuffed
paratha, puri-aloo, masala dosa, thepla) is weighted up on Saturday and Sunday and down on weekdays;
quick ones (poha, upma, chilla, omelette) the reverse. A gravy at breakfast goes on puri only
(puri-aloo is aloo tamatar on puri; luchi-alur dom is alur dom on puri) or bhatura (chole bhature).

Breakfast pools are wide enough that the variety caps don't bind: North adds palak besan chilla and
bread upma; South pongal, uttapam, set dosa (chutney only: sagu is not seeded), rava kichadi (shares the
sooji cap with both upmas), appam with veg stew, puttu with kadala; East chire bhaja, doi-chira, jolpan
(sweet curd dishes, where the curd is the dish), ghugni with muri, luchi-alur dom, radhaballavi and
koraishutir kochuri (fresh peas, `season_only`: winter).

### Evening snack — implemented

An optional fourth eating occasion. Eighteen seeded snacks (chaas, roasted chana, chai with makhana, cut
fruit, sundal, dhokla, poha chivda, sprouts chaat, peanut chaat, bhel, jhal muri, masala corn, banana shake,
lassi, aloo chaat, roasted shakarkandi, khakhra with chai, kothimbir vadi), each at most twice a
week and never two days running. Each has a `snack_form`, and forms rotate the same way (at most twice
a week, never two days running), so a week is not four chaats. Kanda poha stays a breakfast; chivda is
poha's chai-time form. Quantities are estimates.

### Dish selection

Added: North Indian veg breakfasts; dal varieties (moong, masoor, lauki chana, kootu, Gujarati dal,
amti, plain kadhi: medium, while kadhi pakora stays heavy and competes for the heavy slots); kanda poha
also serves South (avalakki, aval upma); light everyday sabzis (jeera aloo, aloo methi, gajar matar, lauki, patta gobhi, aloo tamatar,
tinda, mixed veg); gravy sabzis that go on rice, for rice lunches whose dinner is themed (aloo matar,
aloo baingan, dum aloo, mixed veg curry, turai; lauki ki sabzi made loose; aloo tamatar on rice); winter dishes (sarson ka saag, gajar matar, methi aloo); baingan bharta; paneer
bhurji; regional sabzis so every cuisine fills a thali (beans poriyal, cabbage thoran, avial, urulai
roast, begun bhaja, labra, sev tameta, batata bhaji); one-pots (moong dal khichdi, veg pulao, bisi
bele bath, tehri); specials (veg biryani, misal pav, alur dom; rajma is also a special); plain dosa;
eleven snacks; puri and makki di roti as bases.
Late Dec 2026, 35 more (145 in all; quantities are estimates that someone who cooks should check): non-veg
(kadai chicken, keema matar, mutton curry, chicken pulao, Kolhapuri chicken, prawn masala, Goan fish curry, fish
fry, shorshe maach), egg (anda curry, Kerala egg roast, anda paratha, boiled eggs and toast), Maharashtrian (varan,
pithla, matki usal, a `legume`; bharli vangi, bhendi bhaji, thalipeeth, masale bhat), Gujarati (kadhi, bateta nu
shaak, undhiyu, winter only), Bengali (bhaja moong dal, aloo posto, shukto, chhanar dalna, bhuni khichuri) and
seven snacks. Meat and fish have their own places in the planner's shortlists, and a day that nothing on the
shortlists fits is retried with longer ones: with more dishes, some weeks otherwise had no valid day and threw.
Not yet added: aloo shimla mirch, aloo beans, kaddu, lauki kofta (with a dal it breaks the 120-minute cap).

### Weekly essentials (counts against the budget) — partly built

Milk 200 ml/person/day, curd, fruit, eggs, bread, tea or coffee, sugar. Lunch curd and the evening
snack (tea, milk, fruit chaat) are now in the plan; daily milk, morning tea, fruit, eggs and bread
are not.

### Budget is a ceiling, not a target — implemented

There is no spend band. The planner never selects dishes to consume budget, and never inflates
portions to close a gap: the portions come from national consumption surveys and are the most
reliable figures in the system. It reports the week's actual cost and the amount under budget as a
**positive result**. Only if the natural week exceeds the ceiling does it lean cheaper; if no valid
week fits, it says so ("couldn't fit under ₹X"), never quietly breaking the limit.

TODOs, the likely reasons weeks come in far under budget, in this order:
1. **Seed prices** have not been checked against real Instamart prices.
2. **The essentials list** (daily milk, fruit, eggs, morning tea) is real weekly spend and is not in
   the plan yet.

### Assumptions to surface in the app (TODO)

1. **Pulse intake differs 1.8× between datasets**: NNMB 45 g/day, HCES 25 g/day. The 22 g/sitting
   figure comes from the higher one. Show this in the app's assumptions.
2. **Cooking frequency is reasoned, not measured.** No Indian dataset gives dish-level frequency.
   Every frequency figure above, and the dry-vs-gravy vegetable split, is an estimate.

### Conflicts: settled and open

Settled:
- **Thali lunch, one base** (reversed in Dec 2026 after comparison with six real weekly home plans).
  Lunch = dal + sabzi on roti OR rice; dinner is the sabzi carried forward, one quick dish, or
  leftovers. This replaced "never two dishes in a sitting". Rice and roti still never share a meal.
  It also settles the old thali-portion conflict: the 22 g dal figure was measured at thali sittings,
  and lunch is now a thali.
- **Founder rules (Dec 2026)**: dal at lunch only with rice in Delhi and UP (a roti lunch is sabzi +
  phulka there); a dry
  sabzi at a rice lunch carries forward to the dinner rotis. Rajma and chole became `legume`, not `dal`,
  so the weekend specials needed no exemption. Mixed households moved to 5–6 rice meals to keep dal
  near-daily; wheat-only stayed at 2–3. Later the same month the rule came to need a stated Delhi or UP home
  state (stateless North is relaxed), and every relaxed household's rice target went back to its
  regime: mixed 3–5, wheat-only 2–3. Only Delhi and UP keep 5–6.
- **Budget** is a ceiling; the spend band is removed.
- **Rice cap** is regional: unlimited when rice-led, one a day otherwise.
- **Household composition** uses large/medium/small portions per member.
- **Region** comes from `home_state` when known, else from `cuisines` (asked; `home_state` is not), overridable via
  `food_region`. Not asked separately.

Open:
1. **The 90 g dal floor** binds for any household under ~4 eater units, so a family of three is
   ordered 90 g per dal day (≈37 g/person against 22 g measured). The surplus is what the leftovers
   night is meant to eat; whether it is over-ordering is unmeasured.
2. **"40 g rice alongside roti"** is moot while rice and roti never share a meal.
3. **Portion basis.** v1 treats research portions as edible raw weight and converts to as-bought
   with estimated yields (chicken curry cut 0.75, cauliflower 0.65…). 55 g egg = one egg per sitting.
4. **Essentials quantities.** Only milk is measured. Curd, fruit, eggs, bread and tea/coffee need
   figures, and eggs can't go to veg households.
5. **`home_state` is not asked, and "a bit of everything" is the default cuisine**: a household that
   keeps it gets dishes from all regions in one week, a mixed regime (3–5 rice meals) and 1×/week non-veg,
   wherever it is from. In particular, Kerala and Goa get the
   1×/week non-veg default; Punjab, Haryana and Rajasthan are read as mixed (3–5 rice meals a week, not
   2–3) and get no veg pre-selection; Delhi and UP can get dal with roti at lunch. Watch for this in user
   feedback.
9. ~~Dal in wheat-only households~~ **Settled (Dec 2026).** No dal with roti at lunch comes from the
   founder's own Delhi household. It was first applied nationally, then narrowed to the mixed belt, and
   is now an explicit list of Delhi and UP: twice narrower than first assumed, so treat other
   founder-household rules (no rice at breakfast) as regional until shown otherwise. A Punjab week went
   from ~2 dal lunches to 6–7 with rice unchanged at 3, removing the contradiction with HCES (dal
   near-daily without raising the rice target); Gujarat now gets dal with rotli at lunch about once a
   week. Stateless North households now get dal at ~6 lunches with ~4.7 rice meals (was 4.9 and 6), and
   kadhi-chawal in about 4 weeks in 10 (Punjab 7, from 0).
10. **South veg and East veg pulses run just over 45 g** (South veg ~45–46, East veg ~47–50). The
   breakfast pools no longer force it; what remains is themed days, which the steer leaves alone:
   soya on protein day (lunch and its carried-forward dinner), bisi bele bath, and in East veg litti
   chokha as one of only two veg specials (with alur dom), plus khichdi on one-pot night. East veg also
   misses the paratha night in about half its weeks (sattu paratha is its only stuffed paratha). The fix
   is more East veg specials and one-pots, not a weaker theme. North veg with no home state (relaxed dal rule,
   dal at ~6 lunches) averaged 45.2 g in summer weeks with snacks while the steer acted at 45 g; it now
   acts at 42 g, and the test holds every case to 45.
11. **Delhi and UP eat rice 6 times a week**, high for the region's measured cereal mix. The strict
   dal rule buys dal frequency with rice: dal at lunch must be on rice, so the 5–6 target carries it.
   Logged, not fixed. A better fix may be letting a Delhi household's dal come at dinner with roti
   (allowed there) rather than raising rice. Delhi weeks also raise `theme_unmet` about 4 times in 10.
12. **West households run low on pulses** (~24 g/day against the measured 25–45 g, `pulse_below_measured`
   and `repeat_cap_relaxed` every week, dal at ~3 lunches). Predates the regime-based rice target;
   the West dal pool is likely too thin. Not yet investigated.
6. **Theme weekdays, the 2–3 rice meals target, the heavy cap of 3 and the leftovers night** come
   from published home meal plans, not surveys. Treat them as defaults to test with users.
7. **Cook time counts passive minutes.** `prep_mins` includes pressure-cooking and simmering, so the
   120-minute cap overstates hands-on time and may be too strict on rajma and chole days.
8. **Seasons are a North Indian calendar.** South and East produce calendars differ (and Kerala barely
   has a winter); seasonal weighting there is approximate.

---

## Conventions

- **All money in paise, as integers.** Never floats. Format at the edge only.
- **All seed prices labelled as estimates in the UI.** They are not live until a provider quote
  returns. Never show an estimated price as if it were real.
- Dates and weeks in IST. **Weeks run Monday to Sunday** (founder decision, Dec 2026, after trying weeks that started on
  sign-up day: a Thursday-first order read as jumbled). Join on Thursday and the first plan is Thursday to Sunday; the next
  starts on Monday. With only the weekend left (from Friday 21:30), the coming week is planned instead, and home says when it
  starts. Days already gone count as away, so paneer or meat falls on a day still to come (`plan/week.ts`, `plan/start-week.ts`).
- User-facing strings go through an i18n layer from day one. The app is shown in the language picked in
  the intro: English, Hindi, Tamil, Telugu, Bengali, Marathi, Kannada or Gujarati. A new string needs all
  eight (typecheck enforces it for `apps/web/src/i18n/*.ts`; the intro's `first-run/` files fall back to
  English). Translations are machine-written and need a native speaker's review before launch.
- TypeScript strict. No `any` in `core`.
- Tests on the budget solver and quantity scaling. Those are where silent wrongness hides.
- Quantities come from measured consumption (see Consumption model), never from ICMR guidelines
  and never from a recipe's serving count.

---

## The spinner

Treat this as a first-class feature, not a UI flourish.

The reference product's two best-performing pieces of content are screen recordings of exactly this
interaction (2.41M and 693K views). It is the acquisition engine.

Requirements:
- Genuinely satisfying motion. Real easing, a settle, a reveal.
- Looks good filmed vertically at 9:16, with nothing important near the edges.
- Fast on a mid-range Android. No jank.
- Re-spin individual days without re-rolling the week.
- Running budget visible during the spin, so the reveal shows both the meal *and* the remaining budget.

Honour `prefers-reduced-motion`.

---

## Open questions — flag, don't guess

1. **Does Swiggy pay commission?** Unknown and unpublished. Blocks the business model, not the build.
2. **Do these users actually want to cook?** No published data. Being resolved by user interviews.
3. **WhatsApp Business API costs.** Proactive messages need pre-approved templates, there is a
   24-hour service window, and billing is per conversation. Price this before designing flows
   around proactive nudges.
4. **Cross-platform catalogue matching.** Matching "1kg toor dal" to the right SKU on three
   platforms is the hardest technical problem in the product. Prototype it early on ~20 staples
   before committing to the cheapest-cart feature.
5. **DPDP Act.** Dietary data can imply religion and health. Substantive obligations land
   May 2027. Build consent and retention properly now rather than retrofitting.

---

## Working style

- Prototype quality, not production. Ship the flow end to end before polishing any part of it.
- When a decision in this file conflicts with what seems locally sensible, raise it rather than
  quietly doing the sensible thing. These decisions have research behind them that is not in the repo.
- Ask before adding a dependency heavier than ~50KB to the web bundle. Low-end Android is the target.
