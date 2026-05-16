-- =====================================================================
-- SociAI · Initial schema (PostgreSQL via Supabase)
-- Run in: Supabase Dashboard → SQL Editor (or `supabase db push`)
-- =====================================================================

create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

-- =====================================================================
-- USERS (1-to-1 with auth.users)
-- =====================================================================
create table if not exists public.users (
  id                     uuid primary key references auth.users(id) on delete cascade,
  username               text unique not null,
  email                  text unique not null,
  avatar_url             text,
  bio                    text default '',
  created_at             timestamptz default now(),
  username_last_changed  timestamptz default now(),
  ban_until              timestamptz
);
create index if not exists users_username_idx on public.users using gin (username gin_trgm_ops);

-- =====================================================================
-- POSTS
-- =====================================================================
create table if not exists public.posts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.users(id) on delete cascade,
  content       text not null check (char_length(content) <= 2000),
  image_url     text,
  likes_count   int default 0,
  comments_count int default 0,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);
create index if not exists posts_user_idx    on public.posts(user_id);
create index if not exists posts_created_idx on public.posts(created_at desc);

-- =====================================================================
-- COMMENTS  (with self-referencing replies)
-- =====================================================================
create table if not exists public.comments (
  id           uuid primary key default gen_random_uuid(),
  post_id      uuid not null references public.posts(id) on delete cascade,
  user_id      uuid not null references public.users(id) on delete cascade,
  parent_id    uuid references public.comments(id) on delete cascade,
  content      text not null check (char_length(content) <= 1000),
  created_at   timestamptz default now()
);
create index if not exists comments_post_idx   on public.comments(post_id);
create index if not exists comments_parent_idx on public.comments(parent_id);

-- =====================================================================
-- LIKES
-- =====================================================================
create table if not exists public.likes (
  id        uuid primary key default gen_random_uuid(),
  post_id   uuid not null references public.posts(id) on delete cascade,
  user_id   uuid not null references public.users(id) on delete cascade,
  created_at timestamptz default now(),
  unique (post_id, user_id)
);
create index if not exists likes_post_idx on public.likes(post_id);
create index if not exists likes_user_idx on public.likes(user_id);

-- =====================================================================
-- FOLLOWS
-- =====================================================================
create table if not exists public.follows (
  id           uuid primary key default gen_random_uuid(),
  follower_id  uuid not null references public.users(id) on delete cascade,
  following_id uuid not null references public.users(id) on delete cascade,
  created_at   timestamptz default now(),
  unique (follower_id, following_id),
  check (follower_id <> following_id)
);
create index if not exists follows_follower_idx  on public.follows(follower_id);
create index if not exists follows_following_idx on public.follows(following_id);

-- =====================================================================
-- BOOKMARKS
-- =====================================================================
create table if not exists public.bookmarks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users(id) on delete cascade,
  post_id    uuid not null references public.posts(id) on delete cascade,
  created_at timestamptz default now(),
  unique (user_id, post_id)
);

-- =====================================================================
-- NOTIFICATIONS
-- =====================================================================
create table if not exists public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.users(id) on delete cascade,  -- recipient
  type        text not null check (type in ('like','comment','follow','reply','mention')),
  sender_id   uuid references public.users(id) on delete cascade,
  post_id     uuid references public.posts(id) on delete cascade,
  comment_id  uuid references public.comments(id) on delete cascade,
  read        boolean default false,
  created_at  timestamptz default now()
);
create index if not exists notifications_user_idx on public.notifications(user_id, created_at desc);

-- =====================================================================
-- REPORTS
-- =====================================================================
create table if not exists public.reports (
  id            uuid primary key default gen_random_uuid(),
  reporter_id   uuid references public.users(id) on delete set null,
  reported_user uuid references public.users(id) on delete cascade,
  post_id       uuid references public.posts(id) on delete cascade,
  reason        text not null,
  created_at    timestamptz default now()
);

-- =====================================================================
-- MODERATION LOGS
-- =====================================================================
create table if not exists public.moderation_logs (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references public.users(id) on delete cascade,
  toxicity_score  numeric(4,3) not null,
  detected_text   text,
  action_taken    text not null check (action_taken in ('none','warned','blocked','banned')),
  created_at      timestamptz default now()
);
create index if not exists modlogs_user_idx on public.moderation_logs(user_id, created_at desc);

-- =====================================================================
-- TRIGGERS · auto-create profile on auth.users insert
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  base_username text;
  candidate     text;
  i             int := 0;
begin
  base_username := lower(regexp_replace(
    coalesce(new.raw_user_meta_data->>'preferred_username',
             split_part(new.email,'@',1)),
    '[^a-z0-9_]', '', 'g'));
  if base_username is null or base_username = '' then base_username := 'user'; end if;
  candidate := base_username;
  while exists(select 1 from public.users where username = candidate) loop
    i := i + 1;
    candidate := base_username || i::text;
  end loop;

  insert into public.users (id, username, email, avatar_url, bio)
  values (new.id, candidate, new.email,
          new.raw_user_meta_data->>'avatar_url', '')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- TRIGGERS · maintain likes_count / comments_count
