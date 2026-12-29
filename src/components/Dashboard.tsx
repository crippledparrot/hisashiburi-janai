"use client";

import { format, parseISO } from "date-fns";
import { Calendar, CircleCheckBig, Clock, Filter, Pause, Play, Plus, TrendingUp, Tv } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { Spinner, useData } from "@/lib/data/provider";
import { paceStats, watchTodayMinutes, type PaceStatus } from "@/lib/schedule";
import type { ShowPlan } from "@/lib/types";
import { Button } from "./ui";

const PACE_TEXT: Record<PaceStatus, string> = {
  "on-track": "text-emerald-400",
  tight: "text-amber-400",
  behind: "text-red-400",
  overdue: "text-red-500",
  completed: "text-primary",
};
const PACE_BG: Record<PaceStatus, string> = {
  "on-track": "bg-emerald-400/10",
  tight: "bg-amber-400/10",
  behind: "bg-red-400/10",
  overdue: "bg-red-500/10",
  completed: "bg-primary/10",
};

function ShowCard({ show, index }: { show: ShowPlan; index: number }) {
  const { remaining, daysLeft, perDay, minutesPerDay, progress, paceStatus } = paceStats(show);
  const Icon = show.status === "completed" || remaining === 0 ? CircleCheckBig : show.status === "paused" ? Pause : Play;
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05, duration: 0.4 }}>
      <Link
        href={`/show/${show.id}`}
        className="group block rounded-xl border border-border/60 bg-card transition-all duration-300 hover:border-primary/30 hover:bg-card/80"
      >
        <div className="p-5">
          <div className="mb-4 flex items-start justify-between">
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-heading text-lg font-semibold transition-colors group-hover:text-primary">{show.title}</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {show.episodes_watched || 0} / {show.total_episodes} episodes
              </p>
            </div>
            <div className={`rounded-lg p-2 ${PACE_BG[paceStatus]}`}>
              <Icon className={`h-4 w-4 ${PACE_TEXT[paceStatus]}`} />
            </div>
          </div>
          <div className="mb-4">
            <div className="h-2 overflow-hidden rounded-full bg-secondary">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.8, delay: index * 0.05 + 0.2 }}
              />
            </div>
            <p className="mt-1.5 text-right text-xs text-muted-foreground">{Math.round(progress)}%</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2 text-sm">
              <TrendingUp className="h-3.5 w-3.5 text-muted-foreground" />
              <span className={`font-medium ${PACE_TEXT[paceStatus]}`}>{remaining === 0 ? "Done!" : `${perDay.toFixed(1)} ep/day`}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-muted-foreground">{remaining === 0 ? "—" : `${Math.round(minutesPerDay)} min/day`}</span>
            </div>
            <div className="col-span-2 flex items-center gap-2 text-sm">
              <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="text-muted-foreground">
                {daysLeft > 0
                  ? `${daysLeft} days left · ${format(parseISO(show.target_date), "MMM d, yyyy")}`
                  : daysLeft === 0
                    ? "Due today!"
                    : `Overdue by ${Math.abs(daysLeft)} days`}
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center px-4 py-24 text-center"
    >
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10">
        <Tv className="h-10 w-10 text-primary" />
      </div>
      <h2 className="mb-2 font-heading text-2xl font-bold">No shows yet</h2>
      <p className="mb-8 max-w-sm text-muted-foreground">
        Start planning your binge-watching schedule. Add a show and set a target finish date — we&apos;ll calculate the rest.
      </p>
      <Link href="/add">
        <Button className="px-6">
          <Plus className="h-4 w-4" />
          Add Your First Show
        </Button>
      </Link>
    </motion.div>
  );
}

function StatsBar({ shows }: { shows: ShowPlan[] }) {
  const active = shows.filter((s) => s.status !== "completed");
  const completed = shows.filter((s) => s.status === "completed");
  const episodesLeft = active.reduce((sum, s) => sum + (s.total_episodes - (s.episodes_watched || 0)), 0);
  const stats = [
    { label: "Active Shows", value: active.length, icon: Tv, color: "text-primary" },
    { label: "Episodes Left", value: episodesLeft, icon: TrendingUp, color: "text-amber-400" },
    { label: "Watch Today", value: `${Math.round(watchTodayMinutes(shows))} min`, icon: Clock, color: "text-sky-400" },
    { label: "Completed", value: completed.length, icon: CircleCheckBig, color: "text-emerald-400" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {stats.map(({ label, value, icon: Icon, color }, i) => (
        <motion.div
          key={label}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.08, duration: 0.4 }}
          className="rounded-xl border border-border/60 bg-card p-4"
        >
          <div className="mb-2 flex items-center gap-2">
            <Icon className={`h-4 w-4 ${color}`} />
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
          </div>
          <p className="font-heading text-2xl font-bold">{value}</p>
        </motion.div>
      ))}
    </div>
  );
}

const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "paused", label: "Paused" },
  { key: "completed", label: "Completed" },
] as const;

export function Dashboard() {
  const { plans, loading, error } = useData();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");

  if (loading) return <Spinner />;
  if (error) return <p className="py-32 text-center text-red-400">{error}</p>;
  if (plans.length === 0) return <EmptyState />;

  const shown = filter === "all" ? plans : plans.filter((p) => p.status === filter);
  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
      >
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">Your Watchlist</h1>
          <p className="mt-1 text-muted-foreground">
            {plans.length} show{plans.length !== 1 ? "s" : ""} in your schedule
          </p>
        </div>
        <Link href="/add">
          <Button>
            <Plus className="h-4 w-4" />
            Add Show
          </Button>
        </Link>
      </motion.div>
      <StatsBar shows={plans} />
      <div className="flex items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${filter === f.key ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
          >
            {f.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {shown.map((show, i) => (
          <ShowCard key={show.id} show={show} index={i} />
        ))}
      </div>
      {shown.length === 0 && <p className="py-12 text-center text-muted-foreground">No {filter} shows found.</p>}
    </div>
  );
}
