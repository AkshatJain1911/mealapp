/**
 * MOCK DATA, ported from design/weekplan-reference.html. Used by plan.test.ts only: the app runs on planner-source.ts.
 *
 * PLACEHOLDERS, not data: every price, every cooking time and the budget below come from the design
 * file. None is a seed price, a measured time or a real household's budget.
 */
import type { Household, Meal, Theme } from '@mealapp/core';
import type { DishKind, PlanBase, PlanDish, PlanState, PlateShape } from './types';

type K = 'b' | 'dal' | 'dry' | 'gravy' | 'd' | 's';
const KIND: Record<K, DishKind> = { b: 'breakfast', dal: 'dal', dry: 'dry', gravy: 'gravy', d: 'dinner', s: 'snack' };

/**
 * id: name, Hindi, kind, hands-on minutes, cost unit, colour, fleck, shape, tags, side, side in Hindi.
 * Tags: l light, p protein, s in season, n paneer. Cost unit × ₹2 is one sitting for the household.
 * Order matters: it is the order alternatives are listed in before sorting, as in the design.
 */
type Row = [string, string, K, number, number, string, string, PlateShape, string, string, string];
const D: Record<string, Row> = {
  'gobhi-paratha': ['Gobhi paratha', 'गोभी पराठा', 'b', 25, 62, '#E2B878', '#B98544', 'bread', 's', 'dahi', 'दही'],
  'moong-dal-chilla': ['Moong dal chilla', 'मूंग दाल चीला', 'b', 20, 54, '#D9C35C', '#6E9B4A', 'flat', 'lp', 'hari chutney', 'हरी चटनी'],
  'kanda-poha': ['Kanda poha', 'कांदा पोहा', 'b', 15, 42, '#F0CE4E', '#5F9444', 'bowl', 'l', '', ''],
  'upma': ['Rava upma', 'रवा उपमा', 'b', 15, 40, '#F1E2B8', '#C9583A', 'bowl', 'l', '', ''],
  'besan-chilla': ['Besan chilla', 'बेसन चीला', 'b', 15, 44, '#E3AE3F', '#6E9B4A', 'flat', 'p', 'hari chutney', 'हरी चटनी'],
  'poori-sabzi': ['Poori sabzi', 'पूरी सब्ज़ी', 'b', 35, 74, '#E0A050', '#C27F33', 'bread', '', 'aloo sabzi', 'आलू सब्ज़ी'],
  'aloo-paratha': ['Aloo paratha', 'आलू पराठा', 'b', 30, 58, '#DDB171', '#A97A3E', 'bread', '', 'dahi', 'दही'],
  'methi-paratha': ['Methi paratha', 'मेथी पराठा', 'b', 25, 56, '#C9B565', '#4F7F3A', 'bread', 's', 'dahi', 'दही'],
  'idli': ['Idli', 'इडली', 'b', 20, 60, '#F6F2E6', '#E4DDC8', 'bread', 'l', 'sambar', 'सांभर'],
  'bread-upma': ['Bread upma', 'ब्रेड उपमा', 'b', 12, 46, '#D79A55', '#5F9444', 'bowl', '', '', ''],
  'uttapam': ['Onion uttapam', 'प्याज़ उत्तपम', 'b', 20, 58, '#F0DDB0', '#B8524E', 'flat', 'l', 'chutney', 'चटनी'],

  'dal-paratha': ['Dal paratha', 'दाल पराठा', 'b', 25, 56, '#DDB65E', '#A97A3E', 'bread', 'p', 'dahi', 'दही'],
  'sprouts-poha': ['Sprouts poha', 'अंकुरित पोहा', 'b', 15, 50, '#E3D06A', '#6E9B4A', 'bowl', 'lp', '', ''],

  'dal-tadka': ['Dal tadka', 'दाल तड़का', 'dal', 15, 46, '#EDB72F', '#B23B22', 'bowl', 'p', '', ''],
  'masoor-dal': ['Masoor dal', 'मसूर दाल', 'dal', 15, 42, '#E08A3C', '#6E9B4A', 'bowl', 'p', '', ''],
  'kadhi-pakora': ['Kadhi pakora', 'कढ़ी पकौड़ा', 'dal', 30, 52, '#F2D360', '#A8682C', 'bowl', '', '', ''],
  'rajma': ['Rajma', 'राजमा', 'dal', 25, 64, '#8E3B2A', '#C9694E', 'bowl', 'p', '', ''],
  'moong-dal': ['Moong dal', 'मूंग दाल', 'dal', 12, 44, '#F0D568', '#5F9444', 'bowl', 'lp', '', ''],
  'lauki-chana-dal': ['Lauki chana dal', 'लौकी चना दाल', 'dal', 20, 50, '#E7C24A', '#A9CF8E', 'bowl', 'lp', '', ''],
  'urad-dal': ['Urad dal', 'उड़द दाल', 'dal', 15, 50, '#E9DDBE', '#B23B22', 'bowl', 'p', '', ''],
  'kala-chana': ['Kala chana', 'काला चना', 'dal', 25, 56, '#7A4A2E', '#B07A4C', 'bowl', 'p', '', ''],
  'lobia': ['Lobia', 'लोबिया', 'dal', 20, 54, '#C08A55', '#F1E2B8', 'bowl', 'p', '', ''],

  'methi-aloo': ['Aloo methi', 'आलू मेथी', 'dry', 20, 44, '#5E8C3E', '#EBC966', 'bowl', 's', '', ''],
  'aloo-gobi': ['Aloo gobi', 'आलू गोभी', 'dry', 20, 46, '#EBC25A', '#FBF3DD', 'bowl', 's', '', ''],
  'patta-gobhi': ['Patta gobhi matar', 'पत्ता गोभी मटर', 'dry', 15, 38, '#CFE0A0', '#5F9444', 'bowl', 'ls', '', ''],
  'paneer-bhurji': ['Paneer bhurji', 'पनीर भुर्जी', 'dry', 15, 108, '#F5E3B4', '#D9643F', 'bowl', 'pn', '', ''],
  'gajar-matar': ['Gajar matar', 'गाजर मटर', 'dry', 18, 42, '#EE8238', '#6E9B4A', 'bowl', 'ls', '', ''],
  'jeera-aloo': ['Jeera aloo', 'जीरा आलू', 'dry', 12, 32, '#EFCB63', '#7A4A2E', 'bowl', '', '', ''],
  'beans-aloo': ['Beans aloo', 'बीन्स आलू', 'dry', 18, 44, '#7FA850', '#EFCB63', 'bowl', 'l', '', ''],
  'aloo-shimla-mirch': ['Aloo shimla mirch', 'आलू शिमला मिर्च', 'dry', 15, 46, '#6FA24A', '#EFCB63', 'bowl', '', '', ''],
  'mooli-sabzi': ['Mooli ki sabzi', 'मूली की सब्ज़ी', 'dry', 15, 30, '#E9E6CC', '#5E8C3E', 'bowl', 'ls', '', ''],

  'soya-chunks-curry': ['Soya curry', 'सोया करी', 'gravy', 20, 52, '#B9573A', '#E2B878', 'bowl', 'p', '', ''],
  'sarson-ka-saag': ['Sarson ka saag', 'सरसों का साग', 'gravy', 35, 72, '#3F6B2E', '#F6EFD2', 'bowl', 's', '', ''],
  'aloo-matar': ['Aloo matar', 'आलू मटर', 'gravy', 18, 46, '#D9683C', '#7FA850', 'bowl', 's', '', ''],
  'dum-aloo': ['Dum aloo', 'दम आलू', 'gravy', 25, 50, '#C4502E', '#EFCB63', 'bowl', '', '', ''],
  'mixed-veg-curry': ['Mixed veg', 'मिक्स वेज', 'gravy', 20, 56, '#DD8A45', '#6E9B4A', 'bowl', 'ls', '', ''],
  'palak-paneer': ['Palak paneer', 'पालक पनीर', 'gravy', 25, 118, '#4A7A35', '#FBF7EA', 'bowl', 'spn', '', ''],
  'matar-paneer': ['Matar paneer', 'मटर पनीर', 'gravy', 22, 116, '#D0603A', '#FBF7EA', 'bowl', 'pn', '', ''],

  'moong-dal-khichdi': ['Moong dal khichdi', 'मूंग दाल खिचड़ी', 'd', 12, 54, '#EFD27A', '#6E9B4A', 'bowl', 'lp', 'papad and ghee', 'पापड़, घी'],
  'sattu-paratha': ['Sattu paratha', 'सत्तू पराठा', 'd', 30, 58, '#D5AC6E', '#8A6030', 'bread', 'p', 'dahi', 'दही'],
  'veg-hakka-noodles': ['Veg hakka noodles', 'वेज नूडल्स', 'd', 25, 82, '#DDA64E', '#D9643F', 'bowl', '', '', ''],
  'leftovers': ['Leftovers night', 'बचा हुआ खाना', 'd', 5, 0, '#B9573A', '#EFCB63', 'three', 'l', 'fresh phulka', 'ताज़ा फुल्का'],
  'veg-pulao': ['Veg pulao', 'वेज पुलाव', 'd', 18, 62, '#F2E6BE', '#EE8238', 'bowl', '', 'raita', 'रायता'],
  'masala-dosa': ['Masala dosa', 'मसाला डोसा', 'd', 30, 78, '#DFA64F', '#B97A2F', 'flat', '', 'chutney', 'चटनी'],
  'pav-bhaji': ['Pav bhaji', 'पाव भाजी', 'd', 30, 92, '#C94F2B', '#EFCB63', 'bowl', '', 'butter pav', 'बटर पाव'],
  'tomato-soup': ['Tomato soup and toast', 'टमाटर सूप, टोस्ट', 'd', 15, 56, '#D8432B', '#F6EFD2', 'bowl', 'l', '', ''],
  'veg-sandwich': ['Veg grilled sandwich', 'वेज सैंडविच', 'd', 12, 70, '#DDB171', '#5F9444', 'flat', '', 'hari chutney', 'हरी चटनी'],

  'palak-khichdi': ['Palak khichdi', 'पालक खिचड़ी', 'd', 15, 58, '#8FA84E', '#F0D568', 'bowl', 'lps', 'dahi', 'दही'],
  'soya-pulao': ['Soya pulao', 'सोया पुलाव', 'd', 20, 64, '#E8CF98', '#9A5A34', 'bowl', 'p', 'raita', 'रायता'],

  'chai-makhana': ['Chai and makhana', 'चाय, मखाना', 's', 8, 48, '#F6EFDC', '#C99B5A', 'bowl', 'l', '', ''],
  'peanut-chaat': ['Peanut chaat', 'मूंगफली चाट', 's', 8, 34, '#C98A4C', '#D8432B', 'bowl', 'p', '', ''],
  'masala-chaas': ['Masala chaas', 'मसाला छाछ', 's', 4, 26, '#FAF7EC', '#6E9B4A', 'bowl', 'l', '', ''],
  'poha-chivda': ['Poha chivda', 'पोहा चिवड़ा', 's', 2, 30, '#EFCB63', '#A8682C', 'bowl', '', '', ''],
  'guava-orange': ['Guava and orange', 'अमरूद, संतरा', 's', 4, 60, '#EE9A3A', '#A9CF8E', 'bowl', 'ls', '', ''],
  'bhuna-chana': ['Roasted chana', 'भुना चना', 's', 1, 22, '#B98B52', '#7A4A2E', 'bowl', 'p', '', ''],
  'sprouts-chaat': ['Sprouts chaat', 'अंकुरित चाट', 's', 8, 36, '#A9B85C', '#D8432B', 'bowl', 'lp', '', ''],
  'masala-corn': ['Masala corn', 'मसाला भुट्टा', 's', 8, 44, '#F2C93A', '#D8432B', 'bowl', 'l', '', ''],
  'khakhra-chai': ['Khakhra and chai', 'खाखरा, चाय', 's', 6, 38, '#D9A860', '#8A6030', 'flat', 'l', '', ''],
  'til-gajak': ['Til gajak and chai', 'तिल गजक, चाय', 's', 5, 50, '#D8AE6A', '#F6EFDC', 'flat', 's', '', ''],
  'kala-chana-chaat': ['Kala chana chaat', 'काला चना चाट', 's', 10, 36, '#7A4A2E', '#D8432B', 'bowl', 'p', '', ''],
  'shakarkandi-chaat': ['Shakarkandi chaat', 'शकरकंदी चाट', 's', 10, 40, '#E07B39', '#5F9444', 'bowl', 'ls', '', ''],
};

