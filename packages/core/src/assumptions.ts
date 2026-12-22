// Assumptions the app must surface ("how we calculate this"). Ids are stable; text goes through i18n
// before it reaches a user (TODO: wire to the i18n layer when the web app exists).

export interface Assumption {
  id: string;
  text: string;
  basis: 'measured' | 'reasoned' | 'estimate';
}

export const ASSUMPTIONS: readonly Assumption[] = [
  { id: 'measured-not-guideline', basis: 'measured',
    text: 'Quantities follow measured household consumption (NNMB, HCES), not ICMR guidelines, which overstate pulses and vegetables ~2× and milk ~2.3×.' },
  { id: 'pulse-grams-primary', basis: 'measured',
    text: 'We check pulses as grams per adult per day across every meal (dal, chilla, khichdi, chana), against the measured 25–45 g. How many days have dal is only a proxy for that.' },
  { id: 'pulse-datasets-disagree', basis: 'measured',
    text: 'Pulse intake differs 1.8× between datasets: NNMB 45 g/day, HCES 25 g/day. We use 22 g per sitting, from the higher figure.' },
  { id: 'frequency-reasoned', basis: 'reasoned',
    text: 'No Indian dataset measures how often dishes are cooked. Rotation and repeat rules are reasoned, not measured.' },
  { id: 'dry-gravy-split', basis: 'estimate',
    text: 'The split of vegetables between dry and gravy dishes is an estimate.' },
  { id: 'small-portion', basis: 'reasoned',
    text: 'A small portion (child) is 0.6 of a large one, from roti counts (1.5–2 against 3). Only roti is measured for children.' },
  { id: 'yields', basis: 'estimate',
    text: 'As-bought quantities use estimated edible yields (e.g. cauliflower 65%, chicken curry cut 75%).' },
  { id: 'standalones-recipe-based', basis: 'estimate',
    text: 'Standalone dishes (poha, dosa, biryani, paratha) use recipe quantities, checked against the measured portion table: none exceeds 2.5× the table figure for its main ingredient, or 1.25× for rice and atta.' },
  { id: 'thali-portions', basis: 'measured',
    text: 'Lunch is a thali (dal + sabzi on rice), which is how the measured portions were recorded, or sabzi with roti: dal is served at lunch only with rice. Dinner is lighter: the lunch sabzi carried forward, or one quick dish.' },
  { id: 'meal-structure-reasoned', basis: 'reasoned',
    text: 'Themed days, 2–3 rice meals a week for wheat-only homes, 3–5 for mixed (5–6 in Delhi and UP, where dal is served at lunch only with rice), a cap of 3 rich dishes a week, and the weekend special and leftovers night come from real home meal plans, not survey data.' },
  { id: 'cook-time', basis: 'estimate',
    text: 'Daily cooking time adds up each dish\'s total time, including pressure-cooker and simmering time, so it overstates hands-on time. Lunch and dinner are capped at 120 minutes.' },
  { id: 'sides-and-snacks', basis: 'estimate',
    text: 'Lunch sides (50 g dahi and a kachumber salad per person), papad and evening snack quantities are estimates: Indian surveys do not measure them.' },
  { id: 'seasons', basis: 'reasoned',
    text: 'Seasonal vegetables follow a North Indian calendar (winter Nov–Feb, summer Mar–Jun, monsoon Jul–Oct). Out-of-season dishes are less likely, never excluded.' },
  { id: 'prices-estimated', basis: 'estimate',
    text: 'Prices are estimates until a live store quote returns. Onion, tomato and greens swing seasonally.' },
  // TODO(prices): seed prices have not been checked against real Instamart prices. First suspect if
  // weekly totals look low.
  { id: 'prices-unverified', basis: 'estimate',
    text: 'Seed prices have not yet been checked against real store prices.' },
  // TODO(essentials): daily milk (200 ml/person/day), fruit, eggs, bread and tea for the morning are
  // real weekly spend and are not in the plan yet. Second suspect if weekly totals look low.
  { id: 'essentials-missing', basis: 'reasoned',
    text: 'Daily milk, fruit, eggs and morning tea are not yet in the weekly plan. The total covers meals, lunch sides and the evening snack.' },
];
