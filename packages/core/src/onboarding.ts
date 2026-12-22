// Onboarding questions as data: which to ask, in what order, and how a home-state answer is read.
// Framework-free: the WhatsApp bot drives it. Prompts are i18n keys; copy lives with the bot.
import type { Cuisine, Diet, Household, IndianState, MealSlot, PortionSize } from './types';
import { defaultDietFor } from './household';

export type OnboardingStepId =
  | 'members' | 'budget' | 'home_state' | 'home_state_wheat_check' | 'diet' | 'cuisines' | 'slots';

/** What onboarding has collected so far. `undefined` = not asked yet. */
export interface OnboardingDraft {
  members?: PortionSize[];
  budget_per_person_weekly_paise?: number;
  /** Set when answered. */
  home_state?: IndianState;
  /** True when the household skipped the home-state question. */
  home_state_skipped?: boolean;
  /** The one follow-up for North/West households that skipped: Punjab, Haryana or Rajasthan? */
  wheat_check_done?: boolean;
  diet?: Diet;
  cuisines?: Cuisine[];
  slots?: MealSlot[];
}

/**
 * Home state is its own question, optional but always asked, with a skip reply. It comes before diet
 * so a Punjab, Haryana or Rajasthan answer can pre-select vegetarian (defaultDietFor), and it sets the
 * cereal regime and non-veg frequency. Skipped, the regime falls back to the cuisine choice.
 *
 * The fallback can't tell a Punjabi household (wheat-only) from a UP one (mixed), so a household that
 * skipped and then picks North or West cuisine, or no preference, gets one yes/no follow-up naming the
 * three wheat-only states. Asked once; "none of these" leaves it mixed. A stateless household gets the
 * relaxed dal rule and its regime's rice target either way; only a Delhi or UP answer to the home-state
 * question gets the stricter dal-on-rice lunch (and 5–6 rice meals), which is why it is always asked.
 */
export function nextOnboardingStep(d: OnboardingDraft): OnboardingStepId | null {
  if (!d.members) return 'members';
  if (d.budget_per_person_weekly_paise === undefined) return 'budget';
  if (!d.home_state && !d.home_state_skipped) return 'home_state';
  if (!d.diet) return 'diet';
  if (!d.cuisines) return 'cuisines';
  if (needsWheatCheck(d)) return 'home_state_wheat_check';
  if (!d.slots) return 'slots';
  return null;
}

const needsWheatCheck = (d: OnboardingDraft) =>
  !d.home_state && d.home_state_skipped === true && !d.wheat_check_done && d.cuisines !== undefined &&
  (d.cuisines.length === 0 || d.cuisines.includes('north') || d.cuisines.includes('west'));

/** Every question in the order it is asked. The wheat check only appears when it applies. */
export const ONBOARDING_ORDER: readonly OnboardingStepId[] = [
  'members', 'budget', 'home_state', 'diet', 'cuisines', 'home_state_wheat_check', 'slots',
];

/** The questions this household sees. An answered wheat check stays in, so a surface can step back to it. */
const stepsFor = (d: OnboardingDraft): OnboardingStepId[] =>
  ONBOARDING_ORDER.filter((s) => s !== 'home_state_wheat_check' || needsWheatCheck({ ...d, wheat_check_done: false }));

/** The question after `step`, answered or not (for surfaces that can go back). null = finished. */
export const stepAfter = (d: OnboardingDraft, step: OnboardingStepId): OnboardingStepId | null =>
  stepsFor(d).find((s) => ONBOARDING_ORDER.indexOf(s) > ONBOARDING_ORDER.indexOf(step)) ?? null;

/** The question before `step`; null on the first. */
export const stepBefore = (d: OnboardingDraft, step: OnboardingStepId): OnboardingStepId | null =>
  stepsFor(d).filter((s) => ONBOARDING_ORDER.indexOf(s) < ONBOARDING_ORDER.indexOf(step)).at(-1) ?? null;

/** Whether `step` can be shown: it applies, and everything before it is answered. */
export function canVisitStep(d: OnboardingDraft, step: OnboardingStepId): boolean {
  if (!stepsFor(d).includes(step)) return false;
  const next = nextOnboardingStep(d);
  return next === null || ONBOARDING_ORDER.indexOf(step) <= ONBOARDING_ORDER.indexOf(next);
}

/** The quick replies for the wheat check. */
export const WHEAT_CHECK_STATES: readonly IndianState[] = ['punjab', 'haryana', 'rajasthan'];

/** The diet to pre-select at the diet question: the user's own choice always wins. */
export const dietPreselection = (d: OnboardingDraft): Diet | undefined => defaultDietFor(d.home_state);

/** i18n keys for each step. Hinglish copy is in the bot's message catalogue. */
export const ONBOARDING_PROMPT_KEY: Readonly<Record<OnboardingStepId, string>> = {
  members: 'onboarding.members',
  budget: 'onboarding.budget',
  home_state: 'onboarding.home_state',
  home_state_wheat_check: 'onboarding.home_state_wheat_check',
  diet: 'onboarding.diet',
  cuisines: 'onboarding.cuisines',
  slots: 'onboarding.slots',
};
/** Re-asked once when a home-state answer isn't recognised (often a city: "Bangalore"). */
export const HOME_STATE_RETRY_KEY = 'onboarding.home_state_retry';

// ─── Reading a home-state answer ──────────────────────────────────────────────────────────────

export type HomeStateAnswer =
  | { kind: 'state'; state: IndianState }
  | { kind: 'skip' }
  | { kind: 'unrecognised' };

const SKIP_WORDS = new Set([
  'skip', 'pass', 'later', 'no', 'nahi', 'nahin', 'na', 'chhodo', 'chodo', 'rehne do', 'baad mein', 'baad me',
  'none', 'none of these', 'koi nahi', 'not sure', 'pata nahi', 'skip karo',
]);

