"use client";

import { format, parseISO } from "date-fns";
import { ArrowLeft, Calendar, CalendarDays, CircleCheckBig, Minus, Pause, Pen, Play, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Spinner, useData } from "@/lib/data/provider";
import { DEFAULT_MINUTES, paceStats, statusAfterWatching } from "@/lib/schedule";
import type { ShowPlan, ShowPlanInput } from "@/lib/types";
import { Stat } from "./AddShow";
import { Button, ConfirmDialog, Input } from "./ui";

export function NotFound() {
  return (
    <div className="py-32 text-center">
      <p className="text-muted-foreground">Show not found.</p>
      <Link href="/" className="mt-2 inline-block text-primary hover:underline">
        Back to Dashboard
      </Link>
    </div>
  );
}

export function ShowDetail({ id }: { id: string }) {
  const router = useRouter();
  const { plans, loading, repo, refresh } = useData();
  const [editingDate, setEditingDate] = useState(false);
  const [draftDate, setDraftDate] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const show = plans.find((p) => p.id === id);

  if (loading) return <Spinner />;
  if (!show) return <NotFound />;

  const save = async (patch: Partial<ShowPlanInput>) => {
    await repo.updatePlan(show.id, patch);
    await refresh();
  };
  const step = (delta: number) => {
    const watched = Math.max(0, Math.min(show.total_episodes, (show.episodes_watched || 0) + delta));
    return save({ episodes_watched: watched, status: statusAfterWatching(show, watched) });
  };
  const recalculate = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };
  const remove = async () => {
    await repo.deletePlan(show.id);
    await refresh();
    router.push("/");
  };

  const { remaining, daysLeft, perDay, minutesPerDay, progress } = paceStats(show);
  const hoursLeft = (remaining * (show.episode_duration_minutes || DEFAULT_MINUTES)) / 60;

  return (
    <div className="mx-auto max-w-2xl">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">{show.title}</h1>
            <div className="mt-2 flex items-center gap-3">
              <StatusBadge status={show.status} />
            </div>
          </div>
          <div className="flex gap-2">
            {show.status !== "completed" && (
              <Button variant="outline" size="sm" onClick={() => void save({ status: show.status === "paused" ? "active" : "paused" })}>
                {show.status === "paused" ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {show.status === "paused" ? "Resume" : "Pause"}
              </Button>
            )}
            <Button variant="outline" size="sm" aria-label="Delete show" onClick={() => setConfirmDelete(true)} className="text-destructive hover:text-destructive">
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="mb-6 rounded-xl border border-border/60 bg-card p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading font-semibold">Progress</h2>
          <span className="text-sm text-muted-foreground">
            {show.episodes_watched || 0} / {show.total_episodes}
          </span>
        </div>
        <div className="mb-6 h-4 overflow-hidden rounded-full bg-secondary">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 1 }}
          />
        </div>
        <div className="flex items-center justify-center gap-4">
          <Button variant="outline" size="icon" aria-label="One fewer episode" onClick={() => void step(-1)} disabled={(show.episodes_watched || 0) <= 0} className="h-12 w-12">
            <Minus className="h-5 w-5" />
          </Button>
          <div className="min-w-[120px] text-center">
            <p className="font-heading text-4xl font-bold">{show.episodes_watched || 0}</p>
            <p className="mt-1 text-xs text-muted-foreground">episodes watched</p>
          </div>
          <Button
            variant="outline"
            size="icon"
            aria-label="One more episode"
            onClick={() => void step(1)}
            disabled={(show.episodes_watched || 0) >= show.total_episodes}
            className="h-12 w-12"
          >
            <Plus className="h-5 w-5" />
          </Button>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="mb-6 rounded-xl border border-primary/20 bg-primary/5 p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <span className="font-heading text-sm font-semibold text-primary">Your Schedule</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => void recalculate()} disabled={refreshing} className="text-muted-foreground hover:text-primary">
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Recalculate
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Remaining" value={`${remaining} ep`} />
          <Stat label="Per Day" value={remaining === 0 ? "Done!" : daysLeft > 0 ? perDay.toFixed(1) : "—"} />
          <Stat label="Daily Time" value={remaining === 0 ? "—" : daysLeft > 0 ? `${Math.round(minutesPerDay)}m` : "—"} />
          <Stat label="Total Left" value={`${hoursLeft.toFixed(1)}h`} />
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="mb-6 rounded-xl border border-border/60 bg-card p-6"
      >
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <h2 className="font-heading font-semibold">Target Date</h2>
          </div>
          {!editingDate && (
            <Button
              variant="ghost"
              size="sm"
              aria-label="Change target date"
              onClick={() => {
                setDraftDate(show.target_date);
                setEditingDate(true);
              }}
            >
              <Pen className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
        {editingDate ? (
          <div className="mt-3 flex items-center gap-3">
            <Input type="date" value={draftDate} onChange={(e) => setDraftDate(e.target.value)} className="flex-1" />
            <Button
              size="sm"
              disabled={!draftDate}
              onClick={async () => {
                await save({ target_date: draftDate });
                setEditingDate(false);
              }}
            >
              Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditingDate(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <div className="mt-1">
            <p className="text-lg font-medium">{format(parseISO(show.target_date), "MMMM d, yyyy")}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              {daysLeft > 0 ? `${daysLeft} days remaining` : daysLeft === 0 ? "Due today!" : `Overdue by ${Math.abs(daysLeft)} days`}
            </p>
          </div>
        )}
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="mb-6">
        <Link href={`/show/${show.id}/schedule`}>
          <Button variant="outline" className="w-full">
            <CalendarDays className="h-4 w-4" />
            View Full Calendar Schedule
          </Button>
        </Link>
      </motion.div>

      {show.notes && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="rounded-xl border border-border/60 bg-card p-6">
          <h2 className="mb-2 font-heading font-semibold">Notes</h2>
          <p className="whitespace-pre-line text-sm text-muted-foreground">{show.notes}</p>
        </motion.div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this show?"
        description={<>This will permanently remove &quot;{show.title}&quot; from your watchlist.</>}
        confirmLabel="Delete"
        onConfirm={() => void remove()}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}

function StatusBadge({ status }: { status: ShowPlan["status"] }) {
  const style =
    status === "completed" ? "bg-emerald-400/10 text-emerald-400" : status === "paused" ? "bg-amber-400/10 text-amber-400" : "bg-primary/10 text-primary";
  const Icon = status === "completed" ? CircleCheckBig : status === "paused" ? Pause : Play;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${style}`}>
      <Icon className="h-3 w-3" />
      {status}
    </span>
  );
}
