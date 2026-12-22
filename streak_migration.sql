-- Streak ya kuingia kila siku (toleo kamili). Endesha mara moja kwenye Supabase: SQL Editor -> New query -> Run.
-- Ni salama kuiendesha tena (haifuti chochote).
alter table public.users add column if not exists streak_count integer not null default 0;
alter table public.users add column if not exists streak_best integer not null default 0;
alter table public.users add column if not exists streak_last text not null default '';
alter table public.users add column if not exists streak_badges text not null default '';
alter table public.users add column if not exists streak_freezes integer not null default 0;
alter table public.users add column if not exists streak_log text not null default '';
alter table public.users add column if not exists streak_lost integer not null default 0;
alter table public.users add column if not exists streak_lost_on text not null default '';
alter table public.users add column if not exists ach_earned text not null default '';
create index if not exists users_streak_top_idx on public.users (streak_count desc) where streak_count > 0;
