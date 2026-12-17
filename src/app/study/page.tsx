import Link from "next/link";
import { cookies } from "next/headers";
import Notice from "@/components/Notice";
import { getViewer } from "@/lib/auth";
import { EXAMS, EXAM_KEYS, type ExamKey } from "@/lib/constants";
import { LAST_EXAM_COOKIE, examFromSlug, examSlug } from "@/lib/exams";
import { Locked, TrialBanner } from "./Locked";

export const metadata = { title: "Choose your exam" };

// The signed-in home: sign-in, email confirmation and the installed app all open here.
// The student picks one exam; its own menu (mock exam, practice, progress) opens at /study/<exam>.
export default async function ChooseExam({ searchParams }: PageProps<"/study">) {
  const sp = await searchParams;
  const { supabase, profile, hasAccess } = await getViewer();
  if (!hasAccess) return <Locked />;
  const [jar, { data }] = await Promise.all([
    cookies(),
    supabase.from("attempts").select("exam, score, total").eq("user_id", profile!.id).order("created_at", { ascending: false }).limit(200),
  ]);
  const last = examFromSlug(jar.get(LAST_EXAM_COOKIE)?.value);
  const sum: Partial<Record<ExamKey, { quizzes: number; ok: number; n: number }>> = {};
  for (const a of data ?? []) {
    const s = (sum[a.exam as ExamKey] ??= { quizzes: 0, ok: 0, n: 0 });
    s.quizzes++; s.ok += a.score; s.n += a.total;
  }
  const first = profile?.full_name?.split(" ")[0];

  return (
    <div className="wrap py-6 sm:py-10">
      <Notice message={typeof sp.message === "string" ? sp.message : undefined} />
      <TrialBanner />
      <h1 className="text-3xl sm:text-4xl font-extrabold mb-1">{first ? `Hi ${first}, which` : "Which"} exam are you preparing for?</h1>
      <p className="text-mute mb-6">Pick one to open its mock exams, practice and progress. You can switch at any time.</p>
      <ul className="grid gap-4 md:grid-cols-3">
        {EXAM_KEYS.map((k) => {
          const s = sum[k];
          return (
            <li key={k}>
              <Link href={`/study/${examSlug(k)}`} className={`group flex md:flex-col gap-4 items-center md:items-start h-full rounded-2xl border-2 bg-card p-4 sm:p-6 motion-safe:transition-colors hover:border-blue focus-visible:border-blue ${last === k ? "border-blue" : "border-line"}`}>
                <span className="flex-none grid place-items-center size-16 sm:size-20 rounded-2xl bg-blue text-white text-xl sm:text-2xl font-extrabold">{k}</span>
                <span className="flex-1 grid gap-0.5">
                  {last === k && <span className="justify-self-start bg-yel text-[#1a2232] rounded px-2 text-xs font-bold uppercase tracking-wide">Continue</span>}
                  <b className="text-lg sm:text-xl font-extrabold leading-tight">{EXAMS[k].title}</b>
                  <span className="text-[15px] text-mute">{EXAMS[k].authority}</span>
                  <span className="text-sm mt-1">{s ? `${s.quizzes} quiz${s.quizzes === 1 ? "" : "zes"} · ${Math.round((s.ok / Math.max(1, s.n)) * 100)}% correct` : "Not started yet"}</span>
                </span>
                <span aria-hidden className="text-3xl text-blued md:hidden">›</span>
                <span className="hidden md:inline-flex btn mt-auto w-full">Open {k}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
