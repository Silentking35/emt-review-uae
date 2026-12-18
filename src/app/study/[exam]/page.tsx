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
    { href: `${base}/mock`, title: "Mock examination", text: "Timed and weighted to the examination's topic mix. Marked at the end.", main: true },
    { href: `${base}/practice`, title: "Practice by domain", text: "Answer and written rationale after every question." },
    s.weak
      ? { href: `${base}/practice?topic=${s.weak}&start=1`, title: "Targeted revision", text: `Focus on your weakest domain: ${TOPICS[s.weak]}.` }
      : { href: `${base}/practice?count=10&start=1`, title: "Short review", text: "Ten mixed items across all domains." },
    { href: `${base}/progress`, title: "Performance report", text: s.ready === null ? "Results by domain appear after your first assessment." : `${s.ready}% in your last ${s.lastCount} answers.` },
    { href: "/videos", title: "Lectures", text: "Instructors explain the most demanding topics." },
    { href: "#about", title: "Examination overview", text: `Format of the ${exam} examination and our topic weighting.` },
  ];

  return (
    <div className="wrap py-6 sm:py-8">
      <section className="rounded-2xl bg-head text-white on-blue p-5 sm:p-7 mb-6 grid gap-4 sm:grid-cols-[1fr_auto] items-center">
        <div>
          <p className="text-xs uppercase tracking-[0.14em] text-white/70 mb-1">{questions.length} items in the {exam} bank</p>
          {s.ready === null
            ? <p className="serif text-2xl font-semibold">Begin with a mock examination to establish your baseline.</p>
            : <p className="serif text-2xl font-semibold"><span className="text-yel">{s.ready}%</span> correct in your last {s.lastCount} answers{s.best !== null ? `. Best mock: ${s.best}%` : ""}.</p>}
        </div>
        <Link href={`${base}/mock`} className="btn !bg-yel !text-[#0b2a63] !border-yel">Start mock examination</Link>
      </section>

      <ul className="grid gap-3 grid-cols-2 lg:grid-cols-3 mb-10">
        {tiles.map((t) => (
          <li key={t.title}>
            <Link href={t.href} className={`flex flex-col h-full rounded-2xl border-2 p-4 sm:p-5 motion-safe:transition-colors hover:border-blue ${t.main ? "border-blue bg-soft" : "border-line bg-card"}`}>
              <b className="serif text-lg font-semibold text-blued">{t.title}</b>
              <span className="text-sm sm:text-[15px] text-mute">{t.text}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section id="about" className="rounded-2xl border border-line bg-card p-5 sm:p-7 scroll-mt-4">
        <h2 className="text-2xl mb-2">The {exam} examination</h2>
        <p className="mb-4">{EXAMS[exam].about}</p>
        <h3 className="font-semibold mb-2">Topic weighting used in {exam} mock examinations</h3>
        <div className="grid gap-2 max-w-xl">{Object.entries(EXAMS[exam].bp).map(([t, p]) => <Bar key={t} label={TOPICS[t as TopicKey]} pct={p * 3} txt={p + "%"} tone="bg-blue" />)}</div>
        <p className="text-[13px] text-mute mt-3"><span className="bg-warnbg text-warn rounded px-1.5 font-semibold mr-1">Estimate</span>No official topic blueprint is published. Check the current format with the authority before you book.</p>
      </section>
    </div>
  );
}
