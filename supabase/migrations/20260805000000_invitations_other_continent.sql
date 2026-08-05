-- Flag for guests traveling from another continent (special note on invitation)

alter table public.invitations
  add column if not exists comes_from_other_continent boolean not null default false;
