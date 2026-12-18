import { type NextRequest } from "next/server";
import { getViewer } from "@/lib/auth";
import { logActivity, ACTIVITY_CATEGORIES } from "@/lib/activity";
import { parseFilters, queryActivity, uaeTime } from "@/lib/activity-query";

// CSV copy of the activity log for super admins (for audits or a regulator's request).
// Exporting is itself recorded in the log.
export async function GET(req: NextRequest) {
  const { supabase, user, profile } = await getViewer();
  if (!user || profile?.role !== "admin") return new Response("Super admins only.", { status: 403 });
  const f = { ...parseFilters(Object.fromEntries(req.nextUrl.searchParams)), page: 1 };
  const { rows, names } = await queryActivity(supabase, f, 1000);
  const cell = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
    return `"${s.replaceAll('"', '""')}"`;
  };
  const head = ["Time (UAE)", "Time (UTC)", "Person", "Role", "Category", "Activity", "Target type", "Target", "Details"];
  const lines = rows.map((r) => [
    uaeTime(r.created_at), r.created_at, r.actor_id ? names[r.actor_id] ?? r.actor_id : r.actor_role === "system" ? "System" : r.actor_role ? "Deleted account" : "Not signed in",
    r.actor_role ?? "", ACTIVITY_CATEGORIES[r.category], r.action, r.target_type ?? "",
    r.target_type === "user" && r.target_id ? names[r.target_id] ?? r.target_id : r.target_id ?? "", r.detail ?? "",
  ].map(cell).join(","));
  logActivity({ actorId: user.id, actorRole: "admin", category: "admin", action: "exported activity log", detail: `${rows.length} rows${f.category ? ` · ${f.category}` : ""}${f.person ? ` · person "${f.person}"` : ""}${f.from || f.to ? ` · ${f.from || "start"} to ${f.to || "today"}` : ""}` });
  return new Response("\uFEFF" + [head.map(cell).join(","), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="activity-log-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
