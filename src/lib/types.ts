export type ShowStatus = "active" | "paused" | "completed";

/** One show you're pacing yourself through (the Base44 `ShowPlan` entity). */
export type ShowPlan = {
  id: string;
  title: string;
  tvmaze_id: number | null;
  poster_url: string | null;
  total_episodes: number;
  total_seasons: number | null;
  episodes_watched: number;
  episode_duration_minutes: number;
  /** yyyy-MM-dd */
  target_date: string;
  /** 0 = Sunday … 6 = Saturday */
  watch_days: number[];
  notes: string | null;
  status: ShowStatus;
  created_at: string;
};

export type ShowPlanInput = Omit<ShowPlan, "id" | "created_at">;
