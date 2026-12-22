/**
 * Amounts in a recipe line as people write them: "2", "1.5", "1/2", "½", "1 1/2", "1½", "2-3",
 * "२ कप", "aadha", "dedh", "ढाई". Scaling changes only the amount at the start of an ingredient line
 * (or after "Rice - "), never one inside a step: a step that has one gets a note instead.
 */

const DEVANAGARI = '०१२३४५६७८९';
/** Devanagari digits to ASCII, so "२ कप" reads like "2 कप". */
export const asciiDigits = (s: string) => s.replace(/[०-९]/g, (d) => String(DEVANAGARI.indexOf(d)));

const GLYPH: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };
const GLYPHS = '½¼¾⅓⅔⅛';

/** Number words in English, Hinglish and Hindi. "paav" (a quarter) counts only before a unit. */
const WORDS: Record<string, number> = {
  half: 0.5, aadha: 0.5, adha: 0.5, aada: 0.5, 'आधा': 0.5, 'आधी': 0.5,
  dedh: 1.5, dedhh: 1.5, 'डेढ़': 1.5, 'डेढ': 1.5,
  dhai: 2.5, dhaai: 2.5, 'ढाई': 2.5,
  sawa: 1.25, 'सवा': 1.25,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5,
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5,
};
const QUARTER_WORDS = ['paav', 'pao', 'pav', 'पाव'];

/** Units that follow an amount. Used to tell "2 cups" from "2 whistles". */
export const UNIT_WORDS = [
  'cups?', 'tbsps?', 'tsps?', 'tablespoons?', 'teaspoons?', 'tbl?s?p?', 'kgs?', 'kilos?', 'grams?', 'gms?', 'g', 'mls?', 'litres?', 'liters?', 'ltrs?', 'l',
  'katoris?', 'bowls?', 'glass(?:es)?', 'pinch(?:es)?', 'spoons?', 'chammach', 'chamach', 'chamchi', 'inch(?:es)?', 'cloves?', 'pods?', 'bunch(?:es)?',
  'handfuls?', 'mutthi', 'packets?', 'sprigs?', 'pieces?', 'pcs?',
  'कप', 'चम्मच', 'ग्राम', 'किलो', 'कटोरी', 'गिलास', 'लीटर', 'चुटकी', 'मुट्ठी', 'इंच', 'कली', 'गड्डी',
];
const UNIT_RE = new RegExp(`^(?:${UNIT_WORDS.join('|')})(?![\\p{L}])`, 'iu');

export interface Found {
  /** Where the amount starts and ends in the line. */
  start: number;
  end: number;
  value: number;
  /** The top of a range: "2-3 chillies". */
  to?: number;
}

const SINGLE_RE = new RegExp(
  // 1 1/2 | 1½ | 1/2 | ½ | 1.5
  String.raw`^(?:(\d+)\s+(\d+)\s*/\s*(\d+)|(\d+)\s*([${GLYPHS}])|(\d+)\s*/\s*(\d+)|([${GLYPHS}])|(\d+(?:\.\d+)?))`,
  'u',
);
/** The top of a range after the first number: "-3", " to 3", " se 3". */
const RANGE_RE = /^\s*(?:-|–|to\b|se\b)\s*(?:(\d+)\s*\/\s*(\d+)|(\d+(?:\.\d+)?))/u;

function readNumber(s: string): { value: number; to?: number; length: number } | null {
  const m = SINGLE_RE.exec(s);
  if (m) {
    let value: number;
    if (m[1]) value = +m[1] + +m[2]! / +m[3]!;
    else if (m[4]) value = +m[4] + GLYPH[m[5]!]!;
    else if (m[6]) value = +m[6] / +m[7]!;
    else if (m[8]) value = GLYPH[m[8]]!;
    else value = +m[9]!;
    if (!Number.isFinite(value) || value <= 0) return null;
    const r = RANGE_RE.exec(s.slice(m[0].length));
    const to = r ? (r[1] ? +r[1] / +r[2]! : +r[3]!) : undefined;
    if (r && to !== undefined && Number.isFinite(to) && to > value) return { value, to, length: m[0].length + r[0].length };
    return { value, length: m[0].length };
  }
  const w = /^([\p{L}\p{M}]+)/u.exec(s);
  if (!w) return null;
  const word = w[1]!.toLowerCase();
  const after = s.slice(w[1]!.length).trimStart();
  // "do" is also an ordinary word ("do this"): an amount only before a unit
  if (word === 'do' && !UNIT_RE.test(after)) return null;
  if (WORDS[word] !== undefined) return { value: WORDS[word]!, length: w[1]!.length };
  if (QUARTER_WORDS.includes(word) && /^(kg|kilo|किलो)/iu.test(after)) return { value: 0.25, length: w[1]!.length };
  return null;
}

