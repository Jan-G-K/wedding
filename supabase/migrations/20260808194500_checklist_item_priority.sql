-- Checklist item priority: low | medium | high | very_high

alter table public.checklist_items
  add column if not exists priority text not null default 'low'
  constraint checklist_items_priority_check
  check (priority in ('low', 'medium', 'high', 'very_high'));

comment on column public.checklist_items.priority is 'Task priority: low, medium, high, very_high';

update public.checklist_items set priority = 'low' where priority is distinct from 'low';

update public.checklist_items
set priority = 'very_high', updated_at = now()
where name ilike '%Save-the-Dates%'
   or name ilike '%Save the Dates%'
   or name ilike '%Save-the-Dates verschicken%';
