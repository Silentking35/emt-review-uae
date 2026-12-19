import Image from "next/image";
import Link from "next/link";
import { BRAND, BRAND_FULL, TAGLINE } from "@/lib/brand";
import banner from "../../public/banner.jpg";
import { EXAMS, EXAM_KEYS, TOPICS, TOPIC_KEYS, TRIAL_DAYS, type TopicKey } from "@/lib/constants";

export const metadata = { alternates: { canonical: "/" } };

// What each study domain covers, in syllabus form.
const SCOPE: Record<TopicKey, string> = {
  air: "Airway assessment and management, oxygen therapy, ventilation and adjuncts.",
  car: "Basic and advanced life support, AED use, acute coronary syndromes and post-arrest care.",
  tra: "Primary survey, haemorrhage control, spinal motion restriction, burns and shock.",
  med: "Respiratory, neurological, endocrine, toxicological and environmental emergencies.",
  obp: "Emergency childbirth, obstetric complications, neonatal and paediatric assessment.",
  ops: "Scene safety, triage and major incidents, documentation, consent and professional ethics.",
};

const METHOD = [
  ["Practice with rationale", "Work through questions by domain. Each answer is followed by a written rationale that explains why the correct option is right and the others are not."],
  ["Timed mock examinations", "Sit 50- or 100-item examinations weighted to each authority's topic mix, under time, and receive a marked script at the end."],
  ["Performance reports", "Results are analysed by domain so you can see your current standard and direct revision to your weakest areas."],
  ["Reviewed content", "New items are written by approved instructors and checked by an academic administrator before they are published to students."],
] as const;

