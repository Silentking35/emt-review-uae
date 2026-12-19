import Link from "next/link";
import { notFound } from "next/navigation";
import AdminSubnav from "@/components/AdminSubnav";
import { requireRole } from "@/lib/auth";
import { TOPICS, type Question } from "@/lib/constants";
import { VIDEO_BADGE, VIDEO_COLUMNS, type Video } from "@/lib/video";

export const metadata = { title: "Instructor workspace" };

const badge: Record<string, string> = { draft: "bg-line", pending: "bg-warnbg text-warn", published: "bg-okbg text-ok", rejected: "bg-badbg text-bad" };
const STATUSES = ["draft", "pending", "published", "rejected"] as const;

// A super admin's read-only view of one instructor's workspace: their questions and videos, by status.
// Reviewing and overrides stay on the existing admin pages (linked below).
export default async function InstructorWorkspace({ params }: PageProps<"/admin/instructors/[id]">) {
  const { id } = await params;
  const { supabase } = await requireRole(["admin"]);
  const { data: person } = await supabase.from("profiles").select("id, full_name, email, role").eq("id", id).maybeSingle();
  if (!person) notFound();
  const [{ data: qs }, { data: vs }] = await Promise.all([
    supabase.from("questions").select("*").eq("author_id", id).order("updated_at", { ascending: false }).returns<Question[]>(),
    supabase.from("videos").select(VIDEO_COLUMNS).eq("author_id", id).order("updated_at", { ascending: false }).returns<Video[]>(),
  ]);
  const questions = qs ?? [];
  const videos = vs ?? [];
  const count = (list: { status: string }[], s: string) => list.filter((x) => x.status === s).length;

  return (
    <div className="wrap py-8">
      <p className="text-sm mb-2"><Link href="/admin/instructors" className="text-blued underline">All instructors</Link></p>
      <h1 className="text-4xl mb-1">{person.full_name || "No name"}</h1>
      <p className="text-mute mb-5 break-all">{person.email} · {person.role === "instructor" ? "Instructor" : person.role === "admin" ? "Super admin" : "Student (no instructor access)"}</p>
      <AdminSubnav active="instructors" />

      <div className="grid gap-3 sm:grid-cols-2 mb-8">
        <div className="panel"><h2 className="text-xl mb-2">Questions ({questions.length})</h2>
          <p className="text-[15px] text-mute">{STATUSES.map((s) => `${count(questions, s)} ${s}`).join(" · ")}</p>
          {count(questions, "pending") > 0 && <Link href="/admin" className="inline-block mt-2 text-blued underline text-[15px]">Review pending questions</Link>}</div>
        <div className="panel"><h2 className="text-xl mb-2">Videos ({videos.length})</h2>
          <p className="text-[15px] text-mute">{STATUSES.map((s) => `${count(videos, s)} ${s}`).join(" · ")}</p>
          {count(videos, "pending") > 0 && <Link href="/admin/videos" className="inline-block mt-2 text-blued underline text-[15px]">Review pending videos</Link>}</div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2 items-start">
        <section>
          <h2 className="text-2xl mb-3">Questions</h2>
          {!questions.length ? <p className="text-mute">No questions yet.</p> : (
            <ul className="grid gap-2">{questions.map((q) => (
              <li key={q.id} className="border border-line rounded-xl p-3">
                <div className="flex justify-between gap-2 text-sm mb-1"><span className="text-mute">{TOPICS[q.topic]}</span><span className={`rounded px-2 ${badge[q.status]}`}>{q.status}</span></div>
                <p className="font-semibold">{q.question}</p>
                {q.review_note && <p className="text-sm text-bad mt-1">Reviewer: {q.review_note}</p>}
              </li>))}</ul>
          )}
        </section>
        <section>
          <h2 className="text-2xl mb-3">Videos</h2>
          {!videos.length ? <p className="text-mute">No videos yet.</p> : (
            <ul className="grid gap-2">{videos.map((v) => (
              <li key={v.id} className="border border-line rounded-xl p-3">
                <div className="flex justify-between gap-2 text-sm mb-1"><span className="text-mute">{TOPICS[v.topic]}</span>
                  <span className="flex gap-1">{v.locked && <span className="rounded px-2 bg-badbg text-bad">locked</span>}<span className={`rounded px-2 ${VIDEO_BADGE[v.status]}`}>{v.status}</span></span></div>
                <b>{v.title}</b>
              </li>))}</ul>
          )}
        </section>
      </div>
    </div>
  );
}
