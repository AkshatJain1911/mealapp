/**
 * The day's menu as a WhatsApp message, in the cook's language. Pure: the catalogue is passed in.
 * Weights are the batch the grocery list buys, so what the cook is told to use is what is in the kitchen.
 */
import { translate } from '@/i18n';
import type { CookCatalogue, CookExtraText, CookText } from '@/i18n/cook';
import type { LanguageCode } from '@/i18n/first-run';
import { NO_OG_SUFFIX } from '@/wants/placeholder';
import type { CookAddon, CookDay, CookExtras, CookItem, CookQty } from './types';

/** English; the other languages have their own. Machine-written. */
const EXTRA_EN: Readonly<Record<CookExtraText, string>> = {
  'extra.dish': 'For one person, also: {dish} (one plate)',
  'extra.no_og': 'One plate of {dish} without onion or garlic',
  'extra.note': 'For one person: {note}',
  no_og: 'no onion or garlic',
  recipe: '{dish}: our recipe',
  'recipe.ingredients': 'Ingredients (for {n} people):',
  'recipe.ingredients.one': 'Ingredients (for 1 person):',
  'recipe.steps': 'Method:',
  'recipe.step_note': '(this amount is for {n} people)',
};

const DAY_KEYS = ['day.mon', 'day.tue', 'day.wed', 'day.thu', 'day.fri', 'day.sat', 'day.sun'] as const;
/** Less than this is seasoning (tempering dal, a spoon of besan): the cook doesn't need it spelled out. */
const MIN_SHOWN = 15;

/** Kitchen numbers: nearest 10 up to 500, nearest 50 above; whole eggs and pav, half coconuts. Null = too little to mention. */
export function cookAmount({ id, qty, unit }: CookQty, text: CookCatalogue['text']): string | null {
  if (unit === 'piece') {
    if (id === 'coconut') {
      const halves = Math.max(1, Math.round(qty * 2));
      return `${halves > 1 ? Math.floor(halves / 2) : ''}${halves % 2 ? '½' : ''}`;
    }
    return qty < 0.5 ? null : String(Math.ceil(qty - 1e-9));
  }
  if (qty < MIN_SHOWN) return null;
  const n = qty < 500 ? Math.round(qty / 10) * 10 : Math.round(qty / 50) * 50;
  return n >= 1000 && unit === 'g' ? `${n / 1000} ${text.kg}` : `${n} ${text[unit]}`;
}

export function cookMessage(day: CookDay, lang: LanguageCode, c: CookCatalogue, extras: CookExtras = { addons: {}, recipes: [] }): string {
  const fill = (s: string, vars: Readonly<Record<string, string | number>>) => s.replace(/\{(\w+)\}/g, (whole, name: string) => String(vars[name] ?? whole));
  const tx = (key: CookText, vars: Readonly<Record<string, string | number>> = {}) => fill(c.text[key], vars);
  const ex = (key: CookExtraText, vars: Readonly<Record<string, string | number>> = {}) => fill(c.extra?.[key] ?? EXTRA_EN[key], vars);
  const nameOf = (names: Readonly<Record<string, string>> | undefined, x: { id: string; name: string; name_hi: string }) => {
    const plain = x.id.endsWith(NO_OG_SUFFIX) ? names?.[x.id.slice(0, -NO_OG_SUFFIX.length)] : undefined;
    return plain ? `${plain} (${ex('no_og')})` : names?.[x.id] ?? (lang === 'hi' ? x.name_hi : x.name);
  };
  const list = (qs: readonly CookQty[]) => qs.flatMap((q) => {
    const name = c.ingredients[q.id];
    const amount = name && cookAmount(q, c.text);
    return amount ? [`${name} ${amount}`] : [];
  }).join(', ');
  function addonLine(a: CookAddon): string {
    const dish = nameOf(c.dishes, a.dish);
    if (a.kind === 'note') return ex('extra.note', { note: c.notes?.[a.id] ?? a.note });
    return ex(a.kind === 'no_og' ? 'extra.no_og' : 'extra.dish', { dish });
  }
  const item = (d: CookItem): string[] => {
    const name = `*${nameOf(c.dishes, d)}*`;
    if (d.reheat) return [name, tx('reheat')];
    const qty = list(d.quantities);
    return [`${name} (${tx('mins', { n: d.mins })})`, ...(qty ? [qty] : []), ...(d.both ? [`_${tx('both')}_`] : [])];
  };

  const at = new Date(`${day.date}T00:00:00Z`);
  const date = new Intl.DateTimeFormat(`${lang}-IN-u-nu-latn`, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(at);
  const blocks: string[][] = [[
    `*${tx('intro', { day: translate(lang, DAY_KEYS[(at.getUTCDay() + 6) % 7]!), date })}*`,
    tx(day.people === 1 ? 'one' : 'other', { n: day.people }),
    ...(day.vegDay ? [tx('veg')] : []),
  ]];
  for (const m of day.meals) {
    const lines = [`*${translate(lang, `slots.${m.slot}`).toLocaleUpperCase('en')}*`];
    if (m.leftovers) lines.push(tx('leftovers'));
    for (const d of m.dishes) lines.push(...item(d));
    if (m.base) {
      const name = nameOf(c.bases, m.base);
      const shown = m.base.count ? `${m.base.count} ${name}` : name.charAt(0).toUpperCase() + name.slice(1);
      // "Rice (220 g)", not "Rice (Rice 220 g)".
      const qty = list(m.base.quantities).replace(`${shown} `, '');
      lines.push(`*${shown}*${qty ? ` (${qty})` : ''}`);
    }
    for (const a of extras.addons[m.slot] ?? []) lines.push(`+ ${addonLine(a)}`);
    if (m.sides.length)
      lines.push(tx('sides', {
        items: m.sides.map((s) => {
          const qty = list(s.quantities);
          return nameOf(c.sides, s) + (qty ? ` (${qty})` : '');
        }).join(', '),
      }));
    blocks.push(lines);
  }
  for (const r of extras.recipes)
    blocks.push([
      `*${ex('recipe', { dish: nameOf(c.dishes, r.dish) })}*`,
      ex(r.people === 1 ? 'recipe.ingredients.one' : 'recipe.ingredients', { n: r.people }),
      ...r.ingredients.map((x) => `- ${x}`),
      ex('recipe.steps'),
      ...r.steps.map((x, k) => `${k + 1}. ${x.text}${x.otherAmount ? ` ${ex('recipe.step_note', { n: r.serves })}` : ''}`),
    ]);
  const soak = list(day.soak);
  if (soak) blocks.push([`*${tx('soak')}*`, soak]);
  if (day.meals.some((m) => !m.leftovers)) blocks.push([tx('usual')]);
  return blocks.map((b) => b.join('\n')).join('\n\n');
}

export const whatsappUrl = (message: string): string => `https://wa.me/?text=${encodeURIComponent(message)}`;
