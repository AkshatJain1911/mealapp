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
  { id: 'thali-portions', basis: 'reasoned',
    text: 'Measured portions come from thali-style sittings (dal and sabzi together). A one-dish sitting may feel lighter than the plate they describe.' },
  { id: 'prices-estimated', basis: 'estimate',
    text: 'Prices are estimates until a live store quote returns. Onion, tomato and greens swing seasonally.' },
  // TODO(prices): seed prices have not been checked against real Instamart prices. First suspect if
  // weekly totals look low.
  { id: 'prices-unverified', basis: 'estimate',
    text: 'Seed prices have not yet been checked against real store prices.' },
  // TODO(essentials): milk (200 ml/person/day), curd and fruit are real weekly spend and are not in
  // the plan yet. Second suspect if weekly totals look low.
  { id: 'essentials-missing', basis: 'reasoned',
    text: 'Milk, curd and fruit are not yet in the weekly plan, so the total covers meals only.' },
];