export default function Home() {
  return (
    <>
      {/* The IESDM banner: name, tagline and seal are part of the picture, so the alt text repeats them. */}
      <section className="bg-[#03224a]">
        <Image src={banner} alt={`${BRAND}: ${BRAND_FULL}. ${TAGLINE}`} priority sizes="(min-width: 768px) 750px, 100vw" placeholder="blur" className="block mx-auto w-full h-auto md:w-auto md:max-h-[420px] md:[mask-image:linear-gradient(to_right,transparent,black_3%,black_97%,transparent)]" />
      </section>
      <section className="bg-head text-white on-blue">
        <div className="wrap py-14 sm:py-20 grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#e2b740] mb-4">DOH · DCAS · MOH</p>
            <h1 className="text-4xl sm:text-[52px] leading-[1.08] mb-5">Structured preparation for the UAE EMT licensing examinations</h1>
            <p className="text-lg text-white/85 max-w-xl mb-8">A reviewed question bank with written rationales, timed mock examinations and performance reports by domain, for candidates sitting the DOH, DCAS and MOH examinations.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/signup" className="btn !bg-yel !text-[#0a2a5c] !border-yel">Begin {TRIAL_DAYS}-day trial</Link>
              <Link href="/pricing" className="btn-ghost !bg-transparent !text-white !border-white/40 hover:!border-white">Enrolment options</Link>
            </div>
            <p className="text-sm text-white/70 mt-3">No payment card required. Nothing is charged when the trial ends.</p>
          </div>
          <figure className="bg-card text-ink rounded-2xl p-5 sm:p-6 shadow-xl ring-1 ring-black/5" aria-hidden>
            <div className="flex justify-between text-xs uppercase tracking-wider text-mute"><span>Item 4 of 20</span><span>Trauma</span></div>
            <div className="h-1 bg-line rounded-full my-3"><i className="block h-full w-1/5 bg-blue rounded-full" /></div>
            <p className="serif text-lg font-semibold mb-3">Direct pressure is not controlling severe bleeding from a forearm wound. What is the most appropriate next step?</p>
            {["Elevate the limb and reassess", "Apply a tourniquet proximal to the wound", "Apply a cold pack"].map((o, i) => (
              <div key={o} className={`flex gap-3 items-center border rounded-lg px-3 py-2.5 mb-2 ${i === 1 ? "border-ok bg-okbg" : "border-line"}`}>
                <span className={`size-7 rounded-full grid place-items-center text-sm font-semibold ${i === 1 ? "bg-ok text-white" : "bg-line"}`}>{"ABC"[i]}</span>{o}
              </div>
            ))}
            <div className="mt-3 rounded-lg bg-bg px-3 py-2 border-l-4 border-ok text-[15px]"><b>Rationale.</b> Place it 5 to 7 cm above the wound, not over a joint, and record the time of application.</div>
          </figure>
        </div>
        <div className="rule" />
      </section>

      <section className="wrap py-14">
        <p className="eyebrow">Examination tracks</p>
        <h2 className="text-3xl mb-2">Three licensing authorities, one subscription</h2>
        <p className="text-mute mb-8 max-w-2xl">Each track has its own mock examinations, weighted to the topic mix we estimate for that authority, and its own performance record.</p>
        <div className="grid gap-4 md:grid-cols-3">
          {EXAM_KEYS.map((k) => (
            <article key={k} className="panel border-t-4 !border-t-blue">
              <p className="serif text-3xl font-semibold text-blued">{k}</p>
              <p className="font-semibold mb-2">{EXAMS[k].authority}</p>
              <p className="text-[15px] text-mute">{EXAMS[k].about}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bg-card border-y border-line">
        <div className="wrap py-14">
          <p className="eyebrow">Method of study</p>
          <h2 className="text-3xl mb-8">How the programme works</h2>
          <ol className="grid gap-x-8 gap-y-6 md:grid-cols-2">
            {METHOD.map(([t, d], i) => (
              <li key={t} className="grid grid-cols-[auto_1fr] gap-4">
                <span className="serif text-3xl font-semibold text-gold tabular-nums leading-none pt-0.5">{String(i + 1).padStart(2, "0")}</span>
                <span><b className="block text-lg mb-1">{t}</b><span className="text-mute">{d}</span></span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="wrap py-14">
        <p className="eyebrow">Curriculum</p>
        <h2 className="text-3xl mb-2">Six domains of prehospital practice</h2>
        <p className="text-mute mb-8 max-w-2xl">The question bank is organised around the core domains of EMT practice examined across the UAE.</p>
        <div className="border border-line rounded-lg bg-card divide-y divide-line">
          {TOPIC_KEYS.map((t, i) => (
            <div key={t} className="grid sm:grid-cols-[3rem_16rem_1fr] gap-x-4 gap-y-1 px-5 py-4">
              <span className="text-mute tabular-nums text-sm pt-0.5">{`D${i + 1}`}</span>
              <b className="serif text-lg font-semibold">{TOPICS[t]}</b>
              <span className="text-mute">{SCOPE[t]}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-soft border-y border-line">
        <div className="wrap py-14 grid gap-8 md:grid-cols-[1fr_1.3fr] items-start">
          <div>
            <p className="eyebrow">Academic integrity</p>
            <h2 className="text-3xl">Standards we hold ourselves to</h2>
          </div>
          <ul className="grid gap-3 text-[17px] list-disc pl-5 marker:text-gold">
            <li>All questions are original. We do not reproduce or claim to hold real examination items.</li>
            <li>Topic weightings are our best estimate and are labelled as such, because no authority publishes an official blueprint.</li>
            <li>Instructor submissions are reviewed before publication, and published items can be withdrawn or corrected at any time.</li>
            <li>Every sign-in, assessment and administrative change is recorded in a secure activity log, so results and records can be trusted.</li>
          </ul>
        </div>
      </section>

      <section className="wrap py-16 text-center">
        <h2 className="text-3xl mb-3">Begin your preparation</h2>
        <p className="text-mute mb-7 max-w-xl mx-auto">Create an account and study with full access for {TRIAL_DAYS} days. Choose an enrolment option when you are ready.</p>
        <Link href="/signup" className="btn">Begin free trial</Link>
      </section>
    </>
  );
}
