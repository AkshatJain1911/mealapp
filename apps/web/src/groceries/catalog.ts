/**
 * How each ingredient appears on the grocery screen: the shopper's name (the design's, where it has
 * one), the Hindi for the share list, its group and its icon. Anything not listed falls back to the
 * dataset's own name and a group from its food group.
 */
import type { BaseUnit, Ingredient } from '@mealapp/data';
import type { IconId } from './components/grocery-icon';

export type GroupId = 'veg' | 'dairy' | 'protein' | 'grain' | 'snack';
/** Oil, salt, masalas, tea, sugar: needed, but most kitchens have them, so they start unticked. */
export type Section = GroupId | 'basic';

/** List order and icon tint, from the design (protein is not in it: no veg household sees it). Titles: gt('group.…'). */
export const GROUPS: readonly { id: GroupId; tint: string }[] = [
  { id: 'veg', tint: '#E3F1DA' },
  { id: 'dairy', tint: '#E2ECF8' },
  { id: 'protein', tint: '#F9E0D2' },
  { id: 'grain', tint: '#F8EBCB' },
  { id: 'snack', tint: '#F9E0D2' },
];
export const BASIC_TINT = '#FAD2BC';
export const tintOf = (s: Section): string => GROUPS.find((g) => g.id === s)?.tint ?? BASIC_TINT;

/** How an amount is written: loose by weight, in pieces, in bunches, or in packs. */
export type PackStyle = 'loose' | 'piece' | 'bunch' | 'pack' | 'tub';

interface Entry {
  name?: string;
  hi?: string;
  section?: Section;
  icon?: IconId;
  style?: PackStyle;
  /** Keeps for weeks at room temperature (onion, potato): the item note says so. */
  keeps?: boolean;
}

