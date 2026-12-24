/**
 * From an ingredient and an amount to a product Instamart sells: which search results are really that
 * ingredient, how much is in a pack, and the cheapest whole packs that cover what is needed. Pure.
 *
 * The words come from how Indian grocery listings are written, not from live results: ESTIMATES until
 * they have been checked against real searches.
 */
import type { BaseUnit } from '@mealapp/data';

export interface Variation {
  spinId: string;
  skuId: string;
  quantityDescription: string;
  displayName?: string;
  brandName?: string;
  price: { mrp?: number; offerPrice: number };
  isInStockAndAvailable: boolean;
  sla?: { value: string; unit: string };
  vegClassifier?: string;
  maxQuantity?: number;
}
export interface SearchProduct {
  displayName: string;
  brand?: string;
  inStock?: boolean;
  isAvail?: boolean;
  variations: Variation[];
}

export interface Want {
  id: string;
  name: string;
  unit: BaseUnit;
  /** What must be covered, in `unit`. */
  amount: number;
}

export interface Match {
  spin_id: string;
  sku_id: string;
  /** The product, as Instamart names it. */
  name: string;
  /** One pack, as Instamart writes it: "500 g". */
  pack: string;
  count: number;
  /** All the packs, paise. */
  paise: number;
  mins: number | null;
}

interface Rule {
  /** What to search for. */
  q: string;
  /** The product's name must have this. */
  is: RegExp;
  /** And none of this. */
  not?: RegExp;
}

/** Things made from an ingredient, not the ingredient. */
const MADE = /chips|crisps|pickle|achar|sauce|ketchup|puree|juice|soup|biscuit|cookie|namkeen|bhujia|instant|ready to|cooked|frozen|candy|seed(s|ling)?\b|dried|dehydrated|flakes|shampoo|soap|\boil\b|snack|noodle|pasta|cake|ice ?cream|combo|kit\b|baby/i;
const POWDER = /powder|masala|paste/i;
const FRESH = new RegExp(`${MADE.source}|${POWDER.source}|peeled|chopped|sliced|diced|cut\\b`, 'i');
const DAL = /chilka|flour|besan|papad|vadi|wadi|mix\b|cooker|namkeen|fried|roasted|snack|instant|ready to|sprout|chips|combo/i;
const SPICE = /pickle|chips|sauce|namkeen|biscuit|combo|papad|soap|\boil\b/i;
const fresh = (q: string, is: RegExp, not?: RegExp): Rule => ({ q, is, not: not ? new RegExp(`${FRESH.source}|${not.source}`, 'i') : FRESH });
const dal = (q: string, is: RegExp, not?: RegExp): Rule => ({ q, is, not: not ? new RegExp(`${DAL.source}|${not.source}`, 'i') : DAL });
const spice = (q: string, is: RegExp, not?: RegExp): Rule => ({ q, is, not: not ? new RegExp(`${SPICE.source}|${not.source}`, 'i') : SPICE });

