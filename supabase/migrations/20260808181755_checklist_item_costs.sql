-- Add cost tracking to checklist items
alter table public.checklist_items
  add column if not exists costs numeric(12, 2) not null default 0,
  add column if not exists down_payment numeric(12, 2) null;

alter table public.checklist_items
  drop constraint if exists checklist_items_costs_nonnegative;

alter table public.checklist_items
  add constraint checklist_items_costs_nonnegative check (costs >= 0);

alter table public.checklist_items
  drop constraint if exists checklist_items_down_payment_nonnegative;

alter table public.checklist_items
  add constraint checklist_items_down_payment_nonnegative
  check (down_payment is null or down_payment >= 0);
