/**
 * A recipe line → a grocery item and how much of it, in the item's base unit (g, ml or pieces).
 * Names come in English, Hinglish and Hindi; amounts in cups, spoons, katoris, grams or counts.
 * The conversions are kitchen estimates, not measurements: they decide how many packs to buy.
 */
import { asciiDigits, findAmount, isAsNeeded } from './scale';

/** Aliases per catalogue ingredient id. Longer names win, so "moong dal" beats "dal". */
const ALIASES: Record<string, string[]> = {
  atta: ['atta', 'aata', 'wheat flour', 'whole wheat flour', 'gehun ka atta', 'आटा', 'गेहूं का आटा'],
  'makki-atta': ['makki atta', 'makki ka atta', 'maize flour', 'corn meal', 'मक्की का आटा'],
  rice: ['rice', 'chawal', 'chaawal', 'sona masoori', 'चावल'],
  'basmati-rice': ['basmati', 'basmati rice', 'बासमती'],
  'toor-dal': ['toor dal', 'tuvar dal', 'tur dal', 'arhar dal', 'arhar', 'toor', 'tuvar', 'arhar ki dal', 'तूर दाल', 'अरहर दाल', 'अरहर', 'dal', 'daal', 'दाल'],
  'chana-dal': ['chana dal', 'chane ki dal', 'bengal gram dal', 'चना दाल'],
  'moong-dal': ['moong dal', 'mung dal', 'moong daal', 'yellow moong', 'dhuli moong', 'मूंग दाल', 'मूंग की दाल'],
  'moong-whole': ['whole moong', 'green moong', 'sabut moong', 'साबुत मूंग'],
  'masoor-dal': ['masoor dal', 'masoor', 'red lentils', 'मसूर दाल', 'मसूर'],
  'urad-dal': ['urad dal', 'dhuli urad', 'उड़द दाल'],
  'urad-whole': ['whole urad', 'sabut urad', 'kali dal', 'black urad', 'साबुत उड़द'],
  'kala-chana': ['kala chana', 'black chana', 'black chickpeas', 'काला चना'],
  'kabuli-chana': ['kabuli chana', 'chole', 'chhole', 'chickpeas', 'safed chana', 'काबुली चना', 'छोले'],
  'roasted-chana': ['roasted chana', 'bhuna chana', 'भुना चना'],
  rajma: ['rajma', 'kidney beans', 'राजमा'],
  lobia: ['lobia', 'black eyed beans', 'लोबिया'],
  'dried-peas': ['dried peas', 'safed matar', 'white peas', 'सूखी मटर'],
  maida: ['maida', 'all purpose flour', 'plain flour', 'मैदा'],
  besan: ['besan', 'gram flour', 'chickpea flour', 'बेसन'],
  rava: ['rava', 'sooji', 'suji', 'semolina', 'rawa', 'सूजी', 'रवा'],
  poha: ['poha', 'flattened rice', 'chivda', 'पोहा'],
  vermicelli: ['vermicelli', 'seviyan', 'sevai', 'सेवई'],
  sabudana: ['sabudana', 'sago', 'साबूदाना'],
  sattu: ['sattu', 'सत्तू'],
  cornflour: ['cornflour', 'corn flour', 'cornstarch', 'कॉर्नफ्लोर'],
  'soya-chunks': ['soya chunks', 'soya', 'nutrela', 'सोया'],
  'hakka-noodles': ['noodles', 'hakka noodles', 'नूडल्स'],
  peanuts: ['peanuts', 'peanut', 'moongphali', 'mungfali', 'singdana', 'मूंगफली'],
  makhana: ['makhana', 'fox nuts', 'मखाना'],
  murmura: ['murmura', 'puffed rice', 'muri', 'मुरमुरा'],
  sev: ['sev', 'सेव'],
  papad: ['papad', 'पापड़'],
  tea: ['tea leaves', 'chai patti', 'tea', 'चाय पत्ती'],
  sugar: ['sugar', 'cheeni', 'chini', 'चीनी', 'शक्कर'],
  salt: ['salt', 'namak', 'नमक'],
  tamarind: ['tamarind', 'imli', 'इमली'],
  jaggery: ['jaggery', 'gur', 'gud', 'गुड़'],
  oil: ['oil', 'tel', 'refined oil', 'sunflower oil', 'तेल'],
  'mustard-oil': ['mustard oil', 'sarson ka tel', 'sarson tel', 'सरसों का तेल'],
  'soy-sauce': ['soy sauce', 'soya sauce'],
  turmeric: ['turmeric', 'haldi', 'हल्दी'],
  'red-chilli-powder': ['red chilli powder', 'red chili powder', 'chilli powder', 'lal mirch', 'laal mirch', 'mirchi powder', 'लाल मिर्च'],
  'coriander-powder': ['coriander powder', 'dhaniya powder', 'dhania powder', 'pisa dhaniya', 'धनिया पाउडर', 'पिसा धनिया'],
  'cumin-seeds': ['cumin', 'jeera', 'jira', 'zeera', 'जीरा'],
  'mustard-seeds': ['mustard seeds', 'rai', 'sarson ke dane', 'राई'],
  'garam-masala': ['garam masala', 'गरम मसाला'],
  'chole-masala': ['chole masala', 'chana masala', 'छोले मसाला'],
  'pav-bhaji-masala': ['pav bhaji masala', 'पाव भाजी मसाला'],
  'sambar-powder': ['sambar powder', 'sambar masala', 'सांभर मसाला'],
  'biryani-masala': ['biryani masala', 'बिरयानी मसाला'],
  'black-pepper': ['black pepper', 'pepper', 'kali mirch', 'काली मिर्च'],
  hing: ['hing', 'heeng', 'asafoetida', 'हींग'],
  'kasuri-methi': ['kasuri methi', 'kasoori methi', 'dried fenugreek', 'कसूरी मेथी'],
  milk: ['milk', 'doodh', 'dudh', 'दूध'],
  curd: ['curd', 'dahi', 'yogurt', 'yoghurt', 'दही'],
  paneer: ['paneer', 'cottage cheese', 'पनीर'],
  cream: ['cream', 'malai', 'fresh cream', 'क्रीम', 'मलाई'],
  butter: ['butter', 'makhan', 'makkhan', 'मक्खन'],
  ghee: ['ghee', 'ghi', 'घी'],
  onion: ['onion', 'onions', 'pyaz', 'pyaaz', 'kanda', 'प्याज', 'प्याज़'],
  tomato: ['tomato', 'tomatoes', 'tamatar', 'टमाटर'],
  potato: ['potato', 'potatoes', 'aloo', 'alu', 'batata', 'आलू'],
  ginger: ['ginger', 'adrak', 'अदरक'],
  garlic: ['garlic', 'lehsun', 'lahsun', 'लहसुन'],
  'green-chilli': ['green chilli', 'green chillies', 'green chili', 'hari mirch', 'chilli', 'chillies', 'mirchi', 'हरी मिर्च'],
  'coriander-leaves': ['coriander leaves', 'coriander', 'dhaniya', 'dhania', 'hara dhaniya', 'cilantro', 'हरा धनिया', 'धनिया'],
  'curry-leaves': ['curry leaves', 'curry patta', 'kadi patta', 'करी पत्ता'],
  lemon: ['lemon', 'lime', 'nimbu', 'neembu', 'नींबू'],
  spinach: ['spinach', 'palak', 'पालक'],
  'methi-leaves': ['methi', 'fenugreek leaves', 'मेथी'],
  cauliflower: ['cauliflower', 'gobhi', 'gobi', 'phool gobhi', 'फूलगोभी', 'गोभी'],
  cabbage: ['cabbage', 'patta gobhi', 'band gobhi', 'पत्ता गोभी'],
  capsicum: ['capsicum', 'shimla mirch', 'bell pepper', 'शिमला मिर्च'],
  okra: ['okra', 'bhindi', 'lady finger', 'भिंडी'],
  brinjal: ['brinjal', 'baingan', 'eggplant', 'बैंगन'],
  carrot: ['carrot', 'gajar', 'गाजर'],
  'french-beans': ['french beans', 'beans', 'फ्रेंच बीन्स'],
  lauki: ['lauki', 'bottle gourd', 'ghiya', 'dudhi', 'लौकी'],
  turai: ['turai', 'tori', 'ridge gourd', 'तुरई'],
  tinda: ['tinda', 'टिंडा'],
  'mustard-greens': ['sarson ka saag', 'mustard greens', 'sarson', 'सरसों का साग'],
  cucumber: ['cucumber', 'kheera', 'khira', 'खीरा'],
  mooli: ['mooli', 'radish', 'मूली'],
  shakarkandi: ['sweet potato', 'shakarkandi', 'शकरकंदी'],
  'sweet-corn': ['sweet corn', 'corn', 'bhutta', 'मक्का'],
  banana: ['banana', 'kela', 'केला'],
  apple: ['apple', 'seb', 'सेब'],
  guava: ['guava', 'amrood', 'अमरूद'],
  orange: ['orange', 'santra', 'संतरा'],
  'green-peas': ['frozen peas', 'frozen matar'],
  'fresh-peas': ['peas', 'green peas', 'matar', 'mattar', 'मटर'],
  coconut: ['coconut', 'nariyal', 'नारियल'],
  'idli-dosa-batter': ['idli batter', 'dosa batter', 'batter'],
  'appam-batter': ['appam batter'],
  pav: ['pav', 'paav', 'pao', 'पाव'],
  bread: ['bread', 'double roti', 'ब्रेड'],
  eggs: ['egg', 'eggs', 'anda', 'ande', 'अंडा', 'अंडे'],
  chicken: ['chicken', 'murgh', 'चिकन'],
  fish: ['fish', 'machli', 'macchi', 'मछली'],
  mushroom: ['mushroom', 'mushrooms', 'khumb', 'मशरूम'],
  khakhra: ['khakhra'],
  'til-gajak': ['gajak'],
  'puttu-podi': ['puttu podi', 'puttu flour'],
};

