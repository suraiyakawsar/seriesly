-- Run this in Supabase: Project > SQL Editor > New query > paste > Run

-- Shows the app knows about (cached TMDB data so we don't re-fetch constantly)
create table if not exists shows (
  tmdb_id integer primary key,
  title text not null,
  poster_path text,
  first_air_year integer,
  total_episodes integer,
  status text, -- e.g. "Returning Series", "Ended"
  updated_at timestamptz default now()
);

-- One row per user per show they're tracking
create table if not exists user_shows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  tmdb_id integer references shows(tmdb_id) on delete cascade not null,
  watch_status text not null default 'plan_to_watch'
    check (watch_status in ('watching','completed','plan_to_watch','dropped')),
  rating numeric(3,1),
  is_favorite boolean default false,
  created_at timestamptz default now(),
  unique (user_id, tmdb_id)
);

-- Per-episode watch history
create table if not exists episode_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  tmdb_id integer references shows(tmdb_id) on delete cascade not null,
  season_number integer not null,
  episode_number integer not null,
  watched_at timestamptz default now(),
  unique (user_id, tmdb_id, season_number, episode_number)
);

-- Custom lists (mirrors TV Time's "lists" feature)
create table if not exists lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  created_at timestamptz default now()
);

create table if not exists list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid references lists(id) on delete cascade not null,
  tmdb_id integer references shows(tmdb_id) on delete cascade not null,
  sort_order integer default 0,
  unique (list_id, tmdb_id)
);

-- Row Level Security: everyone can read the shared "shows" cache,
-- but users can only read/write their own tracking data.
alter table shows enable row level security;
alter table user_shows enable row level security;
alter table episode_progress enable row level security;
alter table lists enable row level security;
alter table list_items enable row level security;

create policy "shows are publicly readable" on shows for select using (true);
create policy "anyone signed in can cache a show" on shows for insert with check (auth.role() = 'authenticated');

create policy "users manage their own tracked shows" on user_shows
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "users manage their own episode progress" on episode_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "users manage their own lists" on lists
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "users manage items in their own lists" on list_items
  for all using (
    exists (select 1 from lists where lists.id = list_items.list_id and lists.user_id = auth.uid())
  ) with check (
    exists (select 1 from lists where lists.id = list_items.list_id and lists.user_id = auth.uid())
  );
