import Link from "next/link";
import { AdminExtraTabs } from "@/components/AdminSubnav";
import { requireRole } from "@/lib/auth";
import { TOPICS, type Question } from "@/lib/constants";
import { grantAccess, revokeAccess, reviewQuestion, setRole, unpublish } from "./actions";
import SubmitButton from "@/components/SubmitButton";

export const metadata = { title: "Admin" };

type Row = { id: string; full_name: string; email: string; role: string; created_at: string };
type Sub = { user_id: string; source: string; status: string; plan: string | null; current_period_end: string | null };

export default async function Admin({ searchParams }: PageProps<"/admin">) {
  const sp = await searchParams;
  const tab = (typeof sp.tab === "string" ? sp.tab : "users") as "users" | "review" | "bank";
  const search = typeof sp.q === "string" ? sp.q.trim() : "";
  const { supabase, profile } = await requireRole(["admin"]);

  const [{ data: users }, { data: subs }, { data: pending }, { count: bankCount }, { count: attemptCount }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, role, created_at").order("created_at", { ascending: false }).limit(500),
    supabase.from("subscriptions").select("user_id, source, status, plan, current_period_end"),
    supabase.from("questions").select("*").eq("status", "pending").order("updated_at"),
    supabase.from("questions").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("attempts").select("id", { count: "exact", head: true }),
  ]);
  const subBy = Object.fromEntries(((subs ?? []) as Sub[]).map((s) => [s.user_id, s]));
  const active = (s?: Sub) => !!s && ["active", "trialing"].includes(s.status) && (!s.current_period_end || new Date(s.current_period_end) > new Date());
  const nameBy = Object.fromEntries(((users ?? []) as Row[]).map((u) => [u.id, u.full_name || u.email]));
  const list = ((users ?? []) as Row[]).filter((u) => !search || (u.full_name + " " + u.email).toLowerCase().includes(search.toLowerCase()));
  const originals = new Map<string, Question>();
  const repl = ((pending ?? []) as (Question & { replaces: string | null })[]).map((q) => q.replaces).filter(Boolean) as string[];
  if (repl.length) {
    const { data } = await supabase.from("questions").select("*").in("id", repl);
    (data ?? []).forEach((q) => originals.set(q.id, q as Question));
  }
  const bank = tab === "bank"
    ? ((await supabase.from("questions").select("id, topic, question, exams, status").in("status", ["published", "draft"]).ilike("question", `%${search}%`).order("status", { ascending: false }).order("topic").limit(400)).data ?? [])
    : [];

  const stat = (n: number | null | undefined, l: string) => (
    <div className="panel !p-4"><b className="block text-3xl font-extrabold text-blued">{n ?? 0}</b><span className="text-sm text-mute">{l}</span></div>
  );
  const tabLink = (k: string, l: string) => (
    <Link href={`/admin?tab=${k}`} className={`px-4 py-2 rounded-lg font-semibold ${tab === k ? "bg-blue text-white" : "border border-line"}`}>{l}</Link>
  );

  return (
    <div className="wrap py-8">
      <p className="eyebrow">Super admin</p>
      <h1 className="text-4xl mb-5">Administration</h1>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {stat(users?.length, "accounts")}
        {stat(((users ?? []) as Row[]).filter((u) => active(subBy[u.id]) && subBy[u.id]?.source !== "trial").length, `active subscribers · ${((users ?? []) as Row[]).filter((u) => active(subBy[u.id]) && subBy[u.id]?.source === "trial").length} on free trial`)}
        {stat(pending?.length, "waiting for review")}
        {stat(bankCount, `published questions · ${attemptCount ?? 0} assessments completed`)}
      </div>
      <nav className="flex flex-wrap gap-2 mb-5">{tabLink("users", "Users & access")}{tabLink("review", `Review queue (${pending?.length ?? 0})`)}{tabLink("bank", "Question bank")}<AdminExtraTabs /></nav>

      {tab !== "review" && (
        <form className="flex gap-2 mb-4 max-w-md"><input type="hidden" name="tab" value={tab} /><input className="input" name="q" defaultValue={search} placeholder={tab === "users" ? "Search name or email" : "Search questions"} /><button className="btn-ghost">Search</button></form>
      )}

      {tab === "users" && (
        <div className="grid gap-3">
          {!list.length && <p className="text-mute">{search ? `No accounts match "${search}".` : "No accounts yet."}</p>}
          {list.map((u) => {
            const s = subBy[u.id];
            return (
              <div key={u.id} className="border border-line rounded-xl p-4 grid gap-3 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.4fr)] items-center">
                <div><b>{u.full_name || "No name"}</b><div className="text-sm text-mute break-all">{u.email}</div></div>
                <div className="text-sm">
                  {active(s) ? <span className="text-ok font-semibold">{s?.source === "trial" ? "Free trial" : "Active"}</span> : <span className="text-mute">{s?.source === "trial" ? "Trial ended" : "No access"}</span>}
                  {s?.plan ? ` · ${s.plan}` : ""}
                  {s?.current_period_end && active(s) ? <div className="text-mute">until {new Date(s.current_period_end).toLocaleDateString("en-GB", { timeZone: "Asia/Dubai" })}</div> : null}
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  <form action={setRole} className="flex gap-2">
                    <input type="hidden" name="id" value={u.id} />
                    <select name="role" defaultValue={u.role} className="input !w-auto" disabled={u.id === profile!.id} aria-label="Role">
                      <option value="student">Student</option><option value="instructor">Instructor</option><option value="admin">Super admin</option>
                    </select>
                    {u.id !== profile!.id && <SubmitButton className="btn-ghost !px-3">Set</SubmitButton>}
                  </form>
                  {u.role === "student" && !(s?.source === "stripe" && active(s)) && (
                    <form action={grantAccess} className="flex gap-2">
                      <input type="hidden" name="id" value={u.id} />
                      <select name="months" className="input !w-auto" aria-label="Months of access" defaultValue="1"><option value="1">1 mo</option><option value="3">3 mo</option><option value="12">12 mo</option></select>
                      <SubmitButton className="btn !px-3" pendingText="Granting">Grant</SubmitButton>
                    </form>
                  )}
                  {(s?.source === "manual" || s?.source === "trial") && active(s) && (
                    <form action={revokeAccess}><input type="hidden" name="id" value={u.id} /><SubmitButton className="text-bad underline text-sm cursor-pointer">Revoke</SubmitButton></form>
                  )}
                </div>
              </div>
            );
          })}
          <p className="text-sm text-mute">Grant gives free or offline-paid access (for example bank transfer). Card subscriptions are managed automatically by Stripe. New students get a free trial automatically when they confirm their email; granting access replaces it.</p>
        </div>
      )}

      {tab === "review" && (
        !pending?.length ? <p className="text-mute">Nothing to review.</p> : (
          <div className="grid gap-4">
            {(pending as (Question & { replaces: string | null })[]).map((q) => {
              const orig = q.replaces ? originals.get(q.replaces) : undefined;
              return (
                <div key={q.id} className="panel">
                  <p className="text-sm text-mute mb-2">{TOPICS[q.topic]} · {q.exams.join(", ")} · by {q.author_id ? nameBy[q.author_id] ?? "instructor" : "unknown"}{orig ? " · suggested edit" : " · new question"}</p>
                  {orig && <p className="text-sm mb-2 line-through text-mute">{orig.question}</p>}
                  <p className="text-lg font-semibold mb-2">{q.question}</p>
                  <ol className="grid gap-1 mb-2 list-[upper-alpha] pl-6">{q.options.map((o, i) => <li key={i} className={i === q.answer ? "text-ok font-semibold" : ""}>{o}{i === q.answer ? " ✓" : ""}</li>)}</ol>
                  <p className="text-[15px] mb-4"><b>Explanation:</b> {q.explanation}</p>
                  {orig && <p className="text-sm text-mute mb-4"><b>Current explanation:</b> {orig.explanation}</p>}
                  <form action={reviewQuestion} className="flex flex-wrap gap-2 items-center">
                    <input type="hidden" name="id" value={q.id} />
                    <input className="input !w-auto flex-1" name="note" placeholder="Note to instructor (for rejections)" />
                    <SubmitButton className="btn" name="decision" value="approve">{orig ? "Apply edit" : "Approve"}</SubmitButton>
                    <SubmitButton className="btn-ghost" name="decision" value="reject" pendingText="Rejecting">Reject</SubmitButton>
                  </form>
                </div>
              );
            })}
          </div>
        )
      )}

      {tab === "bank" && (
        <div className="grid gap-2">
          <p className="text-sm text-mute mb-2">Showing {bank.length} questions (published and unpublished). <Link className="text-blued underline" href="/instructor">Write a new one</Link></p>
          {bank.map((q) => (
            <div key={q.id} className="border border-line rounded-xl p-3 flex flex-wrap justify-between gap-3 items-center">
              <div className="flex-1"><span className="text-sm text-mute">{TOPICS[q.topic as keyof typeof TOPICS]} · {q.exams.join(", ")}{q.status === "draft" ? " · unpublished" : ""}</span><p className={q.status === "draft" ? "text-mute" : ""}>{q.question}</p></div>
              <div className="flex gap-3 text-sm">
                {q.status === "published" ? (
                  <>
                    <Link className="text-blued underline" href={`/instructor?suggest=${q.id}`}>Edit</Link>
                    <form action={unpublish}><input type="hidden" name="id" value={q.id} /><SubmitButton className="text-mute underline cursor-pointer" pendingText="Unpublishing">Unpublish</SubmitButton></form>
                  </>
                ) : (
                  <form action={reviewQuestion}><input type="hidden" name="id" value={q.id} /><SubmitButton className="text-blued underline cursor-pointer" name="decision" value="approve" pendingText="Publishing">Publish</SubmitButton></form>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
