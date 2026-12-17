-- 3-day free trial for new students.
--
-- How it works
-- * When a new account's email is confirmed, the student gets a `subscriptions` row with
--   source 'trial', status 'trialing' and current_period_end = now() + 3 days.
--   has_access() already accepts 'trialing' until current_period_end, so the trial ends by itself.
--   No card is taken and nothing is charged when it ends.
-- * Starting at email confirmation (not at sign-up) means nobody can burn someone else's trial
--   by signing up with their address, and the 3 days don't tick away before the student can log in.
--   If email confirmation is switched off, Supabase confirms at sign-up and the trial starts then.
-- * One trial per person: we keep a SHA-256 fingerprint of the normalised email in trial_claims.
--   It survives account deletion (user_id is set to null), so deleting and re-registering does
--   not give a second trial. Normalising lowercases the address and drops "+tags" (all providers)
--   and dots (Gmail only), so me+1@gmail.com and m.e@gmail.com count as the same person.
--   Only a hash is kept after deletion, not the address itself.
-- * Stripe later: a paid subscription simply overwrites the trial row (the webhook upserts on
--   user_id with source 'stripe'). Stripe's own trials also use status 'trialing'.
--
-- The trial length (3 days) is repeated in src/lib/constants.ts (TRIAL_DAYS); keep them in step.

alter table public.subscriptions drop constraint if exists subscriptions_source_check;
alter table public.subscriptions add constraint subscriptions_source_check
  check (source in ('stripe','manual','trial'));

create table public.trial_claims (
  email_hash text primary key,
  user_id uuid references public.profiles(id) on delete set null,
  claimed_at timestamptz not null default now()
);
create index if not exists trial_claims_user_idx on public.trial_claims(user_id);
-- Nobody reads this through the API; only the security-definer trigger below writes it.
alter table public.trial_claims enable row level security;
revoke all on public.trial_claims from anon, authenticated;

create or replace function public.email_fingerprint(addr text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  e text := lower(trim(coalesce(addr, '')));
  local text := split_part(e, '@', 1);
  domain text := split_part(e, '@', 2);
begin
  local := split_part(local, '+', 1);
  if domain in ('gmail.com', 'googlemail.com') then
    local := replace(local, '.', '');
    domain := 'gmail.com';
  end if;
  return encode(sha256(convert_to(local || '@' || domain, 'UTF8')), 'hex');
end $$;
revoke execute on function public.email_fingerprint(text) from public, anon, authenticated;

create or replace function public.start_trial() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email is null or new.email = '' or new.email_confirmed_at is null then return new; end if;
  if tg_op = 'UPDATE' and old.email_confirmed_at is not null then return new; end if;

  insert into trial_claims (email_hash, user_id)
  values (public.email_fingerprint(new.email), new.id)
  on conflict (email_hash) do nothing;
  if not found then return new; end if; -- this email already had a trial

  insert into subscriptions (user_id, source, status, plan, current_period_end, note)
  values (new.id, 'trial', 'trialing', '3-day free trial', now() + interval '3 days', 'Automatic free trial')
  on conflict (user_id) do nothing;
  return new;
exception when others then
  -- A trial problem must never block sign-up or email confirmation.
  raise warning 'start_trial failed for %: %', new.id, sqlerrm;
  return new;
end $$;
revoke execute on function public.start_trial() from public, anon, authenticated;

-- Named so it sorts after on_auth_user_created: the profile row exists before the trial is written.
create trigger on_auth_user_trial
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.start_trial();
