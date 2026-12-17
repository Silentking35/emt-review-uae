import Link from "next/link";
import { EXAMS, EXAM_KEYS, TOPICS, TOPIC_KEYS, TRIAL_DAYS } from "@/lib/constants";

export const metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return (
    <>
      <section className="bg-head text-white on-blue">
        <div className="wrap py-12 sm:py-16 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center">
          <div>
            <h1 className="text-4xl sm:text-[52px] font-extrabold leading-[1.05] mb-4">Pass your UAE EMT exam with confidence</h1>
            <p className="text-lg opacity-95 max-w-xl mb-7">Practice questions, explanations and full mock exams for DOH, DCAS and MOH, with your progress tracked by topic on every device.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/signup" className="btn !bg-yel !text-[#0b2a63] !border-yel">Start {TRIAL_DAYS}-day free trial</Link>
              <Link href="/pricing" className="btn-ghost !bg-transparent !text-white !border-white/40 hover:!border-white">See plans</Link>
            </div>
            <p className="text-sm opacity-90 mt-3">No card needed. Nothing is charged when the trial ends.</p>
          </div>
          <div className="bg-card text-ink rounded-2xl p-5 sm:p-6 shadow-xl ring-1 ring-black/5" aria-hidden>
            <div className="flex justify-between text-sm text-mute"><span>Question 4 of 20</span><span>Trauma</span></div>
            <div className="h-1.5 bg-line rounded-full my-3"><i className="block h-full w-1/5 bg-blue rounded-full" /></div>
            <p className="text-lg font-semibold mb-3">Direct pressure is not stopping severe bleeding from a forearm. What is your next step?</p>
            {["Elevate and wait", "Apply a tourniquet above the wound", "Apply ice"].map((o, i) => (
              <div key={o} className={`flex gap-3 items-center border-2 rounded-xl px-3 py-2.5 mb-2 ${i === 1 ? "border-ok bg-okbg" : "border-line"}`}>
                <span className={`size-7 rounded-full grid place-items-center text-sm font-extrabold ${i === 1 ? "bg-ok text-white" : "bg-line"}`}>{"ABC"[i]}</span>{o}
              </div>
            ))}
            <div className="mt-3 rounded-xl bg-bg px-3 py-2 border-l-4 border-ok text-[15px]"><b>Correct.</b> Apply it 5 to 7 cm above the wound, not over a joint, and note the time.</div>
          </div>
        </div>
        <div className="rule" />
      </section>

      <section className="wrap py-12">
        <h2 className="text-3xl font-extrabold mb-6">Three exam tracks, one subscription</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {EXAM_KEYS.map((k) => (
            <div key={k} className="panel">
              <b className="text-3xl font-extrabold text-blued">{k}</b>
              <p className="font-semibold mb-2">{EXAMS[k].sub}</p>
              <p className="text-[15px] text-mute">{EXAMS[k].about}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-soft border-y border-line">
        <div className="wrap py-12 grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold mb-4">Built around how you study</h2>
            <ul className="grid gap-3 text-[17px]">
              <li><b>Practice mode</b> shows the answer and the reasoning after every question.</li>
              <li><b>Mock exams</b> of 50 or 100 questions weighted like each exam, marked at the end.</li>
              <li><b>Progress tracking</b> by topic finds your weak spots and drills them.</li>
              <li><b>Written by instructors</b> and reviewed before publishing.</li>
              <li><b>Works on any phone.</b> Add it to your home screen like an app.</li>
            </ul>
          </div>
          <div>
            <h2 className="text-xl font-extrabold mb-4">Topics covered</h2>
            <div className="flex flex-wrap gap-2">{TOPIC_KEYS.map((t) => <span key={t} className="bg-card border border-line rounded-full px-4 py-2">{TOPICS[t]}</span>)}</div>
          </div>
        </div>
      </section>

      <section className="wrap py-12 text-center">
        <h2 className="text-3xl font-extrabold mb-3">Ready to start?</h2>
        <p className="text-mute mb-6">Create your account and practise free for {TRIAL_DAYS} days. Choose a plan when you are ready.</p>
        <Link href="/signup" className="btn">Start free trial</Link>
      </section>
    </>
  );
}
