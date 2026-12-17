-- Performance: wrap auth helper calls in (select ...) so Postgres runs them once per query
-- instead of once per row (Supabase advisor lint 0003 auth_rls_initplan).
-- Same rules as 0001; only the way they are evaluated changes.
-- Measured on the live question bank (141 rows): 19.9 ms -> 1.4 ms, and it no longer grows with row count.

alter policy "own profile read" on public.profiles
  using (id = (select auth.uid()) or (select public.is_admin()));
alter policy "own profile update" on public.profiles
  using (id = (select auth.uid()) or (select public.is_admin()));

alter policy "own access read" on public.subscriptions
  using (user_id = (select auth.uid()) or (select public.is_admin()));
alter policy "admin access write" on public.subscriptions
  using ((select public.is_admin())) with check ((select public.is_admin()));

alter policy "subscribers read published" on public.questions
  using ((status = 'published' and (select public.has_access())) or (select public.is_admin()) or author_id = (select auth.uid()));
alter policy "staff insert" on public.questions
  with check ((select public.is_staff()));
alter policy "author or admin update" on public.questions
  using ((select public.is_admin()) or (author_id = (select auth.uid()) and status in ('draft','pending','rejected')));
alter policy "admin delete" on public.questions
  using ((select public.is_admin()) or (author_id = (select auth.uid()) and status in ('draft','rejected')));

alter policy "own attempts read" on public.attempts
  using (user_id = (select auth.uid()) or (select public.is_staff()));
alter policy "own attempts insert" on public.attempts
  with check (user_id = (select auth.uid()) and (select public.has_access()));

-- Cover the two foreign keys the advisor flagged (lint 0001).
create index if not exists questions_author_idx on public.questions(author_id);
create index if not exists questions_replaces_idx on public.questions(replaces);
