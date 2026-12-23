/**
 * Week plan strings. English copy is from design/weekplan-reference.html, word for word.
 * TODO(i18n): Hinglish launch copy. The cook's message is in src/i18n/cook.
 */
const en = {
  'title.anon': 'Your week',
  'back.home': 'Back to home',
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
  'week.unplanned': 'Not planned',
  'day.unplanned': 'Nothing planned. Your plan starts on {day}.',
  'week.dinner_out': 'Dinner out',
  'week.dinner_carry': 'Dinner: {dish} again, {base}',
  'week.dinner': 'Dinner: {dish}',

  // The only word about money on this screen: nothing is said within the budget (founder decision, Dec 2026).
  'over': 'Over your weekly budget',
  'over.little': 'A little over your weekly budget',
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
  'swap.filter.nothing': 'Nothing to buy',
  'swap.note.bought': '{day} {meal}. Dishes you already have everything for come first.',
  'swap.meta.kcal': '{meta}, about {n} calories',
  'swap.meta.have': '{mins}, you have everything',
  'swap.meta.needs': '{mins}, needs {items}',
  'news.updated': 'Groceries updated.',
  'news.added': 'Added {items}.',
  'news.removed': 'Removed {items}.',
  'bar.title.one': '1 new item to buy',
  'bar.title.other': '{n} new items to buy',
  'bar.title.none': 'Nothing new to buy',
  'bar.spare.one': '{items} is spare now',
  'bar.spare.other': '{items} are spare now',
  'bar.see': 'See',
  'buy.title': 'For your new meals',
  'buy.title.none': 'Nothing to buy',
  'buy.why': '{pack}, for {uses}',
  'buy.have': 'Have it',
  'buy.order.one': 'Order 1 item on Instamart',
  'buy.order.other': 'Order {n} items on Instamart',
  'buy.done': 'Done',
  'buy.full': 'See the full grocery list',
  'buy.spare.soon.one': '{items} is spare now and won’t keep long. Swap a dish to use it up.',
  'buy.spare.soon.other': '{items} are spare now and won’t keep long. Swap a dish to use them up.',
  'buy.spare.keeps': '{items} will keep for another week.',
  'toast.buy.done': 'Your groceries are up to date.',
  'swap.tag.season': 'in season',
  'swap.tag.protein': 'high protein',
  'swap.tag.light': 'light',
  'swap.empty': 'Nothing fits that here. Try another filter, or clear the search.',
  'swap.search': 'Search dishes',
  'swap.search.placeholder': 'Craving something? Search dishes',
  'swap.skip': 'Not cooking {meal}',
  'swap.recipe': 'Recipe',
  'swap.my_recipe': 'My recipe',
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
