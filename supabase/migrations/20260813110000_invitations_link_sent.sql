-- Track whether an invitation link has already been shared/sent

alter table public.invitations
  add column if not exists link_sent boolean not null default false;

comment on column public.invitations.link_sent is
  'Whether the invitation link has already been shared/sent to the guests.';

update public.invitations
set link_sent = false
where link_sent is distinct from false;
