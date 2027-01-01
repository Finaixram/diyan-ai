-- DIYAN app v3 (Phase 1): private chat memory per signed-in user.
-- Run once in the Supabase SQL editor (project ukxkjxucbpmcecomtmme), or Claude runs it once Supabase is connected.
create table if not exists public.diyan_chats (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  role       text not null check (role in ('user','assistant','memory')),
  content    text not null check (char_length(content) <= 8000),
  created_at timestamptz not null default now()
);
create index if not exists diyan_chats_user_time on public.diyan_chats (user_id, created_at desc);
alter table public.diyan_chats enable row level security;
-- Each signed-in user can read, add and delete only their own rows. Visitors who aren't signed in get nothing.
drop policy if exists "own rows: read"   on public.diyan_chats;
drop policy if exists "own rows: add"    on public.diyan_chats;
drop policy if exists "own rows: delete" on public.diyan_chats;
create policy "own rows: read"   on public.diyan_chats for select to authenticated using (user_id = auth.uid());
create policy "own rows: add"    on public.diyan_chats for insert to authenticated with check (user_id = auth.uid());
create policy "own rows: delete" on public.diyan_chats for delete to authenticated using (user_id = auth.uid());
-- Old shared table from DIYAN v2 (no longer used by any page). Lock it so the public key can't read it:
-- (uncomment to apply)  alter table public.diyan_memory enable row level security;
