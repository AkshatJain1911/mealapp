/**
 * The design's fixed list (design/groceries-reference.html), item for item, with its prices. Used only
 * to compare the screen against design/groceries-screens.png: open /groceries?list=reference. The
 * real list is built from the plan (build-list.ts).
 */
import type { IconId } from './components/grocery-icon';
import { tintOf, type Section } from './catalog';
import type { GroceryItem, GroceryList } from './types';

/** Rupees at Instamart, Blinkit, Zepto; null = not sold there. */
export type RefPrices = readonly [number | null, number | null, number | null];

type Row = readonly [key: string, name: string, hi: string, section: Section, pack: string, packHi: string, prices: RefPrices, uses: string, note: string, icon: IconId];

const R: readonly Row[] = [
  ['potato', 'Potatoes', 'आलू', 'veg', '3 kg', '3 किलो', [94, 99, 78], 'aloo methi, aloo gobi, poori sabzi, sattu paratha and aloo paratha', 'Keeps for weeks.', 'potato'],
  ['onion', 'Onions', 'प्याज़', 'veg', '3 kg', '3 किलो', [102, 108, 86], 'almost every meal', 'Keeps for weeks.', 'onion'],
  ['tomato', 'Tomatoes', 'टमाटर', 'veg', '2 kg', '2 किलो', [88, 96, 90], 'dal tadka, soya curry, paneer bhurji and rajma', '', 'tomato'],
  ['gobhi', 'Cauliflower', 'फूल गोभी', 'veg', '3 pieces', '3 पीस', [96, 105, 86], 'gobhi paratha on Monday and aloo gobi on Wednesday', 'In season.', 'gobhi'],
  ['methi', 'Methi', 'मेथी', 'veg', '2 bunches', '2 गड्डी', [44, 50, 42], 'aloo methi, Monday lunch and dinner', 'In season. Use it first.', 'methi'],
  ['cabbage', 'Cabbage', 'पत्ता गोभी', 'veg', '1 piece', '1 पीस', [34, 38, 32], 'patta gobhi matar on Saturday and noodles on Friday', '', 'cabbage'],
  ['matar', 'Green peas', 'मटर', 'veg', '750 g', '750 ग्राम', [66, 72, 54], 'patta gobhi matar, upma and poha', 'In season.', 'matar'],
  ['sarson', 'Sarson', 'सरसों', 'veg', '1 kg', '1 किलो', [64, 72, null], 'sarson ka saag on Sunday', 'In season.', 'sarson'],
  ['palak', 'Palak', 'पालक', 'veg', '1 bunch', '1 गड्डी', [28, 31, 25], 'sarson ka saag on Sunday', '', 'palak'],
  ['carrot', 'Carrot and capsicum', 'गाजर, शिमला मिर्च', 'veg', '500 g', '500 ग्राम', [48, 53, 46], 'veg hakka noodles on Friday', '', 'carrot'],
  ['herbs', 'Ginger, chilli, dhaniya', 'अदरक, मिर्च, धनिया', 'veg', '1 set', '1 सेट', [58, 63, 54], 'almost every meal', '', 'herbs'],
  ['fruit', 'Guava and oranges', 'अमरूद, संतरा', 'veg', '2 kg', '2 किलो', [238, 252, 214], 'Saturday snack and fruit through the week', 'In season.', 'fruit'],
  ['sprouts', 'Moong sprouts', 'अंकुरित मूंग', 'veg', '200 g', '200 ग्राम', [34, 38, 35], 'sprouts chaat on Sunday', '', 'sprouts'],
  ['milk', 'Milk', 'दूध', 'dairy', '7 packs of 1 L', '7 लीटर', [504, 504, 504], 'daily chai and milk', 'Printed price, same everywhere.', 'milk'],
  ['dahi', 'Dahi', 'दही', 'dairy', '3 tubs of 1 kg', '3 किलो', [237, 249, 246], 'lunch every day, kadhi and chaas', '', 'dahi'],
  ['paneer', 'Paneer', 'पनीर', 'dairy', '400 g', '400 ग्राम', [178, 190, 186], 'paneer bhurji on Thursday', '', 'paneer'],
  ['atta', 'Atta', 'आटा', 'grain', '5 kg', '5 किलो', [262, 279, 281], 'phulka, parathas and poori', 'About 2 kg left for next week.', 'atta'],
  ['rice', 'Rice', 'चावल', 'grain', '2 kg', '2 किलो', [196, 210, 212], 'lunch on four days and khichdi', 'About 500 g left for next week.', 'rice'],
  ['toor', 'Toor dal', 'अरहर दाल', 'grain', '500 g', '500 ग्राम', [92, 98, 99], 'dal tadka on Monday', 'Enough for next week too.', 'toor'],
  ['moong', 'Moong dal', 'मूंग दाल', 'grain', '1 kg', '1 किलो', [128, 135, 138], 'chilla on Tuesday and khichdi on Wednesday', 'Enough for next week too.', 'moong'],
  ['masoor', 'Masoor dal', 'मसूर दाल', 'grain', '500 g', '500 ग्राम', [62, 66, 67], 'masoor dal on Tuesday', 'Enough for next week too.', 'masoor'],
  ['rajma', 'Rajma', 'राजमा', 'grain', '500 g', '500 ग्राम', [88, 93, 94], 'rajma on Saturday', '', 'rajma'],
  ['besan', 'Besan', 'बेसन', 'grain', '500 g', '500 ग्राम', [58, 62, 63], 'kadhi and besan chilla on Friday', '', 'besan'],
  ['soya', 'Soya chunks', 'सोया चंक्स', 'grain', '200 g', '200 ग्राम', [48, 50, 51], 'soya curry on Tuesday', '', 'soya'],
  ['poha', 'Poha', 'पोहा', 'grain', '500 g', '500 ग्राम', [42, 45, 45], 'kanda poha on Wednesday and chivda on Friday', '', 'poha'],
  ['rava', 'Rava', 'सूजी', 'grain', '500 g', '500 ग्राम', [32, 34, 35], 'rava upma on Thursday', '', 'rava'],
  ['makki', 'Makki atta', 'मक्की का आटा', 'grain', '500 g', '500 ग्राम', [44, 48, 48], 'makki di roti on Sunday', '', 'makki'],
  ['sattu', 'Sattu', 'सत्तू', 'grain', '500 g', '500 ग्राम', [78, 84, 85], 'sattu paratha on Thursday', '', 'sattu'],
  ['makhana', 'Makhana', 'मखाना', 'snack', '100 g', '100 ग्राम', [118, 129, 126], 'Monday snack', '', 'makhana'],
  ['peanut', 'Peanuts', 'मूंगफली', 'snack', '500 g', '500 ग्राम', [84, 89, 88], 'peanut chaat, poha and chivda', '', 'peanut'],
  ['chana', 'Roasted chana', 'भुना चना', 'snack', '200 g', '200 ग्राम', [46, 49, 49], 'Thursday snack', '', 'chana'],
  ['noodle', 'Hakka noodles', 'नूडल्स', 'snack', '300 g', '300 ग्राम', [54, 57, 53], 'veg hakka noodles on Friday', '', 'noodle'],
];

