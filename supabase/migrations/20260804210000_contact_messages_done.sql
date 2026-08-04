-- Add done flag for contact inquiries (Admin → Anfragen)

alter table public.contact_messages
  add column if not exists done boolean not null default false;

create index if not exists contact_messages_done_created_at_idx
  on public.contact_messages (done, created_at desc);
