/**
 * "Want something specific?" strings. English copy is from design/home-reference-v4.html where it
 * draws them; lines marked new follow its wording. TODO(i18n): Hinglish launch copy.
 */
const en = {
  'card.title': 'Want something specific?',
  'card.off': 'Turn off',
  'card.choice.one': '1 meal needs your choice', // new
  'card.choice.other': '{n} meals need your choice', // new
  'card.repeat': '{dish} every Friday{who}', // new
  'chip.fish': 'Fish',
  'chip.protein': 'High protein',
  'chip.jain': 'No onion or garlic',
  'chip.chicken': 'Chicken',
  'page.back': 'Back',
  'page.title': 'What do you want?',
  'page.label': 'Tell us what you want',
  'page.placeholder': 'Fish curry, more protein...',
  'page.find': 'Find',
  'page.miss': 'We don’t have anything for “{text}” yet. Try one of these, or add your own recipe to any dish.',
  'page.foods': 'I want to eat',
  'page.ways': 'I eat a certain way',
  'who.title': 'Who’s it for?',
  'who.all': 'Everyone',
  'who.me': 'Just me',
  'who.food.all': 'Replaces the planned dish for all {n} of you.',
  'who.food.me': 'A smaller portion for you. The rest of the family eats what was planned.',
  'who.way.all': 'Changes meals for all {n} of you.',
  'who.way.me': 'The family’s food stays the same. We only change your plate.',
  'veg.note': 'Your plan is veg. This adds {food} only to the meal you pick. Everything else stays veg.',
  'dish.meta': '{mins} min, with {side}',
  'dish.meta_plain': '{mins} min',
  'dish.cost': 'About {amount} extra to buy',
  'dish.cost_none': 'Nothing extra to buy', // new
  'dish.none': 'Every meal this week has passed. Try again next week.', // new
  'when.title': 'When do you want {dish}?',
  'when.close': 'Close',
  'when.lunch_today': 'For lunch today',
  'when.tonight': 'Tonight',
  'when.tomorrow_lunch': 'Tomorrow lunch', // new
  'when.tomorrow_dinner': 'Tomorrow dinner', // new
  'when.dinner': '{day} dinner',
  'when.instead': 'instead of {what}',
  'when.alongside': 'alongside {what}',
  'when.with': 'with {what}', // new: lunch had only a dal, which stays
  'when.every_friday': 'Every Friday',
  'when.from_now': 'from this week on',
  'span.title': 'For how long?',
  'span.week': 'This week',
  'span.always': 'From now on',
  'span.this_day': 'This {day}',
  'span.every_day': 'Every {day}',
  'vrat.day': 'Which day do you fast?', // new: the household picks; never hard-coded
  'change.title': 'What changes',
  'change.title_me': 'What changes for you',
  'change.instead': 'Instead of {what}',
  'change.family': 'Family has {what}',
  'change.none': 'Nothing in the rest of this week needs to change.', // new
  'choice.title': 'Needs your choice', // new
  'choice.text': 'We have nothing to swap in for {what}. Pick something else on Your week.', // new
  'choice.go': 'Choose', // new
  'bar.none': 'No extra cost',
  'bar.more': '{amount} more',
  'bar.on': 'on groceries',
  'apply.one': 'Change 1 meal',
  'apply.other': 'Change {n} meals',
  'apply.none': 'Nothing to change', // new
  'apply.on': 'Turn on', // new: nothing to change this week, but it applies (choices left, or new weeks)
  'toast.later': 'Done. It starts with next week’s plan.', // new
  'toast.applied.one': '1 meal changed. Your week and groceries match.',
  'toast.applied.other': '{n} meals changed. Your week and groceries match.',
  'toast.off': 'Turned off. Your original meals are back.',
  'toast.off_kept': 'Turned off. Your original meals are back, and your own swaps stay.', // new
  'toast.repeat_off': 'Turned off. This Friday stays as planned.', // new
  'toast.me': '{dish} for you. Everyone else has {was}.',
  'toast.all': '{dish} {when}. Groceries are updated.', // new: follows "… is on Friday. Groceries are updated."
  'toast.repeat': '{dish}{who} is on every Friday. Groceries are updated.',
  'for_you': '{dish} for you',
  'way.text': '{label}{day}{who}{span}',
  'way.on_day': ' on {day}',
  'way.for_you': ' for you',
  'way.for_all': ' for everyone',
  'way.week': ', this week',
  'way.always': ', every week',
} as const;

export type WantKey = keyof typeof en;

export function wt(key: WantKey, vars: Record<string, string | number> = {}): string {
  return en[key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}
