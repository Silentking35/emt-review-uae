import Link from "next/link";
import { notFound } from "next/navigation";
import Bar from "@/components/Bar";
import { TOPICS, TOPIC_KEYS, type TopicKey } from "@/lib/constants";
import { examFromSlug, examSlug } from "@/lib/exams";
import { getExamAttempts } from "../../data";
import { examStats } from "../../progress";

export const metadata = { title: "Progress" };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dubai" });

export default async function Progress({ params }: PageProps<"/study/[exam]/progress">) {
  const exam = examFromSlug((await params).exam);
  if (!exam) notFound();
  const { attempts, topicOf } = await getExamAttempts(exam);
  const s = examStats(attempts, topicOf);
  const base = `/study/${examSlug(exam)}`;
  if (!s.quizzes) {
    return (
      <div className="wrap py-8">
        <h1 className="text-3xl font-extrabold mb-2">Your {exam} progress</h1>
        <p className="mb-5">No {exam} quizzes yet. Finish one and your scores by topic show up here.</p>
        <div className="flex flex-wrap gap-3"><Link className="btn" href={`${base}/mock`}>Take a mock exam</Link><Link className="btn-ghost" href={`${base}/practice`}>Practise</Link></div>
      </div>
    );
  }
  return (
    <div className="wrap py-6 sm:py-8">
      <h1 className="text-3xl font-extrabold">Your {exam} progress</h1>
      <p className="text-sm text-mute mb-5">Saved to your account on every device.</p>
      <div className="grid grid-cols-3 gap-3 mb-6">
        <Stat big={`${s.ready}%`} small={`correct, last ${s.lastCount} answers`} />
        <Stat big={s.best === null ? "–" : `${s.best}%`} small={`best of ${s.mocks.length} mock exam${s.mocks.length === 1 ? "" : "s"}`} />
        <Stat big={String(s.answered)} small="questions answered" />
      </div>
      <div className="grid gap-8 lg:grid-cols-2 items-start">
        <section className="panel">
          <h2 className="text-xl font-extrabold mb-3">By topic</h2>
          <div className="grid gap-2.5 mb-4">{TOPIC_KEYS.map((t) => { const v = s.by[t]; return v ? <Bar key={t} label={TOPICS[t]} pct={(v[0] / v[1]) * 100} txt={Math.round((v[0] / v[1]) * 100) + "%"} /> : <Bar key={t} label={TOPICS[t]} pct={0} txt="–" />; })}</div>
          {s.weak && <p>Weakest topic: <b>{TOPICS[s.weak]}</b>. <Link className="btn-ghost ml-1 !min-h-10" href={`${base}/practice?topic=${s.weak}&start=1`}>Practise it</Link></p>}
        </section>
        <section>
          <h2 className="text-xl font-extrabold mb-3">Recent quizzes</h2>
          <ul className="grid gap-1.5">{attempts.slice(0, 15).map((a) => (
            <li key={a.id} className="flex justify-between gap-3 border-b border-line pb-1.5">
              <span>{day(a.created_at)} · {a.mode === "exam" ? <b className="text-blued">Mock exam</b> : "Practice"} · {a.topic === "all" ? "All topics" : TOPICS[a.topic as TopicKey]}</span>
              <b className="tabular-nums">{a.score}/{a.total}</b>
            </li>))}</ul>
        </section>
      </div>
    </div>
  );
}

function Stat({ big, small }: { big: string; small: string }) {
  return <div className="panel !p-3 sm:!p-5"><b className="block text-3xl sm:text-5xl font-extrabold text-blued leading-none mb-1">{big}</b><span className="text-xs sm:text-sm text-mute">{small}</span></div>;
}
