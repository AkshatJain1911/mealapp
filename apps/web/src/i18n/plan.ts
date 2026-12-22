/**
 * Week plan strings. English copy is from design/weekplan-reference.html, word for word.
 * TODO(i18n): Hinglish launch copy. The cook's message is in src/i18n/cook.
 */
const en = {
  'title.named': '{name}’s week',
  'title.anon': 'Your week',
  'view.label': 'View',
  'view.day': 'Day',
  'view.week': 'Week',
  'subtitle': '{from} to {to}, {people}, {diet}',
  'diet.veg': 'veg',
  'diet.egg': 'egg',
  'diet.nonveg': 'non-veg',

  'theme.dal': 'Dal-chawal day',
  'theme.protein': 'Protein day',
  'theme.one_pot': 'One-pot night',
  'theme.stuffed_paratha': 'Paratha night',
  'theme.fun': 'Fun night',
  'theme.special': 'Weekend special',
  'day.meta': '{theme}, {mins} min of cooking',
  'day.meta.plain': '{mins} min of cooking',
  'day.shuffle': 'Shuffle this day',
  'day.cook': 'Send this day to your cook',
  'day.next': 'Next, {day}',

  'soak.title': 'Soak {what} tonight',
  'soak.body': 'It’s for tomorrow’s {meals}',
  'soak.the': 'the {what}',
  'list.and': '{list} and {last}',
  'soak.remind': 'Remind me',
  'soak.reminded': 'Reminder set',

  'slot.breakfast': 'Breakfast',
  'slot.lunch': 'Lunch',
  'slot.snack': 'Evening snack',
  'slot.dinner': 'Dinner',
  'row.skipped': 'Not cooking',
  'row.add_back': 'Tap to add it back',
  'row.mins': '{mins} min',
  'row.with': '{meta}, with {side}',
  'row.pick': 'Your pick, {meta}',
  'row.from_lunch': 'From lunch, with hot {base}',
  'row.cooked_fresh': 'Cooked fresh, with hot {base}',
  'row.leftovers': 'Nothing to cook or buy',
  'lunch.label': '{meal}, {mins} min',
  'lunch.sides': 'With {sides}',

  'week.lunch_out': 'Lunch out',
  'week.dinner_out': 'Dinner out',
  'week.dinner_carry': 'Dinner: {dish} again, {base}',
  'week.dinner': 'Dinner: {dish}',

  'total.about': 'Est. {amount}',
  'total.under': '{amount} under budget',
  'total.over': '{amount} over budget',
  'total.groceries': 'See groceries',

  'toast.undo': 'Undo',
  'toast.linked': 'Changed for lunch and dinner',
  'toast.picked': '{dish} it is',
  'toast.dry_alone': '{dish} is now only for lunch. Dry sabzi with rice is better reused at dinner.',
  'toast.skipped': 'Taken off. Groceries will match.',
  'toast.restored': 'Added back.',
  'toast.never': 'No more {dish}.',
  'toast.never_swapped': 'No more {dish}. Swapped in {other}.',
  'toast.shuffled': 'New {day}.',
  'toast.shuffled_kept': 'New {day}. Kept the dishes you picked.',

  'swap.title': 'Swap {dish}',
  'swap.note': '{day} {meal}. These all fit with the rest of your week.',
  'swap.note.linked': '{day} lunch. Tonight’s dinner uses it too, so both will change.',
  'swap.filters': 'Show me',
  'swap.filter.all': 'Best fit',
  'swap.filter.quick': 'Quicker',
  'swap.filter.light': 'Lighter',
  'swap.filter.protein': 'High protein',
  'swap.filter.cheap': 'Cheaper',
  'swap.tag.season': 'in season',
  'swap.tag.protein': 'high protein',
  'swap.tag.light': 'light',
  'swap.same': 'Same',
  'swap.empty': 'Nothing fits that here. Try another filter, or clear the search.',
  'swap.search': 'Search dishes',
  'swap.search.placeholder': 'Craving something? Search dishes',
  'swap.skip': 'Not cooking {meal}',
  'swap.never': 'Never suggest this',
  'meal.breakfast': 'breakfast',
  'meal.lunch': 'lunch',
  'meal.snack': 'snack',
  'meal.dinner': 'dinner',
  'close': 'Close',

  'cook.title': 'Send {day} to your cook',
  'cook.body': 'Pick the language they read. This is the message they get.',
  'cook.language': 'Message language',
  'cook.preview': 'Message preview',
  'cook.failed': 'Couldn’t load this language. Check your connection.',
  'cook.retry': 'Try again',
  'cook.label': 'Send to your cook',
  'cook.send': 'Send on WhatsApp',

  'groceries.title': 'Groceries',
  'groceries.body': 'The shopping list for this week is coming next. For now, here is what it will be built from.',
  'groceries.back': 'Back to the week',
  'groceries.skipped': 'not cooking',
  'dev.restart': 'Restart onboarding (dev)',
} as const;

export type PlanKey = keyof typeof en;

const fill = (s: string, vars: Readonly<Record<string, string | number>>) =>
  s.replace(/\{(\w+)\}/g, (whole, name: string) => String(vars[name] ?? whole));

export function pt(key: PlanKey, vars: Readonly<Record<string, string | number>> = {}): string {
  return fill(en[key], vars);
}

export const WEEKDAYS_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export const WEEKDAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
