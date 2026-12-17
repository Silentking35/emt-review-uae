import Link from "next/link";
import Notice from "@/components/Notice";
import { getViewer } from "@/lib/auth";
import { TRIAL_DAYS, type Question } from "@/lib/constants";
import { formatUaeTime } from "@/lib/trial";
import Study, { type Attempt } from "./Study";

export const metadata = { title: "Study" };

export default async function StudyPage({ searchParams }: PageProps<"/study">) {
  const sp = await searchParams;
  const { supabase, profile, access, hasAccess, onTrial } = await getViewer();
  const trialOver = !hasAccess && access?.source === "trial";
  if (!hasAccess) {
    return (
      <div className="wrap py-14">
        <div className="panel max-w-xl">
          <h1 className="text-3xl font-extrabold mb-3">{trialOver ? "Your free trial has ended" : "Unlock the question bank"}</h1>
          <p className="mb-5">Hi{profile?.full_name ? ` ${profile.full_name}` : ""}. {trialOver ? `Thanks for trying us for ${TRIAL_DAYS} days. Your progress is saved. ` : ""}Subscribe to get every DOH, DCAS and MOH practice question, mock exams and progress tracking.</p>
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
      {onTrial && access?.current_period_end && (
        <div className="panel !py-3 mb-4 flex flex-wrap gap-3 items-center justify-between">
          <p><b>Free trial</b> · full access until {formatUaeTime(access.current_period_end)}. Nothing is charged when it ends.</p>
          <Link className="btn-ghost !py-2" href="/pricing">See plans</Link>
        </div>
      )}
      <Study questions={(questions ?? []) as Question[]} attempts={(attempts ?? []) as Attempt[]} />
    </div>
  );
}