/** Not bought: left out of the grocery list without asking. */
const NOT_BOUGHT = /^(water|paani|pani|पानी|ice|hot water|warm water)$/iu;

const norm = (s: string) =>
  asciiDigits(s).toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ').replace(/\btea ?spoons?\b/g, 'tsp').replace(/\btable ?spoons?\b/g, 'tbsp').trim();

/** Every alias, longest first, with a word-boundary pattern. */
const TABLE: { id: string; alias: string; re: RegExp }[] = Object.entries(ALIASES)
  .flatMap(([id, names]) => names.map((alias) => ({ id, alias })))
  .sort((a, b) => b.alias.length - a.alias.length)
  .map(({ id, alias }) => ({ id, alias, re: new RegExp(`(?<![\\p{L}\\p{M}])${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}])`, 'iu') }));

/** Which catalogue ingredient a line names, if any. "Mustard oil" → mustard-oil, not mustard seeds. */
export function ingredientOf(line: string): string | null {
  const s = norm(line);
  for (const t of TABLE) if (t.re.test(s)) return t.id;
  return null;
}

/** Water, ice: in recipes, never on a shopping list. */
export function isNotBought(line: string): boolean {
  const name = norm(line).replace(/^[\d\s./½¼¾⅓⅔⅛-]+/u, '').replace(/^(cups?|glass(es)?|litres?|l|ml|katoris?)\s+/, '').replace(/\s*\(.*\)$/, '').trim();
  return NOT_BOUGHT.test(name);
}

