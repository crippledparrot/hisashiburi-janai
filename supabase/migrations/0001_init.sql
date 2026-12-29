-- WatchFlow schema: one table of show plans (the Base44 `ShowPlan` entity).
-- Every row belongs to a user; row-level security keeps each watchlist private.
-- Safe to re-run.

create extension if not exists "pgcrypto";

create table if not exists public.show_plans (
  id                        uuid primary key default gen_random_uuid(),
  user_id                   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title                     text not null,
  tvmaze_id                 integer,
  poster_url                text,
  total_episodes            integer not null check (total_episodes > 0),
  total_seasons             integer,
  episodes_watched          integer not null default 0 check (episodes_watched >= 0),
  episode_duration_minutes  integer not null default 45 check (episode_duration_minutes > 0),
  target_date               date not null,
  watch_days                smallint[] not null default '{1,3,5}',  -- 0 = Sunday … 6 = Saturday
  notes                     text,
  status                    text not null default 'active' check (status in ('active', 'paused', 'completed')),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

create index if not exists show_plans_user_created_idx on public.show_plans (user_id, created_at desc);

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists show_plans_touch on public.show_plans;
create trigger show_plans_touch before update on public.show_plans
  for each row execute function public.touch_updated_at();

alter table public.show_plans enable row level security;

drop policy if exists "own show plans" on public.show_plans;
create policy "own show plans" on public.show_plans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.show_plans to authenticated;
