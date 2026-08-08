-- Soft-hide nav tabs (still reachable by direct URL)

alter table public.site_settings
  add column if not exists nav_hidden jsonb;

update public.site_settings
set nav_hidden = '[]'::jsonb
where id = 1 and nav_hidden is null;
