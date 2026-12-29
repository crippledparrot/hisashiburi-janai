import type { SupabaseClient } from "@supabase/supabase-js";
import type { ShowPlan, ShowPlanInput } from "../types";
import type { Repo } from "./repo";

const COLUMNS =
  "id, title, tvmaze_id, poster_url, total_episodes, total_seasons, episodes_watched, episode_duration_minutes, target_date, watch_days, notes, status, created_at";

export class SupabaseRepo implements Repo {
  mode = "supabase" as const;
  constructor(private sb: SupabaseClient) {}

  async listPlans() {
    const { data, error } = await this.sb.from("show_plans").select(COLUMNS).order("created_at", { ascending: false });
    if (error) throw error;
    return data as ShowPlan[];
  }

  async createPlan(input: ShowPlanInput) {
    const { data, error } = await this.sb.from("show_plans").insert(input).select("id").single();
    if (error) throw error;
    return data.id as string;
  }

  async updatePlan(id: string, patch: Partial<ShowPlanInput>) {
    const { error } = await this.sb.from("show_plans").update(patch).eq("id", id);
    if (error) throw error;
  }

  async deletePlan(id: string) {
    const { error } = await this.sb.from("show_plans").delete().eq("id", id);
    if (error) throw error;
  }
}
