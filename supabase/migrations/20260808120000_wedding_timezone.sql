-- Wedding timezone for date/time wall clock (default Barranquilla / Colombia)

alter table public.site_settings
  add column if not exists wedding_timezone text not null default 'America/Bogota';

update public.site_settings
set wedding_timezone = 'America/Bogota'
where wedding_timezone is null or wedding_timezone = '';
