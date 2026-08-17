-- Bank details for Kontakt / Geschenke (Girocode / EPC QR).
-- Empty/null fields show “Coming soon” on the public page.

alter table public.site_settings
  add column if not exists gift_account_name text,
  add column if not exists gift_bic text,
  add column if not exists gift_purpose text;

update public.site_settings
set gift_account_name = coalesce(gift_account_name, 'Maria Fernanda Carbono Orellano'),
    gift_purpose = coalesce(gift_purpose, 'Boda Mafe y Jan')
where id = 1;
