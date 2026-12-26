-- Pawllo database schema (Supabase / PostgreSQL)
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Safe to re-run: tables use "if not exists", policies are dropped/recreated.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- One row per human user. id matches auth.users.id (Supabase Auth).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  city text,
  created_at timestamptz not null default now()
);

-- The stars of the show. owner_id is nullable only so seed pets
-- (Truffle & Waffle) can exist before Arun's account claims them.
create table if not exists public.pets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles (id) on delete set null,
  name text not null,
  species text not null default 'dog' check (species in ('dog', 'cat', 'other')),
  breed text,
  photo_url text,
  microchip_id text,
  city text,
  bio text,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets (id) on delete cascade,
  image_url text not null,
  caption text,
  created_at timestamptz not null default now()
);

create table if not exists public.likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

-- Humans follow pets (not other humans). That's the whole idea.
create table if not exists public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  pet_id uuid not null references public.pets (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, pet_id)
);

create table if not exists public.missing_alerts (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  city text not null,
  latitude double precision,
  longitude double precision,
  radius_km numeric not null default 5 check (radius_km > 0 and radius_km <= 100),
  status text not null default 'active' check (status in ('active', 'found', 'closed')),
  description text,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

-- Private to the pet's owner (vaccines, meds, vet visits).
create table if not exists public.health_reminders (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid not null references public.pets (id) on delete cascade,
  type text not null default 'other'
    check (type in ('vaccine', 'medication', 'vet_visit', 'other')),
  title text not null,
  due_date date not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

-- Landing-page waitlist. Anyone can join; nobody can read the list
-- through the API (read it in the Supabase dashboard instead).
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email like '%@%.%'),
  has_pet boolean not null default true,
  pet_name text,
  city text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists pets_owner_idx on public.pets (owner_id);
create index if not exists pets_city_idx on public.pets (city);
create index if not exists posts_pet_created_idx on public.posts (pet_id, created_at desc);
create index if not exists posts_created_idx on public.posts (created_at desc);
create index if not exists comments_post_idx on public.comments (post_id, created_at);
create index if not exists follows_pet_idx on public.follows (pet_id);
create index if not exists alerts_status_city_idx on public.missing_alerts (status, city);
create index if not exists alerts_pet_idx on public.missing_alerts (pet_id);
create index if not exists reminders_pet_due_idx on public.health_reminders (pet_id, due_date);

-- ---------------------------------------------------------------------------
-- Row-level security
-- Public read for the social surface (pets/posts/alerts/profiles);
-- writes only by the owner. This is what makes the anon key safe to ship.
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.pets enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;
alter table public.missing_alerts enable row level security;
alter table public.health_reminders enable row level security;
alter table public.waitlist enable row level security;

-- profiles: public read, own-row write
drop policy if exists "profiles public read" on public.profiles;
create policy "profiles public read" on public.profiles
  for select using (true);
drop policy if exists "profiles own insert" on public.profiles;
create policy "profiles own insert" on public.profiles
  for insert with check (auth.uid() = id);
drop policy if exists "profiles own update" on public.profiles;
create policy "profiles own update" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- pets: public read, owner write
drop policy if exists "pets public read" on public.pets;
create policy "pets public read" on public.pets
  for select using (true);
drop policy if exists "pets owner insert" on public.pets;
create policy "pets owner insert" on public.pets
  for insert with check (auth.uid() = owner_id);
drop policy if exists "pets owner update" on public.pets;
create policy "pets owner update" on public.pets
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "pets owner delete" on public.pets;
create policy "pets owner delete" on public.pets
  for delete using (auth.uid() = owner_id);

-- posts: public read, only the pet's owner can post/edit/delete
drop policy if exists "posts public read" on public.posts;
create policy "posts public read" on public.posts
  for select using (true);
drop policy if exists "posts owner insert" on public.posts;
create policy "posts owner insert" on public.posts
  for insert with check (
    exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid())
  );
drop policy if exists "posts owner update" on public.posts;
create policy "posts owner update" on public.posts
  for update using (
    exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid())
  );
