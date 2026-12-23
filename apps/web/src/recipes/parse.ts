/**
 * Pasted or typed recipe text → ingredients, steps and how many people it is for. Handles
 * WhatsApp formatting and forwards, bullets, numbered lists, emoji, and headings and verbs in
 * English, Hinglish and Hindi. Nothing typed is dropped except headings, numbering and formatting:
 * a line that isn't clearly one or the other is kept and marked unsure, for the review screen.
 * Amounts are never added: an ingredient with none stays without one.
 */
import { ingredientOf } from './match';
import { asciiDigits, findAmount, isAsNeeded } from './scale';
import { MAX_SERVES } from './types';

export interface ParsedRecipe {
  serves: number | null;
  ingredients: string[];
  steps: string[];
  /** Lines to check: those that could be an ingredient or a step. */
  unsure: string[];
}

// WhatsApp: "[12/03/24, 9:41 PM] Maa: " or "12/03/24, 9:41 pm - Maa: "
const WA_STAMP = /^\[?\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4},?\s+\d{1,2}[:.]\d{2}(?:[:.]\d{2})?\s*(?:[ap]\.?m\.?)?\]?\s*(?:-\s*)?(?:[^:]{1,40}:\s+)?/iu;
const BULLET = /^(?:[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}•◦▪▫●○■□➤➢►▶→⇒✓✔☑*·+~>]|-(?!\d)|–|—)+\s*/u;
const NUMBERING = /^(?:\(?\d{1,2}[.)](?!\d)\s*|\d{1,2}\s*[:：]\s+|(?:step|चरण)\s*\d+\s*[:.)-]?\s*)/iu;
const KEYCAP = /^\d\u{FE0F}?\u{20E3}\s*/u;

const ING_HEAD = /^(ingredients?(?: list)?|ingredients? required|what you(?:ll| will)? need|you will need|things needed|samagri|saamagri|samagree|saman|samaan|saamaan|सामग्री|सामान|आवश्यक सामग्री)(?![\p{L}\p{M}])/iu;
const STEP_HEAD = /^(method|steps|recipe|directions|instructions|preparation|procedure|process|how to make(?: it)?|how to cook|vidhi|banane ka tar(?:i|ee)ka|banane ki vidhi|kaise banaye(?:n|in)?|tarika|tareeka|विधि|बनाने की विधि|बनाने का तरीका|तरीका)(?![\p{L}\p{M}])/iu;

const SERVES = [
  /^(?:serves|servings?|feeds|for|makes|portion[s]?|yield)\s*[:\-–]?\s*(\d{1,2})(?:\s*(?:people|persons|log|लोग|members|servings))?\s*[.)]?$/iu,
  /^(\d{1,2})\s*(?:people|persons|log|logon|logo|लोग|लोगों|members|servings)(?:\s*(?:ke liye|के लिए|ka|ki))?\s*[.)]?$/iu,
  /^\(?\s*(?:for|serves)\s+(\d{1,2})(?:\s*(?:people|persons))?\s*\)?$/iu,
];

/** A line that starts like an instruction, in English, Hinglish or Hindi. */
const VERB_START_LATIN = /^(?:add|heat|wash|rinse|soak|boil|cook|fry|deep fry|shallow fry|mix|stir|chop|cut|dice|slice|grate|pressure|put|place|take|serve|garnish|keep|let|leave|remove|grind|blend|pour|sprinkle|saut[eé]|simmer|roast|knead|make|prepare|temper|crush|drain|transfer|cover|turn|switch|bring|reduce|once|when|after|then|now|in a|in the|finally|first|next|meanwhile|lastly|season|squeeze|whisk|beat|spread|roll|steam|bake|microwave|marinate|clean|peel|mash|break|splutter|wait|check|open|close|toss|fold|dalo|daalo|daal do|daal ke|daalein|dalein|daalen|dal de|daal de|bhuno|bhoon|bhun lo|pakao|pakaye|pakaa|ubalo|ubaal|ubal|kaato|kaat lo|kaatein|milao|mila do|mila de|milaye|bhigo|bhigoke|bhigo ke|dho|dho lo|dhoo|chhaunk|cooker|seeti|nikalo|nikaal|rakho|rakh do|ab|phir|fir|jab)(?![\p{L}\p{M}])/iu;
const VERB_START_HI = /^(?:गरम करें|गरम करके|डालें|डालिए|डालकर|डाल दें|भूनें|भूनिए|पकाएं|पकाइए|मिलाएं|मिलाइए|धो|भिगो|काटें|काटिए|उबालें|उबाल|कुकर|सीटी|निकालें|रखें|अब|फिर|जब|तड़का|छौंक)/u;
const VERB_START = { test: (t: string) => VERB_START_LATIN.test(t) || VERB_START_HI.test(t) };
/**
 * A cooking word anywhere in the line: "till golden", and Hinglish, which puts the verb last
 * ("chawal aur dal dho lo", "5 seeti lagao").
 */
