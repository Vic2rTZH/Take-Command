-- Notes which Dispatch readers signed up through the museum card, so they can be invited on opening day. Additive.
alter table public.tc_dispatch_list add column if not exists museum boolean not null default false;
