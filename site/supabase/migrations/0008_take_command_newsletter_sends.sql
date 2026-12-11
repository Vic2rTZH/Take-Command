-- Who received each newsletter issue, so a sent issue can go to people who joined later without duplicates.
create table if not exists public.tc_newsletter_sends (
  newsletter_id uuid not null references public.tc_newsletters (id) on delete cascade,
  subscriber_id uuid not null references public.tc_subscribers (id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (newsletter_id, subscriber_id)
);
alter table public.tc_newsletter_sends enable row level security;
revoke all on public.tc_newsletter_sends from anon, authenticated;

-- Backfill issues sent before this log existed: everyone opted in who had joined by the send time.
insert into public.tc_newsletter_sends (newsletter_id, subscriber_id, sent_at)
select n.id, s.id, n.sent_at
  from public.tc_newsletters n
  join public.tc_subscribers s on s.newsletter and s.created_at <= n.sent_at
 where n.status = 'sent' and n.sent_at is not null
on conflict do nothing;
