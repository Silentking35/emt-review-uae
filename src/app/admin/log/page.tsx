import Link from "next/link";
import AdminSubnav from "@/components/AdminSubnav";
import { ACTIVITY_CATEGORIES, ACTIVITY_RETENTION_MONTHS, type ActivityCategory } from "@/lib/activity";
import { last24h, parseFilters, queryActivity, uaeTime, type ActivityFilters } from "@/lib/activity-query";
import { requireRole } from "@/lib/auth";

export const metadata = { title: "Activity log" };

const PAGE = 50;
const ROLE: Record<string, string> = { student: "Student", instructor: "Instructor", admin: "Super admin", system: "System" };
const TONE: Record<ActivityCategory, string> = {
  auth: "bg-soft text-blued", study: "bg-okbg text-ok", account: "bg-warnbg text-warn",
  content: "bg-soft text-blued", admin: "bg-badbg text-bad", billing: "bg-warnbg text-warn",
};

const qs = (f: ActivityFilters, over: Partial<ActivityFilters> = {}) => {
  const m = { ...f, ...over };
  const p = new URLSearchParams();
  if (m.category) p.set("category", m.category);
  if (m.person) p.set("person", m.person);
  if (m.from) p.set("from", m.from);
  if (m.to) p.set("to", m.to);
  if (m.page > 1) p.set("page", String(m.page));
  const s = p.toString();
  return s ? `?${s}` : "";
};

export default async function ActivityLog({ searchParams }: PageProps<"/admin/log">) {
  const { supabase } = await requireRole(["admin"]);
  const f = parseFilters(await searchParams);
  const [{ rows, count, names, people }, { byCat: day, failed }] = await Promise.all([queryActivity(supabase, f, PAGE), last24h(supabase)]);
  const pages = Math.max(1, Math.ceil(count / PAGE));
  const filtered = !!(f.category || f.person || f.from || f.to);
  const who = (id: string | null, role: string | null) => (id ? names[id] ?? "Unknown account" : role === "system" ? "System" : role ? "Deleted account" : "Not signed in");

  return (
    <div className="wrap py-8">
      <p className="eyebrow">Administration</p>
      <h1 className="text-3xl sm:text-4xl font-bold mb-2">Activity log</h1>
      <p className="text-mute mb-5 max-w-3xl">
        A permanent, append-only record of sign-ins, assessments, account and data requests, teaching content, administrative actions and billing.
        Records cannot be edited or removed by anyone using the platform, and are deleted automatically after {ACTIVITY_RETENTION_MONTHS} months. Times are UAE time.
      </p>
      <AdminSubnav active="log" />

      <section aria-label="Last 24 hours" className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 mb-6">
        {day.map(([c, n]) => (
          <Link key={c} href={`/admin/log${qs({ ...f, category: c, page: 1 })}`} className={`panel !p-3 hover:border-blued ${f.category === c ? "!border-blued" : ""}`}>
            <b className="block text-2xl font-bold tabular-nums">{n}</b><span className="text-xs text-mute leading-tight block">{ACTIVITY_CATEGORIES[c]}</span>
          </Link>
        ))}
        <div className={`panel !p-3 ${failed >= 10 ? "!border-bad" : ""}`}>
          <b className={`block text-2xl font-bold tabular-nums ${failed >= 10 ? "text-bad" : ""}`}>{failed}</b><span className="text-xs text-mute leading-tight block">Failed sign-ins</span>
        </div>
      </section>
      <p className="text-xs text-mute -mt-4 mb-6">Counts cover the last 24 hours.</p>

      <form className="panel !p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.2fr_1.4fr_1fr_1fr_auto] items-end mb-5">
        <label className="field">Category
          <select name="category" defaultValue={f.category} className="input">
            <option value="">All categories</option>
            {(Object.entries(ACTIVITY_CATEGORIES)).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
        <label className="field">Person (name or email)<input name="person" defaultValue={f.person} className="input" placeholder="e.g. fatima@" /></label>
        <label className="field">From<input type="date" name="from" defaultValue={f.from} className="input" /></label>
        <label className="field">To<input type="date" name="to" defaultValue={f.to} className="input" /></label>
        <div className="flex gap-2">
          <button className="btn">Filter</button>
          {filtered && <Link href="/admin/log" className="btn-ghost">Clear</Link>}
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-sm">
        <span className="text-mute">{count.toLocaleString("en-GB")} record{count === 1 ? "" : "s"}{filtered ? " match these filters" : ""}</span>
        <a href={`/admin/log/export${qs({ ...f, page: 1 })}`} className="font-semibold text-blued underline">Download as CSV (latest 1,000 matching rows)</a>
      </div>

      {!rows.length ? <p className="text-mute panel">No activity recorded{filtered ? " for these filters" : " yet"}.</p> : (
        <div className="border border-line rounded-lg overflow-x-auto bg-card">
          <table className="w-full text-[14px] text-left">
            <thead className="bg-soft text-mute text-xs uppercase tracking-wider">
              <tr><th className="px-3 py-2 font-semibold">Time (UAE)</th><th className="px-3 py-2 font-semibold">Person</th><th className="px-3 py-2 font-semibold">Category</th><th className="px-3 py-2 font-semibold">Activity</th><th className="px-3 py-2 font-semibold">Details</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line align-top">
                  <td className="px-3 py-2 whitespace-nowrap tabular-nums text-mute">{uaeTime(r.created_at)}</td>
                  <td className="px-3 py-2 min-w-60">
                    <span className="block font-medium">{r.actor_id && people[r.actor_id] ? people[r.actor_id].name : who(r.actor_id, r.actor_role)}</span>
                    {r.actor_id && people[r.actor_id] && people[r.actor_id].email !== people[r.actor_id].name && <span className="block text-xs text-mute break-words">{people[r.actor_id].email}</span>}
                    {r.actor_role && r.actor_id && <span className="text-xs text-mute">{ROLE[r.actor_role] ?? r.actor_role}</span>}
                  </td>
                  <td className="px-3 py-2"><span className={`inline-block rounded px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${TONE[r.category]}`}>{ACTIVITY_CATEGORIES[r.category]}</span></td>
                  <td className="px-3 py-2 font-semibold first-letter:uppercase">{r.action}</td>
                  <td className="px-3 py-2 text-mute min-w-64">
                    {r.target_type && <span className="block">{r.target_type === "user" && r.target_id ? `User: ${names[r.target_id] ?? r.target_id.slice(0, 8)}` : `${r.target_type}: ${r.target_id ?? ""}`}</span>}
                    {r.detail && <span className="block break-words">{r.detail}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3 mt-4 text-sm">
          {f.page > 1 ? <Link className="btn-ghost" href={`/admin/log${qs(f, { page: f.page - 1 })}`}>← Newer</Link> : <span />}
          <span className="text-mute">Page {f.page} of {pages}</span>
          {f.page < pages ? <Link className="btn-ghost" href={`/admin/log${qs(f, { page: f.page + 1 })}`}>Older →</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
