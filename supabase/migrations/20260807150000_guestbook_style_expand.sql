-- Expand guestbook entry design options

alter table public.guestbook_entries
  add column if not exists style_align text not null default 'left',
  add column if not exists style_size text not null default 'standard';

-- Backfill for rows created before defaults applied
update public.guestbook_entries set style_align = 'left' where style_align is null;
update public.guestbook_entries set style_size = 'standard' where style_size is null;

alter table public.guestbook_entries
  drop constraint if exists guestbook_entries_style_theme_check;
alter table public.guestbook_entries
  add constraint guestbook_entries_style_theme_check
  check (style_theme in ('sage', 'gold', 'rose', 'ink', 'sky', 'terracotta', 'lavender', 'champagne'));

alter table public.guestbook_entries
  drop constraint if exists guestbook_entries_style_frame_check;
alter table public.guestbook_entries
  add constraint guestbook_entries_style_frame_check
  check (style_frame in ('soft', 'line', 'ribbon', 'card', 'paper'));

alter table public.guestbook_entries
  drop constraint if exists guestbook_entries_style_ornament_check;
alter table public.guestbook_entries
  add constraint guestbook_entries_style_ornament_check
  check (style_ornament in ('none', 'flourish', 'leaf', 'seal', 'dots', 'arch'));

alter table public.guestbook_entries
  drop constraint if exists guestbook_entries_style_align_check;
alter table public.guestbook_entries
  add constraint guestbook_entries_style_align_check
  check (style_align in ('left', 'center'));

alter table public.guestbook_entries
  drop constraint if exists guestbook_entries_style_size_check;
alter table public.guestbook_entries
  add constraint guestbook_entries_style_size_check
  check (style_size in ('cozy', 'standard', 'grand'));
