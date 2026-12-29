"use client";

import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
  subWeeks,
} from "date-fns";
import { ChevronLeft, ChevronRight, Circle, CircleCheck, Clock, LoaderCircle, Tv } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Spinner, useData } from "@/lib/data/provider";
import { buildSchedule, DEFAULT_MINUTES, statusAfterWatching } from "@/lib/schedule";
import { findShowId, getEpisodeTitles, type EpisodeInfo } from "@/lib/tvmaze";
import type { ShowPlan } from "@/lib/types";

type Entry = { show: ShowPlan; episodes: number; startEpisode: number };
type EventMap = Record<string, Entry[]>;
type View = "month" | "week" | "day";

// One color per show, assigned in order (the Base44 app kept three parallel palettes).
const PALETTE = [
  { chip: "bg-violet-500/80", block: "bg-violet-500/20 border-violet-500 text-violet-300", bg: "bg-violet-500/10", border: "border-violet-500/50", text: "text-violet-300", dot: "bg-violet-500" },
  { chip: "bg-blue-500/80", block: "bg-blue-500/20 border-blue-500 text-blue-300", bg: "bg-blue-500/10", border: "border-blue-500/50", text: "text-blue-300", dot: "bg-blue-500" },
  { chip: "bg-emerald-500/80", block: "bg-emerald-500/20 border-emerald-500 text-emerald-300", bg: "bg-emerald-500/10", border: "border-emerald-500/50", text: "text-emerald-300", dot: "bg-emerald-500" },
  { chip: "bg-rose-500/80", block: "bg-rose-500/20 border-rose-500 text-rose-300", bg: "bg-rose-500/10", border: "border-rose-500/50", text: "text-rose-300", dot: "bg-rose-500" },
  { chip: "bg-amber-500/80", block: "bg-amber-500/20 border-amber-500 text-amber-300", bg: "bg-amber-500/10", border: "border-amber-500/50", text: "text-amber-300", dot: "bg-amber-500" },
  { chip: "bg-cyan-500/80", block: "bg-cyan-500/20 border-cyan-500 text-cyan-300", bg: "bg-cyan-500/10", border: "border-cyan-500/50", text: "text-cyan-300", dot: "bg-cyan-500" },
  { chip: "bg-fuchsia-500/80", block: "bg-fuchsia-500/20 border-fuchsia-500 text-fuchsia-300", bg: "bg-fuchsia-500/10", border: "border-fuchsia-500/50", text: "text-fuchsia-300", dot: "bg-fuchsia-500" },
];
type Color = (typeof PALETTE)[number];

const key = (d: Date) => format(d, "yyyy-MM-dd");

