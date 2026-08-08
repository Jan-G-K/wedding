-- Optional visual style for guestbook comment entries (advanced form settings)

alter table public.guestbook_entries
  add column if not exists style_theme text not null default 'sage',
  add column if not exists style_frame text not null default 'soft',
  add column if not exists style_ornament text not null default 'none';

alter table public.guestbook_entries
  drop constraint if exists guestbook_entries_style_theme_check;
alter table public.guestbook_entries
  add constraint guestbook_entries_style_theme_check
  check (style_theme in ('sage', 'gold', 'rose', 'ink'));

alter table public.guestbook_entries
  drop constraint if exists guestbook_entries_style_frame_check;
alter table public.guestbook_entries
  add constraint guestbook_entries_style_frame_check
  check (style_frame in ('soft', 'line', 'ribbon'));

alter table public.guestbook_entries
  drop constraint if exists guestbook_entries_style_ornament_check;
alter table public.guestbook_entries
  add constraint guestbook_entries_style_ornament_check
  check (style_ornament in ('none', 'flourish', 'leaf', 'seal'));
