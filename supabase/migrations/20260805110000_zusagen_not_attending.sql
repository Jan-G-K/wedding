-- Guest declined the invitation (RSVP submitted but not attending)

alter table public.zusagen
  add column if not exists not_attending boolean not null default false;
