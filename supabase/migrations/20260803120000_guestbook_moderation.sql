-- Harden guestbook insert so guests cannot self-approve (run in Supabase SQL editor)

alter table public.guestbook_entries
  alter column approved set default false;

drop policy if exists "Anyone can submit guestbook" on public.guestbook_entries;

create policy "Anyone can submit guestbook"
  on public.guestbook_entries for insert
  to anon, authenticated
  with check (approved = false);
