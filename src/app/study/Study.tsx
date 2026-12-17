"use client";
import { useMemo, useState, useTransition } from "react";
import { EXAMS, EXAM_KEYS, TOPICS, TOPIC_KEYS, type ExamKey, type Question, type TopicKey } from "@/lib/constants";
import VideoPlayer from "@/components/VideoPlayer";
import type { Playable } from "@/lib/video";
import { saveAttempt } from "./actions";

export type Attempt = { id: string; exam: ExamKey; topic: string; mode: string; score: number; total: number; results: [string, number][]; created_at: string };
type Item = { id: string; ord: number[] };
type Quiz = { items: Item[]; i: number; picks: (number | null)[]; done: boolean };

const shuffle = <T,>(a: T[]) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const L = "ABCD";

function Bar({ label, pct, txt, tone }: { label: string; pct: number; txt: string; tone?: string }) {
  const c = tone ?? (pct < 60 ? "bg-bad" : pct < 80 ? "bg-yel" : "bg-ok");
  return (
    <div className="grid grid-cols-[minmax(0,9em)_minmax(0,1fr)_3.2em] gap-3 items-center text-sm">
      <span>{label}</span>
      <span className="h-3 rounded-full bg-line overflow-hidden"><i className={`block h-full ${c}`} style={{ width: `${Math.max(2, Math.min(100, pct))}%` }} /></span>
      <span className="text-right tabular-nums">{txt}</span>
    </div>
  );
}