const C: Readonly<Record<string, Entry>> = {
  // Veg and fruit
  potato: { name: 'Potatoes', hi: 'आलू', icon: 'potato', keeps: true },
  onion: { name: 'Onions', hi: 'प्याज़', icon: 'onion', keeps: true },
  tomato: { name: 'Tomatoes', hi: 'टमाटर', icon: 'tomato' },
  cauliflower: { name: 'Cauliflower', hi: 'फूल गोभी', icon: 'gobhi', style: 'piece' },
  'methi-leaves': { name: 'Methi', hi: 'मेथी', icon: 'methi', style: 'bunch' },
  cabbage: { name: 'Cabbage', hi: 'पत्ता गोभी', icon: 'cabbage', style: 'piece' },
  'green-peas': { name: 'Green peas', hi: 'मटर', icon: 'matar' },
  'fresh-peas': { name: 'Fresh peas', hi: 'हरी मटर', icon: 'matar' },
  'mustard-greens': { name: 'Sarson', hi: 'सरसों', icon: 'sarson' },
  spinach: { name: 'Palak', hi: 'पालक', icon: 'palak', style: 'bunch' },
  carrot: { name: 'Carrots', hi: 'गाजर', icon: 'carrot' },
  capsicum: { name: 'Capsicum', hi: 'शिमला मिर्च', icon: 'carrot' },
  'french-beans': { name: 'Beans', hi: 'बीन्स', icon: 'matar' },
  lauki: { name: 'Lauki', hi: 'लौकी', icon: 'cabbage', style: 'piece' },
  okra: { name: 'Bhindi', hi: 'भिंडी', icon: 'okra' },
  brinjal: { name: 'Baingan', hi: 'बैंगन', icon: 'brinjal' },
  turai: { name: 'Turai', hi: 'तुरई', icon: 'okra' },
  tinda: { name: 'Tinda', hi: 'टिंडा', icon: 'cabbage' },
  ginger: { name: 'Ginger', hi: 'अदरक', icon: 'herbs' },
  garlic: { name: 'Garlic', hi: 'लहसुन', icon: 'herbs', keeps: true },
  'green-chilli': { name: 'Green chillies', hi: 'हरी मिर्च', icon: 'herbs' },
  'coriander-leaves': { name: 'Dhaniya', hi: 'धनिया', icon: 'herbs' },
  'curry-leaves': { name: 'Curry leaves', hi: 'करी पत्ता', icon: 'herbs' },
  lemon: { name: 'Lemons', hi: 'नींबू', icon: 'fruit' },
  cucumber: { name: 'Cucumber', hi: 'खीरा', icon: 'cabbage' },
  guava: { name: 'Guava', hi: 'अमरूद', icon: 'fruit' },
  orange: { name: 'Oranges', hi: 'संतरा', icon: 'fruit' },
  banana: { name: 'Bananas', hi: 'केला', icon: 'fruit' },
  apple: { name: 'Apples', hi: 'सेब', icon: 'fruit' },
  coconut: { name: 'Coconut', hi: 'नारियल', icon: 'fruit' },
  mooli: { name: 'Mooli', hi: 'मूली', icon: 'carrot' },
  shakarkandi: { name: 'Shakarkandi', hi: 'शकरकंदी', icon: 'potato' },
  mushroom: { name: 'Mushrooms', hi: 'मशरूम', icon: 'cabbage' },
  'sweet-corn': { name: 'Sweet corn', hi: 'स्वीट कॉर्न', icon: 'matar', section: 'veg' },
  // Milk, dahi, paneer
  milk: { name: 'Milk', hi: 'दूध', icon: 'milk' },
  curd: { name: 'Dahi', hi: 'दही', icon: 'dahi', style: 'tub' },
  paneer: { name: 'Paneer', hi: 'पनीर', icon: 'paneer' },
  cream: { name: 'Cream', hi: 'क्रीम', icon: 'dahi' },
  butter: { name: 'Butter', hi: 'मक्खन', icon: 'paneer', section: 'dairy' },
  // Eggs, meat, fish
  eggs: { name: 'Eggs', hi: 'अंडे', icon: 'egg' },
  chicken: { name: 'Chicken, curry cut', hi: 'चिकन करी कट', icon: 'chicken' },
  fish: { name: 'Fish, curry cut', hi: 'मछली करी कट', icon: 'fish' },
  mutton: { name: 'Mutton, curry cut', hi: 'मटन करी कट', icon: 'chicken' },
  'chicken-keema': { name: 'Chicken keema', hi: 'चिकन कीमा', icon: 'chicken' },
  prawns: { name: 'Prawns, cleaned', hi: 'झींगा, साफ़ किया हुआ', icon: 'fish' },
  // Dal, rice, atta
  atta: { name: 'Atta', hi: 'आटा', icon: 'atta' },
  rice: { name: 'Rice', hi: 'चावल', icon: 'rice' },
  'basmati-rice': { name: 'Basmati rice', hi: 'बासमती चावल', icon: 'rice' },
  'toor-dal': { name: 'Toor dal', hi: 'अरहर दाल', icon: 'toor' },
  'moong-dal': { name: 'Moong dal', hi: 'मूंग दाल', icon: 'moong' },
  'masoor-dal': { name: 'Masoor dal', hi: 'मसूर दाल', icon: 'masoor' },
  'chana-dal': { name: 'Chana dal', hi: 'चना दाल', icon: 'chana' },
  'urad-dal': { name: 'Urad dal', hi: 'उड़द दाल', icon: 'rava' },
  'moong-whole': { name: 'Whole moong', hi: 'साबुत मूंग', icon: 'sprouts' },
  'kala-chana': { name: 'Kala chana', hi: 'काला चना', icon: 'chana' },
  lobia: { name: 'Lobia', hi: 'लोबिया', icon: 'rajma' },
  rajma: { name: 'Rajma', hi: 'राजमा', icon: 'rajma' },
  matki: { name: 'Matki', hi: 'मटकी', icon: 'sprouts' },
  'kabuli-chana': { name: 'Kabuli chana', hi: 'काबुली चना', icon: 'chana' },
  'urad-whole': { name: 'Whole urad', hi: 'साबुत उड़द', icon: 'chana' },
  'dried-peas': { name: 'Dried white peas', hi: 'सूखी मटर', icon: 'moong' },
  besan: { name: 'Besan', hi: 'बेसन', icon: 'besan' },
  'soya-chunks': { name: 'Soya chunks', hi: 'सोया चंक्स', icon: 'soya' },
  poha: { name: 'Poha', hi: 'पोहा', icon: 'poha' },
  rava: { name: 'Rava', hi: 'सूजी', icon: 'rava' },
  'makki-atta': { name: 'Makki atta', hi: 'मक्की का आटा', icon: 'makki' },
  sattu: { name: 'Sattu', hi: 'सत्तू', icon: 'sattu' },
  'idli-dosa-batter': { name: 'Idli batter', hi: 'इडली का घोल', icon: 'rice' },
  'appam-batter': { name: 'Appam batter', hi: 'अप्पम का घोल', icon: 'rice' },
  'puttu-podi': { name: 'Puttu podi', hi: 'पुट्टु का आटा', icon: 'rice' },
  vermicelli: { name: 'Vermicelli', hi: 'सेवई', icon: 'noodle' },
  sabudana: { name: 'Sabudana', hi: 'साबूदाना', icon: 'rava' },
  maida: { name: 'Maida', hi: 'मैदा', icon: 'atta' },
  // Snacks and extras
  cornflour: { name: 'Cornflour', hi: 'कॉर्नफ्लोर', icon: 'rava', section: 'snack' },
  murmura: { name: 'Murmura', hi: 'मुरमुरा', icon: 'poha', section: 'snack' },
  sev: { name: 'Sev', hi: 'सेव', icon: 'noodle', section: 'snack' },
  makhana: { name: 'Makhana', hi: 'मखाना', icon: 'makhana', section: 'snack' },
  peanuts: { name: 'Peanuts', hi: 'मूंगफली', icon: 'peanut', section: 'snack' },
  'roasted-chana': { name: 'Roasted chana', hi: 'भुना चना', icon: 'chana', section: 'snack' },
  'hakka-noodles': { name: 'Hakka noodles', hi: 'नूडल्स', icon: 'noodle', section: 'snack' },
  'soy-sauce': { name: 'Soy sauce', hi: 'सोया सॉस', icon: 'noodle', section: 'snack' },
  papad: { name: 'Papad', hi: 'पापड़', icon: 'basic', section: 'snack' },
  bread: { name: 'Bread', hi: 'ब्रेड', icon: 'atta', section: 'snack' },
  pav: { name: 'Pav', hi: 'पाव', icon: 'atta', section: 'snack' },
  khakhra: { name: 'Khakhra', hi: 'खाखरा', icon: 'atta', section: 'snack' },
  'til-gajak': { name: 'Til gajak', hi: 'तिल गजक', icon: 'peanut', section: 'snack' },
  // Basics: in the "Run out of anything?" card, unticked until tapped
  oil: { name: 'Cooking oil', hi: 'तेल', section: 'basic' },
  ghee: { name: 'Ghee', hi: 'घी', section: 'basic' },
  tea: { name: 'Chai patti', hi: 'चाय पत्ती', section: 'basic' },
  sugar: { name: 'Sugar', hi: 'चीनी', section: 'basic' },
  salt: { name: 'Salt', hi: 'नमक', section: 'basic' },
  'cumin-seeds': { name: 'Jeera', hi: 'जीरा', section: 'basic' },
  turmeric: { name: 'Haldi', hi: 'हल्दी', section: 'basic' },
  'red-chilli-powder': { name: 'Lal mirch', hi: 'लाल मिर्च', section: 'basic' },
  'coriander-powder': { name: 'Dhaniya powder', hi: 'धनिया पाउडर', section: 'basic' },
  'garam-masala': { name: 'Garam masala', hi: 'गरम मसाला', section: 'basic' },
  'mustard-seeds': { name: 'Rai', hi: 'राई', section: 'basic' },
  hing: { name: 'Hing', hi: 'हींग', section: 'basic' },
  'mustard-oil': { name: 'Mustard oil', hi: 'सरसों का तेल', section: 'basic' },
  'kasuri-methi': { name: 'Kasuri methi', hi: 'कसूरी मेथी', section: 'basic' },
  'black-pepper': { name: 'Kali mirch', hi: 'काली मिर्च', section: 'basic' },
  'chole-masala': { name: 'Chole masala', hi: 'छोले मसाला', section: 'basic' },
  'pav-bhaji-masala': { name: 'Pav bhaji masala', hi: 'पाव भाजी मसाला', section: 'basic' },
  'sambar-powder': { name: 'Sambar powder', hi: 'सांभर मसाला', section: 'basic' },
  'biryani-masala': { name: 'Biryani masala', hi: 'बिरयानी मसाला', section: 'basic' },
  jaggery: { name: 'Gud', hi: 'गुड़', section: 'basic' },
  posto: { name: 'Khus khus', hi: 'खसखस', section: 'basic' },
  tamarind: { name: 'Imli', hi: 'इमली', section: 'basic' },
};

