-- Speaking and training enquiries from the pop-up form. Additive.
-- All access goes through the server (service role). Row level security is on with no public policies.
create table if not exists public.tc_enquiries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (length(kind) <= 60),
  organisation text not null check (length(organisation) between 1 and 160),
  event_date text check (length(event_date) <= 80),
  message text not null check (length(message) between 1 and 4000),
  name text not null check (length(name) between 1 and 120),
  email text not null check (length(email) <= 320),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists tc_enquiries_created_idx on public.tc_enquiries (created_at desc);
alter table public.tc_enquiries enable row level security;
revoke all on public.tc_enquiries from anon, authenticated;
