-- Personalized invitations + 1:1 Zusage; replace empty legacy rsvps table

create extension if not exists "pgcrypto";

drop table if exists public.rsvps;

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  names text[] not null,
  max_guests integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint invitations_names_not_empty check (cardinality(names) >= 1),
  constraint invitations_max_guests_positive check (max_guests >= 1)
);

create table if not exists public.zusagen (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null unique references public.invitations (id) on delete cascade,
  attending_ceremony boolean not null default false,
  attending_reception boolean not null default false,
  guest_count integer not null default 1,
  dietary_notes text,
  message text,
  language text not null default 'en',
  submitted_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint zusagen_guest_count_positive check (guest_count >= 1)
);

create index if not exists zusagen_invitation_id_idx on public.zusagen (invitation_id);

alter table public.invitations enable row level security;
alter table public.zusagen enable row level security;

-- No anon policies: reads/writes go through the service role (public page + admin).