const RULES: Readonly<Record<string, Rule>> = {
  // Atta, rice, grains
  atta: { q: 'whole wheat atta', is: /atta|wheat flour/i, not: /multi ?grain|noodle|biscuit|makki|maize|bajra|jowar|ragi|kuttu|singhara|besan|maida|sugar|cookie|ladoo|gluten|bread|pasta/i },
  'makki-atta': { q: 'makki atta', is: /makki|makka|maize (flour|atta)|corn atta/i, not: /corn ?flour|starch|noodle|poha|chips/i },
  rice: { q: 'sona masoori rice', is: /rice/i, not: /basmati|flour|poha|flakes|puffed|bran|noodle|idli|dosa|brown|red rice|black|vermicelli|papad|cooked|instant|kheer|paper/i },
  'basmati-rice': { q: 'basmati rice', is: /basmati/i, not: /brown|flour|cooked|instant|ready|masala|biryani (kit|mix)/i },
  maida: { q: 'maida', is: /maida|refined (wheat )?flour/i, not: /biscuit|noodle|papdi|bread/i },
  'puttu-podi': { q: 'puttu podi', is: /puttu/i, not: /maker|instant mix|kudam/i },
  poha: { q: 'poha', is: /poha|flattened rice|beaten rice|aval/i, not: /chivda|chiwda|instant|ready|mix\b|namkeen|cup|cutlet|corn/i },
  rava: { q: 'sooji rava', is: /sooji|suji|rava|semolina/i, not: /idli mix|dosa mix|instant|vermicelli|pasta|rusk|ready|cake|upma mix/i },
  besan: { q: 'besan', is: /besan|gram flour/i, not: /ladoo|laddu|namkeen|sev|mix\b|soap|face|chilla|barfi/i },
  sabudana: { q: 'sabudana', is: /sabudana|sago/i, not: /papad|chips|vada|mix\b|namkeen|chivda|khichdi/i },
  sattu: { q: 'sattu', is: /sattu/i, not: /drink|instant|shake|paratha|litti/i },
  cornflour: { q: 'corn flour', is: /corn ?(flour|starch)/i, not: /makki|snack|custard/i },
  'kuttu-atta': { q: 'kuttu atta', is: /kuttu|buckwheat/i, not: /noodle|cookie/i },
  'samak-rice': { q: 'samak rice', is: /samak|sama ?(rice|chawal)|barnyard|bhagar|vrat (ke )?chawal/i },
  vermicelli: { q: 'vermicelli', is: /vermicelli|semiya|seviyan|sevai/i, not: /kheer|instant|rice vermicelli|ready|mix\b/i },
  'hakka-noodles': { q: 'hakka noodles', is: /hakka/i, not: /masala|cup|instant|sauce|frozen/i },
  // Dals and beans
  'toor-dal': dal('toor dal', /toor|tur\b|arhar/i),
  'chana-dal': dal('chana dal', /chana dal/i),
  'moong-dal': dal('moong dal', /moong (dal|mogar)|yellow moong|mung dal/i, /whole|sabut|green/i),
  'moong-whole': dal('green moong whole', /moong|mung/i, /\bdal\b(?!.*(whole|sabut))|mogar|split|dhuli|yellow/i),
  'urad-dal': dal('urad dal', /urad/i, /whole black|sabut|black gram whole|split black/i),
  'urad-whole': dal('urad whole black', /urad|black gram/i, /dhuli|white|split|washed|gota/i),
  'masoor-dal': dal('masoor dal', /masoor|red lentil/i, /whole|sabut|black|brown/i),
  'kala-chana': dal('kala chana', /kala chana|black chana|brown chana|black chickpea|desi chana/i, /\bdal\b/i),
  'kabuli-chana': dal('kabuli chana', /kabuli|chickpea|chole chana|white chana/i, /masala|black|kala/i),
  'roasted-chana': { q: 'roasted chana', is: /roasted (chana|bengal gram|gram)|bhuna chana|chana.*roasted/i, not: /masala|pudina|flavou?r|\bdal\b|sattu|peri|jaggery/i },
  rajma: dal('rajma', /rajma|kidney bean/i, /masala|curry/i),
  'dried-peas': dal('white peas dried', /white (peas|matar|vatana)|safed (matar|vatana)|dried? (white )?(peas|matar)|dry peas/i, /green|frozen/i),
  matki: dal('matki', /matki|moth/i),
  lobia: dal('lobia', /lobia|chawli|black.?eyed|cowpea|raungi/i, /long bean|fresh/i),
  'soya-chunks': { q: 'soya chunks', is: /soya (chunk|nugget|bari|wadi)|nutrela|meal maker/i, not: /granules|mini|chaap|snack|ready|curry/i },
  // Dry goods
  peanuts: { q: 'raw peanuts', is: /peanut|groundnut|moongphali|mungfali/i, not: /butter|roasted|salted|masala|chikki|coated|\boil\b|chutney|namkeen|bar\b|peri/i },
  makhana: { q: 'makhana', is: /makhana|fox ?nut|lotus seed/i, not: /masala|peri|roasted|flavou?r|cheese|pudina|cream|onion|salted|snack|kheer|chips/i },
  murmura: { q: 'murmura puffed rice', is: /murmura|puffed rice|muri\b|kurmura|laiya/i, not: /laddu|ladoo|chivda|masala|bhel mix|chikki/i },
  sev: { q: 'nylon sev', is: /\bsev\b/i, not: /tameta|puri|kit|combo/i },
  papad: { q: 'urad papad', is: /papad|appalam/i, not: /khakhra|roaster|maker|rice|sabudana|chips|fryum|kheecha/i },
  khakhra: { q: 'khakhra', is: /khakhra|khakra/i, not: /combo|cheese|chocolate/i },
  'til-gajak': { q: 'til gajak', is: /gajak|til (chikki|patti|revdi)|rewri|revdi/i },
  jaggery: { q: 'jaggery', is: /jaggery|\bgud\b|\bgur\b|bellam|vellam/i, not: /chana|chikki|cookie|tea|\bbar\b|cubes? masala|sesame/i },
  sugar: { q: 'sugar', is: /sugar/i, not: /free|brown|sugarcane|stevia|cookie|less|icing|candy|jaggery|substitute|scrub|coated|sachet/i },
  salt: { q: 'iodised salt', is: /salt/i, not: /black|rock|pink|sendha|kala|lite|low sodium|salted|bath|epsom|lemon|chips|butter|himalayan/i },
  tea: { q: 'tea powder', is: /\btea\b|chai/i, not: /green|bags?\b|iced|lemon|instant|premix|masala|herbal|kettle|cup|coffee|biscuit|rusk|flask|matcha|tulsi/i },
  tamarind: { q: 'tamarind', is: /tamarind|imli/i, not: /candy|paste|chutney|sauce|puree|concentrate/i },
  posto: { q: 'khus khus poppy seeds', is: /khus ?khus|poppy|posto|khas ?khas|gasagasa/i, not: /syrup|sharbat|grass/i },
  // Oils, sauces, spices
  oil: { q: 'refined sunflower oil', is: /oil/i, not: /mustard|olive|coconut|sesame|gingelly|til\b|castor|hair|massage|groundnut|ghee|essential|spray|baby|almond|diya|pooja|palm/i },
  'mustard-oil': { q: 'mustard oil', is: /mustard oil|sarso?n? (ka )?(tel|oil)|kachi ghani/i, not: /hair|massage|pickle|groundnut|soy/i },
  'soy-sauce': { q: 'soy sauce', is: /soya? sauce/i, not: /combo|chilli/i },
  'mustard-paste': { q: 'kasundi mustard', is: /kasundi|mustard (paste|sauce)/i, not: /oil|honey|chicken|mayo/i },
  turmeric: spice('turmeric powder', /turmeric|haldi/i, /whole|fresh|raw|milk|latte|capsule|face|curcumin/i),
  'red-chilli-powder': spice('red chilli powder', /(red )?chill?i powder|lal mirch|mirchi powder|kashmiri mirch/i, /whole|flakes|green/i),
  'coriander-powder': spice('coriander powder', /coriander powder|dhaniya powder|dhania powder/i, /cumin|jeera/i),
  'cumin-seeds': spice('jeera whole', /jeera|cumin/i, /powder|rice|kala|black|shahi|soda|masala|drink|biscuit|cookie|water|roasted/i),
  'mustard-seeds': spice('mustard seeds', /mustard|\brai\b|sarson|rye/i, /paste|sauce|saag|leaves|powder|kasundi|yellow/i),
  'garam-masala': spice('garam masala', /garam masala/i, /whole|noodle|oats/i),
  'chole-masala': spice('chole masala', /(chole|chhole|chana|channa) masala/i, /ready|canned|tin\b|instant|curry/i),
  'pav-bhaji-masala': spice('pav bhaji masala', /pav bhaji/i, /ready|instant|frozen|kit|butter/i),
  'sambar-powder': spice('sambar powder', /sambh?ar/i, /ready|instant|mix|rice|paste|dal|vada/i),
  'biryani-masala': spice('biryani masala', /biri?yani/i, /ready|instant|rice|kit|frozen|paste|chicken biryani \(/i),
  'black-pepper': spice('black pepper whole', /black pepper|kali mirch|peppercorn/i, /grinder|cashew|salt|crackers?/i),
  hing: spice('hing', /hing\b|asafoetida/i, /goli|churan|candy/i),
  'kasuri-methi': spice('kasuri methi', /kasuri|kasoori|dried? (methi|fenugreek)/i, /khakhra|mathri/i),
  // Dairy
  milk: { q: 'toned milk', is: /milk/i, not: /powder|shake|butter ?milk|chocolate|badam|flavou?r|condensed|almond|soy|oat|coconut|protein|cookie|biscuit|bread|bar\b|kesar|rose|skimmed|kids|bath|body|lotion|peda|cake|coffee/i },
  curd: { q: 'curd dahi', is: /curd|dahi/i, not: /greek|flavou?r|mishti|chaas|butter ?milk|\blassi|vada|rice|chilli|mango|strawberry|blueberry|probiotic drink|raita/i },
  paneer: { q: 'paneer', is: /paneer/i, not: /tikka|masala|makhani|paratha|roll|momo|pakoda|frozen|kulcha|spread|butter|curry|sandwich|pizza|samosa|flavou?r|marinated|bhurji|tofu/i },
  cream: { q: 'fresh cream', is: /cream/i, not: /ice|biscuit|cookie|cheese|sour|whipp|shaving|face|body|onion|wafer|cone|cake|roll|spread|\bhand\b|chocolate|vegetable/i },
  butter: { q: 'butter', is: /butter/i, not: /peanut|almond|butter ?milk|cookie|biscuit|scotch|body|naan|popcorn|garlic|garlick?y|paneer|lip|margarine|cocoa|croissant|beans|chicken|knife|paper|murukku|khari|rusk|unsalted/i },
  ghee: { q: 'ghee', is: /ghee/i, not: /biscuit|laddu|ladoo|roast|mysore|diya|cookie|rice|soan|batti|khakhra|sweet/i },
  'idli-dosa-batter': { q: 'idli dosa batter', is: /batter/i, not: /appam|vada|ragi|oats|adai|pesarattu|bottle|cake|dhokla|millet|quinoa/i },
  'appam-batter': { q: 'appam batter', is: /appam/i, not: /\bpan\b|maker|mix|frozen|chatti/i },
  // Vegetables and fruit
  onion: fresh('onion', /onion|pyaz|pyaaz/i, /spring|white|sambar|shallot|small|ring/i),
  tomato: fresh('tomato', /tomato|tamatar/i, /cherry|green|sun.?dried/i),
  potato: fresh('potato', /potato|aloo/i, /sweet|baby|wedges|smiles|fries|tikki|paratha|bhaji/i),
  ginger: fresh('ginger', /ginger|adrak/i, /garlic|\bale\b|\btea\b|lemon|mango/i),
  garlic: fresh('garlic', /garlic|lahsun/i, /ginger|bread|spring|mayo|dip|black/i),
  'green-chilli': fresh('green chilli', /chilli|chili|mirch/i, /red|bhavnagri|stuffed|\bbajji\b|capsicum|bell|shimla/i),
  'coriander-leaves': fresh('coriander leaves', /coriander|dhaniya|dhania|kothimbir|cilantro/i, /chutney|vadi|whole/i),
  'curry-leaves': fresh('curry leaves', /curry (leaves|leaf)|kadi ?patta|karive/i),
  lemon: fresh('lemon', /lemon|nimbu|nimboo/i, /grass|\btea\b|drink|soda|water|squeezer|mint|dish ?wash|honey|leaves/i),
  spinach: fresh('palak', /palak|spinach/i, /baby|paneer|paratha|malabar/i),
  'methi-leaves': fresh('methi leaves', /methi|fenugreek/i, /kasuri|kasoori|thepla|khakhra|whole|mathri|dana|paratha|micro/i),
  cauliflower: fresh('cauliflower', /cauliflower|gobh?i/i, /patta|cabbage|manchurian|paratha|broccoli|florets/i),
  cabbage: fresh('cabbage', /cabbage|patta gobh?i/i, /red|purple|chinese|napa|kimchi/i),
  capsicum: fresh('green capsicum', /capsicum|shimla mirch|bell pepper/i, /red|yellow|mix|tri/i),
  okra: fresh('bhindi', /bhindi|okra|lad(y|ies).?s? ?finger/i, /kurkuri/i),
  brinjal: fresh('brinjal', /brinjal|baingan|eggplant|aubergine/i, /bharta mix/i),
  carrot: fresh('carrot', /carrot|gajar/i, /baby|halwa|purple|black/i),
  'french-beans': fresh('french beans', /beans/i, /cluster|broad|kidney|baked|long|soy|coffee|jelly|sprout|sem\b|gawar|black|white/i),
  lauki: fresh('lauki bottle gourd', /lauki|bottle ?gourd|ghiya|doodhi|dudhi/i, /halwa/i),
  turai: fresh('turai ridge gourd', /turai|tori\b|ridge ?gourd|sponge ?gourd|torai/i),
  'mustard-greens': fresh('sarson saag leaves', /sarson|mustard (leaves|greens)/i, /tel\b|canned|tin\b/i),
  tinda: fresh('tinda', /tinda|round gourd|apple gourd|indian round/i),
  cucumber: fresh('cucumber', /cucumber|kheera|kakdi/i, /raita|face|water|gel|mask/i),
  mooli: fresh('mooli white radish', /mooli|radish/i, /paratha|red|leaves/i),
  mushroom: fresh('button mushroom', /mushroom/i, /oyster|shiitake|portobello|enoki|cream/i),
  shakarkandi: fresh('sweet potato', /sweet ?potato|shakarkand/i, /fries/i),
  'green-peas': { q: 'frozen green peas', is: /peas|matar/i, not: /dried|dry|white|snow|sugar snap|paneer|namkeen|roasted|masala|chips|split|wasabi|kachori|mix/i },
  'fresh-peas': fresh('green peas', /peas|matar|matter/i, /white|snow|snap|paneer|kachori/i),
  'sweet-corn': fresh('sweet corn', /sweet ?corn|corn cob|american corn/i, /baby|pop|flour|cup/i),
  coconut: fresh('coconut', /coconut|nariyal/i, /water|milk|tender|desiccated|chutney|sugar|\bbar\b|broom|scraper/i),
  banana: fresh('banana', /banana|kela|yelakki|robusta/i, /raw|leaf|stem|flower|shake|bread|wafers|plantain|red/i),
  apple: fresh('apple', /apple/i, /pine ?apple|custard|cider|vinegar|jam|gourd|green|rose|wood|cinnamon|wax|water|drink/i),
  guava: fresh('guava', /guava|amrood|peru\b/i, /drink|jam|jelly/i),
  orange: fresh('orange', /orange|santra|kinnow|malta/i, /drink|marmalade|squash|peel|face|tang|jam/i),
  // Bakery
  bread: { q: 'bread', is: /bread/i, not: /crumb|garlic|stick|pav|bun|pizza|maker|knife|spread|butter|roll|pakoda|kulcha|naan|banana|cake|toaster|sourdough|rusk|jam|box/i },
  pav: { q: 'pav', is: /\bpav\b|\bpao\b/i, not: /bhaji|masala|mix|vada/i },
  // Eggs, meat and fish
  eggs: { q: 'eggs', is: /\beggs?\b/i, not: /noodle|tray|boiler|eggless|curry|egg.?free|mayo|quail|duck|boiled|liquid|roll|kinder|chocolate|powder|plant|biryani|beater|bhurji/i },
  chicken: { q: 'chicken curry cut', is: /chicken/i, not: /breast|boneless|keema|mince|leg|drumstick|wing|liver|gizzard|sausage|nugget|kebab|tikka|masala|soup|salami|popcorn|frozen|ready|marinated|noodle|lollipop|momo|seekh|curry paste|cooked|bone broth|\bdogs?\b|\bcats?\b|\bpets?\b/i },
  'chicken-keema': { q: 'chicken keema', is: /chicken.*(keema|mince)|(keema|mince).*chicken/i, not: /ready|samosa|paratha|cooked|\bdogs?\b|\bcats?\b/i },
  fish: { q: 'rohu fish curry cut', is: /rohu|catla|katla|fish|basa|surmai|pomfret/i, not: /finger|fry|fried|oil|sauce|tikka|dry|dried|\bfood\b|frozen|masala|pickle|\bcats?\b|\bdogs?\b|tuna|canned|cutlet|aquarium/i },
  mutton: { q: 'mutton curry cut', is: /mutton|goat|lamb/i, not: /keema|mince|boneless|liver|masala|paya|kebab|ready|soup|chops|\bdogs?\b|cooked|sausage/i },
  prawns: { q: 'prawns cleaned', is: /prawn|shrimp/i, not: /pickle|dry|dried|chips|fried|tempura|masala|cracker|cooked|curry|balchao/i },
};

export const searchFor = (w: Pick<Want, 'id' | 'name'>): string => RULES[w.id]?.q ?? w.name.toLowerCase();

/** Never offered for a vegetable, a dal or a spice, whatever its name says. */
const MEAT: ReadonlySet<string> = new Set(['eggs', 'chicken', 'chicken-keema', 'fish', 'mutton', 'prawns']);

// ─── How much is in a pack ────────────────────────────────────────────────────────────────────

/** One piece or bunch in grams, for things listed "1 piece": cautious estimates. */
const PIECE_G: Readonly<Record<string, number>> = {
  cauliflower: 500, cabbage: 600, lauki: 600, 'methi-leaves': 200, 'coriander-leaves': 80, spinach: 200, 'mustard-greens': 250, 'curry-leaves': 25,
  brinjal: 250, cucumber: 180, mooli: 200, capsicum: 100, carrot: 70, onion: 80, potato: 90, tomato: 80, shakarkandi: 150, 'sweet-corn': 200, guava: 150, orange: 150,
};
/** The same for things counted in pieces but sold by weight. */
const GRAMS_EACH: Readonly<Record<string, number>> = { lemon: 45, banana: 130, apple: 170, coconut: 450, bread: 25, papad: 12.5, pav: 40 };

const N = '(\\d+(?:\\.\\d+)?)';
const W = '(kgs?|kilograms?|g|gms?|grams?|ml|l|lt|ltrs?|lit(?:re|er)s?)';
const COUNT = '(?:pcs?|pieces?|nos?|units?|eggs?|slices?|bunch(?:es)?|n)';
const inBase = (n: number, u: string): number => (/^(k|l)/.test(u) ? n * 1000 : n);

/** The amount in a pack, in the ingredient's own unit. Null when the listing doesn't say in a way we can use. */
export function amountIn(text: string, want: Pick<Want, 'id' | 'unit'>): number | null {
  const t = text.toLowerCase().replace(/(\d),(\d{3})/g, '$1$2').replace(/[×*]/g, 'x');
  const weight = (): number | null => {
    const times = t.match(new RegExp(`${N}\\s*x\\s*${N}\\s*${W}\\b`)) ?? null;
    if (times) return Number(times[1]) * inBase(Number(times[2]), times[3]!);
    const range = t.match(new RegExp(`${N}\\s*${W}?\\s*(?:-|to)\\s*${N}\\s*${W}\\b`));
    if (range) return inBase(Number(range[1]), range[2] ?? range[4]!); // the least it can be
    const one = t.match(new RegExp(`${N}\\s*${W}\\b(?:\\s*x\\s*${N})?`));
    return one ? inBase(Number(one[1]), one[2]!) * Number(one[3] ?? 1) : null;
  };
  const count = (): number | null => {
    const packOf = t.match(new RegExp(`(?:pack|set|box|tray)s? of ${N}`));
    if (packOf) return Number(packOf[1]);
    const c = t.match(new RegExp(`${N}(?:\\s*-\\s*\\d+)?\\s*${COUNT}\\b`));
    return c ? Number(c[1]) : null;
  };
  const w = weight();
  const n = count();
  if (want.unit === 'piece') {
    if (n) return n;
    const each = GRAMS_EACH[want.id];
    return w && each ? Math.max(1, Math.floor(w / each)) : null;
  }
  if (w) return w;
  const each = PIECE_G[want.id];
  return n && each ? n * each : null;
}

// ─── Choosing ─────────────────────────────────────────────────────────────────────────────────

/** A pack a little short of the need is close enough: nobody buys a second kilo for 50 g. */
const ENOUGH = 0.92;
/** More than this many times the need is waste, unless nothing smaller is sold. */
const TOO_MUCH = 2.2;
const MAX_PACKS = 12;
/** Search results get less like the search further down. */
const LOOK_AT = 20;

const minutes = (s: Variation['sla']): number | null => {
  const n = Number.parseInt(s?.value ?? '', 10);
  return n > 0 && /^m|^$/i.test(s?.unit ?? '') ? n : null;
};

export function pick(want: Want, products: readonly SearchProduct[]): Match | null {
  const rule = RULES[want.id];
  if (!rule || !(want.amount > 0)) return null;
  const options: (Match & { much: number })[] = [];
  for (const p of products.slice(0, LOOK_AT)) {
    if (p.inStock === false || p.isAvail === false) continue;
    for (const v of p.variations ?? []) {
      const name = (v.displayName || p.displayName || '').trim();
      // Brands don't count against it ("Mother Dairy Fresh Cream"), but both names must fit.
      if (!v.isInStockAndAvailable || !rule.is.test(name) || rule.not?.test(name) || rule.not?.test(p.displayName ?? '')) continue;
      if (!MEAT.has(want.id) && /non|egg/i.test(v.vegClassifier ?? '')) continue;
      if (!v.spinId || !v.skuId || !(v.price?.offerPrice > 0)) continue;
      const size = amountIn(v.quantityDescription ?? '', want) ?? amountIn(name, want);
      if (!size) continue;
      const count = Math.max(1, Math.ceil((want.amount * ENOUGH) / size));
      if (count > Math.min(MAX_PACKS, v.maxQuantity ?? MAX_PACKS)) continue;
      options.push({
        spin_id: v.spinId, sku_id: v.skuId, name, pack: v.quantityDescription, count,
        paise: Math.round(v.price.offerPrice * 100) * count, mins: minutes(v.sla), much: (size * count) / want.amount,
      });
    }
  }
  if (!options.length) return null;
  const sensible = options.filter((o) => o.much <= TOO_MUCH);
  const least = Math.min(...options.map((o) => o.much));
  // Only big packs on sale: the smallest of them, not the best value.
  const from = sensible.length ? sensible : options.filter((o) => o.much <= least * 1.05);
  const { much: _much, ...best } = from.reduce((a, b) => (b.paise < a.paise ? b : a));
  return best;
}
