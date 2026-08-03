-- Optional Spotify metadata for song wishes

alter table public.guestbook_entries
  add column if not exists spotify_track_id text,
  add column if not exists spotify_url text;

create index if not exists guestbook_entries_spotify_track_id_idx
  on public.guestbook_entries (spotify_track_id)
  where spotify_track_id is not null;
