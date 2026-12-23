/**
 * Money-saved strings. English copy is from design/home-reference-v4.html where it draws them; the
 * rest is new and follows its wording. TODO(i18n): Hinglish launch copy.
 */
const en = {
  'card.week': 'saved this week',
  'card.total': 'total saved',
  'card.since': 'saved since {month}',
  'card.first': 'Your first home dinner saves about {amount}', // new: never ₹0
  'card.label': 'Money saved: {week} this week, {total} in total. See details',
  'line.next': 'Cook tonight and save',
  'line.won': 'Tonight’s {dish} saved you {amount}',
  'line.ask': 'Had the {dish} tonight?', // new
  'line.add': 'Add {amount}', // new
  'sheet.label': 'Money saved',
  'sheet.since': 'saved since {month}',
  'sheet.this_week': 'This week',
  'sheet.dinners.one': '1 dinner cooked at home',
  'sheet.dinners.other': '{n} dinners cooked at home',
  'sheet.dinners.each': 'About {amount} each, compared with ordering in',
  'sheet.dinners.none': 'Counts when you cook a dinner',
  'sheet.app': 'Cheapest grocery app',
  'sheet.app.vs': '{store} instead of {vs}',
  'sheet.app.store': 'Ordered on {store}',
  'sheet.app.none': 'Counts once you order',
  'sheet.how': 'How we estimate this:',
  'sheet.how.text': 'the usual price of ordering a similar meal in your city for {n} people, minus what the groceries cost. We only count meals you cooked.',
  'sheet.how.text_one': 'the usual price of ordering a similar meal in your city for 1 person, minus what the groceries cost. We only count meals you cooked.',
  'toast.added': 'Added. {dish} saved you {amount}.',
} as const;

export type SavingsKey = keyof typeof en;

export function st(key: SavingsKey, vars: Record<string, string | number> = {}): string {
  return en[key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}
