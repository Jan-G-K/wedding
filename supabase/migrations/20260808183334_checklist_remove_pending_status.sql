-- Collapse PENDING into OPEN; status is only OPEN | DONE
update public.checklist_items
set status = 'OPEN', updated_at = now()
where status = 'PENDING';

alter table public.checklist_items
  drop constraint if exists checklist_items_status_check;

alter table public.checklist_items
  add constraint checklist_items_status_check
  check (status in ('DONE', 'OPEN'));
