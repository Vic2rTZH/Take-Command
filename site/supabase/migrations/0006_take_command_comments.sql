-- Article comments. Readers' comments start as 'pending' and appear only once approved in the admin panel.
-- The author's replies are stored as approved comments with is_author = true and parent_id set.
-- All access goes through the server (service role). Row level security is on with no public policies.

alter table public.tc_posts add column if not exists allow_comments boolean not null default true;

create table if not exists public.tc_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.tc_posts (id) on delete cascade,
  parent_id uuid references public.tc_comments (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  email text check (email is null or email = lower(email)),
  body text not null check (char_length(body) between 1 and 4000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  is_author boolean not null default false,
  visitor_hash text,
  created_at timestamptz not null default now()
);

create index if not exists tc_comments_post_idx on public.tc_comments (post_id, status, created_at);
create index if not exists tc_comments_status_idx on public.tc_comments (status, created_at desc);
create index if not exists tc_comments_visitor_idx on public.tc_comments (visitor_hash, created_at desc);

alter table public.tc_comments enable row level security;
revoke all on public.tc_comments from anon, authenticated;