-- =====================================================================
create or replace function public.bump_likes() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set likes_count = likes_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update public.posts set likes_count = greatest(likes_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end $$;
drop trigger if exists likes_count_trigger on public.likes;
create trigger likes_count_trigger
  after insert or delete on public.likes
  for each row execute function public.bump_likes();

create or replace function public.bump_comments() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    update public.posts set comments_count = comments_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    update public.posts set comments_count = greatest(comments_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end $$;
drop trigger if exists comments_count_trigger on public.comments;
create trigger comments_count_trigger
  after insert or delete on public.comments
  for each row execute function public.bump_comments();

-- =====================================================================
-- TRIGGERS · username 7-day cooldown enforced in DB
-- =====================================================================
create or replace function public.enforce_username_cooldown()
returns trigger language plpgsql as $$
begin
  if new.username is distinct from old.username then
    if old.username_last_changed is not null
       and old.username_last_changed > now() - interval '7 days' then
      raise exception 'USERNAME_COOLDOWN: username can only be changed once every 7 days';
    end if;
    new.username_last_changed := now();
  end if;
  return new;
end $$;
drop trigger if exists username_cooldown_trigger on public.users;
create trigger username_cooldown_trigger
  before update on public.users
  for each row execute function public.enforce_username_cooldown();

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table public.users            enable row level security;
alter table public.posts            enable row level security;
alter table public.comments         enable row level security;
alter table public.likes            enable row level security;
alter table public.follows          enable row level security;
alter table public.bookmarks        enable row level security;
alter table public.notifications    enable row level security;
alter table public.reports          enable row level security;
alter table public.moderation_logs  enable row level security;

-- USERS
drop policy if exists "users_read_all"    on public.users;
drop policy if exists "users_update_self" on public.users;
create policy "users_read_all"    on public.users for select using (true);
create policy "users_update_self" on public.users for update using (auth.uid() = id);

-- POSTS
drop policy if exists "posts_read_all"   on public.posts;
drop policy if exists "posts_insert_own" on public.posts;
drop policy if exists "posts_update_own" on public.posts;
drop policy if exists "posts_delete_own" on public.posts;
create policy "posts_read_all"   on public.posts for select using (true);
create policy "posts_insert_own" on public.posts for insert with check (
  auth.uid() = user_id and not exists (
    select 1 from public.users u where u.id = auth.uid() and u.ban_until > now()
  )
);
create policy "posts_update_own" on public.posts for update using (auth.uid() = user_id);
create policy "posts_delete_own" on public.posts for delete using (auth.uid() = user_id);

-- COMMENTS
drop policy if exists "comments_read_all"   on public.comments;
drop policy if exists "comments_insert_own" on public.comments;
drop policy if exists "comments_delete_own" on public.comments;
create policy "comments_read_all"   on public.comments for select using (true);
create policy "comments_insert_own" on public.comments for insert with check (
  auth.uid() = user_id and not exists (
    select 1 from public.users u where u.id = auth.uid() and u.ban_until > now()
  )
);
create policy "comments_delete_own" on public.comments for delete using (auth.uid() = user_id);

-- LIKES
drop policy if exists "likes_read_all"   on public.likes;
drop policy if exists "likes_insert_own" on public.likes;
drop policy if exists "likes_delete_own" on public.likes;
create policy "likes_read_all"   on public.likes for select using (true);
create policy "likes_insert_own" on public.likes for insert with check (auth.uid() = user_id);
create policy "likes_delete_own" on public.likes for delete using (auth.uid() = user_id);

-- FOLLOWS
drop policy if exists "follows_read_all"   on public.follows;
drop policy if exists "follows_insert_own" on public.follows;
drop policy if exists "follows_delete_own" on public.follows;
create policy "follows_read_all"   on public.follows for select using (true);
create policy "follows_insert_own" on public.follows for insert with check (auth.uid() = follower_id);
create policy "follows_delete_own" on public.follows for delete using (auth.uid() = follower_id);

-- BOOKMARKS
drop policy if exists "bookmarks_read_own"   on public.bookmarks;
drop policy if exists "bookmarks_insert_own" on public.bookmarks;
drop policy if exists "bookmarks_delete_own" on public.bookmarks;
create policy "bookmarks_read_own"   on public.bookmarks for select using (auth.uid() = user_id);
create policy "bookmarks_insert_own" on public.bookmarks for insert with check (auth.uid() = user_id);
create policy "bookmarks_delete_own" on public.bookmarks for delete using (auth.uid() = user_id);

-- NOTIFICATIONS
drop policy if exists "notif_read_own"  on public.notifications;
drop policy if exists "notif_write_any" on public.notifications;
drop policy if exists "notif_update_own" on public.notifications;
create policy "notif_read_own"   on public.notifications for select using (auth.uid() = user_id);
create policy "notif_write_any"  on public.notifications for insert with check (auth.uid() = sender_id);
create policy "notif_update_own" on public.notifications for update using (auth.uid() = user_id);

-- REPORTS
drop policy if exists "reports_insert_any" on public.reports;
create policy "reports_insert_any" on public.reports for insert with check (auth.uid() = reporter_id);

-- MODERATION LOGS — service role only (no client policies)

-- =====================================================================
-- STORAGE BUCKETS
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('avatars','avatars', true), ('posts','posts', true)
on conflict (id) do nothing;

drop policy if exists "avatars_public_read" on storage.objects;
drop policy if exists "avatars_user_write"  on storage.objects;
drop policy if exists "posts_public_read"   on storage.objects;
drop policy if exists "posts_user_write"    on storage.objects;
create policy "avatars_public_read" on storage.objects for select using (bucket_id = 'avatars');
create policy "avatars_user_write"  on storage.objects for insert
  with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "posts_public_read"   on storage.objects for select using (bucket_id = 'posts');
create policy "posts_user_write"    on storage.objects for insert
  with check (bucket_id = 'posts' and auth.uid()::text = (storage.foldername(name))[1]);

-- =====================================================================
-- REALTIME publication
-- =====================================================================
alter publication supabase_realtime add table public.posts;
alter publication supabase_realtime add table public.comments;
alter publication supabase_realtime add table public.likes;
alter publication supabase_realtime add table public.notifications;