drop policy if exists "posts owner delete" on public.posts;
create policy "posts owner delete" on public.posts
  for delete using (
    exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid())
  );

-- likes: public read, own-row write
drop policy if exists "likes public read" on public.likes;
create policy "likes public read" on public.likes
  for select using (true);
drop policy if exists "likes own insert" on public.likes;
create policy "likes own insert" on public.likes
  for insert with check (auth.uid() = user_id);
drop policy if exists "likes own delete" on public.likes;
create policy "likes own delete" on public.likes
  for delete using (auth.uid() = user_id);

-- comments: public read, author write
drop policy if exists "comments public read" on public.comments;
create policy "comments public read" on public.comments
  for select using (true);
drop policy if exists "comments author insert" on public.comments;
create policy "comments author insert" on public.comments
  for insert with check (auth.uid() = author_id);
drop policy if exists "comments author delete" on public.comments;
create policy "comments author delete" on public.comments
  for delete using (auth.uid() = author_id);

-- follows: public read, own-row write
drop policy if exists "follows public read" on public.follows;
create policy "follows public read" on public.follows
  for select using (true);
drop policy if exists "follows own insert" on public.follows;
create policy "follows own insert" on public.follows
  for insert with check (auth.uid() = follower_id);
drop policy if exists "follows own delete" on public.follows;
create policy "follows own delete" on public.follows
  for delete using (auth.uid() = follower_id);

-- missing_alerts: public read (that's the point), reporter write.
-- Only the pet's owner can report their own pet missing.
drop policy if exists "alerts public read" on public.missing_alerts;
create policy "alerts public read" on public.missing_alerts
  for select using (true);
drop policy if exists "alerts owner insert" on public.missing_alerts;
create policy "alerts owner insert" on public.missing_alerts
  for insert with check (
    auth.uid() = reporter_id
    and exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid())
  );
drop policy if exists "alerts reporter update" on public.missing_alerts;
create policy "alerts reporter update" on public.missing_alerts
  for update using (auth.uid() = reporter_id) with check (auth.uid() = reporter_id);
drop policy if exists "alerts reporter delete" on public.missing_alerts;
create policy "alerts reporter delete" on public.missing_alerts
  for delete using (auth.uid() = reporter_id);

-- health_reminders: completely private to the pet's owner
drop policy if exists "reminders owner all" on public.health_reminders;
create policy "reminders owner all" on public.health_reminders
  for all using (
    exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid())
  ) with check (
    exists (select 1 from public.pets p where p.id = pet_id and p.owner_id = auth.uid())
  );

-- waitlist: anyone (even logged-out) can join; no API reads/updates/deletes.
drop policy if exists "waitlist public insert" on public.waitlist;
create policy "waitlist public insert" on public.waitlist
  for insert to anon, authenticated with check (true);

-- ---------------------------------------------------------------------------
-- Seed: Truffle & Waffle, pets #1 and #2 (placeholder owner = null).
-- After you create your account, claim them:
--   update public.pets set owner_id = '<your profiles.id>'
--   where name in ('Truffle', 'Waffle');
-- ---------------------------------------------------------------------------

insert into public.pets (name, species, breed, city, bio)
select 'Truffle', 'dog', 'Chihuahua', 'Trenton, NJ',
       'Pet #1 on Pawllo. Small dog, big opinions.'
where not exists (select 1 from public.pets where name = 'Truffle');

insert into public.pets (name, species, breed, city, bio)
select 'Waffle', 'dog', null, 'Trenton, NJ',
       'Pet #2 on Pawllo. Here for the treats and the playdates.'
where not exists (select 1 from public.pets where name = 'Waffle');

-- ---------------------------------------------------------------------------
-- Table privileges for the API roles (RLS policies above still apply).
-- Without these grants the anon key gets "permission denied for table".
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.pets, public.posts, public.likes,
  public.comments, public.follows, public.missing_alerts
  to anon, authenticated;
grant insert, update, delete on public.profiles, public.pets, public.posts,
  public.likes, public.comments, public.follows, public.missing_alerts
  to authenticated;
