/**
 * Show lookups via TVmaze (free, no API key, CORS-enabled). Replaces the Base44
 * version, which asked an LLM to search the web for episode counts and titles.
 */
const API = "https://api.tvmaze.com";

export type ShowSearchResult = {
  id: number;
  name: string;
  first_air_date: string | null;
  vote_average: number;
  poster: string | null;
  overview: string | null;
};

export type ShowDetails = {
  name: string;
  number_of_episodes: number;
  number_of_seasons: number;
  runtime: number | null;
  overview: string | null;
  poster: string | null;
};

export type EpisodeInfo = { title: string; season: number; episode_in_season: number };

type TvmazeShow = {
  id: number;
  name: string;
  premiered: string | null;
  rating?: { average: number | null };
  image?: { medium?: string; original?: string } | null;
  summary: string | null;
  runtime: number | null;
  averageRuntime: number | null;
};
type TvmazeEpisode = { name: string; season: number; number: number | null; runtime: number | null };

const stripHtml = (s: string | null) => (s ? s.replace(/<[^>]+>/g, "").trim() : null);
const https = (url?: string | null) => (url ? url.replace(/^http:/, "https:") : null);

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`);
  if (!res.ok) throw new Error(`TVmaze returned ${res.status}`);
  return res.json() as Promise<T>;
}

export async function searchShows(query: string): Promise<ShowSearchResult[]> {
  const rows = await get<{ show: TvmazeShow }[]>(`/search/shows?q=${encodeURIComponent(query)}`);
  return rows.slice(0, 6).map(({ show }) => ({
    id: show.id,
    name: show.name,
    first_air_date: show.premiered,
    vote_average: show.rating?.average ?? 0,
    poster: https(show.image?.medium),
    overview: stripHtml(show.summary),
  }));
}

const episodeCache = new Map<number, Promise<TvmazeEpisode[]>>();

/** Regular episodes in airing order (specials excluded), cached per show. */
function episodes(showId: number) {
  let p = episodeCache.get(showId);
  if (!p) {
    p = get<TvmazeEpisode[]>(`/shows/${showId}/episodes`).then((eps) => eps.filter((e) => e.number != null));
    p.catch(() => episodeCache.delete(showId));
    episodeCache.set(showId, p);
  }
  return p;
}

export async function getShowDetails(showId: number): Promise<ShowDetails> {
  const [show, eps] = await Promise.all([get<TvmazeShow>(`/shows/${showId}`), episodes(showId)]);
  const runtimes = eps.map((e) => e.runtime).filter((r): r is number => Boolean(r));
  const avg = runtimes.length ? Math.round(runtimes.reduce((a, b) => a + b, 0) / runtimes.length) : null;
  return {
    name: show.name,
    number_of_episodes: eps.length,
    number_of_seasons: new Set(eps.map((e) => e.season)).size,
    runtime: show.averageRuntime ?? show.runtime ?? avg,
    overview: stripHtml(show.summary),
    poster: https(show.image?.medium),
  };
}

/** Titles for overall episode numbers (1 = S1E1, counting across seasons). */
export async function getEpisodeTitles(showId: number, numbers: number[]): Promise<Record<number, EpisodeInfo>> {
  const eps = await episodes(showId);
  const out: Record<number, EpisodeInfo> = {};
  for (const n of numbers) {
    const e = eps[n - 1];
    if (e) out[n] = { title: e.name, season: e.season, episode_in_season: e.number ?? 0 };
  }
  return out;
}

const idByTitle = new Map<string, Promise<number | null>>();

/** Best match for a title, for plans saved without a TVmaze id (e.g. imported from Base44). */
export function findShowId(title: string): Promise<number | null> {
  const key = title.trim().toLowerCase();
  let p = idByTitle.get(key);
  if (!p) {
    p = get<{ id: number }>(`/singlesearch/shows?q=${encodeURIComponent(title)}`)
      .then((s) => s.id)
      .catch(() => null);
    idByTitle.set(key, p);
  }
  return p;
}
