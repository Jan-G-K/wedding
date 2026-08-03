-- Support images and videos in the couple album
alter table public.album_photos
  add column if not exists media_type text not null default 'image';

alter table public.album_photos
  drop constraint if exists album_photos_media_type_check;

alter table public.album_photos
  add constraint album_photos_media_type_check
  check (media_type in ('image', 'video'));
