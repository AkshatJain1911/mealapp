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
  'home.plan': 'Your weekly plan goes here.',
  'home.restart': 'Restart onboarding',
} as const;

export type FirstRunKey = keyof typeof en;
