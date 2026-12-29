"use client";

import { addDays, format } from "date-fns";
import { ArrowLeft, Clock, Film, LoaderCircle, Search, Sparkles, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { useData } from "@/lib/data/provider";
import { buildSchedule, DEFAULT_MINUTES } from "@/lib/schedule";
import { getShowDetails, searchShows, type ShowSearchResult } from "@/lib/tvmaze";
import { Button, Input, Label, Textarea } from "./ui";

const DAYS = [
  { label: "S", full: "Sun", value: 0 },
  { label: "M", full: "Mon", value: 1 },
  { label: "T", full: "Tue", value: 2 },
  { label: "W", full: "Wed", value: 3 },
  { label: "T", full: "Thu", value: 4 },
  { label: "F", full: "Fri", value: 5 },
  { label: "S", full: "Sat", value: 6 },
];

function DayPicker({ selected, onChange }: { selected: number[]; onChange: (days: number[]) => void }) {
  const toggle = (d: number) => onChange(selected.includes(d) ? selected.filter((x) => x !== d) : [...selected, d]);
  return (
    <div className="flex gap-2">
      {DAYS.map((d) => {
        const on = selected.includes(d.value);
        return (
          <button
            key={d.value}
            type="button"
            title={d.full}
            aria-pressed={on}
            onClick={() => toggle(d.value)}
            className={`h-10 w-10 rounded-full border text-sm font-semibold transition-all ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-secondary/50 text-muted-foreground hover:border-primary/50 hover:text-foreground"}`}
          >
            {d.label}
          </button>
        );
      })}
    </div>
  );
}

type Selected = ShowSearchResult & { overview: string | null };

export function AddShow() {
  const router = useRouter();
  const { repo, refresh } = useData();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ShowSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const [totalEpisodes, setTotalEpisodes] = useState("");
  const [totalSeasons, setTotalSeasons] = useState("");
  const [watched, setWatched] = useState("0");
  const [minutes, setMinutes] = useState(String(DEFAULT_MINUTES));
  const [targetDate, setTargetDate] = useState(() => format(addDays(new Date(), 30), "yyyy-MM-dd"));
  const [watchDays, setWatchDays] = useState<number[]>([1, 3, 5]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!query.trim() || selected) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      setLookupError(null);
      try {
        const found = await searchShows(query);
        if (cancelled) return;
        setResults(found);
        setShowResults(true);
      } catch {
        if (!cancelled) setLookupError("Show search isn't responding. You can still type the details by hand.");
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, selected]);

  async function pick(show: ShowSearchResult) {
    setShowResults(false);
    setQuery(show.name);
    setSelected(show);
    setLoadingDetails(true);
    try {
      const d = await getShowDetails(show.id);
      setSelected({ ...show, overview: d.overview ?? show.overview, poster: d.poster ?? show.poster });
      setTotalEpisodes(String(d.number_of_episodes || ""));
      setTotalSeasons(String(d.number_of_seasons || ""));
      if (d.runtime) setMinutes(String(d.runtime));
    } catch {
      setLookupError("Couldn't load episode counts. Fill them in by hand.");
    } finally {
      setLoadingDetails(false);
    }
  }

  function clear() {
    setSelected(null);
    setQuery("");
    setTotalEpisodes("");
    setTotalSeasons("");
    setMinutes(String(DEFAULT_MINUTES));
    setResults([]);
  }

  const total = parseInt(totalEpisodes) || 0;
  const watchedN = parseInt(watched) || 0;
  const perEp = parseInt(minutes) || DEFAULT_MINUTES;
  const remaining = Math.max(total - watchedN, 0);
  const preview =
    targetDate && watchDays.length > 0 && remaining > 0
      ? buildSchedule({ totalEpisodes: total, episodesWatched: watchedN, targetDate, watchDays })
      : [];
  const maxPerDay = preview.length > 0 ? Math.max(...preview.map((d) => d.episodes)) : 0;
  const totalMinutes = remaining * perEp;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);
    try {
      await repo.createPlan({
        title: selected ? selected.name : query.trim(),
        tvmaze_id: selected?.id ?? null,
        poster_url: selected?.poster ?? null,
        total_episodes: total,
        total_seasons: parseInt(totalSeasons) || null,
        episodes_watched: watchedN,
        episode_duration_minutes: perEp,
        target_date: targetDate,
        watch_days: [...watchDays].sort(),
        notes: notes.trim() || null,
        status: "active",
      });
      await refresh();
      router.push("/");
    } catch (err) {
      setSaveError((err as Error).message || "Couldn't save the show");
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <h1 className="mb-1 font-heading text-3xl font-bold tracking-tight">Add a Show</h1>
        <p className="mb-8 text-muted-foreground">Search for a show and build your watching schedule.</p>
      </motion.div>

      <form onSubmit={submit} className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="space-y-5 rounded-xl border border-border/60 bg-card p-6"
        >
          <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-muted-foreground">1. Find a Show</h2>
          <div className="relative">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search TV shows... (e.g. Breaking Bad)"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (selected) setSelected(null);
                }}
                className="pl-9 pr-10"
                autoComplete="off"
              />
              {(searching || loadingDetails) && (
                <LoaderCircle className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
              )}
              {query && !searching && !loadingDetails && (
                <button
                  type="button"
                  onClick={clear}
                  aria-label="Clear"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <AnimatePresence>
              {showResults && !selected && query.trim() && results.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute z-30 mt-1 w-full overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
                >
                  {results.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => void pick(r)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/70"
                    >
                      {r.poster ? (
                        // eslint-disable-next-line @next/next/no-img-element -- remote TVmaze posters
                        <img src={r.poster} alt="" className="h-12 w-9 rounded object-cover" />
                      ) : (
                        <div className="flex h-12 w-9 items-center justify-center rounded bg-secondary">
                          <Film className="h-4 w-4 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{r.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {r.first_air_date?.slice(0, 4)} {r.vote_average > 0 ? `· ★ ${r.vote_average.toFixed(1)}` : ""}
                        </p>
                      </div>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {lookupError && <p className="text-xs text-amber-400">{lookupError}</p>}

          {selected && (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-start gap-4 rounded-lg border border-primary/20 bg-primary/5 p-4"
            >
              {selected.poster && (
                // eslint-disable-next-line @next/next/no-img-element -- remote TVmaze posters
                <img src={selected.poster} alt={selected.name} className="h-16 w-12 rounded-md object-cover" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-heading font-semibold">{selected.name}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {totalSeasons} season{totalSeasons !== "1" ? "s" : ""} · {totalEpisodes} episodes · ~{minutes} min/ep
                </p>
                {selected.overview && <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">{selected.overview}</p>}
              </div>
            </motion.div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label htmlFor="total" className="mb-1.5 block text-xs text-muted-foreground">
                Total Episodes
              </Label>
              <Input id="total" type="number" min="1" placeholder="—" value={totalEpisodes} onChange={(e) => setTotalEpisodes(e.target.value)} required />
            </div>
            <div>
              <Label htmlFor="watched" className="mb-1.5 block text-xs text-muted-foreground">
                Watched
              </Label>
              <Input id="watched" type="number" min="0" placeholder="0" value={watched} onChange={(e) => setWatched(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="minutes" className="mb-1.5 flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" /> Min/ep
              </Label>
              <Input id="minutes" type="number" min="1" placeholder="45" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="space-y-5 rounded-xl border border-border/60 bg-card p-6"
        >
          <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-muted-foreground">2. Set Your Schedule</h2>
          <div>
            <Label htmlFor="target" className="mb-2 block">
              Goal Finish Date
            </Label>
            <Input id="target" type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} required className="max-w-xs" />
          </div>
          <div>
            <Label className="mb-3 block">Available Watch Days</Label>
            <DayPicker selected={watchDays} onChange={setWatchDays} />
            {watchDays.length === 0 && <p className="mt-2 text-xs text-amber-400">Select at least one day.</p>}
          </div>
          <div>
            <Label htmlFor="notes" className="mb-2 block">
              Notes (optional)
            </Label>
            <Textarea id="notes" placeholder="Any notes..." value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="resize-none" />
          </div>
        </motion.div>

        {preview.length > 0 && (
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="rounded-xl border border-primary/20 bg-primary/5 p-6">
            <div className="mb-4 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="font-heading text-sm font-semibold text-primary">Schedule Preview</span>
            </div>
            <div className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Stat label="Remaining" value={`${remaining} ep`} />
              <Stat label="Watch Days" value={preview.length} />
              <Stat label="Max/Day" value={`${maxPerDay} ep`} />
              <Stat label="Total Time" value={`${(totalMinutes / 60).toFixed(1)}h`} />
            </div>
            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {preview.slice(0, 12).map((d) => (
                <div key={d.label} className="flex items-center justify-between rounded-lg bg-background/60 px-3 py-1.5 text-sm">
                  <span className="text-foreground">{d.label}</span>
                  <span className="font-medium text-primary">
                    {d.episodes} ep<span className="ml-1 font-normal text-muted-foreground">(~{Math.round(d.episodes * perEp)} min)</span>
                  </span>
                </div>
              ))}
              {preview.length > 12 && <p className="pt-1 text-center text-xs text-muted-foreground">+ {preview.length - 12} more days</p>}
            </div>
          </motion.div>
        )}

        {saveError && <p className="text-sm text-red-400">{saveError}</p>}
        <div className="flex gap-3">
          <Button type="submit" disabled={saving || !query.trim() || !totalEpisodes || !targetDate || watchDays.length === 0} className="flex-1">
            {saving ? "Saving..." : "Create Schedule"}
          </Button>
          <Link href="/">
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </Link>
        </div>
      </form>
    </div>
  );
}

export function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="font-heading text-xl font-bold">{value}</p>
    </div>
  );
}