/** The amount an ingredient line is measured by: at its start, or after a dash or colon ("Rice - 2 cups"). */
export function findAmount(line: string): Found | null {
  const s = asciiDigits(line);
  const lead = /^\s*/.exec(s)![0].length;
  const first = readNumber(s.slice(lead));
  if (first) return { start: lead, end: lead + first.length, value: first.value, ...(first.to !== undefined ? { to: first.to } : {}) };
  const sep = /^(.*?[\p{L})])\s*[-–:]\s*/u.exec(s);
  if (sep) {
    const at = sep[0].length;
    const n = readNumber(s.slice(at));
    if (n) return { start: at, end: at + n.length, value: n.value, ...(n.to !== undefined ? { to: n.to } : {}) };
  }
  return null;
}

/** Lines that have no amount to scale, whatever the number of people. */
const AS_NEEDED = /(to taste|as needed|as required|as per taste|according to taste|swaad anusaar|swad anusar|swaad anusar|swad anusaar|swadanusar|zaroorat anusaar|jarurat anusar|स्वाद ?अनुसार|स्वादानुसार|आवश्यकता ?अनुसार|ज़रूरत के अनुसार|\bpinch\b|chutki|चुटकी|for garnish|garnish ke liye)/iu;
export const isAsNeeded = (line: string) => AS_NEEDED.test(line);

/** Nearest quarter or third, written the way a recipe is: "1½", "¾", "⅓". Large amounts round whole. */
export function formatAmount(v: number): string {
  if (v >= 50) return String(Math.round(v / 5) * 5);
  if (v >= 10) return String(Math.round(v));
  if (v < 0.19) return '⅛';
  const whole = Math.floor(v);
  const frac = v - whole;
  const options: [number, string][] = [[0, ''], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'], [1, '']];
  let best = options[0]!;
  for (const o of options) if (Math.abs(frac - o[0]) < Math.abs(frac - best[0]) - 1e-9) best = o;
  const w = whole + (best[0] === 1 ? 1 : 0);
  if (w === 0 && !best[1]) return '¼';
  return `${w || ''}${best[1]}`;
}

const SINGULAR: [RegExp, string][] = [
  [/^cups\b/i, 'cup'], [/^onions\b/i, 'onion'], [/^tomatoes\b/i, 'tomato'], [/^potatoes\b/i, 'potato'], [/^chillies\b/i, 'chilli'],
  [/^chilies\b/i, 'chili'], [/^cloves\b/i, 'clove'], [/^pods\b/i, 'pod'], [/^spoons\b/i, 'spoon'], [/^lemons\b/i, 'lemon'], [/^eggs\b/i, 'egg'],
  [/^carrots\b/i, 'carrot'], [/^katoris\b/i, 'katori'], [/^glasses\b/i, 'glass'], [/^bunches\b/i, 'bunch'], [/^inches\b/i, 'inch'],
  [/^green chillies\b/i, 'green chilli'], [/^tablespoons\b/i, 'tablespoon'], [/^teaspoons\b/i, 'teaspoon'],
];
const PLURAL: [RegExp, string][] = SINGULAR.map(([re, one]) => [new RegExp(`^${one}\\b`, 'i'), re.source.slice(1, -2)]);

/** "cups" after ¾, "cup" → "cups" after 2. Only the word right after the amount (or after a size). */
function agree(rest: string, value: number): string {
  const m = /^(\s+(?:(?:small|medium|large|big|chhota|chote|bada|bade)\s+)?)([^]*)$/i.exec(rest);
  if (!m) return rest;
  const [, gap, tail] = m as unknown as [string, string, string];
  const table = value <= 1 ? SINGULAR : PLURAL;
  for (const [re, word] of table) if (re.test(tail)) return gap + tail.replace(re, (w) => (w[0] === w[0]!.toUpperCase() ? word[0]!.toUpperCase() + word.slice(1) : word));
  return rest;
}

/**
 * One ingredient line, adjusted from the recipe's number of people to the household's. "Salt to
 * taste", "a pinch of hing" and lines with no amount come back as they are.
 */
export function scaleLine(line: string, from: number, to: number): string {
  if (from === to || from <= 0 || to <= 0) return line;
  if (isAsNeeded(line)) return line;
  const f = findAmount(line);
  if (!f) return line;
  const k = to / from;
  const s = asciiDigits(line);
  const v = f.value * k;
  const text = f.to !== undefined ? `${formatAmount(v)}-${formatAmount(f.to * k)}` : formatAmount(v);
  const top = f.to !== undefined ? f.to * k : v;
  return s.slice(0, f.start) + text + agree(s.slice(f.end), top);
}

const COUNT_NOUNS = 'onions?|tomato(?:es)?|potato(?:es)?|chill?(?:ies|i|is)|lemons?|eggs?|carrots?|प्याज|टमाटर|आलू';
const STEP_AMOUNT = new RegExp(
  String.raw`(?:^|[^\p{L}\d])(?:\d+(?:\.\d+)?|\d+\s*/\s*\d+|[${GLYPHS}]|half|aadha|adha|आधा|आधी|dedh|डेढ़)\s*(?:${UNIT_WORDS.join('|')}|${COUNT_NOUNS})(?![\p{L}])`,
  'iu',
);

/** Does a step say how much of something to use ("Add 2 cups water")? Whistles and minutes don't count. */
export const stepHasAmount = (step: string) => STEP_AMOUNT.test(asciiDigits(step));
