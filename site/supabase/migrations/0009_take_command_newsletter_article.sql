-- An issue can link to a blog article: the AI condenses it, and the email carries a "Read the full article" button.
alter table public.tc_newsletters add column if not exists post_id uuid references public.tc_posts (id) on delete set null;
