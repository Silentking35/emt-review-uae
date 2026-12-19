import Link from "next/link";
import { redirect } from "next/navigation";
import Notice from "@/components/Notice";
import QuestionForm from "@/components/QuestionForm";
import { getViewer } from "@/lib/auth";
import { TOPICS, type Question } from "@/lib/constants";
import { deleteQuestion } from "./actions";
import RequestAccess from "./RequestAccess";
import SubmitButton from "@/components/SubmitButton";

export const metadata = { title: "Instructor" };

const badge: Record<string, string> = { draft: "bg-line", pending: "bg-warnbg text-warn", published: "bg-okbg text-ok", rejected: "bg-badbg text-bad" };

export default async function Instructor({ searchParams }: PageProps<"/instructor">) {
  const sp = await searchParams;
  const viewer = await getViewer();
  if (!viewer.user) redirect("/login?next=/instructor");
  if (viewer.profile?.role !== "instructor" && viewer.profile?.role !== "admin") {
    return <RequestAccess viewer={viewer} error={typeof sp.error === "string" ? sp.error : undefined} message={typeof sp.message === "string" ? sp.message : undefined} />;
  }
  const { supabase, profile } = viewer;
  const edit = typeof sp.edit === "string" ? sp.edit : undefined;
  const suggest = typeof sp.suggest === "string" ? sp.suggest : undefined;
  const [{ data: mine }, { data: published }, { data: stats }] = await Promise.all([
    supabase.from("questions").select("*").eq("author_id", profile!.id).order("updated_at", { ascending: false }),
    supabase.from("questions").select("id, topic, question, exams, options, answer, explanation").eq("status", "published").order("topic"),
    supabase.from("attempts").select("results").order("created_at", { ascending: false }).limit(500),
  ]);
  const editing = (mine as Question[] | null)?.find((q) => q.id === edit) ?? (published as Question[] | null)?.find((q) => q.id === suggest);

  // Hardest questions across recent student attempts
  const tally: Record<string, [number, number]> = {};
  (stats ?? []).forEach((a) => (a.results as [string, number][]).forEach(([id, ok]) => { tally[id] ??= [0, 0]; tally[id][1]++; tally[id][0] += ok; }));
  const hard = Object.entries(tally).filter(([, v]) => v[1] >= 5).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 8);
  const qById = Object.fromEntries((published ?? []).map((q) => [q.id, q]));

  return (
    <div className="wrap py-8 grid gap-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-start">
      {!mine?.length && (
        <section className="panel lg:col-span-2 border-l-4 border-l-blue">
          <h2 className="text-2xl mb-2">Your instructor workspace</h2>
          <p className="text-mute mb-3">Everything you write lives here. {profile!.role === "admin" ? "As super admin you can publish directly." : "A super admin reviews each item before students see it, and any notes come back to you here."}</p>
          <ol className="grid gap-2 sm:grid-cols-3 text-[15px]">
            <li className="border border-line rounded-xl p-3"><b>1. Write a question</b><br />Use the form below. Pick the exams it fits (DOH, DCAS, MOH) and add a clear explanation.</li>
            <li className="border border-line rounded-xl p-3"><b>2. Or upload many</b><br /><Link href="/instructor/upload" className="text-blued underline">Bulk upload</Link> takes an Excel or CSV file from our template.</li>
            <li className="border border-line rounded-xl p-3"><b>3. Add videos</b><br /><Link href="/instructor/videos" className="text-blued underline">Videos</Link> explain a topic or walk through one question.</li>
          </ol>
        </section>
      )}
      <section className="panel">
        <h1 className="text-3xl mb-1">{suggest ? "Suggest an edit" : edit ? "Edit question" : "Write a question"}</h1>
        <p className="text-mute mb-4">{profile!.role === "admin" ? "As admin you can publish directly." : "An admin reviews every question before students see it."}</p>
        <Notice error={typeof sp.error === "string" ? sp.error : undefined} message={typeof sp.message === "string" ? sp.message : undefined} />
        <QuestionForm key={edit ?? suggest ?? "new"} q={editing} replaces={suggest} isAdmin={profile!.role === "admin"} back="/instructor" />
        {(edit || suggest) && <Link href="/instructor" className="inline-block mt-4 text-blued underline">Start a new question instead</Link>}
      </section>
      <section className="grid gap-6">
        <div>
          <h2 className="text-2xl mb-3">Your questions</h2>
          {!mine?.length ? <p className="text-mute">Nothing yet.</p> : (
            <ul className="grid gap-2">{(mine as Question[]).map((q) => (
              <li key={q.id} className="border border-line rounded-xl p-3">
                <div className="flex justify-between gap-2 text-sm mb-1"><span className="text-mute">{TOPICS[q.topic]}</span><span className={`rounded px-2 ${badge[q.status]}`}>{q.status}</span></div>
                <p className="font-semibold">{q.question}</p>
                {q.review_note && <p className="text-sm text-bad mt-1">Reviewer: {q.review_note}</p>}
                {q.status !== "published" && (
                  <div className="flex gap-4 mt-2 text-sm">
                    <Link className="text-blued underline" href={`/instructor?edit=${q.id}`}>Edit</Link>
                    {q.status !== "pending" && <form action={deleteQuestion}><input type="hidden" name="id" value={q.id} /><SubmitButton className="text-mute underline cursor-pointer" pendingText="Deleting">Delete</SubmitButton></form>}
                  </div>
                )}
              </li>))}</ul>
          )}
        </div>
        <div>
          <h2 className="text-2xl mb-1">Questions students miss most</h2>
          <p className="text-sm text-mute mb-3">From recent quiz attempts (5+ answers each). Suggest a clearer explanation where it helps.</p>
          {!hard.length ? <p className="text-mute">Not enough attempts yet.</p> : (
            <ul className="grid gap-2">{hard.map(([id, [ok, n]]) => qById[id] && (
              <li key={id} className="border border-line rounded-xl p-3 text-[15px]">
                <p>{qById[id].question}</p>
                <p className="text-sm mt-1 flex justify-between gap-2"><span className="text-bad font-semibold">{Math.round((ok / n) * 100)}% correct of {n}</span><Link className="text-blued underline" href={`/instructor?suggest=${id}`}>Suggest edit</Link></p>
              </li>))}</ul>
          )}
        </div>
      </section>
    </div>
  );
}
