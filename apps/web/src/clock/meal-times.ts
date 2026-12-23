/**
 * When each meal ends, in IST, as minutes after midnight. Home shows the next meal until its time is
 * up, then the one after; after dinner it asks how dinner was. Change the times here only.
 */
export const MEAL_TIMES = {
  /** Breakfast is shown until 11:00. */
  breakfast_until: 11 * 60,
  /** Lunch until 16:00. */
  lunch_until: 16 * 60,
  /** Dinner until 21:30; after that, "How was the …?". */
  dinner_until: 21 * 60 + 30,
} as const;