const B: readonly Row[] = [
  ['oil', 'Cooking oil', 'तेल', 'basic', '1 L', '1 लीटर', [158, 164, 163], '', '', 'basic'],
  ['ghee', 'Ghee', 'घी', 'basic', '200 ml', '200 मि.ली.', [148, 152, 154], '', '', 'basic'],
  ['tea', 'Chai patti', 'चाय पत्ती', 'basic', '250 g', '250 ग्राम', [142, 145, 146], '', '', 'basic'],
  ['sugar', 'Sugar', 'चीनी', 'basic', '1 kg', '1 किलो', [52, 54, 54], '', '', 'basic'],
  ['salt', 'Salt', 'नमक', 'basic', '1 kg', '1 किलो', [28, 28, 28], '', '', 'basic'],
  ['jeera', 'Jeera', 'जीरा', 'basic', '100 g', '100 ग्राम', [54, 57, 58], '', '', 'basic'],
  ['haldi', 'Haldi', 'हल्दी', 'basic', '100 g', '100 ग्राम', [32, 34, 34], '', '', 'basic'],
  ['mirch', 'Lal mirch', 'लाल मिर्च', 'basic', '100 g', '100 ग्राम', [46, 48, 49], '', '', 'basic'],
  ['dhania', 'Dhaniya powder', 'धनिया पाउडर', 'basic', '100 g', '100 ग्राम', [36, 38, 38], '', '', 'basic'],
  ['garam', 'Garam masala', 'गरम मसाला', 'basic', '50 g', '50 ग्राम', [44, 46, 47], '', '', 'basic'],
];

const item = (r: Row): GroceryItem => ({
  id: `ref:${r[0]}`, name: r[1], name_hi: r[2], section: r[3], icon: r[9], tint: tintOf(r[3]), unit: 'g',
  need: 1, pack_size: 1, packs: 1, pack_label: r[4], pack_label_hi: r[5], uses: r[7], note: r[8],
  seed_pack_paise: null, placeholder: false, meals: [],
});

/** Reference prices by item id, for the mock stores in reference mode. */
export const REFERENCE_PRICES: ReadonlyMap<string, RefPrices> = new Map([...R, ...B].map((r) => [`ref:${r[0]}`, r[6]]));

export const REFERENCE_LIST: GroceryList = {
  week_of: '2026-12-28',
  label: '28 Dec to 3 Jan',
  items: R.map(item),
  basics: B.map(item),
  placeholders: { dishes: [], ingredients: [] },
};
