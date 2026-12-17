-- EMT Review Platform: schema, roles and row-level security.
-- Run in the Supabase SQL editor (or `supabase db push`).

create extension if not exists "pgcrypto";

-- Profiles: one per auth user. Role controls staff access.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  role text not null default 'student' check (role in ('student','instructor','admin')),
  created_at timestamptz not null default now()
);

-- Access: one row per user. Written by the Stripe webhook (service role)
-- or by an admin granting manual access (e.g. bank transfer, sponsorship).
create table public.subscriptions (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  source text not null default 'stripe' check (source in ('stripe','manual')),
  status text not null default 'inactive',
  plan text,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  note text,
  updated_at timestamptz not null default now()
);

create table public.questions (
  id text primary key default ('q_' || substr(md5(random()::text), 1, 10)),
  topic text not null check (topic in ('air','car','tra','med','obp','ops')),
  exams text[] not null default '{DOH,DCAS,MOH}',
  question text not null check (char_length(question) between 10 and 1000),
  options text[] not null check (array_length(options, 1) = 4),
  answer int not null check (answer between 0 and 3),
  explanation text not null check (char_length(explanation) between 10 and 2000),
  status text not null default 'draft' check (status in ('draft','pending','published','rejected')),
  review_note text,
  replaces text references public.questions(id) on delete cascade, -- an instructor's suggested edit to a published question
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index questions_status_idx on public.questions(status);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  exam text not null check (exam in ('DOH','DCAS','MOH')),
  topic text not null,
  mode text not null check (mode in ('practice','exam')),
  score int not null,
  total int not null,
  results jsonb not null default '[]', -- [[question_id, 0|1], ...]
  created_at timestamptz not null default now()
);
create index attempts_user_idx on public.attempts(user_id, created_at desc);

-- Helper functions (security definer so policies can read profiles safely).
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select role from profiles where id = auth.uid()), 'anon')
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() = 'admin'
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select public.my_role() in ('admin','instructor')
$$;

create or replace function public.has_access() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_staff() or exists (
    select 1 from subscriptions s
    where s.user_id = auth.uid()
      and s.status in ('active','trialing')
      and (s.current_period_end is null or s.current_period_end > now())
  )
$$;

-- SQL editor / migrations (no signed-in user) and the server's service key are trusted.
create or replace function public.is_trusted_session() returns boolean
language sql stable as $$
  select auth.uid() is null or coalesce(auth.jwt()->>'role', '') = 'service_role'
$$;

-- New user -> profile row.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data->>'full_name', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only admins may change a role or email; users may edit their own name.
create or replace function public.guard_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_trusted_session() then return new; end if;
  if (new.role <> old.role or new.email <> old.email) and not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile();

-- Instructors cannot publish their own questions.
create or replace function public.guard_question() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if not public.is_admin() and not public.is_trusted_session() then
    if new.status not in ('draft','pending') then
      raise exception 'Only admins can publish or reject questions';
    end if;
    new.author_id := auth.uid();
    new.review_note := case when tg_op = 'UPDATE' then old.review_note else null end;
  end if;
  return new;
end $$;
create trigger questions_guard before insert or update on public.questions
  for each row execute function public.guard_question();

-- Row-level security
alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.questions enable row level security;
alter table public.attempts enable row level security;

create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "own profile update" on public.profiles for update using (id = auth.uid() or public.is_admin());

create policy "own access read" on public.subscriptions for select using (user_id = auth.uid() or public.is_admin());
create policy "admin access write" on public.subscriptions for all using (public.is_admin()) with check (public.is_admin());

create policy "subscribers read published" on public.questions for select
  using ((status = 'published' and public.has_access()) or public.is_admin() or author_id = auth.uid());
create policy "staff insert" on public.questions for insert with check (public.is_staff());
create policy "author or admin update" on public.questions for update
  using (public.is_admin() or (author_id = auth.uid() and status in ('draft','pending','rejected')));
create policy "admin delete" on public.questions for delete
  using (public.is_admin() or (author_id = auth.uid() and status in ('draft','rejected')));

create policy "own attempts read" on public.attempts for select using (user_id = auth.uid() or public.is_staff());
create policy "own attempts insert" on public.attempts for insert with check (user_id = auth.uid() and public.has_access());
