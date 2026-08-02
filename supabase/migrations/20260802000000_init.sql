-- Wedding website schema + RLS
-- Run in Supabase SQL editor or via CLI migrations

create extension if not exists "pgcrypto";

create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  attending_ceremony boolean not null default false,
  attending_reception boolean not null default false,
  guest_count integer not null default 1 check (guest_count > 0 and guest_count <= 20),
  dietary_notes text,
  message text,
  language text not null default 'en',
  created_at timestamptz not null default now()
);

create table if not exists public.guestbook_entries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  message text not null,
  type text not null check (type in ('comment', 'song_wish')),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  uploader_name text not null,
  storage_path text not null,
  caption text,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.rsvps enable row level security;
alter table public.guestbook_entries enable row level security;
alter table public.photos enable row level security;

create policy "Anyone can submit RSVP"
  on public.rsvps for insert
  to anon, authenticated
  with check (true);

create policy "Anyone can submit guestbook"
  on public.guestbook_entries for insert
  to anon, authenticated
  with check (true);

create policy "Public can read approved guestbook"
  on public.guestbook_entries for select
  to anon, authenticated
  using (approved = true);

create policy "Anyone can upload photo metadata"
  on public.photos for insert
  to anon, authenticated
  with check (true);

create policy "Public can read approved photos"
  on public.photos for select
  to anon, authenticated
  using (approved = true);

insert into storage.buckets (id, name, public)
values ('wedding-photos', 'wedding-photos', true)
on conflict (id) do nothing;

create policy "Anyone can upload wedding photos"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'wedding-photos');

create policy "Public can view wedding photos"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'wedding-photos');
