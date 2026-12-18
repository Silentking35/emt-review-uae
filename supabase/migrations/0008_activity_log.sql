-- Activity log: one append-only record of what happens on the platform, for security, academic integrity
-- and accountability (sign-ins, assessments, account and data requests, content changes, admin actions, billing).
--
-- UAE PDPL (Art. 5, data minimisation and storage limitation):
--   * No passwords, answers, IP addresses or card details are stored.
--   * Failed sign-ins and reset requests store only a one-way fingerprint of the email (as trial_claims does).
--   * Records are kept 12 months, then deleted automatically (cleanup runs on insert, so no scheduler is needed).
--   * Students can read their own records (right of access); only super admins can read everyone's.
--
-- Writes come only from the app's server code with the service role key. No API role can insert, change
-- or delete records, so a user cannot forge or erase their history.

create table public.activity_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text check (actor_role in ('student','instructor','admin','system')),
  category text not null check (category in ('auth','study','account','content','admin','billing')),
  action text not null check (char_length(action) between 1 and 80),
  target_type text check (char_length(target_type) <= 40),
  target_id text check (char_length(target_id) <= 120),
  detail text check (char_length(detail) <= 500)
);
create index activity_log_created_idx on public.activity_log(created_at desc);
create index activity_log_actor_idx on public.activity_log(actor_id, created_at desc);
create index activity_log_category_idx on public.activity_log(category, created_at desc);

alter table public.activity_log enable row level security;
create policy "activity read" on public.activity_log for select
  using ((select public.is_admin()) or actor_id = (select auth.uid()));
revoke insert, update, delete, truncate on public.activity_log from anon, authenticated;

-- Append-only: records are never edited. Deleting is allowed only for the 12-month cleanup below
-- and the cascade-free "set null" when an account is erased.
create or replace function public.activity_log_guard() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    -- The only permitted change is unlinking a deleted account (on delete set null).
    if new.actor_id is null and old.actor_id is not null
       and (new.id, new.created_at, new.actor_role, new.category, new.action, new.target_type, new.target_id, new.detail)
           is not distinct from (old.id, old.created_at, old.actor_role, old.category, old.action, old.target_type, old.target_id, old.detail)
    then return new; end if;
    raise exception 'activity_log is append-only';
  end if;
  -- Storage limitation: drop records older than 12 months. Cheap thanks to activity_log_created_idx.
  delete from activity_log where created_at < now() - interval '12 months';
  return new;
end $$;
create trigger activity_log_guard_upd before update on public.activity_log for each row execute function public.activity_log_guard();
create trigger activity_log_cleanup after insert on public.activity_log for each statement execute function public.activity_log_guard();
revoke execute on function public.activity_log_guard() from public, anon, authenticated;

-- Carry over the existing super admin override log, so the new page shows the full history.
insert into public.activity_log (created_at, actor_id, actor_role, category, action, target_type, target_id, detail)
select created_at, actor_id, 'admin', 'admin', left(action, 80), left(target_type, 40), left(target_id, 120), left(detail, 500)
from public.admin_log
where created_at >= now() - interval '12 months';
