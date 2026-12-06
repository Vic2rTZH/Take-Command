-- Blog figures for the admin Overview: articles per pillar and the most-read articles in the last p_days days.
-- Article views are page views of /blog/<slug> (owner visits and bots are already excluded by /api/track).
create or replace function public.tc_blog_overview(p_days int default 30, p_tz text default 'Africa/Lusaka')
returns jsonb
language sql
stable
set search_path = public
as $$
  with p as (
    select ((now() at time zone p_tz)::date - (p_days - 1))::timestamp at time zone p_tz as since
  ),
  views as (
    select substr(pv.path, 7) as slug, count(*) as n
      from tc_page_views pv, p
     where pv.created_at >= p.since and pv.path like '/blog/_%'
     group by 1
  ),
  posts as (
    select t.id, t.slug, t.title, t.pillar, t.publish_at,
           case when t.status <> 'published' then 'draft' when t.publish_at > now() then 'scheduled' else 'live' end as state,
           coalesce(v.n, 0) as views
      from tc_posts t left join views v on v.slug = t.slug
  )
  select jsonb_build_object(
    'counts', jsonb_build_object(
      'live', (select count(*) from posts where state = 'live'),
      'scheduled', (select count(*) from posts where state = 'scheduled'),
      'drafts', (select count(*) from posts where state = 'draft'),
      'views', (select coalesce(sum(views), 0) from posts where state = 'live')
    ),
    'by_pillar', (
      select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb)
      from (
        select coalesce(pillar, '') as pillar,
               count(*) filter (where state = 'live') as live,
               count(*) filter (where state = 'live' and publish_at >= (select since from p)) as recent,
               count(*) filter (where state = 'scheduled') as scheduled,
               count(*) filter (where state = 'draft') as drafts,
               coalesce(sum(views) filter (where state = 'live'), 0) as views
          from posts
         group by 1
      ) x
    ),
    'top', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x.views desc, x.publish_at desc), '[]'::jsonb)
      from (
        select slug, title, pillar, publish_at, views from posts where state = 'live' order by views desc, publish_at desc limit 5
      ) x
    )
  );
$$;

revoke all on function public.tc_blog_overview(int, text) from public, anon, authenticated;
grant execute on function public.tc_blog_overview(int, text) to service_role;
