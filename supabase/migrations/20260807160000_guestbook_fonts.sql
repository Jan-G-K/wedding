-- Guestbook fonts replace ornaments for entry design

alter table public.guestbook_entries
  add column if not exists style_font text not null default 'playfair';

update public.guestbook_entries
set style_font = 'playfair'
where style_font is null or style_font = '';

alter table public.guestbook_entries
  drop constraint if exists guestbook_entries_style_font_check;
alter table public.guestbook_entries
  add constraint guestbook_entries_style_font_check
  check (style_font in (
    'playfair',
    'cormorant',
    'lora',
    'fraunces',
    'josefin',
    'cinzel',
    'greatvibes',
    'caveat'
  ));