/** Dishes that carry curd themselves: lunch gets papad, not dahi. */
const HAS_CURD = new Set(['kadhi-pakora']);

/** PLACEHOLDER: the design's cost unit is doubled, then paise. */
const unitToPaise = (unit: number): number => unit * 2 * 100;

export const MOCK_DISHES: readonly PlanDish[] = Object.entries(D).map(([id, r]) => ({
  id,
  name: r[0],
  name_hi: r[1],
  kind: KIND[r[2]],
  prep_mins: r[3],
  cost_paise: unitToPaise(r[4]),
  color: r[5],
  fleck: r[6],
  shape: r[7],
  light: r[8].includes('l'),
  protein: r[8].includes('p'),
  in_season: r[8].includes('s'),
  paneer: r[8].includes('n'),
  ...(HAS_CURD.has(id) ? { has_curd: true } : {}),
  ...(r[9] ? { side: { name: r[9], name_hi: r[10] } } : {}),
}));

/** The leftovers night is core's `leftovers` meal shape; on screen it is drawn and listed as this dish. */
export const LEFTOVERS_ID = 'leftovers';

/** PLACEHOLDER base costs, for the household, one sitting. */
export const MOCK_BASES: Readonly<Record<'rice' | 'phulka' | 'makki', PlanBase>> = {
  rice: { id: 'plain-rice', name: 'rice', name_hi: 'चावल', prep_mins: 5, cost_paise: 3600, rice: true, color: '#FBF9F1', fleck: '#E6E1D0' },
  makki: { id: 'makki-roti', name: 'makki di roti', name_hi: 'मक्की की रोटी', prep_mins: 15, cost_paise: 6000, rice: false, color: '#EBB93C', fleck: '#C08A20' },
  phulka: { id: 'phulka', name: 'phulka', name_hi: 'फुल्का', prep_mins: 15, cost_paise: 3200, rice: false, color: '#E9CF9F', fleck: '#B58A52' },
};

