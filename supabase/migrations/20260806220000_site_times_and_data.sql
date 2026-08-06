-- Site settings (wedding day) + location agenda entries

create extension if not exists "pgcrypto";

create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  wedding_at timestamptz not null default '2026-12-26 19:00:00-05'::timestamptz,
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id, wedding_at)
values (1, '2026-12-26 19:00:00-05'::timestamptz)
on conflict (id) do nothing;

create table if not exists public.agenda_entries (
  id uuid primary key default gen_random_uuid(),
  sort_order int not null default 0,
  hour text not null,
  minute text not null,
  title jsonb not null default '{}'::jsonb,
  place jsonb not null default '{}'::jsonb,
  address text,
  note jsonb not null default '{}'::jsonb,
  until_label jsonb not null default '{}'::jsonb,
  maps_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists agenda_entries_sort_order_idx
  on public.agenda_entries (sort_order asc, created_at asc);

alter table public.site_settings enable row level security;
alter table public.agenda_entries enable row level security;

-- Public read (location page / countdown). Writes via service role only.
drop policy if exists "Public can read site settings" on public.site_settings;
create policy "Public can read site settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "Public can read agenda entries" on public.agenda_entries;
create policy "Public can read agenda entries"
  on public.agenda_entries for select
  to anon, authenticated
  using (true);

-- Seed current location agenda (idempotent when empty)
insert into public.agenda_entries (
  sort_order, hour, minute, title, place, address, note, until_label, maps_url
)
select * from (
  values
    (
      10,
      '19',
      '00',
      '{"en":"Proposal","de":"Antrag","es":"Propuesta"}'::jsonb,
      '{"en":"Iglesia de Fé y Adoración","de":"Iglesia de Fé y Adoración","es":"Iglesia de Fé y Adoración"}'::jsonb,
      'Cra. 44 #82-191, Nte. Centro Historico, Barranquilla, Atlántico, Colombia',
      '{"en":"Please arrive a little early so we can begin together at 7:00 PM.","de":"Bitte kommt etwas früher, damit wir um 19:00 Uhr gemeinsam beginnen können.","es":"Lleguen un poco antes para empezar juntos a las 19:00."}'::jsonb,
      '{}'::jsonb,
      'https://www.google.com/maps/place/IGLESIA+DE+F%C3%89+Y+ADORACI%C3%93N,+Cra.+44+%2382-191,+Nte.+Centro+Historico,+Barranquilla,+Atl%C3%A1ntico,+Colombia/@10.9889,-74.7889,17z'
    ),
    (
      20,
      '20',
      '00',
      '{"en":"Celebration","de":"Feier","es":"Fiesta"}'::jsonb,
      '{"en":"Salón de Eventos Las Trinitarias","de":"Salón de Eventos Las Trinitarias","es":"Salón de Eventos Las Trinitarias"}'::jsonb,
      'Cl. 81 # 42B - 70, Nte. Centro Historico, Barranquilla, Atlántico, Colombia',
      '{"en":"Dinner, dancing, and celebrating together after the ceremony.","de":"Essen, Tanzen und Feiern nach dem Antrag in der Kirche.","es":"Cena, baile y celebración después de la propuesta en la iglesia."}'::jsonb,
      '{"en":"Until 02:00","de":"Bis 02:00","es":"Hasta las 02:00"}'::jsonb,
      'https://www.google.com/maps/dir/?api=1&destination=Cl.+81+%23+42B+-+70,+Nte.+Centro+Historico,+Barranquilla,+Atl%C3%A1ntico,+Colombia'
    ),
    (
      30,
      '02',
      '00',
      '{}'::jsonb,
      '{"en":"Venue closes — thank you for celebrating with us","de":"Ende der Feier — danke, dass ihr mit uns gefeiert habt","es":"Cierre del salón — gracias por celebrar con nosotros"}'::jsonb,
      null,
      '{}'::jsonb,
      '{}'::jsonb,
      null
    )
) as seed(sort_order, hour, minute, title, place, address, note, until_label, maps_url)
where not exists (select 1 from public.agenda_entries limit 1);
