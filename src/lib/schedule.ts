import { addDays, differenceInDays, format, isBefore, isSameDay, parseISO } from "date-fns";
import type { ShowPlan } from "./types";

export const DEFAULT_MINUTES = 45;

export type ScheduleDay = {
  date: Date;
  episodes: number;
  /** Overall episode number of the first episode that day (1-based). */
  startEpisode: number;
  label: string;
};

function today() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Spreads the remaining episodes over your watch days from today through the
 * target date. With fewer episodes than days, one episode per session, spaced
 * evenly; otherwise an even split with the extras on the earliest days.
 */
export function buildSchedule({
  totalEpisodes,
  episodesWatched = 0,
  targetDate,
  watchDays,
}: {
  totalEpisodes: number;
  episodesWatched?: number;
  targetDate: string | Date;
  watchDays: number[];
}): ScheduleDay[] {
  const remaining = totalEpisodes - episodesWatched;
  if (remaining <= 0 || !watchDays || watchDays.length === 0) return [];
  const end = typeof targetDate === "string" ? parseISO(targetDate) : targetDate;

  const days: Date[] = [];
  for (let d = today(); isBefore(d, end) || isSameDay(d, end); d = addDays(d, 1)) {
    if (watchDays.includes(d.getDay())) days.push(new Date(d));
  }
  if (days.length === 0) return [];

  if (remaining <= days.length) {
    return Array.from({ length: remaining }, (_, k) => {
      const date = days[Math.round((k * (days.length - 1)) / (remaining - 1 || 1))];
      return { date, episodes: 1, startEpisode: episodesWatched + k + 1, label: format(date, "EEE, MMM d") };
    });
  }

  const base = Math.floor(remaining / days.length);
  const extra = remaining % days.length;
  let next = episodesWatched;
  return days.map((date, k) => {
    const episodes = base + (k < extra ? 1 : 0);
    const day = { date, episodes, startEpisode: next + 1, label: format(date, "EEE, MMM d") };
    next += episodes;
    return day;
  });
}

export type PaceStatus = "on-track" | "tight" | "behind" | "overdue" | "completed";

/** Remaining episodes, days left and the daily pace needed to hit the target date. */
export function paceStats(show: Pick<ShowPlan, "total_episodes" | "episodes_watched" | "target_date" | "episode_duration_minutes">) {
  const remaining = show.total_episodes - (show.episodes_watched || 0);
  const daysLeft = differenceInDays(parseISO(show.target_date), today());
  const perDay = daysLeft > 0 ? remaining / daysLeft : remaining;
  const minutesPerDay = perDay * (show.episode_duration_minutes || DEFAULT_MINUTES);
  const progress = show.total_episodes > 0 ? ((show.episodes_watched || 0) / show.total_episodes) * 100 : 0;

  let paceStatus: PaceStatus = "on-track";
  if (remaining === 0) paceStatus = "completed";
  else if (daysLeft <= 0) paceStatus = "overdue";
  else if (perDay > 5) paceStatus = "behind";
  else if (perDay > 3) paceStatus = "tight";

  return { remaining, daysLeft, perDay, minutesPerDay, progress, paceStatus };
}

/** Minutes you'd need to watch today to stay on pace across all active shows. */
export function watchTodayMinutes(shows: ShowPlan[]) {
  return shows
    .filter((s) => s.status !== "completed")
    .reduce((sum, s) => {
      const remaining = s.total_episodes - (s.episodes_watched || 0);
      const days = differenceInDays(parseISO(s.target_date), new Date());
      if (days <= 0 || remaining <= 0) return sum;
      return sum + (remaining / days) * (s.episode_duration_minutes || DEFAULT_MINUTES);
    }, 0);
}

/** New status after changing the watched count. */
export function statusAfterWatching(show: ShowPlan, watched: number): ShowPlan["status"] {
  if (watched >= show.total_episodes) return "completed";
  return show.status === "completed" ? "active" : show.status;
}
