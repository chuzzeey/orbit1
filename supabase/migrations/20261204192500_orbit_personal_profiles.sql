create table if not exists public.orbit_personal_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Service member'
    check (char_length(btrim(display_name)) between 1 and 32),
  legal_name text not null default '' check (char_length(legal_name) <= 120),
  contact_email text not null default '' check (char_length(contact_email) <= 254),
  mobile_phone text not null default '' check (char_length(mobile_phone) <= 40),
  date_of_birth date,
  address_line1 text not null default '' check (char_length(address_line1) <= 160),
  address_line2 text not null default '' check (char_length(address_line2) <= 100),
  city text not null default '' check (char_length(city) <= 100),
  region text not null default '' check (char_length(region) <= 100),
  postal_code text not null default '' check (char_length(postal_code) <= 24),
  country text not null default '' check (char_length(country) <= 100),
  profile_photo_path text
    check (profile_photo_path is null or profile_photo_path = user_id::text || '/profile.jpg'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orbit_personal_profiles enable row level security;
revoke all on public.orbit_personal_profiles from public, anon, authenticated;
grant select, insert, update on public.orbit_personal_profiles to authenticated;

drop policy if exists "Users can read their own Orbit profile" on public.orbit_personal_profiles;
create policy "Users can read their own Orbit profile"
  on public.orbit_personal_profiles
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can insert their own Orbit profile" on public.orbit_personal_profiles;
create policy "Users can insert their own Orbit profile"
  on public.orbit_personal_profiles
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Users can update their own Orbit profile" on public.orbit_personal_profiles;
create policy "Users can update their own Orbit profile"
  on public.orbit_personal_profiles
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create or replace function public.set_orbit_personal_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.set_orbit_personal_profile_updated_at() from public, anon, authenticated;

drop trigger if exists orbit_personal_profile_updated_at on public.orbit_personal_profiles;
create trigger orbit_personal_profile_updated_at
  before update on public.orbit_personal_profiles
  for each row execute function public.set_orbit_personal_profile_updated_at();

create or replace function public.handle_new_orbit_personal_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display_name text;
begin
  v_display_name := coalesce(
    left(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), 32),
    left(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), 32),
    left(nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), 32),
    left(nullif(btrim(new.raw_user_meta_data ->> 'service_id'), ''), 32),
    'Service member'
  );

  insert into public.orbit_personal_profiles (user_id, display_name)
  values (new.id, v_display_name)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_orbit_personal_profile() from public, anon, authenticated;

drop trigger if exists orbit_create_personal_profile_after_signup on auth.users;
create trigger orbit_create_personal_profile_after_signup
  after insert on auth.users
  for each row execute function public.handle_new_orbit_personal_profile();

insert into public.orbit_personal_profiles (user_id, display_name)
select
  auth_user.id,
  coalesce(
    left(nullif(btrim(auth_user.raw_user_meta_data ->> 'display_name'), ''), 32),
    left(nullif(btrim(auth_user.raw_user_meta_data ->> 'full_name'), ''), 32),
    left(nullif(btrim(auth_user.raw_user_meta_data ->> 'name'), ''), 32),
    left(nullif(btrim(auth_user.raw_user_meta_data ->> 'service_id'), ''), 32),
    'Service member'
  )
from auth.users as auth_user
on conflict (user_id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('orbit-profile-photos', 'orbit-profile-photos', false, 5242880, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can read their own Orbit profile photos" on storage.objects;
create policy "Users can read their own Orbit profile photos"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'orbit-profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can upload their own Orbit profile photos" on storage.objects;
create policy "Users can upload their own Orbit profile photos"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'orbit-profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name = (select auth.uid())::text || '/profile.jpg'
  );

drop policy if exists "Users can update their own Orbit profile photos" on storage.objects;
create policy "Users can update their own Orbit profile photos"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'orbit-profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name = (select auth.uid())::text || '/profile.jpg'
  )
  with check (
    bucket_id = 'orbit-profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name = (select auth.uid())::text || '/profile.jpg'
  );

drop policy if exists "Users can delete their own Orbit profile photos" on storage.objects;
create policy "Users can delete their own Orbit profile photos"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'orbit-profile-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name = (select auth.uid())::text || '/profile.jpg'
  );