export default function Study({ questions, attempts: initial, videos = {} }: { questions: Question[]; attempts: Attempt[]; videos?: Record<string, Playable> }) {
  const QM = useMemo(() => Object.fromEntries(questions.map((q) => [q.id, q])), [questions]);
  const [exam, setExam] = useState<ExamKey>("DOH");
  const [topic, setTopic] = useState<"all" | TopicKey>("all");
  const [count, setCount] = useState(10);
  const [mode, setMode] = useState<"practice" | "exam">("practice");
  const [attempts, setAttempts] = useState(initial);
  const [, start] = useTransition();

  const pool = (e: ExamKey, t: string) => questions.filter((q) => q.exams.includes(e) && (t === "all" || q.topic === t));
  const build = (e: ExamKey, t: string, n: number, m: string, ids?: string[]): Quiz => {
    let list = ids ? ids.map((i) => QM[i]).filter(Boolean) : shuffle(pool(e, t));
    if (!ids && n && list.length > n) {
      if (t === "all" && m === "exam") {
        const bp = EXAMS[e].bp as Record<string, number>, out: Question[] = [];
        for (const k in bp) out.push(...list.filter((q) => q.topic === k).slice(0, Math.round((n * bp[k]) / 100)));
        for (const q of list) { if (out.length >= n) break; if (!out.includes(q)) out.push(q); }
        list = shuffle(out.slice(0, n));
      } else list = list.slice(0, n);
    }
    return { items: list.map((q) => ({ id: q.id, ord: shuffle([0, 1, 2, 3]) })), i: 0, picks: [], done: false };
  };
  const [quiz, setQuiz] = useState<Quiz>(() => build("DOH", "all", 10, "practice"));
  const restart = (o: Partial<{ exam: ExamKey; topic: "all" | TopicKey; count: number; mode: "practice" | "exam"; ids: string[] }> = {}) => {
    const e = o.exam ?? exam, t = o.topic ?? topic, n = o.count ?? count, m = o.mode ?? mode;
    setExam(e); setTopic(t); setCount(n); setMode(m);
    setQuiz(build(e, t, n, m, o.ids));
  };

  const finish = (z: Quiz) => {
    const results = z.items.map((it, i) => [it.id, z.picks[i] === QM[it.id].answer ? 1 : 0] as [string, 0 | 1]);
    const local: Attempt = { id: "tmp" + Date.now(), exam, topic, mode, score: results.filter((r) => r[1]).length, total: results.length, results, created_at: new Date().toISOString() };
    setAttempts((a) => [local, ...a]);
    start(() => { saveAttempt({ exam, topic, mode, results }); });
  };

  // Progress for the selected exam
  const mine = attempts.filter((a) => a.exam === exam);
  const answers = mine.flatMap((a) => a.results || []);
  const last = answers.slice(0, 50);
  const ready = last.length ? Math.round((last.filter((r) => r[1]).length / last.length) * 100) : null;
  const by: Record<string, [number, number]> = {};
  answers.forEach(([id, ok]) => { const q = QM[id]; if (!q) return; by[q.topic] ??= [0, 0]; by[q.topic][1]++; by[q.topic][0] += ok ? 1 : 0; });
  const weak = Object.entries(by).filter(([, v]) => v[1] >= 3).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0];

  const z = quiz;
  const it = z.items[z.i];
  const q = it && QM[it.id];
  const pick = z.picks[z.i] ?? null;
  const shown = mode === "practice" && pick !== null;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] items-start">
      <section>
        <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Choose exam">
          {EXAM_KEYS.map((k) => (
            <button key={k} onClick={() => restart({ exam: k, topic: "all" })} aria-pressed={exam === k}
              className={`rounded-xl border-2 px-4 py-2 min-h-13 text-left leading-tight cursor-pointer ${exam === k ? "bg-blue border-blue text-white" : "border-line"}`}>
              <b className="block text-lg font-extrabold">{k}</b><span className="text-[13px] opacity-90">{EXAMS[k].sub}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 items-end mb-4">
          <label className="field">Topic
            <select className="input" value={topic} onChange={(e) => restart({ topic: e.target.value as TopicKey })}>
              <option value="all">All topics ({pool(exam, "all").length})</option>
              {TOPIC_KEYS.map((k) => <option key={k} value={k}>{TOPICS[k]} ({pool(exam, k).length})</option>)}
            </select>
          </label>
          <label className="field">Questions
            <select className="input" value={count} onChange={(e) => restart({ count: +e.target.value })}>
              {[10, 20, 50, 100, 0].map((n) => <option key={n} value={n}>{n || "All"}</option>)}
            </select>
          </label>
          <label className="field">Mode
            <select className="input" value={mode} onChange={(e) => restart({ mode: e.target.value as "practice" | "exam" })}>
              <option value="practice">Practice (answer shown each time)</option>
              <option value="exam">Mock exam (answers at the end)</option>
            </select>
          </label>
          <button className="btn" onClick={() => restart()}>New quiz</button>
        </div>

        <div className="panel" aria-live="polite">
          {!q ? <p>No questions match. Pick another topic.</p> : z.done ? (
            <Result z={z} QM={QM} mode={mode} exam={exam} topic={topic}
              onNew={() => restart()}
              onRetry={(ids) => restart({ mode: "practice", ids })} />
          ) : (
            <>
              <div className="flex justify-between flex-wrap gap-2 text-sm text-mute"><span>Question {z.i + 1} of {z.items.length}</span><span>{TOPICS[q.topic]}</span></div>
              <div className="h-2 bg-line rounded my-3 overflow-hidden"><i className="block h-full bg-blue" style={{ width: `${(z.i / z.items.length) * 100}%` }} /></div>
              <p className="text-xl sm:text-[22px] font-semibold leading-snug mb-4">{q.question}</p>
              <div className="grid gap-2.5">
                {it.ord.map((o, k) => {
                  let c = "border-line bg-bg";
                  if (shown) { if (o === q.answer) c = "border-ok bg-okbg"; else if (o === pick) c = "border-bad bg-badbg"; }
                  else if (o === pick) c = "border-blue bg-bg";
                  return (
                    <button key={o} disabled={shown} aria-pressed={o === pick} onClick={() => setQuiz({ ...z, picks: Object.assign([...z.picks], { [z.i]: o }) })}
                      className={`flex gap-3 items-start text-left border-2 rounded-xl px-4 py-3 min-h-13 cursor-pointer disabled:cursor-default ${c}`}>
                      <span className="flex-none size-7 rounded-full grid place-items-center font-extrabold text-sm bg-line">{L[k]}</span>
                      <span>{q.options[o]}</span>
                    </button>
                  );
                })}
              </div>
              {shown && (
                <div className={`mt-4 rounded-xl bg-bg px-4 py-3 border-l-4 ${pick === q.answer ? "border-ok" : "border-bad"}`}>
                  <b className="block">{pick === q.answer ? "Correct" : `Not quite. The answer is ${L[it.ord.indexOf(q.answer)]}`}</b>{q.explanation}
                  {videos[q.id] && <details className="mt-3"><summary className="cursor-pointer font-semibold">Watch the video explanation</summary><div className="mt-2"><VideoPlayer v={videos[q.id]} /></div></details>}
                </div>
              )}
              <div className="flex justify-between gap-3 mt-5">
                <button className="btn-ghost" disabled={!z.i} onClick={() => setQuiz({ ...z, i: z.i - 1 })}>Back</button>
                <button className="btn" disabled={pick === null} onClick={() => {
                  if (z.i < z.items.length - 1) setQuiz({ ...z, i: z.i + 1 });
                  else { const d = { ...z, done: true }; setQuiz(d); finish(d); }
                }}>{z.i === z.items.length - 1 ? "Finish" : "Next"}</button>
              </div>
            </>
          )}
        </div>
        <p className="text-sm text-mute mt-3">Original practice questions, not real exam items. Follow your own service&apos;s protocols where they differ.</p>
      </section>

      <aside>
        <h2 className="text-2xl font-extrabold">Your {exam} progress</h2>
        <p className="text-sm text-mute mb-4">Saved to your account on every device.</p>
        {ready === null ? <p className="mb-6">No {exam} quizzes yet. Finish one and your scores by topic show up here.</p> : (
          <>
            <p className="flex items-baseline gap-3 mb-3"><span className="text-6xl font-extrabold text-blued">{ready}%</span><span>correct in your last {last.length} answers</span></p>
            {weak && <p className="mb-4">Weakest topic: <b>{TOPICS[weak[0] as TopicKey]}</b>. <button className="btn-ghost ml-1" onClick={() => restart({ topic: weak[0] as TopicKey, mode: "practice" })}>Practise it</button></p>}
            <div className="grid gap-2.5 mb-6">{TOPIC_KEYS.map((t) => by[t] ? <Bar key={t} label={TOPICS[t]} pct={(by[t][0] / by[t][1]) * 100} txt={Math.round((by[t][0] / by[t][1]) * 100) + "%"} /> : <Bar key={t} label={TOPICS[t]} pct={0} txt="–" />)}</div>
            <h3 className="font-extrabold mb-2">Recent quizzes</h3>
            <ul className="grid gap-1.5 text-sm mb-6">{mine.slice(0, 6).map((a) => (
              <li key={a.id} className="flex justify-between gap-2 border-b border-line pb-1.5">
                <span>{new Date(a.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })} · {a.topic === "all" ? "All topics" : TOPICS[a.topic as TopicKey]}{a.mode === "exam" ? " · mock" : ""}</span><b>{a.score}/{a.total}</b>
              </li>))}</ul>
          </>
        )}
        <div className="rounded-xl border border-dashed border-line bg-card p-4">
          <h3 className="font-extrabold mb-1">About the {exam} exam</h3>
          <p className="text-[15px] mb-3">{EXAMS[exam].about}</p>
          <div className="grid gap-2">{Object.entries(EXAMS[exam].bp).map(([t, p]) => <Bar key={t} label={TOPICS[t as TopicKey]} pct={p * 3} txt={p + "%"} tone="bg-blue" />)}</div>
          <p className="text-[13px] text-mute mt-2"><span className="bg-yel text-[#16171a] rounded px-1.5 font-semibold mr-1">Estimate</span>No official topic blueprint is published. These weights set the mock exam mix.</p>
        </div>
      </aside>
    </div>
  );
}

