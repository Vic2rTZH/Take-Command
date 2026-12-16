-- TC-Podcast: audio episodes, play counts and site settings.
-- All access goes through the server (service role). Row level security is on with no public policies.
-- An episode is live when status = 'published' and publish_at has passed; a future publish_at means it is scheduled.

create table if not exists public.tc_episodes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  summary text not null default '',
  audio_path text not null,
  duration_seconds int check (duration_seconds is null or duration_seconds > 0),
  pillar text not null check (pillar in ('self-command', 'history', 'human-mind', 'philosophy', 'strategy-leadership', 'designing-life')),
  status text not null default 'draft' check (status in ('draft', 'published')),
  publish_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists tc_episodes_live_idx on public.tc_episodes (status, publish_at desc);

create table if not exists public.tc_episode_plays (
  id bigint generated always as identity primary key,
  episode_id uuid not null references public.tc_episodes (id) on delete cascade,
  visitor_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists tc_episode_plays_episode_idx on public.tc_episode_plays (episode_id);

-- Small key/value store for choices made in the admin panel, e.g. podcast_signup = 'auto' | 'none' | <resource slug>.
create table if not exists public.tc_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.tc_episodes enable row level security;
alter table public.tc_episode_plays enable row level security;
alter table public.tc_settings enable row level security;
revoke all on public.tc_episodes, public.tc_episode_plays, public.tc_settings from anon, authenticated;

create or replace function public.tc_episode_play_counts()
returns table (episode_id uuid, plays bigint)
language sql
stable
set search_path = public
as $$
  select episode_id, count(*) from tc_episode_plays group by episode_id;
$$;
revoke all on function public.tc_episode_play_counts() from public, anon, authenticated;
grant execute on function public.tc_episode_play_counts() to service_role;
