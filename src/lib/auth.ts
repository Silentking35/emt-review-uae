import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "student" | "instructor" | "admin";
export type Profile = { id: string; full_name: string; email: string; role: Role };
export type Access = { status: string; plan: string | null; source: string; current_period_end: string | null; cancel_at_period_end: boolean } | null;

export async function getViewer() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { supabase, user: null, profile: null, access: null, hasAccess: false };
  const [{ data: profile }, { data: access }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, role").eq("id", data.user.id).single<Profile>(),
    supabase.from("subscriptions").select("status, plan, source, current_period_end, cancel_at_period_end").eq("user_id", data.user.id).maybeSingle<NonNullable<Access>>(),
  ]);
  const active = !!access && ["active", "trialing"].includes(access.status) && (!access.current_period_end || new Date(access.current_period_end) > new Date());
  const staff = profile?.role === "admin" || profile?.role === "instructor";
  return { supabase, user: data.user, profile, access, hasAccess: active || staff };
}

export async function requireRole(roles: Role[]) {
  const v = await getViewer();
  if (!v.user) redirect("/login");
  if (!v.profile || !roles.includes(v.profile.role)) redirect("/study");
  return v;
}
