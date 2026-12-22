/**
 * Today (home) and my-recipe strings. English copy is from design/home-reference.html, word for word,
 * except where marked NEW (states the design doesn't draw) or CHANGED (said why).
 * TODO(i18n): Hinglish launch copy.
 */
const en = {
  'hello.breakfast': 'Good morning, {name}',
  'hello.lunch': 'Lunch is next, {name}',
  'hello.dinner': 'Dinner is next, {name}',
  'hello.night': 'All done for today, {name}',
  'hello.sunday': 'Last day of this week',
  'hello.back': 'Welcome back, {name}',

  'when.breakfast': 'Breakfast',
  'when.lunch': 'Lunch',
  'when.dinner': 'Dinner tonight',
  'tonight.breakfast': 'this morning',
  'tonight.lunch': 'for lunch',
  'tonight.dinner': 'tonight',
  'slot.breakfast': 'Breakfast',
  'slot.lunch': 'Lunch',
  'slot.snack': 'Snack',
  'slot.dinner': 'Dinner',

  'meal.mins': '{mins} min',
  'meal.with': '{mins} min, with {side}',
  'meal.and': '{a} and {b}',
  'meal.send': 'Send today’s menu to your cook',
  'meal.recipe': 'Recipe',
  'meal.my_recipe': 'My recipe',
  'meal.cook': 'Start cooking',
  'meal.mood': 'Not feeling this?',
  'meal.leftovers_side': 'what’s left from the week',

  'doors.week': 'Your week',
  'doors.shop': 'Groceries',
  'doors.tomorrow': 'Tomorrow: {food}',
  'doors.see': 'See or change it',
  'doors.to_get': '{n} to get',
  'doors.all_bought': 'All bought',

  // Tasks
  'task.need.title': 'Get {n} for {dish}',
  'task.need.sub': '{items}, about {cost}',
  'task.need.order': 'Order now',
  'task.need.add': 'Add to list',
  'task.need.have': 'I have them',
  'task.order.title': '{n} items to get for this week',
  'task.order.sub': '{total} on {store}, the cheapest today',
  'task.order.sub_sample': '{total} on {store}, the cheapest today (sample prices)', // CHANGED: prices are mock
  'task.order.checking': 'Checking prices…', // NEW
  'task.order.yes': 'See groceries',
  'task.order.no': 'I have everything',
  'task.asked.title': 'Did your order go through?',
  'task.asked.sub': '{store}, {n} items, {total}',
  'task.asked.yes': 'Yes, it did',
  'task.asked.no': 'Not yet',
  'task.missing.title': '{item} was out of stock',
  'task.missing.sub': 'You need it for {when} {dish}. {cost} for {pack}',
  'task.missing.when.dinner': 'tonight’s',
  'task.missing.when.lunch': 'today’s lunch,',
  'task.missing.when.breakfast': 'breakfast,',
  'task.missing.yes': 'Order it',
  'task.missing.no': 'Change {meal}',
  'task.missed.title': 'Did you skip lunch?',
  'task.missed.sub': 'We can move {dish} to tomorrow, so the {item} gets used.',
  'task.missed.sub_nomove': '{dish} uses {item}, which won’t keep long.', // NEW: when it can't move
  'task.missed.yes': 'Move it',
  'task.missed.ate': 'We ate it',
  'task.missed.skip': 'Skip it', // NEW
  'task.soak.title': 'Soak {what} tonight', // NEW: soak reminder (copy from /plan)
  'task.soak.sub': 'It’s for tomorrow’s lunch',
  'task.soak.yes': 'Done, it’s soaking',
  'task.soak.no': 'Later',
  'task.plan.title': 'Plan the rest of this week?',
  'task.plan.sub': 'It starts from tomorrow. Takes a few seconds.',
  'task.plan.yes': 'See the plan',
  'task.plan.no': 'Later',

  // Not feeling this?
  'sheet.instead': 'What do you feel like instead?',
  'sheet.tonight': 'What do you feel like tonight?',
  'sheet.moods': 'In the mood for',
  'mood.all': 'Anything',
  'mood.quick': 'Quick',
  'mood.light': 'Light',
  'mood.spicy': 'Spicy',
  'group.trade': 'Swap with another day',
  'group.trade.bought': 'Nothing extra to buy, nothing wasted.',
  'group.trade.list': 'Your grocery list stays the same.',
  'group.home': 'Cook from what’s at home',
  'group.home.note': 'Uses things you already bought.',
  'group.basics': 'Made with basics',
  'group.basics.note': 'Things most kitchens already have.',
  'group.new': 'Something new',
  'group.new.note': 'Needs a few things. Prices are estimates.', // CHANGED: seed prices are estimates
  'group.none': 'Nothing like that right now',
  'group.none.note': 'Try another mood, or tap Anything.',
  'row.to_buy': '{mins} min, {n} to buy',
  'eat_out': 'Eating out or ordering in',
  'items.one': '1 item',
  'items.other': '{n} items',

  // Toasts
  'toast.picked': '{dish} {when}.',
  'toast.traded': '{dish} {when}. {old} moves to {day}.',
  'toast.linked': ' Changed for lunch and dinner.',
  'toast.off.dinner': '{dish} is off tonight.',
  'toast.off.day': '{dish} is off today.',
  'toast.off.noplan': 'Enjoy. See you tomorrow.',
  'toast.added': 'Added to your grocery list.',
  'toast.order_done': 'Great. No more shopping reminders this week.',
  'toast.not_yet': 'No problem. Your list is saved.',
  'toast.have_all': 'Got it. No more shopping reminders this week.',
  'toast.moved': '{dish} is now tomorrow’s lunch.',
  'toast.skip': 'Okay, lunch is off today.', // NEW
  'toast.remind': 'We’ll show this again at 6 this evening.', // CHANGED: no notifications yet, so the card comes back at 6
  'toast.cooked': 'Enjoy your {dish}.', // NEW
  'toast.back_in': 'Back on: {dish} {when}.', // NEW
  'undo': 'Undo',

  // What happens to food that spoils (eating out, picking something else)
  'keep.none': '{items} keep for weeks, so nothing is wasted.',
  'keep.nothing': 'Nothing in it spoils, so nothing is wasted.',
  'keep.used': 'The {items} also go{s} into {dish} on {day}, so nothing is wasted.',
  'keep.used_tomorrow': 'The {items} also go{s} into tomorrow’s {dish}, so nothing is wasted.',
  'keep.spoils': 'The {items} won’t keep long, so use {them} in the next day or two.',
  'keep.later': '{dish} keeps for later.',
  'keep.carry': '{dish} from lunch keeps in the fridge till tomorrow.', // NEW
  'tile.out': 'Eating out', // NEW
  'tile.skipped': 'Not cooking', // NEW

  // Cards
  'out.title': 'Enjoy eating out',
  'out.text': '{keep} No more reminders for this meal.',
  'out.text_noplan': 'No more reminders for this meal.',
  'out.back': 'Cooking after all',
  'rate.ask': 'How was the {dish}?',
  'rate.done': 'Thanks, noted',
  'rate.text.ask': 'One tap makes next week’s plan better.',
  'rate.text.love': 'We’ll bring it back more often.',
  'rate.text.ok': 'It’ll show up now and then.',
  'rate.text.never': 'You won’t see it in your plans again.',
  'rate.love': 'Loved it',
  'rate.ok': 'It was okay',
  'rate.never': 'Never again',
  'week.sunday.title': 'Next week is ready to look at',
  'week.sunday.text': 'Placeholder: the planner can’t make next week yet, so this is sample data.', // CHANGED: honest about the mock
  'week.sunday.go': 'Look at next week',
  'week.sunday.alt': 'Remind me this evening',
  'week.noplan.title': 'Plan the rest of this week',
  'week.noplan.text': 'It starts from today, so you’re not behind.',
  'week.noplan.go': 'See the plan',
  'week.noplan.alt': 'Just help me with tonight',
  'week.you_choose': 'You choose',
  'next.title': 'Next week',
  'next.placeholder': 'Placeholder',
  'next.line': 'You can change it from Monday.',
  'next.back': 'Back to home',

  // Recipe sheet
  'rec.which_dish': 'Which dish',
  'rec.app': 'The app’s recipe, for {n} people',
  'rec.yours': 'Your recipe, for {n} people',
  'rec.make.title': 'Make it your way at home?',
  'rec.make.body': 'Add your family’s recipe once. We’ll use it every time this dish comes up.',
  'rec.photo': 'Take a photo',
  'rec.type': 'Type or paste',
  'rec.use': 'Use my recipe',
  'rec.use.on': 'Used every time this dish comes up',
  'rec.use.off': 'Off, so you’ll get the app’s recipe',
  'rec.edit': 'Edit',
  'rec.new_photo': 'New photo',
  'rec.remove': 'Remove',
  'rec.add.title': 'Add your recipe',
  'rec.paste.label': 'Paste it from WhatsApp or type it in. We’ll sort out the ingredients and steps.',
  'rec.paste.hint': 'For 4\n2 cups rice\n1 cup moong dal\nWash the rice and dal.\nCook for 4 whistles.',
  'rec.continue': 'Continue',
  'rec.review.title': 'Did we get it right?',
  'rec.check.photo': 'That line was hard to read.',
  'rec.check.text': 'We weren’t sure if it’s an ingredient or a step.',
  'rec.check.one': 'Please check “{line}”.',
  'rec.check.many': 'Please check the {n} highlighted lines.',
  'rec.check.many_sub': 'They were hard to read, or we weren’t sure where they go.',
  'rec.serves.q': 'How many people is this recipe for?',
  'rec.serves.more': 'More',
  'rec.serves.fewer': 'Fewer',
  'rec.scale.same': 'That matches your home, so nothing changes.',
  'rec.scale.diff': 'We’ll adjust the ingredients for your home of {n}.',
  'rec.ingredients': 'Ingredients',
  'rec.steps': 'Steps, one per line',
  'rec.not_listed': 'Not on the shopping list, so buy these yourself: {items}.',
  'rec.save': 'Use this from now on',
  'rec.sample': 'Sample result',
  'rec.sample.why': 'No photo reader is set up yet, so this is an example of what you’d get.',
  'rec.step_note': 'Amounts in this step are for {n} people.',
  'rec.saved': 'Saved. {dish} will always use your recipe.',
  'rec.removed': 'Back to the app’s recipe.',
  'rec.cam.label': 'Photograph your recipe',
  'rec.cam.title': 'Fit the recipe in the frame',
  'rec.cam.reading': 'Reading your recipe',
  'rec.cam.fix': 'You can fix anything it gets wrong',
  'rec.cam.gallery': 'Gallery',
  'rec.cam.take': 'Take photo',
  'rec.cam.type': 'Type it',
  'rec.cam.hint': 'Lay the page flat, in good light.',
  'rec.err.blurry': 'That photo is too blurry to read. Try again in good light, with the whole page in the frame.',
  'rec.err.no_recipe': 'We couldn’t find a recipe in that photo.',
  'rec.err.offline': 'You’re offline, so we can’t read the photo right now.',
  'rec.err.too_large': 'That photo is too large to send. Try another one.',
  'rec.err.camera': 'No photo was taken. If the camera is blocked, allow it in your browser settings, or pick one from your gallery.',
  'rec.err.failed': 'Something went wrong reading the photo.',
  'rec.err.open': 'That photo couldn’t be opened. Try another one.',
  'rec.try_again': 'Try again',
  'rec.type_instead': 'Type it instead',

  // Cooking mode
  'cook.step': 'Step {n} of {of}',
  'cook.back': 'Back',
  'cook.next': 'Next',
  'cook.done': 'Done, let’s eat',
  'cook.stop': 'Stop cooking',
  'cook.for': 'For {n} people',
  'cook.for_mine': 'Your recipe, for {n} people',
  'cook.ready': 'Get these ready',
  'cook.base.rice': 'Cook the rice.',
  'cook.base.phulka': 'Make fresh phulka.',
  'cook.base.makki': 'Make the makki di roti.',
  'cook.carry': 'Warm up the {dish} from lunch.',
  'cook.leftovers.1': 'Warm up what’s left from the week.',
  'cook.leftovers.2': 'Make fresh phulka if you need it.',
} as const;

export type HomeKey = keyof typeof en;

export function ht(key: HomeKey, vars: Record<string, string | number> = {}): string {
  let s: string = en[key];
  // A missing name drops ", {name}" rather than leaving the comma.
  if (s.includes('{name}') && !vars.name) s = s.replace(/,\s*\{name\}/, '');
  return s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
}

export const itemsText = (n: number) => (n === 1 ? ht('items.one') : ht('items.other', { n }));