function MonthView({ current, events, colorOf, onDayClick }: { current: Date; events: EventMap; colorOf: (id: string) => Color; onDayClick: (d: Date) => void }) {
  const weeks: Date[][] = [];
  const last = endOfWeek(endOfMonth(current));
  for (let d = startOfWeek(startOfMonth(current)); d <= last; ) {
    const week: Date[] = [];
    for (let i = 0; i < 7; i++, d = addDays(d, 1)) week.push(d);
    weeks.push(week);
  }
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
      <div className="grid grid-cols-7 border-b border-border/60">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="py-2 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {d}
          </div>
        ))}
      </div>
      <div className="divide-y divide-border/40">
        {weeks.map((week) => (
          <div key={key(week[0])} className="grid min-h-[100px] grid-cols-7 divide-x divide-border/40">
            {week.map((day) => {
              const entries = events[key(day)] ?? [];
              return (
                <div
                  key={key(day)}
                  onClick={() => onDayClick(day)}
                  className={`min-w-0 cursor-pointer p-1.5 transition-colors hover:bg-secondary/40 ${isSameMonth(day, current) ? "" : "opacity-30"}`}
                >
                  <div className="mb-1 flex justify-center">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-sm font-medium transition-colors ${isToday(day) ? "bg-primary font-bold text-primary-foreground" : "text-foreground"}`}
                    >
                      {format(day, "d")}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {entries.slice(0, 3).map(({ show, episodes }) => (
                      <div key={show.id} className={`truncate rounded px-1.5 py-0.5 text-xs font-medium text-white ${colorOf(show.id).chip}`}>
                        {show.title} · {episodes} ep
                      </div>
                    ))}
                    {entries.length > 3 && <div className="px-1 text-xs text-muted-foreground">+{entries.length - 3} more</div>}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function WeekView({ current, events, colorOf, onDayClick }: { current: Date; events: EventMap; colorOf: (id: string) => Color; onDayClick: (d: Date) => void }) {
  const start = startOfWeek(current);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
      <div className="grid grid-cols-7 border-b border-border/60">
        {days.map((day) => (
          <div key={key(day)} onClick={() => onDayClick(day)} className="cursor-pointer py-3 text-center transition-colors hover:bg-secondary/40">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{format(day, "EEE")}</p>
            <div className="mt-1 flex justify-center">
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${isToday(day) ? "bg-primary text-primary-foreground" : "text-foreground"}`}
              >
                {format(day, "d")}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="grid min-h-[420px] grid-cols-7 divide-x divide-border/40">
        {days.map((day) => {
          const entries = events[key(day)] ?? [];
          return (
            <div key={key(day)} className="min-w-0 space-y-1.5 p-2">
              {entries.map(({ show, episodes }) => (
                <div key={show.id} className={`rounded-lg border-l-2 px-2 py-2 ${colorOf(show.id).block}`}>
                  <p className="truncate text-xs font-semibold leading-tight">{show.title}</p>
                  <p className="mt-0.5 text-xs opacity-80">
                    {episodes} ep · ~{episodes * (show.episode_duration_minutes || DEFAULT_MINUTES)} min
                  </p>
                </div>
              ))}
              {entries.length === 0 && (
                <div className="flex h-full items-start justify-center pt-4">
                  <span className="text-xs text-muted-foreground/40">—</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function EpisodeRow({
  show,
  number,
  info,
  watched,
  loadingTitle,
  color,
  onCheck,
}: {
  show: ShowPlan;
  number: number;
  info?: EpisodeInfo;
  watched: boolean;
  loadingTitle: boolean;
  color: Color;
  onCheck: (show: ShowPlan, n: number) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const check = async () => {
    if (watched || busy) return;
    setBusy(true);
    await onCheck(show, number);
    setBusy(false);
  };
  return (
    <div
      onClick={() => void check()}
      className={`group flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 transition-colors ${watched ? "opacity-50" : "hover:bg-white/5"}`}
    >
      <div className="flex-shrink-0">
        {busy ? (
          <LoaderCircle className="h-4 w-4 animate-spin text-muted-foreground" />
        ) : watched ? (
          <CircleCheck className={`h-4 w-4 ${color.text}`} />
        ) : (
          <Circle className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-foreground" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="flex-shrink-0 font-mono text-xs text-muted-foreground">Ep {number}</span>
          {loadingTitle ? (
            <span className="text-xs italic text-muted-foreground/60">Loading title...</span>
          ) : info ? (
            <span className={`truncate text-sm font-medium ${watched ? "line-through" : ""}`}>{info.title}</span>
          ) : (
            <span className="text-sm italic text-muted-foreground/60">Unknown title</span>
          )}
        </div>
        {info?.season && (
          <span className="text-xs text-muted-foreground">
            S{info.season} E{info.episode_in_season}
          </span>
        )}
      </div>
      <span className="flex-shrink-0 text-xs text-muted-foreground">~{show.episode_duration_minutes || DEFAULT_MINUTES}m</span>
    </div>
  );
}

function ShowDayCard({ entry, color, onCheck }: { entry: Entry; color: Color; onCheck: (show: ShowPlan, n: number) => Promise<void> }) {
  const { show, episodes, startEpisode } = entry;
  const [titles, setTitles] = useState<Record<number, EpisodeInfo>>({});
  const [loading, setLoading] = useState(true);
  const numbers = useMemo(() => Array.from({ length: episodes }, (_, i) => startEpisode + i), [episodes, startEpisode]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const id = show.tvmaze_id ?? (await findShowId(show.title));
        const found = id ? await getEpisodeTitles(id, numbers) : {};
        if (!cancelled) setTitles(found);
      } catch {
        // titles are a bonus; rows fall back to "Unknown title"
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [show.tvmaze_id, show.title, numbers]);

  const watched = show.episodes_watched || 0;
  return (
    <div className={`rounded-xl border ${color.bg} ${color.border} p-4`}>
      <div className="mb-3 flex items-center gap-3">
        <div className={`h-2 w-2 flex-shrink-0 rounded-full ${color.dot}`} />
        <p className={`font-heading text-base font-semibold ${color.text}`}>{show.title}</p>
        <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />~{episodes * (show.episode_duration_minutes || DEFAULT_MINUTES)}m
        </span>
      </div>
      <div className="space-y-0.5">
        {numbers.map((n) => (
          <EpisodeRow key={n} show={show} number={n} info={titles[n]} watched={watched >= n} loadingTitle={loading} color={color} onCheck={onCheck} />
        ))}
      </div>
      <div className="mt-3">
        <div className="h-1.5 overflow-hidden rounded-full bg-secondary/80">
          <div className={`h-full rounded-full ${color.dot}`} style={{ width: `${Math.round((watched / show.total_episodes) * 100)}%` }} />
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {watched} / {show.total_episodes} episodes watched
        </p>
      </div>
    </div>
  );
}

function DayView({ current, events, colorOf, onCheck }: { current: Date; events: EventMap; colorOf: (id: string) => Color; onCheck: (show: ShowPlan, n: number) => Promise<void> }) {
  const entries = events[key(current)] ?? [];
  const today = isToday(current);
  const episodes = entries.reduce((sum, e) => sum + e.episodes, 0);
  const minutes = entries.reduce((sum, e) => sum + e.episodes * (e.show.episode_duration_minutes || DEFAULT_MINUTES), 0);
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
      <div className={`border-b border-border/60 px-6 py-5 ${today ? "bg-primary/5" : ""}`}>
        <div className="flex items-center gap-3">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl font-heading text-xl font-bold ${today ? "bg-primary text-primary-foreground" : "bg-secondary text-foreground"}`}
          >
            {format(current, "d")}
          </div>
          <div>
            <p className="font-heading text-xl font-bold">{format(current, "EEEE")}</p>
            <p className="text-sm text-muted-foreground">
              {format(current, "MMMM yyyy")}
              {today ? " · Today" : ""}
            </p>
          </div>
        </div>
        {entries.length > 0 && (
          <div className="mt-4 flex items-center gap-6">
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Tv className="h-4 w-4" />
              <span>
                <span className="font-semibold text-foreground">{episodes}</span> episodes across {entries.length} show{entries.length !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>
                ~<span className="font-semibold text-foreground">{Math.round((minutes / 60) * 10) / 10}h</span> total
              </span>
            </div>
          </div>
        )}
      </div>
      <div className="p-6">
        {entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary">
              <Tv className="h-7 w-7 text-muted-foreground" />
            </div>
            <p className="font-medium text-muted-foreground">No episodes scheduled</p>
            <p className="mt-1 text-sm text-muted-foreground/60">Enjoy your day off!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((e) => (
              <ShowDayCard key={e.show.id} entry={e} color={colorOf(e.show.id)} onCheck={onCheck} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function CalendarView() {
  const { plans, loading, repo, refresh } = useData();
  const [view, setView] = useState<View>("month");
  const [current, setCurrent] = useState(() => new Date());

  const colorOf = useMemo(() => {
    const ids = [...plans].reverse().map((p) => p.id);
    return (id: string) => PALETTE[Math.max(ids.indexOf(id), 0) % PALETTE.length];
  }, [plans]);

  const events = useMemo(() => {
    const map: EventMap = {};
    for (const show of plans) {
      if (show.status === "completed" || !show.total_episodes || !show.target_date) continue;
      for (const { date, episodes, startEpisode } of buildSchedule({
        totalEpisodes: show.total_episodes,
        episodesWatched: show.episodes_watched || 0,
        targetDate: show.target_date,
        watchDays: show.watch_days,
      })) {
        (map[key(date)] ??= []).push({ show, episodes, startEpisode });
      }
    }
    return map;
  }, [plans]);

  const checkEpisode = async (show: ShowPlan, n: number) => {
    const watched = Math.max(show.episodes_watched || 0, n);
    await repo.updatePlan(show.id, { episodes_watched: watched, status: statusAfterWatching(show, watched) });
    await refresh();
  };

  const move = (dir: 1 | -1) =>
    setCurrent((c) =>
      view === "month" ? (dir === 1 ? addMonths(c, 1) : subMonths(c, 1)) : view === "week" ? (dir === 1 ? addWeeks(c, 1) : subWeeks(c, 1)) : addDays(c, dir),
    );
  const openDay = (d: Date) => {
    setCurrent(d);
    setView("day");
  };

  const heading =
    view === "month"
      ? format(current, "MMMM yyyy")
      : view === "week"
        ? `${format(startOfWeek(current), "MMM d")} – ${format(endOfWeek(current), "MMM d, yyyy")}`
        : format(current, "EEEE, MMMM d, yyyy");

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setCurrent(new Date())}
            className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-muted-foreground transition-all hover:bg-secondary hover:text-foreground"
          >
            Today
          </button>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Previous" onClick={() => move(-1)} className="rounded-lg p-1.5 transition-colors hover:bg-secondary">
              <ChevronLeft className="h-5 w-5 text-muted-foreground" />
            </button>
            <button type="button" aria-label="Next" onClick={() => move(1)} className="rounded-lg p-1.5 transition-colors hover:bg-secondary">
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </button>
          </div>
          <h2 className="font-heading text-xl font-bold">{heading}</h2>
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-secondary/50 p-1">
          {(["month", "week", "day"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`rounded-md px-4 py-1.5 text-sm font-medium capitalize transition-all ${view === v ? "bg-card text-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={view + key(current)}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18 }}
        >
          {view === "month" && <MonthView current={current} events={events} colorOf={colorOf} onDayClick={openDay} />}
          {view === "week" && <WeekView current={current} events={events} colorOf={colorOf} onDayClick={openDay} />}
          {view === "day" && <DayView current={current} events={events} colorOf={colorOf} onCheck={checkEpisode} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
