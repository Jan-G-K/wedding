-- Contact form messages (paste in Supabase → SQL → New query → Run)

create extension if not exists "pgcrypto";

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  message text not null,
  reply_to text not null,
  language text not null default 'en',
  created_at timestamptz not null default now()
);

create index if not exists contact_messages_created_at_idx
  on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;

drop policy if exists "Anyone can submit contact message" on public.contact_messages;

-- Public may only insert; reads go through the service role / admin later.
create policy "Anyone can submit contact message"
  on public.contact_messages for insert
  to anon, authenticated
  with check (
    char_length(trim(full_name)) > 0
    and char_length(trim(message)) > 0
    and char_length(trim(reply_to)) > 0
  );
