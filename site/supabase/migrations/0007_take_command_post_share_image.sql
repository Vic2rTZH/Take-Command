-- Small 1200 x 630 JPEG made from the cover at upload time, used for link previews (WhatsApp skips large images).
alter table public.tc_posts add column if not exists og_image_url text;
