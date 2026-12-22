import { plannerSource } from './planner-source';
import type { PlanSource } from './types';

/** The one place the plan's data comes from: core's planner. Tests of the screen's logic use mock-source. */
export const planSource: PlanSource = plannerSource;
