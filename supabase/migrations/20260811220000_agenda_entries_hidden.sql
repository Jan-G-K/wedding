-- Soft-hide agenda / location points (still editable in admin)

alter table public.agenda_entries
  add column if not exists hidden boolean not null default false;

comment on column public.agenda_entries.hidden is
  'When true, entry is omitted from the public /location page.';
