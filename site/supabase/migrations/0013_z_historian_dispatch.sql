-- The Z Historian Dispatch: a separate mailing list from The Take Command Brief (tc_subscribers.newsletter).
-- All access goes through the server (service role). Row level security is on with no public policies.
create table if not exists public.tc_dispatch_list (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and length(email) <= 320),
  subscribed boolean not null default true,
  unsub_token uuid not null unique default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.tc_dispatch_list enable row level security;
revoke all on public.tc_dispatch_list from anon, authenticated;
