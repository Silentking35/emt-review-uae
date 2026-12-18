import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ACTIVITY_CATEGORIES, type ActivityCategory } from "@/lib/activity";

export type ActivityRow = {
  id: number; created_at: string; actor_id: string | null; actor_role: string | null; category: ActivityCategory;
  action: string; target_type: string | null; target_id: string | null; detail: string | null;
};
export type ActivityFilters = { category: ActivityCategory | ""; person: string; from: string; to: string; page: number };

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.trim() : "");
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export function parseFilters(sp: Record<string, string | string[] | undefined>): ActivityFilters {
  const category = one(sp.category);
  return {
    category: category in ACTIVITY_CATEGORIES ? (category as ActivityCategory) : "",
    person: one(sp.person).slice(0, 120),
    from: isDate(one(sp.from)) ? one(sp.from) : "",
    to: isDate(one(sp.to)) ? one(sp.to) : "",
    page: Math.max(1, Math.min(1000, Number(one(sp.page)) || 1)),
  };
}

// Dates are UAE calendar days (UTC+4, no daylight saving).
const dayStart = (d: string) => new Date(`${d}T00:00:00+04:00`).toISOString();
const dayEnd = (d: string) => new Date(new Date(`${d}T00:00:00+04:00`).getTime() + 86_400_000).toISOString();

// Admin read of the log (row-level security also limits this to super admins).
export async function queryActivity(supabase: SupabaseClient, f: ActivityFilters, limit: number) {
  let actorIds: string[] | null = null;
  if (f.person) {
    const like = `%${f.person.replace(/[%_,()]/g, "")}%`;
    const { data } = await supabase.from("profiles").select("id").or(`email.ilike.${like},full_name.ilike.${like}`).limit(50);
    actorIds = (data ?? []).map((p) => p.id);
  }
  let q = supabase.from("activity_log").select("id, created_at, actor_id, actor_role, category, action, target_type, target_id, detail", { count: "exact" });
  if (f.category) q = q.eq("category", f.category);
  if (f.from) q = q.gte("created_at", dayStart(f.from));
  if (f.to) q = q.lt("created_at", dayEnd(f.to));
  if (actorIds) {
    // Records by the person, or about them (for example an admin changing their role).
    if (!actorIds.length) return { rows: [] as ActivityRow[], count: 0, names: {} as Record<string, string>, people: {} as Record<string, { name: string; email: string }> };
    const list = actorIds.join(",");
    q = q.or(`actor_id.in.(${list}),target_id.in.(${list})`);
  }
  const { data, count } = await q.order("created_at", { ascending: false }).range((f.page - 1) * limit, f.page * limit - 1);
  const rows = (data ?? []) as ActivityRow[];
  const ids = [...new Set(rows.flatMap((r) => [r.actor_id, r.target_type === "user" ? r.target_id : null]).filter(Boolean))] as string[];
  const { data: people } = ids.length ? await supabase.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] };
  const names = Object.fromEntries((people ?? []).map((p) => [p.id, p.full_name ? `${p.full_name} (${p.email})` : p.email])) as Record<string, string>;
  const people2 = Object.fromEntries((people ?? []).map((p) => [p.id, { name: p.full_name || p.email, email: p.email }])) as Record<string, { name: string; email: string }>;
  return { rows, count: count ?? 0, names, people: people2 };
}

export const uaeTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Dubai", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });

// Counts for the last 24 hours, per category, plus failed sign-ins.
export async function last24h(supabase: SupabaseClient) {
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const head = () => supabase.from("activity_log").select("id", { count: "exact", head: true }).gte("created_at", since);
  const [byCat, failed] = await Promise.all([
    Promise.all((Object.keys(ACTIVITY_CATEGORIES) as ActivityCategory[]).map(async (c) => [c, (await head().eq("category", c)).count ?? 0] as const)),
    head().eq("action", "sign-in failed").then((r) => r.count ?? 0),
  ]);
  return { byCat, failed };
}