const VERB_ANY = /\b(?:add|heat|cook|fry|mix|stir|boil|simmer|whistles?|minutes?|mins|till|until|golden|seeti|seetiyan|pakaye|pakao|daale|daalo|dalo|daalein|daal ke|daal do|bhune|bhuno|ho jaye|ho jaaye|lagao|lagaye|lagayen|karo|karein|karen|kar lo|kar do|dho lo|dho do|milao|mila lo|ubalo|ubaal lo|nikalo|nikaal lo|rakho|rakh do|chhodo|bhigo do|bhigo ke|kaat lo|kaato)\b|डालें|डाल दें|पकाएं|पकने|मिनट|सीटी|तक|करें|लगाएं|धो लें|मिलाएं|भूनें|निकालें/iu;

/** "chopped", "washed": how an ingredient is prepared, after its comma. */
const PREP = /^(?:finely|roughly|chopped|sliced|washed|grated|soaked|diced|peeled|optional|crushed|boiled|minced|ground|kata|kati|kate|bareek|dhula|bhiga)/iu;

/** How many people the line says, or null. */
export function servesOf(line: string): number | null {
  const s = asciiDigits(line).trim();
  if (s.length > 40) return null;
  for (const re of SERVES) {
    const m = re.exec(s);
    if (m) return Math.max(1, Math.min(MAX_SERVES, +m[1]!));
  }
  return null;
}

