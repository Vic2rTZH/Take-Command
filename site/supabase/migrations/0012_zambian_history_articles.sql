-- The Z Historian page (victorsimz.com/thezhistorian): articles can be filed under "Zambian History".
-- Additive: every existing article stays valid.
alter table public.tc_posts drop constraint if exists tc_posts_pillar_check;
alter table public.tc_posts add constraint tc_posts_pillar_check
  check (pillar is null or pillar in ('self-command', 'history', 'human-mind', 'philosophy', 'strategy-leadership', 'designing-life', 'zambian-history'));
