-- Storage limitation (UAE PDPL Art. 5): trial fingerprints of deleted accounts are kept 2 years, then removed.
-- Cleanup runs inside the trial trigger, so it needs no scheduler. The table is tiny, so the delete is cheap.
-- Same as 0005 otherwise.
create or replace function public.start_trial() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email is null or new.email = '' or new.email_confirmed_at is null then return new; end if;
  if tg_op = 'UPDATE' and old.email_confirmed_at is not null then return new; end if;

  delete from trial_claims where claimed_at < now() - interval '2 years';

  insert into trial_claims (email_hash, user_id)
  values (public.email_fingerprint(new.email), new.id)
  on conflict (email_hash) do nothing;
  if not found then return new; end if; -- this email already had a trial

  insert into subscriptions (user_id, source, status, plan, current_period_end, note)
  values (new.id, 'trial', 'trialing', '3-day free trial', now() + interval '3 days', 'Automatic free trial')
  on conflict (user_id) do nothing;
  return new;
exception when others then
  raise warning 'start_trial failed for %: %', new.id, sqlerrm;
  return new;
end $$;
revoke execute on function public.start_trial() from public, anon, authenticated;
