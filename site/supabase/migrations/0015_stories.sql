-- Stories sent to The Z Historian from the pop-up form, with their private attachments. Additive.
-- All access goes through the server (service role). Row level security is on with no public policies.
create table if not exists public.tc_stories (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 160),
  body text not null check (length(body) between 1 and 6000),
  link text check (length(link) <= 500),
  name text not null check (length(name) between 1 and 120),
  email text not null check (length(email) <= 320),
  may_use boolean not null default false,
  files jsonb not null default '[]'::jsonb,
  is_read boolean not null default false,
  send_key uuid not null default gen_random_uuid(),
  notified_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists tc_stories_created_idx on public.tc_stories (created_at desc);
alter table public.tc_stories enable row level security;
revoke all on public.tc_stories from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values (
  'tc-stories', 'tc-stories', false, 20971520,
  array['image/jpeg','image/png','image/webp','image/heic','application/pdf','application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document','text/plain','audio/mpeg','audio/mp4']
) on conflict (id) do nothing;
