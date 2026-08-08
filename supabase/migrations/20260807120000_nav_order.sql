-- Persisted main navigation tab order (header + page footer links)

alter table public.site_settings
  add column if not exists nav_order jsonb;

update public.site_settings
set nav_order = '["home","story","gallery","location","guestbook","songWishes","contact","weddingPhotos"]'::jsonb
where id = 1 and nav_order is null;