/** Display order within a group: the order of the table above (potatoes, onions, tomatoes first, as in the design). */
export const CATALOG_ORDER: ReadonlyMap<string, number> = new Map(Object.keys(C).map((id, k) => [id, k]));

/** The design's basics first, in its order; any other basic after them, by name. */
const BASIC_ORDER = ['oil', 'ghee', 'tea', 'sugar', 'salt', 'cumin-seeds', 'turmeric', 'red-chilli-powder', 'coriander-powder', 'garam-masala'];
export const basicRank = (id: string): number => {
  const k = BASIC_ORDER.indexOf(id);
  return k === -1 ? BASIC_ORDER.length : k;
};

function sectionFor(i: Ingredient): Section {
  if (i.category === 'spice' || i.food_group === 'fat' || i.food_group === 'spice') return 'basic';
  switch (i.food_group) {
    case 'vegetable': case 'aromatic': return 'veg';
    case 'paneer': case 'dairy': return 'dairy';
    case 'egg': case 'meat': case 'fish': return 'protein';
    case 'cereal': case 'pulse': return 'grain';
    default: return i.cadence === 'weekly' ? 'veg' : 'snack';
  }
}

const GROUP_ICON: Record<Section, IconId> = {
  veg: 'herbs', dairy: 'milk', protein: 'basic', grain: 'atta', snack: 'basic', basic: 'basic',
};

