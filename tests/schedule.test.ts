import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, format } from "date-fns";
import { buildSchedule, paceStats, statusAfterWatching } from "../src/lib/schedule.ts";
import type { ShowPlan } from "../src/lib/types.ts";

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
const inDays = (n: number) => format(addDays(new Date(), n), "yyyy-MM-dd");

test("splits evenly with extras on the earliest days", () => {
  // today + 4 more days = 5 sessions, 12 episodes → 3,3,2,2,2
  const s = buildSchedule({ totalEpisodes: 12, targetDate: inDays(4), watchDays: ALL_DAYS });
  assert.deepEqual(s.map((d) => d.episodes), [3, 3, 2, 2, 2]);
  assert.deepEqual(s.map((d) => d.startEpisode), [1, 4, 7, 9, 11]);
});

test("spaces single episodes out when there are more days than episodes", () => {
  const s = buildSchedule({ totalEpisodes: 3, targetDate: inDays(10), watchDays: ALL_DAYS });
  assert.equal(s.length, 3);
  assert.ok(s.every((d) => d.episodes === 1));
  assert.equal(format(s[0].date, "yyyy-MM-dd"), inDays(0));
  assert.equal(format(s[1].date, "yyyy-MM-dd"), inDays(5));
  assert.equal(format(s[2].date, "yyyy-MM-dd"), inDays(10));
});

test("starts after the episodes already watched", () => {
  const s = buildSchedule({ totalEpisodes: 10, episodesWatched: 8, targetDate: inDays(1), watchDays: ALL_DAYS });
  assert.deepEqual(s.map((d) => [d.startEpisode, d.episodes]), [[9, 1], [10, 1]]);
});

test("only uses the chosen weekdays", () => {
  const today = new Date().getDay();
  const s = buildSchedule({ totalEpisodes: 20, targetDate: inDays(13), watchDays: [today] });
  assert.equal(s.length, 2);
  assert.ok(s.every((d) => d.date.getDay() === today));
});

test("empty when finished, no days chosen, or the date has passed", () => {
  assert.deepEqual(buildSchedule({ totalEpisodes: 5, episodesWatched: 5, targetDate: inDays(5), watchDays: ALL_DAYS }), []);
  assert.deepEqual(buildSchedule({ totalEpisodes: 5, targetDate: inDays(5), watchDays: [] }), []);
  assert.deepEqual(buildSchedule({ totalEpisodes: 5, targetDate: inDays(-1), watchDays: ALL_DAYS }), []);
});

const plan = (p: Partial<ShowPlan>): ShowPlan => ({
  id: "x",
  title: "Show",
  tvmaze_id: null,
  poster_url: null,
  total_episodes: 20,
  total_seasons: 2,
  episodes_watched: 0,
  episode_duration_minutes: 30,
  target_date: inDays(10),
  watch_days: ALL_DAYS,
  notes: null,
  status: "active",
  created_at: new Date().toISOString(),
  ...p,
});

test("pace status thresholds", () => {
  assert.equal(paceStats(plan({ total_episodes: 20 })).paceStatus, "on-track"); // 2/day
  assert.equal(paceStats(plan({ total_episodes: 40 })).paceStatus, "tight"); // 4/day
  assert.equal(paceStats(plan({ total_episodes: 60 })).paceStatus, "behind"); // 6/day
  assert.equal(paceStats(plan({ target_date: inDays(0) })).paceStatus, "overdue");
  assert.equal(paceStats(plan({ episodes_watched: 20 })).paceStatus, "completed");
  const { perDay, minutesPerDay, progress } = paceStats(plan({ episodes_watched: 5 }));
  assert.equal(perDay, 1.5);
  assert.equal(minutesPerDay, 45);
  assert.equal(progress, 25);
});

test("watching the last episode completes the show; going back reopens it", () => {
  assert.equal(statusAfterWatching(plan({}), 20), "completed");
  assert.equal(statusAfterWatching(plan({ status: "completed" }), 19), "active");
  assert.equal(statusAfterWatching(plan({ status: "paused" }), 3), "paused");
});
