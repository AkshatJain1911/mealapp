/** First-run copy, English. The source of truth: every other language falls back to these strings. */
export const en = {
  greeting: 'Hello',
  continue: 'Continue',
  'splash.tagline': 'Aaj kya banega? Sorted.',
  'splash.skip': 'Skip intro',
  'language.subtitle': 'Pick the language you think about food in.',
  'language.legend': 'Language',
  'name.title': 'Who are we cooking for?',
  'name.label': 'Your name',
  'age.label': 'Your age',
  'age.optional': 'Optional',
  back: 'Back',
  'progress.label': 'Setup progress: {n} of 3 done',
  'features.label': 'What mealapp does',
  'features.slide': '{n} of {total}',
  'features.show': 'Show feature {n}',
  'features.get_started': 'Get started',
  'features.cart.title': 'The cheapest cart, in a tap',
  'features.cart.body': 'Compare Instamart, Zepto and Blinkit on the same list, then order from the cheapest.',
  'features.spin.title': 'Spin for dinner',
  'features.spin.body': 'See the best things you can cook with the groceries you already have.',
  'features.save.title': 'Watch the savings add up',
  'features.save.body': 'A dinner cooked at home costs a fraction of ordering in. Plan to a budget and keep the difference.',
  'home.plan': 'Your weekly plan goes here.',
  'home.restart': 'Restart onboarding',
} as const;

export type FirstRunKey = keyof typeof en;
