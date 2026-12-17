-- Instructor access requests, explanatory videos, and an admin override log.
-- Additive only: three new tables and one private storage bucket. No existing table or row changes.

-- 1. Instructor access requests --------------------------------------------------------------
-- Anyone signed in can ask to become an instructor. A super admin approves (role -> instructor),
-- rejects, or later revokes. The role on profiles stays the single source of truth for access.
create table public.instructor_requests (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  credentials text not null check (char_length(credentials) between 10 and 1000),
  status text not null default 'pending' check (status in ('pending','approved','rejected','revoked')),
  review_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index instructor_requests_status_idx on public.instructor_requests(status);
create index instructor_requests_reviewed_by_idx on public.instructor_requests(reviewed_by);

-- Applicants can only (re)submit as pending; only admins set the outcome.
create or replace function public.guard_instructor_request() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if not public.is_admin() and not public.is_trusted_session() then
    if tg_op = 'UPDATE' and old.status = 'approved' then
      raise exception 'Request already approved';
    end if;
    new.status := 'pending';
    new.review_note := null;
    new.reviewed_by := null;
    new.reviewed_at := null;
  end if;
  return new;
end $$;
create trigger instructor_requests_guard before insert or update on public.instructor_requests
  for each row execute function public.guard_instructor_request();

alter table public.instructor_requests enable row level security;
create policy "own request read" on public.instructor_requests for select
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "own request insert" on public.instructor_requests for insert
  with check (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "own request update" on public.instructor_requests for update
  using (user_id = (select auth.uid()) or (select public.is_admin()))
  with check (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "admin request delete" on public.instructor_requests for delete
  using ((select public.is_admin()));

-- 2. Explanatory videos ----------------------------------------------------------------------
-- Each video belongs to a topic and can also be pinned to one question.
-- source 'upload' = a file in the private 'videos' bucket; 'link' = a YouTube or Vimeo URL.
create table public.videos (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 150),
  description text not null default '' check (char_length(description) <= 2000),
  topic text not null check (topic in ('air','car','tra','med','obp','ops')),
  question_id text references public.questions(id) on delete set null,
  source text not null check (source in ('upload','link')),
  storage_path text unique,
  url text check (url is null or url ~ '^https://'),
  size_bytes bigint,
  status text not null default 'draft' check (status in ('draft','pending','published','rejected')),
  review_note text,
  locked boolean not null default false, -- super admin override: the author can no longer edit or delete it
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((source = 'upload' and storage_path is not null) or (source = 'link' and url is not null))
);
create index videos_status_idx on public.videos(status);
create index videos_topic_idx on public.videos(topic);
create index videos_question_idx on public.videos(question_id);
create index videos_author_idx on public.videos(author_id);

-- Instructors cannot publish, lock, or unlock; they keep authorship and only use their own upload folder.
create or replace function public.guard_video() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if public.is_admin() or public.is_trusted_session() then return new; end if;
  if tg_op = 'UPDATE' and old.locked then
    raise exception 'This video is locked by an admin';
  end if;
  if new.status not in ('draft','pending') then
    raise exception 'Only admins can publish or reject videos';
  end if;
  if new.storage_path is not null and split_part(new.storage_path, '/', 1) <> auth.uid()::text then
    raise exception 'Upload into your own folder';
  end if;
  new.author_id := case when tg_op = 'UPDATE' then old.author_id else auth.uid() end;
  new.review_note := case when tg_op = 'UPDATE' then old.review_note else null end;
  new.locked := false;
  return new;
end $$;
create trigger videos_guard before insert or update on public.videos
  for each row execute function public.guard_video();

alter table public.videos enable row level security;
create policy "subscribers watch published" on public.videos for select
  using ((status = 'published' and (select public.has_access())) or (select public.is_admin()) or author_id = (select auth.uid()));
create policy "staff add videos" on public.videos for insert
  with check ((select public.is_staff()));
create policy "author or admin update videos" on public.videos for update
  using ((select public.is_admin()) or (author_id = (select auth.uid()) and (select public.is_staff()) and status in ('draft','pending','rejected') and not locked));
create policy "author or admin delete videos" on public.videos for delete
  using ((select public.is_admin()) or (author_id = (select auth.uid()) and (select public.is_staff()) and status in ('draft','rejected') and not locked));

-- 3. Private storage bucket for uploaded video files -----------------------------------------
-- 50 MB is the most the Supabase Free plan allows per file. Raise it here after moving to Pro.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos', 'videos', false, 52428800, array['video/mp4','video/webm','video/quicktime'])
on conflict (id) do nothing;

-- Can the signed-in user watch this file? True when it backs a published video and they have access.
create or replace function public.can_watch_video(object_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_access() and exists (
    select 1 from public.videos v where v.storage_path = object_name and v.status = 'published'
  )
$$;

-- Is this file held by a published or locked video (so its author may not delete it)?
create or replace function public.video_file_in_use(object_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.videos v where v.storage_path = object_name and (v.status = 'published' or v.locked)
  )
$$;

create policy "videos upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'videos' and (select public.is_staff()) and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "videos read" on storage.objects for select to authenticated
  using (bucket_id = 'videos' and ((select public.is_admin()) or (storage.foldername(name))[1] = (select auth.uid())::text or public.can_watch_video(name)));
create policy "videos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'videos' and ((select public.is_admin()) or ((storage.foldername(name))[1] = (select auth.uid())::text and (select public.is_staff()) and not public.video_file_in_use(name))));

-- 4. Admin override log ----------------------------------------------------------------------
-- Every super admin override (approve, revoke, unpublish, lock, replace, delete) is written here.
create table public.admin_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text not null,
  detail text,
  created_at timestamptz not null default now()
);
create index admin_log_created_idx on public.admin_log(created_at desc);
create index admin_log_actor_idx on public.admin_log(actor_id);
alter table public.admin_log enable row level security;
create policy "admin log read" on public.admin_log for select using ((select public.is_admin()));
create policy "admin log write" on public.admin_log for insert
  with check ((select public.is_admin()) and actor_id = (select auth.uid()));

-- Trigger functions are never called through the API.
revoke execute on function public.guard_instructor_request() from public, anon, authenticated;
revoke execute on function public.guard_video() from public, anon, authenticated;
