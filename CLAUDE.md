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

### 2. Multi-platform from day one. Not Instamart-only.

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
is a headline feature, not a detail — it is the thing nobody else does.

### Swiggy MCP integration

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
              allergens[], protein_g_per_100 (per piece for 'piece'), volatile
PriceSeed     ingredient_id, provider_id ('estimate'), pack_size, pack_price_paise, as_of, source
Base          id, name, name_hi, kind (rice|roti), prep_mins, ingredients[]
Dish          id, name, name_hi, type (veg|egg|nonveg), regions[] (origin first), texture (dry|gravy|standalone),
              meal_slots[], bases[] (rice|roti), counts_as_rice_meal, prep_mins, difficulty,
              soak_overnight, no_onion_garlic, image_ref, ingredients[]
DishIngredient  ingredient_id, qty_per_serving   (one adult, as purchased: dry dal, raw meat with bone)
```

- Prices are per **pack**, not per gram, so money stays integer. Per-unit cost is derived in core.
- `volatile` marks produce whose price swings seasonally (onion, tomato, greens). The UI must caveat
  those estimates rather than state them flatly.
- Dish protein and allergens are **derived** from ingredients, never typed in.
- `regions[]` lets one dish serve several cuisine choices without duplicating it (poha is West and
  North; upma South and North). `pan_indian` stands alone and is in every pool.

### Meals and planning (`packages/core`, implemented)

A meal is **exactly one dish plus at most one base**, for every person in the household:

```
Meal      { shape: 'roti',       slot, base_id, dish_id }   3 rotis/person + one dry OR gravy dish
          { shape: 'rice',       slot: lunch|dinner, base_id, dish_id }   rice + one gravy dish only
          { shape: 'standalone', slot, dish_id }             biryani, poha, dosa, pav bhaji…
Day       date (IST YYYY-MM-DD), meals: { breakfast?, lunch?, dinner? }   exactly the household's slots
Week      week_of (Monday, IST), days: Day[7]
```

- Texture decides bases: dry → roti only; gravy → rice and/or roti (narrowed where a pairing looks
  wrong: sambar, rasam, macher jhol are rice-only); standalone → no base.
- Rice and roti never appear in the same meal. Never two dishes in one sitting. Reaffirmed for v1;
  cook-once-eat-twice is applied per dish (see "Unresolved conflicts" below).
- **Day rules**, enforced by `validateDay()`: no rice at breakfast, ever. At most one rice-consuming
  meal per day: a rice meal, or a standalone with `counts_as_rice_meal` (biryani, pulao, khichdi,
  curd rice, lemon rice; not idli/dosa, pav bhaji, thukpa). The rule is about not eating rice twice,
  not about forcing roti: pav bhaji after a rice lunch is fine. **Under review:** in rice-only
  regions, rice at lunch and dinner is the norm, so the cap is regional: unlimited when rice-led,
  one a day otherwise (implemented).
- Lunch and dinner are linked by the rice rule, so the planner builds whole days, never lone meals.
- Rice at dinner depends on the household's cereal regime (see Consumption model). It is not a
  universal weighting.

```
Household   id, wa_number, cook_wa_number?, members: (large|medium|small)[], slots[] (subset of
            breakfast|lunch|dinner, chosen once at setup), budget_per_person_weekly_paise, diet,
            veg_days?, cuisines: (north|south|east|west)[], food_region?, home_state?