grant select, insert, update, delete on public.health_reminders to authenticated;
grant insert on public.waitlist to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Claim unowned seed pets (added with pet profile creation)
-- ⚠️ RUN THIS BLOCK ONCE in the Supabase dashboard (SQL Editor -> Run) if
-- your project was created before it existed. Safe to re-run.
--
-- Lets a logged-in user claim a pet whose owner_id is null (Truffle &
-- Waffle) by setting owner_id to themselves. The USING clause only
-- matches unowned pets and WITH CHECK only allows becoming the owner,
-- so nobody can steal or reassign an owned pet through this policy.
-- ---------------------------------------------------------------------------

drop policy if exists "pets claim unowned" on public.pets;
create policy "pets claim unowned" on public.pets
  for update to authenticated
  using (owner_id is null)
  with check (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Photo storage: "pet-photos" bucket (added with pet profile creation)
-- ⚠️ RUN THIS BLOCK ONCE in the Supabase dashboard (SQL Editor -> Run).
-- Photo upload will fail with "bucket not found" until this has run.
-- Safe to re-run.
--
-- Public read (pet photos are public, like the profiles). Writes only
-- inside your own folder: uploads go to {user_id}/... and the policies
-- check the first path segment against auth.uid().
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'pet-photos',
  'pet-photos',
  true,
  10485760, -- 10 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "pet-photos public read" on storage.objects;
create policy "pet-photos public read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'pet-photos');

drop policy if exists "pet-photos own folder insert" on storage.objects;
create policy "pet-photos own folder insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'pet-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "pet-photos own folder update" on storage.objects;
create policy "pet-photos own folder update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'pet-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'pet-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "pet-photos own folder delete" on storage.objects;
create policy "pet-photos own folder delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'pet-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------------------
-- Missing-pet alert contact info (added with missing-pet alerts)
-- ⚠️ RUN THIS BLOCK ONCE in the Supabase dashboard (SQL Editor -> Run).
-- Reporting a pet missing will fail until these columns exist.
-- Safe to re-run.
-- ---------------------------------------------------------------------------

alter table public.missing_alerts
  add column if not exists contact_phone text,
  add column if not exists contact_email text,
  add column if not exists resolved_at timestamptz;

-- ---------------------------------------------------------------------------
-- Social indexes (added with likes/comments/follows)
-- Tables/RLS/grants for likes, comments, follows already existed in the
-- original schema — no new tables needed. These indexes just keep
-- like/follower counts fast. Safe to re-run.
-- ---------------------------------------------------------------------------

create index if not exists likes_post_idx on public.likes (post_id);
create index if not exists follows_follower_idx on public.follows (follower_id);

-- ---------------------------------------------------------------------------
-- Health reminders upgrade (added with health reminders feature)
-- ⚠️ RUN THIS BLOCK ONCE in the Supabase dashboard (SQL Editor -> Run).
-- Adding/editing reminders will fail until these columns exist.
-- Safe to re-run. Existing rows keep working (due_at backfilled).
-- ---------------------------------------------------------------------------

alter table public.health_reminders
  add column if not exists due_at timestamptz,
  add column if not exists recurrence text not null default 'none',
  add column if not exists notes text,
  add column if not exists completed_at timestamptz;

update public.health_reminders
  set due_at = (due_date::timestamp + interval '9 hours')
  where due_at is null;

alter table public.health_reminders
  drop constraint if exists health_reminders_recurrence_check;
alter table public.health_reminders
  add constraint health_reminders_recurrence_check
  check (recurrence in ('none', 'daily', 'weekly', 'monthly', 'yearly'));

alter table public.health_reminders
  drop constraint if exists health_reminders_type_check;
alter table public.health_reminders
  add constraint health_reminders_type_check
  check (type in ('vaccine', 'medication', 'vet_visit', 'grooming', 'other'));

-- ---------------------------------------------------------------------------
-- Push notifications: missing-pet alerts nearby (added Dec 25, 2026)
-- ⚠️ RUN THIS BLOCK ONCE in the Supabase dashboard (SQL Editor -> Run).
-- The notification card shows "isn't switched on yet" / save errors
-- until this has run AND VAPID env vars are set in Vercel (see
-- docs/RUNBOOK.md "Push notifications setup"). Safe to re-run.
--
-- Design: subscriptions are own-row only (RLS). The server route never
-- reads other users' rows directly and no service_role key lives in
-- the app; instead two narrow security-definer RPCs do the cross-user
-- work: push_targets_for_alert (only callable by the alert's reporter,
-- returns distance_km/city_match, never subscriber coordinates) and
-- delete_push_subscription_by_endpoint (exact-endpoint cleanup of
-- expired subscriptions; endpoints are unguessable capability URLs).
-- Coordinates are stored rounded to ~1 km by the app, never exact.
-- ---------------------------------------------------------------------------

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  city text,
  latitude double precision,
  longitude double precision,
  radius_km integer not null default 25 check (radius_km between 1 and 100),
  notify_missing_nearby boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_idx
  on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "push subscriptions own select" on public.push_subscriptions;
create policy "push subscriptions own select" on public.push_subscriptions
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "push subscriptions own insert" on public.push_subscriptions;
create policy "push subscriptions own insert" on public.push_subscriptions
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "push subscriptions own update" on public.push_subscriptions;
create policy "push subscriptions own update" on public.push_subscriptions
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "push subscriptions own delete" on public.push_subscriptions;
create policy "push subscriptions own delete" on public.push_subscriptions
  for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.push_subscriptions to authenticated;

-- One push blast per alert, ever (claimed atomically by the route).
alter table public.missing_alerts
  add column if not exists push_notified_at timestamptz;

-- Candidates for an alert's push: opted-in subscribers other than the
-- reporter, with haversine distance (when both sides have coords) and
-- a city-match fallback flag. Only the reporter may call this.
create or replace function public.push_targets_for_alert(p_alert_id uuid)
returns table (
  user_id uuid,
  endpoint text,
  p256dh text,
  auth text,
  notify_missing_nearby boolean,
  radius_km integer,
  city text,
  latitude double precision,
  longitude double precision,
  distance_km double precision,
  city_match boolean
)
language sql
security definer
set search_path = public
as $$
  select
    ps.user_id,
    ps.endpoint,
    ps.p256dh,
    ps.auth,
    ps.notify_missing_nearby,
    ps.radius_km,
    null::text as city,
    null::double precision as latitude,
    null::double precision as longitude,
    case
      when ps.latitude is not null and ps.longitude is not null
       and a.latitude is not null and a.longitude is not null
      then 6371 * 2 * asin(sqrt(
        power(sin(radians(ps.latitude - a.latitude) / 2), 2)
        + cos(radians(a.latitude)) * cos(radians(ps.latitude))
          * power(sin(radians(ps.longitude - a.longitude) / 2), 2)
      ))
      else null
    end as distance_km,
    (
      ps.city is not null
      and lower(split_part(ps.city, ',', 1)) is not null
      and regexp_replace(lower(trim(split_part(ps.city, ',', 1))),
            '\s+(township|twp\.?|borough|boro|city)$', '')
          = regexp_replace(lower(trim(split_part(a.city, ',', 1))),
            '\s+(township|twp\.?|borough|boro|city)$', '')
    ) as city_match
  from public.missing_alerts a
  join public.push_subscriptions ps
    on ps.user_id <> a.reporter_id
   and ps.notify_missing_nearby = true
  where a.id = p_alert_id
    and a.reporter_id = auth.uid()
    and a.status = 'active';
$$;

revoke all on function public.push_targets_for_alert(uuid) from public, anon;
grant execute on function public.push_targets_for_alert(uuid) to authenticated;

-- Expired-subscription cleanup (push service returned 404/410).
create or replace function public.delete_push_subscription_by_endpoint(p_endpoint text)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.push_subscriptions where endpoint = p_endpoint;
$$;

revoke all on function public.delete_push_subscription_by_endpoint(text) from public, anon;
grant execute on function public.delete_push_subscription_by_endpoint(text) to authenticated;
