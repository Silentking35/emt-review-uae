import Link from "next/link";
import { notFound } from "next/navigation";
import Bar from "@/components/Bar";
import { EXAMS, TOPICS, type TopicKey } from "@/lib/constants";
import { examFromSlug, examSlug } from "@/lib/exams";
import { getExamAttempts, getExamQuestions } from "../data";
import { examStats } from "../progress";

export async function generateMetadata({ params }: PageProps<"/study/[exam]">) {
  const exam = examFromSlug((await params).exam);
  return { title: exam ? `${exam} exam` : "Exam" };
}

// The menu for one exam.
export default async function ExamHome({ params }: PageProps<"/study/[exam]">) {
  const exam = examFromSlug((await params).exam);
  if (!exam) notFound();
  const [questions, { attempts, topicOf }] = await Promise.all([getExamQuestions(exam), getExamAttempts(exam)]);
  const s = examStats(attempts, topicOf);
  const base = `/study/${examSlug(exam)}`;
  const tiles = [
    { href: `${base}/mock`, title: "Mock exam", text: "Timed, weighted like the real exam, marked at the end.", main: true },
    { href: `${base}/practice`, title: "Practice", text: "By topic. See the answer and reasoning after each question." },
    s.weak
      ? { href: `${base}/practice?topic=${s.weak}&start=1`, title: "Weak spots", text: `Drill your weakest topic: ${TOPICS[s.weak]}.` }
      : { href: `${base}/practice?count=10&start=1`, title: "Quick 10", text: "Ten mixed questions to warm up." },
    { href: `${base}/progress`, title: "Progress", text: s.ready === null ? "Your scores by topic appear after your first quiz." : `${s.ready}% in your last ${s.lastCount} answers.` },
    { href: "/videos", title: "Videos", text: "Instructors explain the hardest topics." },
    { href: "#about", title: `About ${exam}`, text: "Format and the topic mix we use." },
  ];

  return (
    <div className="wrap py-6 sm:py-8">
      <section className="rounded-2xl bg-head text-white on-blue p-5 sm:p-7 mb-6 grid gap-4 sm:grid-cols-[1fr_auto] items-center">
        <div>
          <p className="text-sm opacity-90">{questions.length} practice questions for {exam}</p>
          {s.ready === null
            ? <p className="text-2xl font-extrabold">Start with a mock exam to see where you stand.</p>
            : <p className="text-2xl font-extrabold"><span className="text-yel">{s.ready}%</span> correct in your last {s.lastCount} answers{s.best !== null ? `. Best mock: ${s.best}%` : ""}.</p>}
        </div>
        <Link href={`${base}/mock`} className="btn !bg-yel !text-[#0b2a63] !border-yel">Start mock exam</Link>
      </section>

      <ul className="grid gap-3 grid-cols-2 lg:grid-cols-3 mb-10">
        {tiles.map((t) => (
          <li key={t.title}>
            <Link href={t.href} className={`flex flex-col h-full rounded-2xl border-2 p-4 sm:p-5 motion-safe:transition-colors hover:border-blue ${t.main ? "border-blue bg-soft" : "border-line bg-card"}`}>
              <b className="text-lg font-extrabold text-blued">{t.title}</b>
              <span className="text-sm sm:text-[15px] text-mute">{t.text}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section id="about" className="rounded-2xl border border-line bg-card p-5 sm:p-7 scroll-mt-4">
        <h2 className="text-2xl font-extrabold mb-2">About the {exam} exam</h2>
        <p className="mb-4">{EXAMS[exam].about}</p>
        <h3 className="font-extrabold mb-2">Topic mix used for {exam} mock exams</h3>
        <div className="grid gap-2 max-w-xl">{Object.entries(EXAMS[exam].bp).map(([t, p]) => <Bar key={t} label={TOPICS[t as TopicKey]} pct={p * 3} txt={p + "%"} tone="bg-blue" />)}</div>
        <p className="text-[13px] text-mute mt-3"><span className="bg-warnbg text-warn rounded px-1.5 font-semibold mr-1">Estimate</span>No official topic blueprint is published. Check the current format with the authority before you book.</p>
      </section>
    </div>
  );
}
