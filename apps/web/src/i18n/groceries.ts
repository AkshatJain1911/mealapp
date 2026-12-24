/**
 * Grocery screen strings, from design/groceries-reference.html. Amounts are only ever an app's live
 * prices (founder decision, Dec 2026); savings are not shown.
 * TODO(i18n): Hinglish launch copy. The share list itself is always Hindi (item names come from data).
 */
const en = {
  'title': 'Groceries',
  'back.home': 'Back to home',
  'share_all': 'Send this list on WhatsApp',
  'stores.label': 'Choose an app',
  'untick': 'Tap what you have at home to strike it out',
  'eta': 'At your door in {mins} min',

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
  'row.open': 'More about {item}',
  'row.for': 'For {uses}.',
  'row.less': 'One less',
  'row.more': 'One more',

  'basics.title': 'Run out of anything?',
  'basics.body': 'Your week needs these too. We left them out because most kitchens have them.',

  'item.one': '{n} item',
  'item.other': '{n} items',

  'head.ready': 'Your groceries are ready',
  'head.empty': 'Nothing to buy',
  'head.all_bought': 'You have everything', // new: opened from home after everything was bought
  'head.checking': 'Checking prices', // new
  'head.checking_one': 'Checking {store}', // new
  'head.failed_all': 'Couldn’t check prices', // new
  'head.failed_one': 'Couldn’t check {store}', // new
  'sub.week.one': 'Everything for the week, for 1 person.',
  'sub.week.other': 'Everything for the week, for {n} people.',
  'sub.rest': 'What’s left to buy for this week.', // after the main order
  'sub.lacks': '{store} doesn’t have {items}.',
  'sub.empty': 'Tick anything you need.',
  'sub.all_bought': 'Nothing left to buy this week. Tick anything that ran out.',
  'sub.checking': 'Comparing {stores} for your list.', // new
  'sub.checking_solo': 'Looking up your list on {store}.', // new
  'sub.checking_one': 'This takes a few seconds.', // new
  'sub.failed_all': 'Your list is still here. Send it on WhatsApp, or try again.', // new
  'sub.failed_one': 'Tap its card to try again, or pick another app.', // new
  'sub.only_failed': 'Couldn’t check {stores}. Tap a card to try again.', // new

  'tag.connect': 'Not connected',
  'tag.address': 'Pick an address',
  'tag.best': 'Best price',
  'tag.all': 'All items',
  'tag.missing': '{n} missing',
  'tag.mins': '{mins} min',
  'tag.checking': 'Checking…', // new
  'tag.failed': 'Couldn’t check', // new
  'card.retry': '{store}: couldn’t check prices. Tap to try again.', // new

  // The only word about money: shown when the week goes over, and nothing otherwise.
  'over': 'Over your weekly budget',
  'over.little': 'A little over your weekly budget',
  'order': 'Order on {store}',
  'retry': 'Try again', // new
  'connect': 'Connect {store}',
  'connect.note': 'You sign in on Swiggy’s own page. We never see your number or OTP.',
  'sub.connect': 'Connect it to see today’s prices and fill your cart in one tap.',
  'sub.address': 'Pick a delivery address to see today’s prices.',
  'address.pick': 'Pick a delivery address',
  'address.title': 'Where should it be delivered?',
  'address.note': 'Your addresses saved in Swiggy. Prices and stock depend on it.',
  'address.none': 'You have no saved address in Swiggy yet. Add one in the Instamart app, then come back.',
  'sub.refused': 'No prices right now. You can still order your list.',
  'address.failed': 'Couldn’t get your addresses. Try again in a bit.',
  'address.change': 'Change address',
  'address.sign_out': 'Disconnect Instamart',
  'total': 'Total',
  'total.note': 'Before delivery and other charges',
  'powered': 'Powered by Instamart',
  'toast.connected': 'Instamart is connected',
  'toast.connect_failed': 'Couldn’t connect Instamart. Try again.',
  'toast.connect_here': 'Instamart can only be connected at localhost:3000 on this computer for now.',
  'toast.copied': 'Your list is copied. Add the items in {store}.',
  'toast.copy_failed': 'Couldn’t copy the list. Send it on WhatsApp from the top right.',
  'toast.opened': 'Your Instamart cart is filled. Pay there to place the order.',

  'share.veg': 'Your sabziwala list',
  'share.all': 'Send the whole list',
  'share.note': '{items}, in Hindi.',
  'share.send': 'Send on WhatsApp',

  'cart.yours': 'Your cart', // new
  'cart.see': 'See what’s in your cart', // new
  'cart.empty': 'Nothing in it yet.', // new
  'cart.basics': 'Oil, salt and masalas', // new
  'cart.show': 'See what’s in it', // new
  'cart.hide': 'Back to the cart', // new
  'cart.filling': 'Filling your {store} cart',
  'cart.ready': 'Your {store} cart is ready',
  'cart.failed': 'Couldn’t fill your {store} cart', // new
  'cart.progress': '{n} of {items} added',
  'cart.all_in': 'Everything is in.',
  'cart.some_in': 'Everything they have is in.',
  'cart.check': '{lead} Check it over and pay in {store}.',
  'cart.failed_body': 'Nothing was ordered. Try again in a bit.', // new
  'cart.other_address': 'Your {store} cart has things for another address. Empty it in {store}, or pick that address here, and try again.',
  'cart.sending': 'Adding {items}. This takes a few seconds.',
  'cart.kept': 'Already in your cart',
  'cart.to_pay': 'To pay',
  'cart.fewer': 'Fewer than you need',
  'cart.cancel': 'Cancel',
  'cart.pay': 'Open {store} to pay',
  'cart.open': 'Open {store}',
  'cart.ours_filling': 'Filling your cart',
  'cart.ours_ready': 'Your cart is ready',
  'cart.ours_check': 'Everything is in. Open {store} and add these there.',
  'cart.ours_nothing': 'Your list is copied when you tap.',
  'cart.close': 'Close',
  'cart.nothing': 'Nothing is ordered until you pay there.',
  'cart.added': 'Added',
  'cart.arrives': 'Arrives in',
  'cart.mins': 'about {mins} min',
  'cart.not_on': 'Not on {store}',
  'cart.ran_out': 'Ran out just now', // new

  'toast.demo_pay': 'This is a demo. Nothing was ordered.', // sample stores only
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
} as const;

export type GroceryKey = keyof typeof en;

export function gt(key: GroceryKey, vars: Readonly<Record<string, string | number>> = {}): string {
  return en[key].replace(/\{(\w+)\}/g, (whole, name: string) => String(vars[name] ?? whole));
}

export const items = (n: number): string => gt(n === 1 ? 'item.one' : 'item.other', { n });

export const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'] as const;
