alter table public.progress
  add column if not exists water_saved boolean not null default false;