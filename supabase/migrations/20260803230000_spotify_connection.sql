-- Store one Spotify user connection for playlist add (couple account)

create table if not exists public.spotify_connection (
  id integer primary key default 1 check (id = 1),
  refresh_token text not null,
  access_token text,
  access_token_expires_at timestamptz,
  playlist_id text,
  playlist_name text,
  playlist_uri text,
  spotify_user_id text,
  updated_at timestamptz not null default now()
);

alter table public.spotify_connection enable row level security;

-- No public policies: only service role (server) may read/write.
