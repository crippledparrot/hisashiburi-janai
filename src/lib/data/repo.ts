import type { ShowPlan, ShowPlanInput } from "../types";

export interface Repo {
  mode: "supabase" | "local";
  /** Newest first. */
  listPlans(): Promise<ShowPlan[]>;
  createPlan(input: ShowPlanInput): Promise<string>;
  updatePlan(id: string, patch: Partial<ShowPlanInput>): Promise<void>;
  deletePlan(id: string): Promise<void>;
}
