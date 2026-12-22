import { mockPlanSource } from './mock-source';
import type { PlanSource } from './types';

/** The one place the plan's data comes from. Point this at the real planner when it is wired in. */
export const planSource: PlanSource = mockPlanSource;
