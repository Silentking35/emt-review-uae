-- Security hardening flagged by the Supabase advisor.
-- Pin search_path on the one function that lacked it (lint 0011).
alter function public.is_trusted_session() set search_path = '';
-- Trigger functions never need to be callable through the API (lints 0028/0029).
-- Triggers still fire; only direct /rest/v1/rpc calls are refused.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.guard_profile() from public, anon, authenticated;
revoke execute on function public.guard_question() from public, anon, authenticated;
