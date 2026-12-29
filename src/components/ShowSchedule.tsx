"use client";

import { format, isBefore, parseISO, startOfDay } from "date-fns";
import { ArrowLeft, Calendar, CircleCheck, Clock } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { Spinner, useData } from "@/lib/data/provider";
import { buildSchedule, DEFAULT_MINUTES } from "@/lib/schedule";
import { NotFound } from "./ShowDetail";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function ShowSchedule({ id }: { id: string }) {
  const { plans, loading } = useData();
  const show = plans.find((p) => p.id === id);
  if (loading) return <Spinner />;
  if (!show) return <NotFound />;

  const perEp = show.episode_duration_minutes || DEFAULT_MINUTES;
  const remaining = show.total_episodes - (show.episodes_watched || 0);
  const sessions = buildSchedule({
    totalEpisodes: show.total_episodes,
    episodesWatched: show.episodes_watched || 0,
    targetDate: show.target_date,
    watchDays: show.watch_days,
  });
  const today = startOfDay(new Date());
  const totalMinutes = remaining * perEp;
  const stats = [
    { label: "Sessions", value: sessions.length, icon: Calendar },
    { label: "Ep/Session avg", value: sessions.length > 0 ? Math.round((remaining / sessions.length) * 10) / 10 : 0, icon: CircleCheck },
    { label: "Total Time", value: `${(totalMinutes / 60).toFixed(1)}h`, icon: Clock },
  ];

  return (
    <div className="mx-auto max-w-2xl">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <Link href={`/show/${show.id}`} className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to {show.title}
        </Link>
        <div className="mb-8 flex items-start gap-4">
          {show.poster_url && (
            // eslint-disable-next-line @next/next/no-img-element -- remote poster
            <img src={show.poster_url} alt={show.title} className="h-20 w-14 rounded-lg object-cover" />
          )}
          <div>
            <h1 className="font-heading text-3xl font-bold tracking-tight">{show.title}</h1>
            <p className="mt-1 text-muted-foreground">
              {sessions.length} watch sessions · finish by {format(parseISO(show.target_date), "MMM d, yyyy")}
            </p>
          </div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-6 grid grid-cols-3 gap-3">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-border/60 bg-card p-4">
            <div className="mb-1 flex items-center gap-1.5">
              <Icon className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
            <p className="font-heading text-xl font-bold">{value}</p>
          </div>
        ))}
      </motion.div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Watch days:</span>
        {[...show.watch_days].sort().map((d) => (
          <span key={d} className="rounded-md bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
            {DAY_NAMES[d]}
          </span>
        ))}
      </div>

      {sessions.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground">
          <Calendar className="mx-auto mb-3 h-10 w-10 opacity-30" />
          <p>No schedule available. Check your watch days and target date.</p>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="space-y-1.5">
          {sessions.map((s, i) => {
            const past = isBefore(startOfDay(s.date), today);
            const isToday = s.date.getTime() === today.getTime();
            return (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: Math.min(0.2 + i * 0.02, 1) }}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 transition-all ${isToday ? "border-primary/50 bg-primary/8 ring-1 ring-primary/20" : past ? "border-border/30 bg-card/40 opacity-50" : "border-border/60 bg-card"}`}
              >
                <div className="flex items-center gap-3">
                  {isToday && <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">TODAY</span>}
                  {past && !isToday && <CircleCheck className="h-4 w-4 text-muted-foreground/50" />}
                  <span className={`text-sm font-medium ${past && !isToday ? "text-muted-foreground" : ""}`}>{s.label}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className={`font-semibold ${isToday ? "text-primary" : past ? "text-muted-foreground" : "text-foreground"}`}>{s.episodes} ep</span>
                  <span className="text-xs text-muted-foreground">~{Math.round(s.episodes * perEp)} min</span>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}
