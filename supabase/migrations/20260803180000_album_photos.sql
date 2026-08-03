-- Couple photo album (admin uploads) with customizable tags

create table if not exists public.album_tags (
  slug text primary key,
  label_en text not null,
  label_de text not null,
  label_es text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.album_photos (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  caption text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists album_photos_tags_gin on public.album_photos using gin (tags);
create index if not exists album_photos_created_at_idx on public.album_photos (created_at desc);

alter table public.album_tags enable row level security;
alter table public.album_photos enable row level security;

create policy "Public can read album tags"
  on public.album_tags for select
  to anon, authenticated
  using (true);

create policy "Public can read album photos"
  on public.album_photos for select
  to anon, authenticated
  using (true);

insert into public.album_tags (slug, label_en, label_de, label_es, sort_order)
values
  ('vacation', 'Vacation', 'Urlaub', 'Vacaciones', 1),
  ('common', 'Common', 'Allgemein', 'Común', 2)
on conflict (slug) do nothing;
