-- Launch list: people who asked to hear about the masterclass, the Playbook or the Take Command App.
-- All access goes through the server (service role). Row level security is on with no public policies.
create table if not exists public.tc_launch_list (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and length(email) <= 320),
  name text check (name is null or length(name) <= 120),
  interests text[] not null default '{}' check (interests <@ array['masterclass', 'playbook', 'app']),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.tc_launch_list enable row level security;
revoke all on public.tc_launch_list from anon, authenticated;
