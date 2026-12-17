import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "student" | "instructor" | "admin";
export type Profile = { id: string; full_name: string; email: string; role: Role };
export type Access = { status: string; plan: string | null; source: string; current_period_end: string | null; cancel_at_period_end: boolean } | null;
export type Viewer = { id: string; email: string | undefined };

// cache(): the nav and the page both ask for the viewer; this runs once per request.
export const getViewer = cache(async () => {
  const supabase = await createClient();
  // getClaims checks the session token's signature locally (the project uses ES256 signing keys),
  // so there is no round trip to Supabase Auth on every page, unlike getUser().
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return { supabase, user: null, profile: null, access: null, hasAccess: false, onTrial: false };
  const user: Viewer = { id: claims.sub, email: typeof claims.email === "string" ? claims.email : undefined };
  const [{ data: profile }, { data: access }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, role").eq("id", user.id).single<Profile>(),
    supabase.from("subscriptions").select("status, plan, source, current_period_end, cancel_at_period_end").eq("user_id", user.id).maybeSingle<NonNullable<Access>>(),
  ]);
  const active = !!access && ["active", "trialing"].includes(access.status) && (!access.current_period_end || new Date(access.current_period_end) > new Date());
  const staff = profile?.role === "admin" || profile?.role === "instructor";
  // An app-granted free trial (no card). Stripe's own trials have source "stripe".
  const onTrial = active && access?.source === "trial";
  return { supabase, user, profile, access, hasAccess: active || staff, onTrial };
});

export async function requireRole(roles: Role[]) {
  const v = await getViewer();
  if (!v.user) redirect("/login");
  if (!v.profile || !roles.includes(v.profile.role)) redirect("/study");
  return v;
}
