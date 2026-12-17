"use client";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import Bar from "@/components/Bar";
import VideoPlayer from "@/components/VideoPlayer";
import { EXAMS, TOPICS, TOPIC_KEYS, type ExamKey, type Question, type TopicKey } from "@/lib/constants";
import { MOCK_SIZES, mockMinutes } from "@/lib/exams";
import type { Playable } from "@/lib/video";
import { saveAttempt } from "./actions";

type Mode = "practice" | "exam";
type Topic = "all" | TopicKey;
type Run = { mode: Mode; topic: Topic; items: { id: string; ord: number[] }[]; i: number; picks: (number | null)[]; done: boolean; deadline: number | null };

const shuffle = <T,>(a: T[]) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const L = "ABCD";
const clock = (ms: number) => { const t = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };

// Questions arrive already filtered to one exam. kind "practice" shows answers as you go;
// kind "mock" is timed, weighted by the exam's topic mix and marked at the end.
export default function Quiz({ exam, kind, questions, videos = {}, initialTopic = "all", initialCount = 10, autoStart = false }: {
  exam: ExamKey; kind: "practice" | "mock"; questions: Question[]; videos?: Record<string, Playable>; initialTopic?: Topic; initialCount?: number; autoStart?: boolean;
}) {
  const QM = useMemo(() => Object.fromEntries(questions.map((q) => [q.id, q])), [questions]);
  const pool = (t: Topic) => questions.filter((q) => t === "all" || q.topic === t);
  const sizes = MOCK_SIZES.filter((n) => n <= questions.length);
  const [topic, setTopic] = useState<Topic>(initialTopic);
  const [count, setCount] = useState(kind === "mock" ? (sizes.includes(50 as never) ? 50 : sizes[0] ?? questions.length) : initialCount);
  const [run, setRun] = useState<Run | null>(null);
  const [now, setNow] = useState(0);
  const [, start] = useTransition();

  const begin = (mode: Mode, t: Topic, n: number, ids?: string[]) => {
    let list = ids ? ids.map((i) => QM[i]).filter(Boolean) : shuffle(pool(t));
    if (!ids && n && list.length > n) {
      if (mode === "exam" && t === "all") {
        // Fill each topic to its share of the exam's mix, then top up from the rest.
        const bp = EXAMS[exam].bp as Record<string, number>, out: Question[] = [];
        for (const k in bp) out.push(...list.filter((q) => q.topic === k).slice(0, Math.round((n * bp[k]) / 100)));
        for (const q of list) { if (out.length >= n) break; if (!out.includes(q)) out.push(q); }
        list = shuffle(out.slice(0, n));
      } else list = list.slice(0, n);
    }
    const deadline = mode === "exam" ? Date.now() + mockMinutes(list.length) * 60_000 : null;
    setNow(Date.now());
    setRun({ mode, topic: t, items: list.map((q) => ({ id: q.id, ord: shuffle([0, 1, 2, 3]) })), i: 0, picks: [], done: false, deadline });
    window.scrollTo({ top: 0 });
  };

  // Deep links such as "Practise your weakest topic" start straight away. This runs after hydration
  // because the shuffle is random and would not match the server render.
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  useEffect(() => { if (autoStart) begin("practice", initialTopic, initialCount); }, []);

  const finish = (r: Run) => {
    const done = { ...r, done: true };
    setRun(done);
    const results = r.items.map((it, i) => [it.id, r.picks[i] === QM[it.id].answer ? 1 : 0] as [string, 0 | 1]);
    start(() => { saveAttempt({ exam, topic: r.topic, mode: r.mode, results }); });
    window.scrollTo({ top: 0 });
  };

  // Mock exam clock. When time runs out the exam is marked as it stands.
  const runRef = useRef(run);
  useEffect(() => { runRef.current = run; });
  const timed = !!(run && run.deadline && !run.done);
  useEffect(() => {
    if (!timed) return;
    const t = setInterval(() => {
      const n = Date.now(), r = runRef.current;
      setNow(n);
      if (r && r.deadline && !r.done && n >= r.deadline) finish(r);
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timed]);

  // Focus mode: while questions are on screen, hide the site header, footer and exam menu.
  const active = !!(run && !run.done);
  useEffect(() => {
    const d = document.documentElement;
    if (active) d.dataset.focus = "1"; else delete d.dataset.focus;
    return () => { delete d.dataset.focus; };
  }, [active]);

  if (!questions.length) return <div className="panel">No {exam} questions are published yet.</div>;

  if (!run) {
    return kind === "mock" ? (
      <div className="panel max-w-2xl">
        <h1 className="text-2xl sm:text-3xl font-extrabold mb-1">{exam} mock exam</h1>
        <p className="text-mute mb-4">Questions are mixed across topics like the real exam. Answers are shown at the end.</p>
        <fieldset className="mb-5">
          <legend className="font-semibold mb-2">Length</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {(sizes.length ? sizes : [questions.length]).map((n) => (
              <button key={n} type="button" aria-pressed={count === n} onClick={() => setCount(n)}
                className={`rounded-xl border-2 px-4 py-3 text-left cursor-pointer motion-safe:transition-colors ${count === n ? "border-blue bg-soft" : "border-line hover:border-mute"}`}>
                <b className="block text-lg">{n} questions</b><span className="text-sm text-mute">{mockMinutes(n)} minutes{n === 20 ? " · quick check" : n === 100 ? " · full length" : ""}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <ul className="list-disc pl-5 text-[15px] mb-5 grid gap-1">
          <li>About one minute a question. When time runs out, the exam is marked as it stands.</li>
          <li>You can skip a question and go back to it. Unanswered questions count as wrong.</li>
          <li>Your score and a review of every answer are saved to your progress.</li>
        </ul>
        <button className="btn w-full sm:w-auto" onClick={() => begin("exam", "all", count)}>Start mock exam</button>
      </div>
    ) : (
      <div className="panel max-w-2xl">
        <h1 className="text-2xl sm:text-3xl font-extrabold mb-1">{exam} practice</h1>
        <p className="text-mute mb-4">The answer and the reasoning show after each question.</p>
        <fieldset className="mb-5">
          <legend className="font-semibold mb-2">Topic</legend>
          <div className="grid gap-2 grid-cols-2">
            {(["all", ...TOPIC_KEYS] as Topic[]).map((k) => (
              <button key={k} type="button" aria-pressed={topic === k} onClick={() => setTopic(k)} disabled={!pool(k).length}
                className={`rounded-xl border-2 px-3 py-2.5 text-left leading-tight cursor-pointer disabled:opacity-50 motion-safe:transition-colors ${topic === k ? "border-blue bg-soft" : "border-line hover:border-mute"}`}>
                <b className="block text-[15px]">{k === "all" ? "All topics" : TOPICS[k]}</b><span className="text-xs text-mute">{pool(k).length} questions</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="mb-5">
          <legend className="font-semibold mb-2">How many</legend>
          <div className="flex flex-wrap gap-2">
            {[10, 20, 50, 0].map((n) => (
              <button key={n} type="button" aria-pressed={count === n} onClick={() => setCount(n)}
                className={`rounded-lg border-2 min-h-11 px-4 font-semibold cursor-pointer ${count === n ? "border-blue bg-blue text-white" : "border-line"}`}>{n || "All"}</button>
            ))}
          </div>
        </fieldset>
        <button className="btn w-full sm:w-auto" onClick={() => begin("practice", topic, count)}>Start practice</button>
      </div>
    );
  }

  if (run.done) {
    return <Result run={run} QM={QM} exam={exam} onNew={() => setRun(null)} onRetry={(ids) => begin("practice", run.topic, 0, ids)} />;
  }

  const it = run.items[run.i];
  const q = QM[it.id];
  const pick = run.picks[run.i] ?? null;
  const shown = run.mode === "practice" && pick !== null;
  const lastQ = run.i === run.items.length - 1;
  const left = run.deadline ? run.deadline - now : 0;
  const unanswered = run.items.length - run.picks.filter((p) => p !== null && p !== undefined).length;

  return (
    <div className="max-w-3xl mx-auto" aria-live="polite">
      <div className="flex justify-between items-center gap-3 text-sm text-mute">
        <span><b className="text-ink">{exam}</b> · {run.mode === "exam" ? "Mock exam" : TOPICS[q.topic]}</span>
        {run.deadline
          ? <span className={`font-bold tabular-nums rounded-md px-2 py-0.5 ${left < 60_000 ? "bg-badbg text-bad" : left < 5 * 60_000 ? "bg-warnbg text-warn" : "text-ink"}`} aria-label="Time left">{clock(left)}</span>
          : null}
        <button className="font-semibold text-blued hover:underline cursor-pointer" onClick={() => { if (run.picks.some((p) => p != null) && !window.confirm(run.mode === "exam" ? "Leave this mock exam? It won't be marked or saved." : "Stop this practice session? Answers so far won't be saved.")) return; setRun(null); }}>Quit</button>
      </div>
      <div className="flex items-center gap-3 mt-3 mb-6">
        <div className="flex-1 h-1.5 bg-line rounded-full overflow-hidden"><i className="block h-full bg-blue rounded-full motion-safe:transition-[width]" style={{ width: `${(run.i / run.items.length) * 100}%` }} /></div>
        <span className="text-sm text-mute tabular-nums">{run.i + 1}/{run.items.length}</span>
      </div>
      <div className="panel">
      <p className="text-xl sm:text-[22px] font-semibold leading-snug mb-5 max-w-[60ch]">{q.question}</p>
      <div className="grid gap-2.5">
        {it.ord.map((o, k) => {
          let c = "border-line bg-card hover:border-mute";
          if (shown) { c = "border-line bg-card opacity-70"; if (o === q.answer) c = "border-ok bg-okbg"; else if (o === pick) c = "border-bad bg-badbg"; }
          else if (o === pick) c = "border-blue bg-soft";
          return (
            <button key={o} disabled={shown} aria-pressed={o === pick} onClick={() => setRun({ ...run, picks: Object.assign([...run.picks], { [run.i]: o }) })}
              className={`flex gap-3 items-start text-left border-2 rounded-xl px-4 py-3 min-h-13 cursor-pointer disabled:cursor-default motion-safe:transition-colors ${c}`}>
              <span className={`flex-none size-7 rounded-full grid place-items-center font-extrabold text-sm ${shown && o === q.answer ? "bg-ok text-white" : shown && o === pick ? "bg-bad text-white" : o === pick ? "bg-blue text-white" : "bg-bg border border-line text-mute"}`}>{L[k]}</span>
              <span className="pt-0.5">{q.options[o]}</span>
            </button>
          );
        })}
      </div>
      {shown && (
        <div className={`mt-5 rounded-xl bg-bg px-4 py-3 border-l-4 max-w-[68ch] ${pick === q.answer ? "border-ok" : "border-bad"}`}>
          <b className={`block mb-0.5 ${pick === q.answer ? "text-ok" : "text-bad"}`}>{pick === q.answer ? "Correct" : `Not quite. The answer is ${L[it.ord.indexOf(q.answer)]}`}</b>{q.explanation}
          {videos[q.id] && <details className="mt-3"><summary className="cursor-pointer font-semibold">Watch the video explanation</summary><div className="mt-2"><VideoPlayer v={videos[q.id]} /></div></details>}
        </div>
      )}
      {lastQ && run.mode === "exam" && unanswered > 0 && <p className="mt-4 text-sm text-bad">{unanswered} question{unanswered === 1 ? "" : "s"} unanswered. Use Back to return to {unanswered === 1 ? "it" : "them"}.</p>}
      <div className="flex justify-between gap-3 mt-5">
        <button className="btn-ghost" disabled={!run.i} onClick={() => setRun({ ...run, i: run.i - 1 })}>Back</button>
        <button className="btn" disabled={run.mode === "practice" && pick === null} onClick={() => (lastQ ? finish(run) : setRun({ ...run, i: run.i + 1 }))}>
          {lastQ ? (run.mode === "exam" ? "Finish and mark" : "Finish") : run.mode === "exam" && pick === null ? "Skip" : "Next"}
        </button>
      </div>
      </div>
    </div>
  );
}

function Result({ run, QM, exam, onNew, onRetry }: { run: Run; QM: Record<string, Question>; exam: ExamKey; onNew: () => void; onRetry: (ids: string[]) => void }) {
  const res = run.items.map((it, i) => ({ q: QM[it.id], p: run.picks[i] ?? null }));
  const ok = res.filter((r) => r.p === r.q.answer).length;
  const pct = Math.round((ok / res.length) * 100);
  const by: Record<string, [number, number]> = {};
  res.forEach((r) => { by[r.q.topic] ??= [0, 0]; by[r.q.topic][1]++; if (r.p === r.q.answer) by[r.q.topic][0]++; });
  const wrong = res.filter((r) => r.p !== r.q.answer);
  const show = run.mode === "exam" ? res : wrong;
  return (
    <div className="panel max-w-3xl" aria-live="polite">
      <div className="flex flex-wrap items-center gap-5 mb-4">
        <span className={`text-6xl sm:text-7xl font-extrabold leading-none ${pct >= 80 ? "text-ok" : pct >= 60 ? "text-blued" : "text-bad"}`}>{pct}%</span>
        <div><b>{ok} of {res.length} correct</b><br /><span className="text-sm text-mute">{exam} · {run.topic === "all" ? "All topics" : TOPICS[run.topic]} · {run.mode === "exam" ? "Mock exam" : "Practice"}</span></div>
      </div>
      <div className="grid gap-2.5 mb-5">{Object.entries(by).map(([t, [a, b]]) => <Bar key={t} label={TOPICS[t as TopicKey]} pct={(a / b) * 100} txt={`${a}/${b}`} />)}</div>
      <div className="flex flex-wrap gap-3">
        <button className="btn" onClick={onNew}>{run.mode === "exam" ? "New mock exam" : "New practice"}</button>
        {wrong.length > 0 && <button className="btn-ghost" onClick={() => onRetry(wrong.map((r) => r.q.id))}>Practise the {wrong.length} I missed</button>}
      </div>
      {show.length ? (
        <>
          <h3 className="text-xl font-extrabold mt-6 mb-3">{run.mode === "exam" ? "Review all answers" : "Review what you missed"}</h3>
          <ul className="grid gap-2.5">{show.map((r) => (
            <li key={r.q.id} className={`bg-bg border border-line rounded-xl px-4 py-3 border-l-4 ${r.p === r.q.answer ? "border-ok" : "border-bad"}`}>
              <b>{r.q.question}</b>
              <small className="block text-mute text-sm mt-1">Your answer: {r.p !== null ? r.q.options[r.p] : "none"}{r.p !== r.q.answer ? ` · Correct: ${r.q.options[r.q.answer]}` : ""}</small>
              <small className="block text-mute text-sm mt-1">{r.q.explanation}</small>
            </li>))}</ul>
        </>
      ) : <p className="mt-4">Perfect score. Try a mock exam next.</p>}
    </div>
  );
}
