import { en, type MessageKey } from './en';

export type { MessageKey };

/** One catalogue for now. Hinglish, Tamil and Telugu are further objects typed Record<MessageKey, string>. */
const messages: Readonly<Record<MessageKey, string>> = en;

/** Looks up a string and fills its {placeholders}. */
export function t(key: MessageKey, vars: Readonly<Record<string, string | number>> = {}): string {
  return messages[key].replace(/\{(\w+)\}/g, (whole, name: string) => String(vars[name] ?? whole));
}

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

/** Money is integer paise everywhere; this is the only place it becomes rupees. */
export const formatPaise = (paise: number): string => rupees.format(paise / 100);

export const people = (n: number): string => t(n === 1 ? 'people.one' : 'people.other', { n });