/** PLACEHOLDER costs and times outside the dishes, from the design file. */
export const MOCK_COSTS = {
  /** Milk, dahi and fruit for the week. */
  essentials_paise: 64000,
  /** Dahi and salad (or papad and salad) with each lunch. */
  lunch_sides_paise: 2800,
  /** Fresh phulka with a carried-forward dinner. */
  carry_phulka_paise: 3200,
  /** Reheating and fresh phulka for a carried-forward dinner. */
  carry_mins: 12,
} as const;

export const MOCK_HOUSEHOLD: Household = {
  id: 'mock',
  wa_number: '',
  slots: ['breakfast', 'lunch', 'snack', 'dinner'],
  cuisines: [],
  members: ['large', 'medium', 'medium'],
  diet: 'veg',
  budget_per_person_weekly_paise: 180000, // PLACEHOLDER: ₹5,400 for three
};

/** The design's week. The app dates the mock week from the current Monday (IST); tests use this one. */
export const DESIGN_WEEK_OF = '2026-12-28';
const THEMES: readonly Theme[] = ['dal', 'protein', 'one_pot', 'stuffed_paratha', 'fun', 'special', 'special'];

/** The design's week. Dinner 'carry' is the lunch sabzi again with fresh phulka. */
const PLAN: readonly { b: string; dal: string; sab: string; s: string; d: string }[] = [
  { b: 'gobhi-paratha', dal: 'dal-tadka', sab: 'methi-aloo', s: 'chai-makhana', d: 'carry' },
  { b: 'moong-dal-chilla', dal: 'masoor-dal', sab: 'soya-chunks-curry', s: 'peanut-chaat', d: 'carry' },
  { b: 'kanda-poha', dal: '', sab: 'aloo-gobi', s: 'masala-chaas', d: 'moong-dal-khichdi' },
  { b: 'upma', dal: '', sab: 'paneer-bhurji', s: 'bhuna-chana', d: 'sattu-paratha' },
  { b: 'besan-chilla', dal: 'kadhi-pakora', sab: '', s: 'poha-chivda', d: 'veg-hakka-noodles' },
  { b: 'poori-sabzi', dal: 'rajma', sab: 'patta-gobhi', s: 'guava-orange', d: 'carry' },
  { b: 'aloo-paratha', dal: '', sab: 'sarson-ka-saag', s: 'sprouts-chaat', d: LEFTOVERS_ID },
];