// ─── Amounts ────────────────────────────────────────────────────────────────────────────────

type Kind = 'grain' | 'flour' | 'light' | 'powder' | 'seed' | 'liquid' | 'leaf' | 'veg' | 'dairy' | 'other';

const KIND: Record<string, Kind> = {
  atta: 'flour', 'makki-atta': 'flour', maida: 'flour', besan: 'flour', cornflour: 'flour', sattu: 'flour', 'puttu-podi': 'flour',
  poha: 'light', murmura: 'light', makhana: 'light', 'kasuri-methi': 'light', 'soya-chunks': 'light', vermicelli: 'light', 'hakka-noodles': 'light', sev: 'light',
  turmeric: 'powder', 'red-chilli-powder': 'powder', 'coriander-powder': 'powder', 'garam-masala': 'powder', 'chole-masala': 'powder',
  'pav-bhaji-masala': 'powder', 'sambar-powder': 'powder', 'biryani-masala': 'powder', hing: 'powder', 'black-pepper': 'seed', tea: 'powder',
  'cumin-seeds': 'seed', 'mustard-seeds': 'seed',
  oil: 'liquid', 'mustard-oil': 'liquid', ghee: 'liquid', milk: 'liquid', cream: 'liquid', 'soy-sauce': 'liquid',
  'coriander-leaves': 'leaf', 'curry-leaves': 'leaf', spinach: 'leaf', 'methi-leaves': 'leaf', 'mustard-greens': 'leaf',
  curd: 'dairy', paneer: 'dairy', butter: 'dairy',
};
/** Grams per ml when a solid is measured by volume. */
const DENSITY: Record<Kind, number> = { grain: 0.85, flour: 0.5, light: 0.3, powder: 0.6, seed: 0.6, liquid: 1, leaf: 0.12, veg: 0.6, dairy: 1, other: 0.7 };
const DENSITY_OF: Record<string, number> = { salt: 1.2, sugar: 0.85, rava: 0.7, peanuts: 0.6, jaggery: 0.8, tamarind: 0.6 };

