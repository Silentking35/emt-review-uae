import Link from "next/link";
import Notice from "@/components/Notice";
import { getViewer } from "@/lib/auth";
import type { Question } from "@/lib/constants";
import Study, { type Attempt } from "./Study";

export const metadata = { title: "Study" };

export default async function StudyPage({ searchParams }: PageProps<"/study">) {
  const sp = await searchParams;
  const { supabase, profile, hasAccess } = await getViewer();
  if (!hasAccess) {
    return (
      <div className="wrap py-14">
        <div className="panel max-w-xl">
          <h1 className="text-3xl font-extrabold mb-3">Unlock the question bank</h1>
          <p className="mb-5">Hi{profile?.full_name ? ` ${profile.full_name}` : ""}. Subscribe to get every DOH, DCAS and MOH practice question, mock exams and progress tracking.</p>
          <Link className="btn" href="/pricing">See plans</Link>
        </div>
      </div>
    );
  }
  const [{ data: questions }, { data: attempts }] = await Promise.all([
    supabase.from("questions").select("id, topic, exams, question, options, answer, explanation").eq("status", "published"),
    supabase.from("attempts").select("id, exam, topic, mode, score, total, results, created_at").eq("user_id", profile!.id).order("created_at", { ascending: false }).limit(200),
  ]);
  return (
    <div className="wrap py-6 sm:py-10">
      <Notice message={typeof sp.message === "string" ? sp.message : undefined} />
      <Study questions={(questions ?? []) as Question[]} attempts={(attempts ?? []) as Attempt[]} />
    </div>
  );
}