/** Strips WhatsApp formatting (*bold*, _italic_, ~strike~, ```mono```) and invisible characters. */
function plain(line: string): string {
  return line
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060\uFEFF]/g, '')
    .replace(/```/g, '')
    .replace(/(^|[\s(])[*_~]+(?=\S)/gu, '$1')
    .replace(/(?<=\S)[*_~]+(?=$|[\s.,:;!?)])/gu, '')
    .trim();
}

/** Removes stamps, bullets and numbering. Returns the text and whether it was numbered. */
function clean(raw: string): { text: string; numbered: boolean } {
  let t = plain(raw).replace(WA_STAMP, '');
  let numbered = false;
  for (let i = 0; i < 3; i++) {
    const before = t;
    if (KEYCAP.test(t)) { t = t.replace(KEYCAP, ''); numbered = true; }
    t = t.replace(BULLET, '');
    const n = NUMBERING.exec(asciiDigits(t));
    // "1. 2 cups rice": the number is a list number; "2 cups rice" alone is an amount
    if (n && (/[.)]\s*$|[:：]\s*$|step|चरण/iu.test(n[0]) || /^\(/.test(n[0]))) { t = t.slice(n[0].length); numbered = true; }
    t = t.trim();
    if (t === before) break;
  }
  return { text: t, numbered };
}

const isHeading = (t: string, re: RegExp) => {
  const m = re.exec(t);
  if (!m) return null;
  const rest = t.slice(m[0].length).replace(/^\s*(?:for [^:]{1,30}|ke liye|के लिए)?\s*[:：\-–]?\s*/iu, '');
  return { rest };
};

type Kind = 'ing' | 'step';
interface Line { text: string; kind: Kind; sure: boolean }

function guess(text: string, numbered: boolean): { kind: Kind; sure: boolean } {
  const amount = findAmount(text);
  const short = text.length <= 60;
  const verb = VERB_START.test(text);
  if (verb && !(amount && amount.start === 0 && short && !/[.।]\s*\S/u.test(text))) return { kind: 'step', sure: true };
  // "12 cups paani daal ke 5 seeti lagao." is a step that starts with an amount
  const sentence = numbered || /[.।!]$/u.test(text);
  if (amount && short && VERB_ANY.test(text) && sentence) return { kind: 'step', sure: true };
  if (amount && short) return { kind: 'ing', sure: true };
  if (isAsNeeded(text) && short) return { kind: 'ing', sure: true };
  if (text.length <= 30 && ingredientOf(text) && !VERB_ANY.test(text)) return { kind: 'ing', sure: !numbered };
  if (text.length > 60 || VERB_ANY.test(text)) return { kind: 'step', sure: true };
  return { kind: numbered ? 'step' : 'ing', sure: false };
}

/** Splits a long paragraph of method into sentences, one step each. */
const sentences = (t: string) => (t.length > 140 ? t.split(/(?<=[.।!])\s+(?=\S)/u).map((x) => x.trim()).filter(Boolean) : [t]);

export function parseText(raw: string): ParsedRecipe {
  let serves: number | null = null;
  let section: Kind | null = null;
  const lines: Line[] = [];
  const rows = raw.replace(/\r\n?/g, '\n').split('\n');

  rows.forEach((row, k) => {
    const { text, numbered } = clean(row);
    if (!text || /^(forwarded|<media omitted>|this message was deleted)$/i.test(text)) return;
    const n = servesOf(text);
    if (n !== null) { serves ??= n; return; }
    const ih = isHeading(text, ING_HEAD);
    if (ih) {
      section = 'ing';
      if (ih.rest) ih.rest.split(/\s*[,;]\s*/).filter(Boolean).forEach((t) => lines.push({ text: t, kind: 'ing', sure: true }));
      return;
    }
    const sh = isHeading(text, STEP_HEAD);
    if (sh && (sh.rest || text.length <= 40)) {
      section = 'step';
      if (sh.rest) sentences(sh.rest).forEach((t) => lines.push({ text: t, kind: 'step', sure: true }));
      return;
    }
    // A short heading of its own ("For the tadka:", "Maa ki khichdi") is not a line to cook from
    if (/^[^.।]{1,32}[:：]$/u.test(text) && !findAmount(text)) return;
    if (k === firstLine(rows) && isTitle(text, rows)) return;

    if (section) {
      // Inside a section the section decides, unless the line plainly says otherwise
      const g = guess(text, numbered);
      const kind = section === 'ing' && g.kind === 'step' && g.sure && text.length > 60 ? 'step' : section;
      (kind === 'step' ? sentences(text) : [text]).forEach((t) => lines.push({ text: t, kind, sure: true }));
      return;
    }
    // An inline list "rice, dal, ghee, jeera" with no verbs reads as ingredients
    const parts = text.split(/\s*,\s*/).filter(Boolean);
    if (parts.length >= 3 && !VERB_ANY.test(text) && !VERB_START.test(text) && parts.every((p) => p.length <= 25 && !PREP.test(p))) {
      parts.forEach((t) => lines.push({ text: t, kind: 'ing', sure: true }));
      return;
    }
    const g = guess(text, numbered);
    (g.kind === 'step' ? sentences(text) : [text]).forEach((t) => lines.push({ text: t, kind: g.kind, sure: g.sure }));
  });

  const ingredients = lines.filter((l) => l.kind === 'ing').map((l) => l.text);
  const steps = lines.filter((l) => l.kind === 'step').map((l) => l.text);
  const unsure = lines
    .filter((l) => !l.sure)
    .map((l) => l.text);
  return { serves, ingredients, steps, unsure: [...new Set(unsure)] };
}

const firstLine = (rows: string[]) => rows.findIndex((r) => clean(r).text);

/** "Maa ki khichdi" at the top: short, no amount, no verb, not an ingredient, and more follows. */
function isTitle(text: string, rows: string[]): boolean {
  return (
    text.length <= 40 && !findAmount(text) && !VERB_START.test(text) && !VERB_ANY.test(text) && !isAsNeeded(text) &&
    !/[.।,]$/u.test(text) && rows.filter((r) => clean(r).text).length > 2 &&
    (!ingredientOf(text) || /(?<![\p{L}])(ki|ka|ke|recipe|style|way)(?![\p{L}])|की|का/iu.test(text))
  );
}
