-- Contact form email notification recipients (managed in Admin)

create extension if not exists "pgcrypto";

create table if not exists public.contact_mail_recipients (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  label text,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  constraint contact_mail_recipients_email_format
    check (email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
);

create unique index if not exists contact_mail_recipients_email_lower_idx
  on public.contact_mail_recipients (lower(email));

alter table public.contact_mail_recipients enable row level security;

-- No anon policies: reads/writes go through the service role (admin + contact API).

insert into public.contact_mail_recipients (email, label, enabled)
select 'klasenjan977@gmail.com', 'Jan', true
where not exists (
  select 1
  from public.contact_mail_recipients
  where lower(email) = 'klasenjan977@gmail.com'
);