export function baseFor(dal: string | null, sabzi: string | null): PlanBase {
  if (dal) return MOCK_BASES.rice;
  if (sabzi === 'sarson-ka-saag') return MOCK_BASES.makki;
  return MOCK_BASES.phulka;
}

/** Lunch as a core Meal: dal + sabzi is a thali; one of them is a plate on its base. */
export function lunchMeal(dal: string | null, sabzi: string | null): Meal | undefined {
  const base = baseFor(dal, sabzi).id;
  if (dal && sabzi) return { shape: 'thali', slot: 'lunch', base_id: base, dal_id: dal, sabzi_id: sabzi };
  const one = dal ?? sabzi;
  return one ? { shape: 'plate', slot: 'lunch', base_id: base, dish_id: one } : undefined;
}

/** Dinner as a core Meal: a carried-forward sabzi is a plate on phulka; leftovers night is its own shape. */
export function dinnerMeal(id: string, lunchSabzi: string | null): Meal {
  if (id === 'carry' && lunchSabzi) return { shape: 'plate', slot: 'dinner', base_id: MOCK_BASES.phulka.id, dish_id: lunchSabzi };
  if (id === LEFTOVERS_ID) return { shape: 'leftovers', slot: 'dinner' };
  return { shape: 'standalone', slot: 'dinner', dish_id: id };
}

export const addDays = (iso: string, n: number): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** The design's dishes, dated from `weekOf` (a Monday). */
export function mockInitialState(weekOf: string = DESIGN_WEEK_OF): PlanState {
  return {
    household: MOCK_HOUSEHOLD,
    week: {
      week_of: weekOf,
      days: PLAN.map((p, i) => {
        const lunch = lunchMeal(p.dal || null, p.sab || null);
        return {
          date: addDays(weekOf, i),
          theme: THEMES[i],
          meals: {
            breakfast: { shape: 'standalone', slot: 'breakfast', dish_id: p.b },
            ...(lunch ? { lunch } : {}),
            snack: { shape: 'standalone', slot: 'snack', dish_id: p.s },
            dinner: dinnerMeal(p.d, p.sab || null),
          },
        };
      }),
    },
    picks: {},
    skipped: {},
    never: {},
    spins: 0,
  };
}