```

- `members`: one entry per person; household size is `members.length`. Onboarding hint: adult man
  large (1.0), adult woman medium (0.85), child small (0.6).
- `cuisines`: empty = no preference = all. Pan-India dishes are always in the pool. East covers
  Bengal, Odisha, Bihar and the North-East.
- `food_region` (rice_led | wheat_led | mixed) is not asked at onboarding. It is derived from
  cuisines (South or East only → rice_led, North only → wheat_led, else mixed) unless overridden.
- `home_state` (optional, not yet asked at onboarding): the state the household's food comes from,
  not the city it lives in. Sets the non-veg frequency and the Punjab/Rajasthan/Haryana veg default.

- `diet`: **veg** = pure-veg in the Indian sense (no meat, fish or egg), with no veg-days option.
  **egg** = veg + egg. **nonveg** = everything.
- `veg_days?: Weekday[]` only for egg/nonveg households. On a veg day both meat **and** egg are
  excluded, because Indian fasting days typically avoid both.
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

**Implemented in v1** (`packages/core/src/quantities.ts`, `planner.ts`): pool filter by diet, veg days
and cuisine; day-at-a-time building under the meal-shape rules; regional rice cap and weighting;
no sabzi within 3 days; the portion table with large/medium/small multipliers; re-basing recipes to
measured portions with edible yields; linear staple and sub-linear oil/spice scaling; 90 g / 250 g
batch floors; one cooking session a day; budget as a ceiling with honest reporting; non-veg
frequency by state; paneer at most once a week; standalone portion checks; aggregated grocery list
(perishables in whole packs, staples amortised). Assumptions shown to users live in `assumptions.ts`.

**Deferred** (specified below, not built): seasonal rotation, day-before prep, cook-time cap, the
weekly no-plan slot, the rest of the aspirational-dish filter (dal makhani, chole bhature, biryani
caps), the essentials list, dal-variety rotation, the dish additions listed below.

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

It means **one cooking session per day**, not one dish served at two sittings. A household cooks dal
and sabzi together in the morning; the dal goes to lunch with rice, the sabzi to dinner with roti.
Two different dishes, one session, one batch of each ordered. Rotis and rice are made fresh for each
sitting. The same dish never appears twice in a day (`validateDay` rejects it). The thali model
(dal + sabzi at one sitting) stays rejected.

### Scaling a batch to the household

- Staples: × n, linear.
- Oil: × n^0.8.
- Whole-spice tadka: × 1.3 per doubling.
- Ground masala and salt: × 1.5 per doubling.
- **Hard batch floors, whatever the household size: 90 g dal, 250 g vegetable**, applied per dish.
  A one-person household still cooks dal for about four and eats it over two days. Never order 22 g
  of dal. Leftovers from a floor are not yet planned into the next day.

### Cereal regime (household region setting)

| Regime | States | Rice at dinner |
|---|---|---|
| rice-only | Odisha, Chhattisgarh, Telangana, Andhra Pradesh, Tamil Nadu, Kerala, Assam, West Bengal | Normal, no penalty |
| wheat-only | Rajasthan, Punjab, Haryana | Weighted down heavily |
| mixed | Bihar, UP, Maharashtra, MP, Gujarat, Jharkhand, Karnataka | Both appear in the same week |

The rice/wheat binary was wrong: Bihar runs 5.5 kg rice and 5 kg wheat per person per month.

### Rotation rules for the planner

- **Dal** appears at 6–7 sittings a week. It is a constant: rotate the variety (toor, moong, masoor,
  chana with lauki, urad), not its presence. Dal makhani is an occasion dish, outside the rotation.
- **Sabzi**: never repeat within 3 days; a 4-day cycle is the professional norm. Rotate seasonally:
  summer bhindi, tinda, lauki; winter gajar matar, methi aloo, sarson ka saag.
- **Non-veg** defaults to 1 sitting a week, set by state. Kerala, Goa, Assam, Bengal and the
  North-East get 2–3×. Punjab, Rajasthan and Haryana default the household to vegetarian outright
  (an onboarding pre-selection; the user's choice wins). Implemented. Without `home_state`, an
  East-only cuisine choice reads as 2–3×; Kerala and Goa need `home_state`.
- **Diet defaults**: North and Central households default to vegetarian; surface non-veg prominently
  in the South, East and North-East (Hindu vegetarianism is 71% in the North, 18% in the East).
  These are defaults the user can change, never restrictions.

### Fasting days

A user setting, pre-populated by prevalence, **never hard-coded to weekdays**. Surveys show how many
fast (79% of Hindus, 87% of Hindu women) but not on which days; the Tuesday/Saturday pattern has no
survey backing. The existing `veg_days` shape is right for this (implemented).

### Aspirational dishes

If a dish's main ingredient exceeds the measured daily intake of its whole food group, it cannot be
an everyday dish. Paneer butter masala needs ~100 g paneer against 126–225 g of total daily milk
products, so it fails. Cap paneer dishes, chole bhature, dal makhani and biryani at 1× a week each.
The paneer cap (1 sitting a week across all paneer dishes) is implemented; the others are deferred.

**Standalone portions** are recipe quantities, but recipes are never trusted unchecked (two mainstream
recipe sites differ 4× on dal per person). Each standalone is checked against the portion table: up
to 2.5× the table figure for its main ingredient (khichdi at 50 g dal against 22 g is fine, because
it is the whole meal), 1.25× for rice and atta. Anything beyond is a restaurant portion and is cut.
Enforced by test.

### Day-before prep

Surface overnight-prep dishes the day before: rajma, chole, soaked legumes, idli/dosa batter, set
curd, marinated paneer. In households with a cook, this is literally how instruction is given. It is
the highest-value scheduling feature in the research.

### Daily cook time

Cap at 75–120 minutes a day. One dal (~35 min) + one sabzi (~20 min) + rotis (~20 min) fills it,
which independently confirms one sabzi per sitting.

### Weekly no-plan slot

Reserve one slot a week, fillable only from staples already ordered: khichdi, curd rice, dal chawal,
eggs. Order nothing extra for it.

### Dish selection

Added: North Indian veg breakfasts (besan chilla, moong dal chilla, veg dalia, vermicelli upma,
plain/gobhi/sattu paratha; poha, upma and thepla now also count as North). Not yet added:

- Dry sabzis: jeera aloo, aloo methi, cabbage, beans poriyal, aloo shimla mirch, aloo beans, turai
  or tinda. (Gobi aloo is already in the dataset as aloo gobi.)
- Gravy, not dry: baingan bharta, lauki chana.
- Standalones: moong dal khichdi, veg pulao. (Curd rice and lemon rice are already in.)
- Dal varieties for the rotation: moong, masoor, urad alongside the existing toor.

### Weekly essentials (counts against the budget) — not built

Milk 200 ml/person/day, curd, fruit, eggs, bread, tea or coffee, sugar.

### Budget is a ceiling, not a target — implemented

There is no spend band. The planner never selects dishes to consume budget, and never inflates
portions to close a gap: the portions come from national consumption surveys and are the most
reliable figures in the system. It reports the week's actual cost and the amount under budget as a
**positive result**. Only if the natural week exceeds the ceiling does it lean cheaper; if no valid
week fits, it says so ("couldn't fit under ₹X"), never quietly breaking the limit.

TODOs, the likely reasons weeks come in far under budget, in this order:
1. **Seed prices** have not been checked against real Instamart prices.
2. **The essentials list** (milk, curd, fruit) is real weekly spend and is not in the plan yet.

### Assumptions to surface in the app (TODO)

1. **Pulse intake differs 1.8× between datasets**: NNMB 45 g/day, HCES 25 g/day. The 22 g/sitting
   figure comes from the higher one. Show this in the app's assumptions.
2. **Cooking frequency is reasoned, not measured.** No Indian dataset gives dish-level frequency.
   Every frequency figure above, and the dry-vs-gravy vegetable split, is an estimate.

### Conflicts: settled and open

Settled:
- **Cook once** = one cooking session a day with different dishes at lunch and dinner. Thali rejected.
- **Budget** is a ceiling; the spend band is removed.
- **Rice cap** is regional: unlimited when rice-led, one a day otherwise.
- **Household composition** uses large/medium/small portions per member.
- **Region** comes from the cuisine choice at onboarding, overridable via `food_region`. Not asked separately.

Open:
1. **Thali-measured portions on one-dish sittings.** The 22 g dal figure comes from sittings with
   both dal and sabzi. On a dal-only sitting the 90 g floor now binds for any household under ~4
   eater units, so a family of three is ordered 90 g per dal day (≈37 g/person). Whether that is
   right (people eat more dal when it is the only dish) or over-ordering is unmeasured.
2. **"40 g rice alongside roti"** is moot while rice and roti never share a meal.
3. **Portion basis.** v1 treats research portions as edible raw weight and converts to as-bought
   with estimated yields (chicken curry cut 0.75, cauliflower 0.65…). 55 g egg = one egg per sitting.
4. **Essentials quantities.** Only milk is measured. Curd, fruit, eggs, bread and tea/coffee need
   figures, and eggs can't go to veg households.
5. **`home_state` is not collected at onboarding**, so Kerala and Goa households get the 1×/week
   non-veg default unless it is set some other way.

---

## Conventions

- **All money in paise, as integers.** Never floats. Format at the edge only.
- **All seed prices labelled as estimates in the UI.** They are not live until a provider quote
  returns. Never show an estimated price as if it were real.
- Dates and weeks in IST. Week starts Monday.
- User-facing strings go through an i18n layer from day one. Launch copy is Hinglish; Tamil and
  Telugu are planned.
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
