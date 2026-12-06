-- Blog articles. All access goes through the server (service role). Row level security is on with no public policies.
-- An article is live when status = 'published' and publish_at has passed; a future publish_at means it is scheduled.

create table if not exists public.tc_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  excerpt text not null default '',
  body text not null default '',
  cover_url text,
  pillar text check (pillar is null or pillar in ('self-command', 'history', 'human-mind', 'philosophy', 'strategy-leadership', 'designing-life')),
  status text not null default 'draft' check (status in ('draft', 'published')),
  publish_at timestamptz not null default now(),
  show_signup boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tc_posts_live_idx on public.tc_posts (status, publish_at desc);

alter table public.tc_posts enable row level security;
revoke all on public.tc_posts from anon, authenticated;
