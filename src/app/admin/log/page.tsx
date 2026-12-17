import AdminSubnav from "@/components/AdminSubnav";
import { requireRole } from "@/lib/auth";

export const metadata = { title: "Override log" };

export default async function AdminLog() {
  const { supabase } = await requireRole(["admin"]);
  const { data: rows } = await supabase.from("admin_log").select("id, actor_id, action, target_type, target_id, detail, created_at").order("created_at", { ascending: false }).limit(300);
  const ids = [...new Set((rows ?? []).map((r) => r.actor_id).filter(Boolean))] as string[];
  const { data: people } = ids.length ? await supabase.from("profiles").select("id, full_name, email").in("id", ids) : { data: [] };
  const who = Object.fromEntries((people ?? []).map((p) => [p.id, p.full_name || p.email]));
  return (
    <div className="wrap py-8">
      <h1 className="text-4xl font-extrabold mb-5">Override log</h1>
      <AdminSubnav active="log" />
      <p className="text-mute mb-4">Every super admin action on users, instructors, questions and videos. Latest 300.</p>
      {!rows?.length ? <p className="text-mute">Nothing logged yet.</p> : (
        <ul className="grid gap-1 text-[15px]">{rows.map((r) => (
          <li key={r.id} className="border-b border-line pb-1.5 flex flex-wrap gap-x-3">
            <span className="text-mute tabular-nums">{new Date(r.created_at).toLocaleString("en-GB", { timeZone: "Asia/Dubai", dateStyle: "short", timeStyle: "short" })}</span>
            <b>{r.action}</b><span className="text-mute">{r.target_type} {r.target_id.slice(0, 8)}</span>
            {r.detail && <span className="break-all">{r.detail}</span>}
            <span className="text-mute">by {r.actor_id ? who[r.actor_id] ?? "admin" : "deleted account"}</span>
          </li>))}</ul>
      )}
    </div>
  );
}