function Result({ z, QM, mode, exam, topic, onNew, onRetry }: { z: Quiz; QM: Record<string, Question>; mode: string; exam: string; topic: string; onNew: () => void; onRetry: (ids: string[]) => void }) {
  const res = z.items.map((it, i) => ({ q: QM[it.id], p: z.picks[i] ?? null }));
  const ok = res.filter((r) => r.p === r.q.answer).length;
  const pct = Math.round((ok / res.length) * 100);
  const by: Record<string, [number, number]> = {};
  res.forEach((r) => { by[r.q.topic] ??= [0, 0]; by[r.q.topic][1]++; if (r.p === r.q.answer) by[r.q.topic][0]++; });
  const wrong = res.filter((r) => r.p !== r.q.answer);
  const show = mode === "exam" ? res : wrong;
  return (
    <>
      <div className="flex flex-wrap items-center gap-5 mb-4">
        <span className="text-6xl sm:text-7xl font-extrabold text-redd leading-none">{pct}%</span>
        <div><b>{ok} of {res.length} correct</b><br /><span className="text-sm text-mute">{exam} · {topic === "all" ? "All topics" : TOPICS[topic as TopicKey]} · {mode === "exam" ? "Mock exam" : "Practice"}</span></div>
      </div>
      <div className="grid gap-2.5 mb-5">{Object.entries(by).map(([t, [a, b]]) => <Bar key={t} label={TOPICS[t as TopicKey]} pct={(a / b) * 100} txt={`${a}/${b}`} />)}</div>
      <div className="flex flex-wrap gap-3">
        <button className="btn" onClick={onNew}>New quiz</button>
        {wrong.length > 0 && <button className="btn-ghost" onClick={() => onRetry(wrong.map((r) => r.q.id))}>Retry the {wrong.length} I missed</button>}
      </div>
      {show.length ? (
        <>
          <h3 className="text-xl font-extrabold mt-6 mb-3">{mode === "exam" ? "Review all answers" : "Review what you missed"}</h3>
          <ul className="grid gap-2.5">{show.map((r) => (
            <li key={r.q.id} className={`bg-bg rounded-xl px-4 py-3 border-l-4 ${r.p === r.q.answer ? "border-ok" : "border-bad"}`}>
              <b>{r.q.question}</b>
              <small className="block text-mute text-sm mt-1">Your answer: {r.p !== null ? r.q.options[r.p] : "none"}{r.p !== r.q.answer ? ` · Correct: ${r.q.options[r.q.answer]}` : ""}</small>
              <small className="block text-mute text-sm mt-1">{r.q.explanation}</small>
            </li>))}</ul>
        </>
      ) : <p className="mt-4">Perfect score. Try a mock exam next.</p>}
    </>
  );
}
