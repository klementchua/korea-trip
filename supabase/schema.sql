-- Korea Dex schema. Applied to the "Korea Trip" Supabase project via migration `korea_dex_schema`.
-- The trip passcode is NOT in this file. Set it with:
--   insert into private.trip_secret (id, code_hash)
--   values (1, extensions.crypt('YOUR-CODE', extensions.gen_salt('bf')))
--   on conflict (id) do update set code_hash = excluded.code_hash;

create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;

-- ---------------------------------------------------------------- private
create table private.trip_secret (
  id int primary key default 1 check (id = 1),
  code_hash text not null
);

create table private.join_failures (
  id bigint generated always as identity primary key,
  at timestamptz not null default now()
);
create index on private.join_failures (at);

-- ---------------------------------------------------------------- members
create table public.trip_members (
  user_id uuid primary key references auth.users on delete cascade,
  player text not null check (player in ('David', 'Klement', 'Zi Xuan')),
  joined_at timestamptz not null default now()
);

create function private.is_member() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.trip_members where user_id = (select auth.uid())) $$;

grant usage on schema private to authenticated;
revoke execute on function private.is_member() from public, anon;
grant execute on function private.is_member() to authenticated;

-- Returns 'ok' | 'wrong_code' | 'locked'. Does not raise on a bad code, so the failure row commits.
-- Global throttle: more than 30 failures in 10 minutes locks joining (caps brute force).
create function public.join_trip(code text, player text) returns text
language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'not signed in';
  end if;

  if (select count(*) from private.join_failures where at > now() - interval '10 minutes') > 30 then
    return 'locked';
  end if;

  if not exists (
    select 1 from private.trip_secret s where s.code_hash = extensions.crypt(code, s.code_hash)
  ) then
    insert into private.join_failures default values;
    delete from private.join_failures where at < now() - interval '1 day';
    return 'wrong_code';
  end if;

  insert into public.trip_members (user_id, player)
  values ((select auth.uid()), player)
  on conflict (user_id) do update set player = excluded.player;
  return 'ok';
end $$;

revoke execute on function public.join_trip(text, text) from public, anon;
grant execute on function public.join_trip(text, text) to authenticated;

-- ---------------------------------------------------------------- data
create table public.dex_entries (
  dish_id text primary key,
  ate_on date not null,
  eaters text[] not null,
  rating smallint not null check (rating between 1 and 5),
  note text,
  photo_id uuid,
  deleted boolean not null default false,
  updated_by uuid default auth.uid(),
  updated_at timestamptz not null default now()
);

create table public.photos (
  id uuid primary key,
  kind text not null check (kind in ('dish', 'spot')),
  ref_id text not null,
  path text not null,
  thumb_path text not null,
  caption text,
  taken_by text,
  eaters text[] not null default '{}',
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index on public.photos (updated_at);
create index on public.dex_entries (updated_at);

-- server clock is the pull cursor, clients can't spoof it
create function private.touch_updated_at() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger dex_entries_touch before insert or update on public.dex_entries
  for each row execute function private.touch_updated_at();
create trigger photos_touch before insert or update on public.photos
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------- RLS + grants
alter table public.trip_members enable row level security;
alter table public.dex_entries enable row level security;
alter table public.photos enable row level security;

revoke all on public.trip_members, public.dex_entries, public.photos from anon, authenticated;
grant select on public.trip_members to authenticated;
grant select, insert, update on public.dex_entries, public.photos to authenticated;

create policy "read own membership" on public.trip_members
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "members read dex" on public.dex_entries
  for select to authenticated using ((select private.is_member()));
create policy "members insert dex" on public.dex_entries
  for insert to authenticated with check ((select private.is_member()));
create policy "members update dex" on public.dex_entries
  for update to authenticated
  using ((select private.is_member())) with check ((select private.is_member()));

create policy "members read photos" on public.photos
  for select to authenticated using ((select private.is_member()));
create policy "members insert photos" on public.photos
  for insert to authenticated with check ((select private.is_member()));
create policy "members update photos" on public.photos
  for update to authenticated
  using ((select private.is_member())) with check ((select private.is_member()));

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, array['image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = 10485760, allowed_mime_types = array['image/jpeg'];

create policy "members read photos bucket" on storage.objects
  for select to authenticated using (bucket_id = 'photos' and (select private.is_member()));
create policy "members insert photos bucket" on storage.objects
  for insert to authenticated with check (bucket_id = 'photos' and (select private.is_member()));
create policy "members update photos bucket" on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and (select private.is_member()))
  with check (bucket_id = 'photos' and (select private.is_member()));