export interface Display {
  name: string;
  name_hi: string;
  section: Section;
  icon: IconId;
  style: PackStyle;
  keeps: boolean;
}

export function displayOf(i: Ingredient): Display {
  const e = C[i.id] ?? {};
  const section = e.section ?? sectionFor(i);
  return {
    name: e.name ?? i.name,
    name_hi: e.hi ?? i.name_hi,
    section,
    icon: section === 'basic' ? 'basic' : e.icon ?? GROUP_ICON[section],
    style: e.style ?? (i.base_unit === 'piece' ? 'piece' : section === 'veg' ? 'loose' : 'pack'),
    keeps: e.keeps === true,
  };
}

// ─── Amounts ─────────────────────────────────────────────────────────────────────────────────

const trim = (n: number) => String(Math.round(n * 10) / 10);

/** "750 g", "1.5 kg", "500 ml", "7 L", "6 pieces". */
export function amount(qty: number, unit: BaseUnit): string {
  if (unit === 'g') return qty >= 1000 ? `${trim(qty / 1000)} kg` : `${Math.round(qty)} g`;
  if (unit === 'ml') return qty >= 1000 ? `${trim(qty / 1000)} L` : `${Math.round(qty)} ml`;
  const n = Math.round(qty);
  return `${n} ${n === 1 ? 'piece' : 'pieces'}`;
}

export function amountHi(qty: number, unit: BaseUnit): string {
  if (unit === 'g') return qty >= 1000 ? `${trim(qty / 1000)} किलो` : `${Math.round(qty)} ग्राम`;
  if (unit === 'ml') return qty >= 1000 ? `${trim(qty / 1000)} लीटर` : `${Math.round(qty)} मि.ली.`;
  return `${Math.round(qty)} पीस`;
}

/**
 * What one suggested amount reads as, in English and Hindi. Loose veg by weight ("3 kg"), cauliflower
 * by the piece, greens by the bunch, packed goods by the pack ("7 packs of 1 L"). The Hindi is always
 * the total ("7 लीटर"), as the design's share list writes it.
 */
export function packLabels(style: PackStyle, packs: number, packSize: number, unit: BaseUnit): { en: string; hi: string } {
  const total = packs * packSize;
  const hi = amountHi(total, unit);
  switch (style) {
    case 'loose':
      return { en: amount(total, unit), hi };
    case 'piece':
      if (unit === 'piece') return { en: amount(total, unit), hi };
      return { en: `${packs} ${packs === 1 ? 'piece' : 'pieces'}`, hi: `${packs} पीस` };
    case 'bunch':
      return { en: `${packs} ${packs === 1 ? 'bunch' : 'bunches'}`, hi: `${packs} गड्डी` };
    case 'tub':
    case 'pack': {
      const word = style === 'tub' ? 'tubs' : 'packs';
      return { en: packs === 1 ? amount(packSize, unit) : `${packs} ${word} of ${amount(packSize, unit)}`, hi };
    }
  }
}