/** Names, short forms, old names and Devanagari, normalised (lower case, no punctuation). */
const STATE_ALIASES: Readonly<Record<IndianState, readonly string[]>> = {
  'andhra-pradesh': ['andhra pradesh', 'andhra', 'ap', 'आंध्र प्रदेश'],
  'arunachal-pradesh': ['arunachal pradesh', 'arunachal', 'अरुणाचल प्रदेश'],
  assam: ['assam', 'असम'],
  bihar: ['bihar', 'बिहार'],
  chhattisgarh: ['chhattisgarh', 'chattisgarh', 'cg', 'छत्तीसगढ़'],
  delhi: ['delhi', 'new delhi', 'dilli', 'दिल्ली'],
  goa: ['goa', 'गोवा'],
  gujarat: ['gujarat', 'gujrat', 'गुजरात'],
  haryana: ['haryana', 'हरियाणा'],
  'himachal-pradesh': ['himachal pradesh', 'himachal', 'hp', 'हिमाचल प्रदेश', 'हिमाचल'],
  'jammu-kashmir': ['jammu kashmir', 'jammu and kashmir', 'jammu & kashmir', 'j&k', 'kashmir', 'jammu', 'जम्मू कश्मीर'],
  jharkhand: ['jharkhand', 'झारखंड'],
  karnataka: ['karnataka', 'कर्नाटक'],
  kerala: ['kerala', 'keralam', 'केरल'],
  'madhya-pradesh': ['madhya pradesh', 'mp', 'मध्य प्रदेश'],
  maharashtra: ['maharashtra', 'महाराष्ट्र'],
  manipur: ['manipur', 'मणिपुर'],
  meghalaya: ['meghalaya', 'मेघालय'],
  mizoram: ['mizoram', 'मिज़ोरम', 'मिजोरम'],
  nagaland: ['nagaland', 'नागालैंड'],
  odisha: ['odisha', 'orissa', 'ओडिशा', 'उड़ीसा'],
  punjab: ['punjab', 'panjab', 'pb', 'पंजाब'],
  rajasthan: ['rajasthan', 'rj', 'राजस्थान'],
  sikkim: ['sikkim', 'सिक्किम'],
  'tamil-nadu': ['tamil nadu', 'tamilnadu', 'tn', 'तमिलनाडु', 'तमिल नाडु'],
  telangana: ['telangana', 'तेलंगाना'],
  tripura: ['tripura', 'त्रिपुरा'],
  'uttar-pradesh': ['uttar pradesh', 'up', 'उत्तर प्रदेश'],
  uttarakhand: ['uttarakhand', 'uttaranchal', 'उत्तराखंड'],
  'west-bengal': ['west bengal', 'bengal', 'wb', 'पश्चिम बंगाल', 'बंगाल'],
};

const normalise = (s: string) =>
  s.toLowerCase().normalize('NFC').replace(/[.,!?'"()]/g, ' ').replace(/\s+/g, ' ').trim();

const ALIAS_TO_STATE = new Map<string, IndianState>(
  (Object.entries(STATE_ALIASES) as [IndianState, readonly string[]][]).flatMap(([state, names]) => names.map((n) => [normalise(n), state] as const)),
);

/**
 * Reads a free-text answer to the home-state question: a state name, short form (UP, TN, J&K), old name
 * (Orissa) or Devanagari; or a skip ("skip", "baad mein"). Filler like "hum UP se hain" is tolerated by
 * matching any word run. A city is deliberately not mapped: home state is where the food comes from,
 * not where the household lives, and a Bengaluru flat is often from Bihar.
 */
export function parseHomeState(text: string): HomeStateAnswer {
  const t = normalise(text);
  if (!t) return { kind: 'unrecognised' };
  if (SKIP_WORDS.has(t)) return { kind: 'skip' };
  const direct = ALIAS_TO_STATE.get(t);
  if (direct) return { kind: 'state', state: direct };
  // Longest word run first, so "west bengal" wins over "bengal" and "uttar pradesh" over "up".
  const words = t.split(' ');
  for (let len = Math.min(4, words.length); len >= 1; len--)
    for (let i = 0; i + len <= words.length; i++) {
      const hit = ALIAS_TO_STATE.get(words.slice(i, i + len).join(' '));
      if (hit) return { kind: 'state', state: hit };
    }
  return { kind: 'unrecognised' };
}

/** Applies a home-state answer to the draft. An unrecognised answer leaves it unanswered (re-ask once). */
export function answerHomeState(d: OnboardingDraft, a: HomeStateAnswer): OnboardingDraft {
  if (a.kind === 'state') return { ...d, home_state: a.state, home_state_skipped: false };
  if (a.kind === 'skip') {
    // Skipping on a second visit withdraws the earlier answer.
    const next: OnboardingDraft = { ...d, home_state_skipped: true };
    delete next.home_state;
    return next;
  }
  return d;
}

/** Applies the wheat check: one of the three states, or "none of these" (stays on the cuisine fallback). */
export function answerWheatCheck(d: OnboardingDraft, a: HomeStateAnswer): OnboardingDraft {
  const state = a.kind === 'state' && WHEAT_CHECK_STATES.includes(a.state) ? a.state : undefined;
  return { ...d, ...(state ? { home_state: state } : {}), wheat_check_done: true };
}

/** Where the household's cereal regime came from, so the app can say why ("from your cuisine choice"). */
export const regimeSource = (h: Pick<Household, 'food_region' | 'home_state'>): 'override' | 'home_state' | 'cuisines' =>
  h.food_region ? 'override' : h.home_state ? 'home_state' : 'cuisines';

