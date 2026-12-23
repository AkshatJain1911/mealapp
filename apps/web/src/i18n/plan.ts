/**
 * Week plan strings. English copy is from design/weekplan-reference.html, word for word.
 * TODO(i18n): Hinglish launch copy. The Hindi strings are the cook's menu, which is always Hindi.
 */
const en = {
  'title.named': '{name}’s week',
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
  'soak.body': 'It’s for tomorrow’s lunch',
  'soak.remind': 'Remind me',
  'soak.reminded': 'Reminder set',
  'soak.rajma': 'the rajma',
  'soak.kala-chana': 'the kala chana',
  'soak.lobia': 'the lobia',

  'slot.breakfast': 'Breakfast',
  'slot.lunch': 'Lunch',
  'slot.snack': 'Evening snack',
  'slot.dinner': 'Dinner',
  'row.skipped': 'Not cooking',
  'row.add_back': 'Tap to add it back',
  'row.mins': '{mins} min',
  'row.with': '{meta}, with {side}',
  'row.pick': 'Your pick, {meta}',
  'row.from_lunch': 'From lunch, with hot phulka',
  'row.cooked_fresh': 'Cooked fresh, with hot phulka',
  'lunch.label': 'Lunch, {mins} min',
  'lunch.sides': 'With {base}, dahi and salad',
  'lunch.sides.papad': 'With {base}, papad and salad',

  'week.lunch_out': 'Lunch out',
  'week.unplanned': 'Not planned',
  'day.unplanned': 'Nothing planned. Your plan starts on {day}.',
  'week.dinner_out': 'Dinner out',
  'week.dinner_carry': 'Dinner: {dish} again, phulka',
  'week.dinner': 'Dinner: {dish}',

  'total.about': 'About {amount}',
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
  'swap.filter.nothing': 'Nothing to buy',
  'swap.note.bought': '{day} {meal}. Dishes you already have everything for come first.',
  'swap.meta.have': '{mins}, you have everything',
  'swap.meta.needs': '{mins}, needs {items}',
  'swap.buy': 'Buy {amount}',
  'news.updated': 'Groceries updated.',
  'news.added': 'Added {items}.',
  'news.removed': 'Removed {items}.',
  'bar.title.one': '1 new item to buy',
  'bar.title.other': '{n} new items to buy',
  'bar.title.none': 'Nothing new to buy',
  'bar.spare.one': '{items} is spare now',
  'bar.spare.other': '{items} are spare now',
  'bar.order': 'Order {amount}',
  'bar.see': 'See',
  'buy.title': 'For your new meals',
  'buy.title.none': 'Nothing to buy',
  'buy.title.ready': 'Your {store} cart is ready',
  'buy.why': '{pack}, for {uses}',
  'buy.have': 'Have it',
  'buy.fee.handling': '{amount} handling',
  'buy.fee.delivery': ', {amount} delivery',
  'buy.fee.free': ', free delivery',
  'buy.fee.none': 'You have everything',
  'buy.order.one': 'Order 1 item on {store}',
  'buy.order.other': 'Order {n} items on {store}',
  'buy.open': 'Open {store} to pay',
  'buy.done': 'Done',
  'buy.checking': 'Checking prices…',
  'buy.full': 'See the full grocery list',
  'buy.spare.soon.one': '{items} is spare now and won’t keep long. Swap a dish to use it up.',
  'buy.spare.soon.other': '{items} are spare now and won’t keep long. Swap a dish to use them up.',
  'buy.spare.keeps': '{items} will keep for another week.',
  'buy.missing': 'Not on {store}: {items}. Buy it from a shop nearby.',
  'toast.buy.sent': 'In the real app, this opens {store}.',
  'toast.buy.done': 'Your groceries are up to date.',
  'swap.tag.season': 'in season',
  'swap.tag.protein': 'high protein',
  'swap.tag.light': 'light',
  'swap.same': 'Same',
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
  'cook.body': 'They get this on WhatsApp, in Hindi.',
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

/** The cook's menu. Always Hindi, whatever the app language. */
const hi = {
  'cook.people.one': '{n} व्यक्ति के लिए',
  'cook.people.other': '{n} लोगों के लिए',
  'cook.breakfast': 'नाश्ता',
  'cook.lunch': 'दोपहर का खाना',
  'cook.snack': 'शाम',
  'cook.dinner': 'रात का खाना',
  'cook.phulka': 'फुल्का',
  'cook.both': '{dish} दोपहर और रात, दोनों के लिए बनाएं।',
  'cook.extra': 'एक व्यक्ति के लिए अलग से: {dish} (एक प्लेट)',
  'cook.extra.no_og': 'एक प्लेट {dish} बिना प्याज़ और लहसुन',
  'cook.extra.note': 'एक व्यक्ति के लिए: {note}', // TODO(i18n): the note itself is English (wants/placeholder.ts)
  'cook.recipe': '{dish}: हमारी रेसिपी',
  'cook.recipe.ingredients': 'सामग्री ({n} लोगों के लिए):',
  'cook.recipe.ingredients.one': 'सामग्री (1 व्यक्ति के लिए):',
  'cook.recipe.steps': 'विधि:',
  'cook.recipe.step_note': '(यह मात्रा {n} लोगों के लिए है)',
} as const;

export function ph(key: keyof typeof hi, vars: Readonly<Record<string, string | number>> = {}): string {
  return fill(hi[key], vars);
}

export const WEEKDAYS_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export const WEEKDAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const WEEKDAYS_HI = ['सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार', 'रविवार'] as const;
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
