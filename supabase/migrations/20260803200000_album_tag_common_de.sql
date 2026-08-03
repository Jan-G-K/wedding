-- Fix German label for the "common" album tag
update public.album_tags
set label_de = 'Allgemein'
where slug = 'common';
