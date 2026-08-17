-- Colombian bank details for Kontakt / Geschenke.
-- German IBAN fields stay for later; the public page uses these columns.

alter table public.site_settings
  add column if not exists gift_co_account_name text,
  add column if not exists gift_co_bank_name text,
  add column if not exists gift_co_account_type text,
  add column if not exists gift_co_account_number text,
  add column if not exists gift_co_document_type text,
  add column if not exists gift_co_document_number text,
  add column if not exists gift_co_phone text,
  add column if not exists gift_co_email text,
  add column if not exists gift_co_llave text,
  add column if not exists gift_co_purpose text;

update public.site_settings
set
  gift_co_account_name = coalesce(gift_co_account_name, gift_account_name, 'Maria Fernanda Carbono Orellano'),
  gift_co_document_type = coalesce(gift_co_document_type, 'CC'),
  gift_co_purpose = coalesce(gift_co_purpose, gift_purpose, 'Boda Mafe y Jan')
where id = 1;
