alter table public.children
  add column if not exists today_lesson_id text,
  add column if not exists today_lesson_day date;

alter table public.children
  add constraint children_today_lesson_pair
  check ((today_lesson_id is null) = (today_lesson_day is null));