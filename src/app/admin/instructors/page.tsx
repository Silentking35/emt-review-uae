import AdminSubnav from "@/components/AdminSubnav";
import { requireRole } from "@/lib/auth";
import { decideInstructorRequest, revokeInstructor } from "../override-actions";
import SubmitButton from "@/components/SubmitButton";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import AddInstructor, { ResendInvite } from "./AddInstructor";

export const metadata = { title: "Instructors" };

type Req = { user_id: string; credentials: string; status: string; review_note: string | null; created_at: string; updated_at: string };
type P = { id: string; full_name: string; email: string; role: string };

export default async function AdminInstructors() {
  const { supabase, profile } = await requireRole(["admin"]);
  const [{ data: reqs }, { data: staff }, { data: counts }] = await Promise.all([
    supabase.from("instructor_requests").select("user_id, credentials, status, review_note, created_at, updated_at").order("updated_at", { ascending: false }).returns<Req[]>(),
    supabase.from("profiles").select("id, full_name, email, role").in("role", ["instructor", "admin"]).order("full_name").returns<P[]>(),
    supabase.from("videos").select("author_id"),
  ]);
  const ids = [...new Set((reqs ?? []).map((r) => r.user_id))];
  const { data: people } = ids.length ? await supabase.from("profiles").select("id, full_name, email, role").in("id", ids).returns<P[]>() : { data: [] as P[] };
  const who = Object.fromEntries((people ?? []).concat(staff ?? []).map((p) => [p.id, p]));
  const pending = (reqs ?? []).filter((r) => r.status === "pending");
  const past = (reqs ?? []).filter((r) => r.status !== "pending").slice(0, 30);
  // Who has not signed in yet (invited, link not used). Auth data needs the service key; admin-only page.
  const admin = createAdminClient();
  const authInfo = await Promise.all((staff ?? []).filter((p) => p.role === "instructor").map((p) => admin.auth.admin.getUserById(p.id).then((r) => [p.id, r.data.user?.last_sign_in_at ?? null] as const)));
  const notJoined = new Set(authInfo.filter(([, at]) => !at).map(([id]) => id));
  const vids: Record<string, number> = {};
  (counts ?? []).forEach((v) => { if (v.author_id) vids[v.author_id] = (vids[v.author_id] ?? 0) + 1; });

  return (
    <div className="wrap py-8">
      <h1 className="text-4xl mb-5">Instructors</h1>
      <AdminSubnav active="instructors" />

      <AddInstructor />

      <h2 className="text-2xl mb-3">Access requests ({pending.length})</h2>
      {!pending.length ? <p className="text-mute mb-8">No one is waiting.</p> : (
        <div className="grid gap-4 mb-8">{pending.map((r) => (
          <div key={r.user_id} className="panel">
            <p className="mb-1"><b>{who[r.user_id]?.full_name || "No name"}</b> <span className="text-mute break-all">{who[r.user_id]?.email}</span></p>
            <p className="text-sm text-mute mb-2">Requested {new Date(r.updated_at).toLocaleDateString("en-GB")}</p>
            <p className="whitespace-pre-line mb-4">{r.credentials}</p>
            <form action={decideInstructorRequest} className="flex flex-wrap gap-2 items-center">
              <input type="hidden" name="id" value={r.user_id} />
              <input className="input !w-auto flex-1" name="note" placeholder="Note to the applicant (optional)" maxLength={500} />
              <SubmitButton className="btn" name="decision" value="approve" pendingText="Approving">Approve</SubmitButton>
              <SubmitButton className="btn-ghost" name="decision" value="reject" pendingText="Rejecting">Reject</SubmitButton>
            </form>
          </div>))}</div>
      )}

      <h2 className="text-2xl mb-3">Current instructors and super admins</h2>
      <div className="grid gap-2 mb-8">{(staff ?? []).map((p) => (
        <div key={p.id} className="border border-line rounded-xl p-3 flex flex-wrap gap-3 justify-between items-center">
          <div><b>{p.full_name || "No name"}</b> <span className="text-sm text-mute break-all">{p.email}</span>
            <div className="text-sm text-mute">{p.role === "admin" ? "Super admin" : "Instructor"} · {vids[p.id] ?? 0} videos
              {notJoined.has(p.id) && <span className="ml-2 rounded px-2 bg-warnbg text-warn">Invited, not joined yet</span>}</div>
            {p.role === "instructor" && <Link href={`/admin/instructors/${p.id}`} className="text-sm text-blued underline">Open workspace</Link>}</div>
          {p.role === "instructor" && notJoined.has(p.id) && <ResendInvite id={p.id} />}
          {p.role === "instructor" && p.id !== profile!.id && (
            <form action={revokeInstructor} className="flex gap-2 items-center">
              <input type="hidden" name="id" value={p.id} />
              <input className="input !w-auto" name="note" placeholder="Reason (optional)" maxLength={500} />
              <SubmitButton className="btn-ghost !px-3" pendingText="Removing">Remove access</SubmitButton>
            </form>
          )}
        </div>))}</div>
      <p className="text-sm text-mute mb-8">Removing access turns the person back into a student. Their questions and videos stay, and you can still edit, unpublish or delete them.</p>

      {!!past.length && (
        <>
          <h2 className="text-xl mb-2">Earlier decisions</h2>
          <ul className="grid gap-1 text-sm">{past.map((r) => (
            <li key={r.user_id} className="border-b border-line pb-1">{who[r.user_id]?.email ?? r.user_id} · <b>{r.status}</b> · {new Date(r.updated_at).toLocaleDateString("en-GB")}{r.review_note ? ` · ${r.review_note}` : ""}</li>))}</ul>
        </>
      )}
    </div>
  );
}