/** Millilitres per unit. A katori is a small bowl; a glass a tumbler. */
const VOLUME: [RegExp, number][] = [
  [/^(cups?|कप)/iu, 240], [/^(glass(es)?|गिलास)/iu, 250], [/^(katoris?|bowls?|कटोरी)/iu, 150],
  [/^(tbsps?|tablespoons?|tbl?s?p?|badi? (chammach|chamach|spoon)|बड़ा चम्मच|बड़े चम्मच)/iu, 15],
  [/^(tsps?|teaspoons?|chhoti? (chammach|chamach|spoon)|chammach|chamach|chamchi|spoons?|छोटा चम्मच|चम्मच)/iu, 5],
  [/^(litres?|liters?|ltrs?|l|लीटर)(?![\p{L}])/iu, 1000], [/^(mls?|मिलीलीटर)(?![\p{L}])/iu, 1],
];
const WEIGHT: [RegExp, number][] = [
  [/^(kgs?|kilos?|किलो)(?![\p{L}])/iu, 1000], [/^(grams?|gms?|gm|g|ग्राम)(?![\p{L}])/iu, 1],
];

/** One of a thing, as bought, in grams: a medium onion, a green chilli. */
const EACH_G: Record<string, number> = {
  onion: 100, tomato: 100, potato: 150, 'green-chilli': 5, garlic: 5, ginger: 10, carrot: 80, capsicum: 120, cauliflower: 600, cabbage: 700,
  brinjal: 200, lauki: 700, cucumber: 200, mooli: 200, shakarkandi: 200, 'sweet-corn': 150, paneer: 200, 'curry-leaves': 0.3, tinda: 60,
  guava: 150, orange: 180, okra: 12, 'french-beans': 8, turai: 200, mushroom: 15,
};
const BUNCH_G: Record<string, number> = { 'coriander-leaves': 50, spinach: 250, 'methi-leaves': 200, 'mustard-greens': 500, 'curry-leaves': 5 };
const SIZE: [RegExp, number][] = [[/^(small|chhota|chhoti|chote|छोटा|छोटी)\s+/iu, 0.6], [/^(large|big|bada|badi|bade|बड़ा|बड़ी)\s+/iu, 1.5], [/^(medium)\s+/iu, 1]];

/**
 * How much of `id` a line asks for, in the item's base unit. Null when it has no amount ("Salt to
 * taste", "Hing") or one we can't turn into grams ("1 packet").
 */
export function quantityOf(line: string, id: string, unit: 'g' | 'ml' | 'piece'): number | null {
  if (isAsNeeded(line)) return null;
  const f = findAmount(line);
  if (!f) return null;
  const value = f.to !== undefined ? (f.value + f.to) / 2 : f.value;
  let rest = norm(asciiDigits(line).slice(f.end)).replace(/^of\s+/, '');
  let size = 1;
  for (const [re, k] of SIZE) if (re.test(rest)) { size = k; rest = rest.replace(re, ''); break; }

  for (const [re, g] of WEIGHT) if (re.test(rest)) {
    const grams = value * g;
    return unit === 'piece' ? null : grams; // ml items bought by weight: close enough at 1 g/ml
  }
  for (const [re, ml] of VOLUME) if (re.test(rest)) {
    const v = value * ml;
    if (unit === 'ml') return v;
    if (unit === 'piece') return null;
    const kind = KIND[id] ?? (/(dal|rice|chana|rajma|moong|urad|masoor|lobia|peas)/.test(id) ? 'grain' : 'other');
    return v * (DENSITY_OF[id] ?? DENSITY[kind]);
  }
  if (/^(bunch(es)?|gaddi|gaddis|गड्डी|handfuls?|mutthi|मुट्ठी)(?![\p{L}])/iu.test(rest)) {
    const g = BUNCH_G[id];
    if (/^(handfuls?|mutthi|मुट्ठी)/iu.test(rest)) return unit === 'g' ? value * (g ? g / 2 : 30) : null;
    return unit === 'g' && g ? value * g : null;
  }
  if (/^(inch(es)?|इंच)(?![\p{L}])/iu.test(rest)) return id === 'ginger' ? value * 10 : null;
  if (/^(cloves?|pods?|kali|कली)(?![\p{L}])/iu.test(rest)) return id === 'garlic' ? value * 5 : null;
  if (/^(packets?|packs?|pkts?)(?![\p{L}])/iu.test(rest)) return null;
  if (/^(pinch(es)?)(?![\p{L}])/iu.test(rest)) return unit === 'g' ? value * 0.3 : null;
  // A count: "2 onions", "3 eggs", "10 curry leaves"
  if (unit === 'piece') return value;
  const each = EACH_G[id];
  return each ? value * each * size : null;
}
