/**
 * Grocery screen strings. English copy is from design/groceries-reference.html, word for word; the
 * states the design doesn't draw (loading, an app failing, one app) are new and marked below.
 * TODO(i18n): Hinglish launch copy. The share list itself is always Hindi (item names come from data).
 */
const en = {
  'title': 'Groceries',
  'back': 'Back to your week',
  'back.home': 'Back to home',
  'later': 'I’ll order later',
  'share_all': 'Send this list on WhatsApp',
  'sample': 'Sample prices', // not in the design: mock prices are labelled while in use
  'stores.label': 'Choose an app',
  'untick': 'Tap what you have at home to strike it out',
  'eta': '{store} in {mins} min',

  // By dish: not in the design.
  'view.label': 'Show groceries',
  'view.dish': 'By dish',
  'view.all': 'All items',
  'slot.breakfast': 'breakfast',
  'slot.lunch': 'lunch',
  'slot.snack': 'snack',
  'slot.dinner': 'dinner',
  'dish.sides': 'Lunch sides',
  'dish.days': 'On {n} days',
  'dish.pick': 'Choose a dish',
  'dish.takes': '{amount} for this dish',
  'dish.shared': 'Also in {n} other dishes',
  'dish.shared_one': 'Also in 1 other dish',
  'dish.add': 'Add',
  'dish.basics': 'It also needs these. Add any you’ve run out of.',
  'dish.next': 'Next: {dish}',
  'dish.sabziwala': 'From your sabziwala',

  'group.veg': 'Veg and fruit',
  'group.dairy': 'Milk, dahi, paneer',
  'group.protein': 'Eggs, meat and fish', // not in the design
  'group.grain': 'Dal, rice, atta',
  'group.snack': 'Snacks and extras',
  'group.new': 'New for your changes',
  'changed': 'You changed your week, so we took out {items}.',
  'count': '{n} of {total}',

  'local.button': 'Buy from sabziwala',
  'local.title': '{items} for your sabziwala',
  'local.body': 'Taken out of your cart. Send the list in Hindi, with quantities.',
  'local.send': 'Send list',
  'local.back': 'Put back in cart',

  'row.have': 'Already have it',
  'row.not_on': 'Not on {store}',
  'row.times': '{n} x {pack}',
  'row.missing': 'Missing',
  'row.none': 'None',
  'row.compare': 'Details for {item}',
  'row.for': 'For {uses}.',
  'row.less': 'One less',
  'row.more': 'One more',

  'basics.title': 'Run out of anything?',
  'basics.body': 'Your week needs these too. We left them out because most kitchens have them.',

  'item.one': '{n} item',
  'item.other': '{n} items',

  'head.cheapest': '{store} is cheapest',
  'head.has_all': '{store} has it all',
  'head.has_more': '{store} has more of your list', // new: every app is missing something
  'head.cheaper': '{store} is {amount} cheaper',
  'head.empty': 'Nothing to buy',
  'head.all_bought': 'You have everything', // new: opened from home after everything was bought
  'head.checking': 'Checking prices', // new
  'head.checking_one': 'Checking {store}', // new
  'head.failed_all': 'Couldn’t check prices', // new
  'head.failed_one': 'Couldn’t check {store}', // new
  'head.solo': 'Your list on {store}', // new: one app configured
  'head.only': 'Only {store} could be checked', // new
  'sub.only_full': 'It’s also the only one with everything on your list.',
  'sub.only_full_bait': 'It’s the only one with everything on your list.',
  'sub.most': 'It has more of your list than the others.', // new
  'sub.tie': 'It ties with {store}. Fees included.',
  'sub.save': 'You save {amount} compared with {store}. Same list, fees included.',
  'sub.save_bait': 'You save {amount} compared with {store}. {bait} only looks lower because it has no {items}.',
  'sub.lacks': '{store} doesn’t have {items}.',
  'sub.same_list': 'Same list, fees included.',
  'sub.empty': 'Tick anything you need and the prices will come back.',
  'sub.all_bought': 'Nothing left to buy this week. Tick anything that ran out.',
  'sub.checking': 'Comparing {stores} for your list.', // new
  'sub.checking_solo': 'Looking up your list on {store}.', // new
  'sub.checking_one': 'This takes a few seconds.', // new
  'sub.failed_all': 'Your list is still here. Send it on WhatsApp, or try again.', // new
  'sub.failed_one': 'Tap its card to try again, or pick another app.', // new
  'sub.fees': 'Fees included.', // new
  'sub.only_failed': 'Couldn’t check {stores}. Tap a card to try again.', // new

  'tag.cheapest': 'Cheapest',
  'tag.missing': '{n} missing',
  'tag.same': 'Same price',
  'tag.more': '{amount} more',
  'tag.mins': '{mins} min',
  'tag.checking': 'Checking…', // new
  'tag.failed': 'Couldn’t check', // new
  'card.retry': '{store}: couldn’t check prices. Tap to try again.', // new

  'better': 'Save {amount} on {store}',
  'under': '{amount} under budget',
  'over': '{amount} over budget',
  'share_of_week': '{amount} is for this week', // new: the rest is staples that last the month
  'calm.checking': 'Checking prices…', // new
  'order': 'Order on {store}',
  'retry': 'Try again', // new

  'share.veg': 'Your sabziwala list',
  'share.all': 'Send the whole list',
  'share.note': '{items}, in Hindi.',
  'share.send': 'Send on WhatsApp',

  'cart.yours': 'Your cart', // new
  'cart.see': 'See what’s in your cart', // new
  'cart.empty': 'Nothing in it yet.', // new
  'cart.basics': 'Oil, salt and masalas', // new
  'cart.show': 'See {items}', // new
  'cart.hide': 'Back to the cart', // new
  'cart.filling': 'Filling your {store} cart',
  'cart.ready': 'Your {store} cart is ready',
  'cart.failed': 'Couldn’t fill your {store} cart', // new
  'cart.progress': '{n} of {items} added',
  'cart.all_in': 'Everything is in.',
  'cart.some_in': 'Everything they have is in.',
  'cart.check': '{lead} Check it over and pay in {store}.',
  'cart.failed_body': 'Nothing was ordered. Try again in a bit.', // new
  'cart.cancel': 'Cancel',
  'cart.pay': 'Open {store} to pay',
  'cart.close': 'Close',
  'cart.nothing': 'Nothing is ordered until you pay there.',
  'cart.fees': 'Fees included',
  'cart.free': '{fee}, free delivery',
  'cart.with_delivery': '{fee} with delivery',
  'cart.arrives': 'Arrives in',
  'cart.mins': 'about {mins} min',
  'cart.not_on': 'Not on {store}',
  'cart.ran_out': 'Ran out just now', // new

  'toast.demo_pay': 'This is a demo. Nothing was ordered. The real app opens your {store} cart, and you pay there.', // shown on home, under "Did your order go through?"; the design said "In the real app, this opens your … cart."
  'toast.retry': 'Checking {store} again',

  'uses.every_meal': 'almost every meal',
  'uses.lunch_dinner': '{names}, {day} lunch and dinner',
  'uses.on_day': '{names} on {day}',
  'uses.for_you': '{name} for you', // new: a "just me" portion
  'uses.on_two': '{names} on {a} and {b}',
  'uses.every_day': '{names} every day',
  'uses.on_n': '{names} on {n} days',
  'uses.more': '{n} more',
  'note.enough': 'Enough for next week too.',
  'note.left': 'About {amount} left for next week.',
  'note.season': 'In season.',
  'note.keeps': 'Keeps for weeks.',
  'note.volatile': 'Price changes week to week.', // CLAUDE.md: volatile produce is caveated
} as const;

export type GroceryKey = keyof typeof en;

export function gt(key: GroceryKey, vars: Readonly<Record<string, string | number>> = {}): string {
  return en[key].replace(/\{(\w+)\}/g, (whole, name: string) => String(vars[name] ?? whole));
}

export const items = (n: number): string => gt(n === 1 ? 'item.one' : 'item.other', { n });

export const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'] as const;
