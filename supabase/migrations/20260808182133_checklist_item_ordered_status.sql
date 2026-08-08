-- Add ordered_status to checklist items
alter table public.checklist_items
  add column if not exists ordered_status text not null default 'order_not_required';

alter table public.checklist_items
  drop constraint if exists checklist_items_ordered_status_check;

alter table public.checklist_items
  add constraint checklist_items_ordered_status_check
  check (ordered_status in ('ordered', 'not_yet_ordered', 'order_not_required'));

create index if not exists checklist_items_ordered_status_idx
  on public.checklist_items (ordered_status);
