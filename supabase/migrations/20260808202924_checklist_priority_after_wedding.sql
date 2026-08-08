-- Add after_wedding priority for post-wedding tasks

alter table public.checklist_items
  drop constraint if exists checklist_items_priority_check;

alter table public.checklist_items
  add constraint checklist_items_priority_check
  check (priority in ('low', 'medium', 'high', 'very_high', 'after_wedding'));

comment on column public.checklist_items.priority is
  'Task priority: low, medium, high, very_high, after_wedding';

update public.checklist_items i
set priority = 'after_wedding', updated_at = now()
from public.checklist_categories c
where i.category_id = c.id
  and (
    c.name = 'Nach der Hochzeit'
    or c.slug in ('after-wedding', 'nach-der-hochzeit', 'after_wedding')
    or c.name ilike 'nach der hochzeit'
    or c.name ilike 'after the wedding'
    or c.name ilike 'después de la boda'
  );
