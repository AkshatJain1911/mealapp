import type { BaseUnit } from '@mealapp/data';
import type { Use } from './build-list';
import type { PackStyle, Section } from './catalog';
import type { IconId } from './components/grocery-icon';

/** One line of the grocery list: an ingredient, summed over the week and rounded up to whole packs. */
export interface GroceryItem {
  /** The ingredient id (or `ref:…` in the design's reference list). */
  id: string;
  name: string;
  name_hi: string;
  section: Section;
  icon: IconId;
  tint: string;
  unit: BaseUnit;
  /** What the week's meals need, as bought, in `unit`. */
  need: number;
  pack_size: number;
  /** Whole packs that cover `need`: the suggested amount. The stepper goes up and down from it, a pack at a time. */
  packs: number;
  /** How its amounts are written. Missing in the design's reference list. */
  style?: PackStyle;
  /** The suggested amount: "3 kg", "7 packs of 1 L"; in Hindi "3 किलो", "7 लीटर". */
  pack_label: string;
  pack_label_hi: string;
  /** "aloo methi, Monday lunch and dinner and aloo gobi on Wednesday": what needs it, and when. */
  uses: string;
  /** "About 2 kg left for next week.", "In season.", "Keeps for weeks." Empty when there is nothing to say. */
  note: string;
  /** The dataset's estimated price for one pack, in paise. Mock stores price from it; real ones won't. */
  seed_pack_paise: number | null;
  /** How much of the suggested amount this week uses: 1 for fresh things, less for staples that last the month. */
  week_share: number;
  /** Meals that use it, as `${day}:${slot}` (a carried-forward sabzi lists lunch and dinner). */
  meals: string[];
  /** Every dish, base and side that needs it, by day and meal. */
  useList?: readonly Use[];
  /** Already bought (or sent to an app), enough for what the plan needs now: shown as "Already have it". */
  have?: boolean;
  /** Set by compareNeeds: not on the list when the week was last settled (a change added it). */
  added?: boolean;
  /** Set by compareNeeds: "for gajar matar on Monday", only the meals the change added. */
  forText?: string;
}

export interface GroceryList {
  week_of: string;
  /** "28 Dec to 3 Jan". */
  label: string;
  /** In group order, then the catalogue's order within a group. Basics are not here. */
  items: GroceryItem[];
  /** Oil, salt, masalas, tea, sugar that the week uses. Unticked until tapped. */
  basics: GroceryItem[];
}
