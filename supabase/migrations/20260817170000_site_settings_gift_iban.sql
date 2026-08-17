-- Public gift IBAN on Kontakt / Geschenke. Null means “Coming soon”.

alter table public.site_settings
  add column if not exists gift_iban text;
