-- Guestbook only (paste in Supabase → SQL → New query → Run)

create extension if not exists "pgcrypto";

create table if not exists public.guestbook_entries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  message text not null,
  type text not null check (type in ('comment', 'song_wish')),
  approved boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.guestbook_entries enable row level security;

drop policy if exists "Anyone can submit guestbook" on public.guestbook_entries;
drop policy if exists "Public can read approved guestbook" on public.guestbook_entries;

create policy "Anyone can submit guestbook"
  on public.guestbook_entries for insert
  to anon, authenticated
  with check (true);

create policy "Public can read approved guestbook"
  on public.guestbook_entries for select
  to anon, authenticated
  using (approved = true);
