"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Bar from "@/components/Bar";
import { Spinner } from "@/components/SubmitButton";
import VideoPlayer from "@/components/VideoPlayer";
import { EXAMS, TOPICS, TOPIC_KEYS, type ExamKey, type Question, type TopicKey } from "@/lib/constants";
import { MOCK_SIZES, examSlug, mockMinutes } from "@/lib/exams";
import type { Playable } from "@/lib/video";
import { saveAttempt } from "./actions";

type Mode = "practice" | "exam";
type Topic = "all" | TopicKey;
type Run = { mode: Mode; topic: Topic; items: { id: string; ord: number[] }[]; i: number; picks: (number | null)[]; flags?: boolean[]; done: boolean; deadline: number | null };
type Save = "saving" | "saved" | "error";

const shuffle = <T,>(a: T[]) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const L = "ABCD";
const answered = (r: Run) => r.picks.filter((p) => p !== null && p !== undefined).length;
const storeKey = (exam: ExamKey, kind: string) => `emt-run:${exam}:${kind}`;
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
  const [saved, setSaved] = useState<Run | null>(null); // an unfinished run found on this device
  const [confirm, setConfirm] = useState<null | "quit" | "finish">(null);
  const [showMap, setShowMap] = useState(false);
  const [save, setSave] = useState<Save>("saving");
  const payload = useRef<Parameters<typeof saveAttempt>[0] | null>(null);
  const actions = useRef<HTMLDivElement>(null);
  const key = storeKey(exam, kind);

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
    setRun({ mode, topic: t, items: list.map((q) => ({ id: q.id, ord: shuffle([0, 1, 2, 3]) })), i: 0, picks: [], flags: [], done: false, deadline });
    setSaved(null); setConfirm(null); setShowMap(false);
    window.scrollTo({ top: 0 });
  };

  const send = useCallback((p: Parameters<typeof saveAttempt>[0]) => {
    setSave("saving");
    saveAttempt(p).then((r) => setSave(r.ok ? "saved" : "error"), () => setSave("error"));
  }, []);

  const finish = (r: Run) => {
    setRun({ ...r, done: true });
    setConfirm(null); setShowMap(false);
    const results = r.items.map((it, i) => [it.id, r.picks[i] === QM[it.id].answer ? 1 : 0] as [string, 0 | 1]);
    payload.current = { exam, topic: r.topic, mode: r.mode, results };
    send(payload.current);
    window.scrollTo({ top: 0 });
  };

  // Deep links such as "Practise your weakest topic" start straight away. Otherwise look for an
  // unfinished run on this device and offer to resume it. This runs after hydration because the
  // shuffle is random and localStorage only exists in the browser.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (autoStart) { begin("practice", initialTopic, initialCount); return; }
    try {
      const r = JSON.parse(localStorage.getItem(key) || "null") as Run | null;
      if (r && !r.done && Array.isArray(r.items) && r.items.length && r.items.every((it) => QM[it.id])) { setNow(Date.now()); setSaved(r); }
      else localStorage.removeItem(key);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the run on this device while it is going, so a refresh, a phone call or a closed tab doesn't lose it.
  useEffect(() => {
    try {
      if (run && !run.done) localStorage.setItem(key, JSON.stringify(run));
      else if (run?.done) localStorage.removeItem(key);
    } catch {}
  }, [run, key]);

  const resume = () => {
    if (!saved) return;
    if (saved.deadline && Date.now() >= saved.deadline) finish(saved);
    else { setNow(Date.now()); setRun(saved); }
    setSaved(null);
    window.scrollTo({ top: 0 });
  };
  const discard = () => { try { localStorage.removeItem(key); } catch {} setSaved(null); };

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

  // In practice, once an answer is picked, bring the rationale and the Next button into view (phones).
  const revealed = !!(run && !run.done && run.mode === "practice" && run.picks[run.i] != null);
  useEffect(() => {
    if (!revealed || !actions.current) return;
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    actions.current.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "auto" });
  }, [revealed, run?.i]);

  // ---- Actions shared by the buttons and the keyboard ----
  const choose = (o: number) => {
    if (!run || run.done || (run.mode === "practice" && run.picks[run.i] != null)) return;
    setRun({ ...run, picks: Object.assign([...run.picks], { [run.i]: o }) });
  };
  const go = (i: number) => { if (!run) return; setRun({ ...run, i }); setConfirm(null); window.scrollTo({ top: 0 }); };
  const requestFinish = () => {
    if (!run) return;
    if (run.mode === "exam" && answered(run) < run.items.length) { setConfirm("finish"); return; }
    finish(run);
  };
  const next = () => {
    if (!run) return;
    if (run.mode === "practice" && run.picks[run.i] == null) return;
    if (run.i === run.items.length - 1) requestFinish(); else go(run.i + 1);
  };
  const back = () => { if (run && run.i > 0) go(run.i - 1); };
  const toggleFlag = () => {
    if (!run) return;
    const f = [...(run.flags ?? [])]; f[run.i] = !f[run.i];
    setRun({ ...run, flags: f });
  };
  const leave = () => { try { localStorage.removeItem(key); } catch {} setRun(null); setConfirm(null); };
  const quit = () => { if (run && answered(run) > 0) setConfirm(confirm === "quit" ? null : "quit"); else leave(); };
  // Stop a practice set early but keep what was answered.
  const saveSoFar = () => {
    if (!run) return;
    const keep = run.items.map((it, i) => ({ it, p: run.picks[i] })).filter((x) => x.p != null);
    finish({ ...run, items: keep.map((x) => x.it), picks: keep.map((x) => x.p as number), flags: [] });
  };

  // Keyboard: 1-4 or A-D answer, Enter or Right arrow goes on, Left arrow goes back, F flags, Esc closes.
  const onKey = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    onKey.current = (e) => {
      if (!run || run.done || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      const k = e.key.toLowerCase();
      const n = k.length === 1 ? Math.max("1234".indexOf(k), "abcd".indexOf(k)) : -1;
      if (n >= 0) { e.preventDefault(); choose(run.items[run.i].ord[n]); }
      else if (k === "enter" || k === "arrowright") { if (k === "enter" && t.closest("button, a, summary")) return; e.preventDefault(); next(); }
      else if (k === "arrowleft") { e.preventDefault(); back(); }
      else if (k === "f" && run.mode === "exam") toggleFlag();
      else if (k === "escape") { setConfirm(null); setShowMap(false); }
    };
  });
  useEffect(() => {
    if (!active) return;
    const h = (e: KeyboardEvent) => onKey.current(e);
    addEventListener("keydown", h);
    return () => removeEventListener("keydown", h);
  }, [active]);

  if (!questions.length) return <div className="panel">No {exam} questions are published yet.</div>;

  const resumeCard = saved && (
    <div className="rounded-xl border-2 border-blue bg-soft p-4 mb-5 flex flex-wrap gap-3 items-center justify-between" role="status">
      <p className="leading-snug">
        <b>You have an unfinished {saved.mode === "exam" ? "mock exam" : "practice set"}.</b><br />
        <span className="text-sm text-mute">{answered(saved)} of {saved.items.length} answered
          {saved.deadline ? (now < saved.deadline ? ` · about ${clock(saved.deadline - now)} left` : " · time is up, so it will be marked as it stands") : ""}</span>
      </p>
      <div className="flex gap-2"><button className="btn" onClick={resume}>Resume</button><button className="btn-ghost" onClick={discard}>Discard</button></div>
    </div>
  );

  if (!run) {
    return kind === "mock" ? (
      <div className="panel max-w-2xl">
        {resumeCard}
        <h1 className="text-2xl sm:text-3xl mb-1">{exam} mock exam</h1>
        <p className="text-mute mb-4">Questions are mixed across topics like the real exam. Answers are shown at the end.</p>
        <fieldset className="mb-5">
          <legend className="font-semibold mb-2">Length</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {(sizes.length ? sizes : [questions.length]).map((n) => (
              <button key={n} type="button" aria-pressed={count === n} onClick={() => setCount(n)}
                className={`rounded-xl border-2 px-4 py-3 text-left cursor-pointer motion-safe:transition ${count === n ? "border-blue bg-soft" : "border-line hover:border-mute"} motion-safe:active:scale-[0.98]`}>
                <b className="block text-lg">{n} questions</b><span className="text-sm text-mute">{mockMinutes(n)} minutes{n === 20 ? " · quick check" : n === 100 ? " · full length" : ""}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <ul className="list-disc pl-5 text-[15px] mb-5 grid gap-1">
          <li>About one minute a question. When time runs out, the exam is marked as it stands.</li>
          <li>Skip, flag and come back to any question with the question map. Unanswered questions count as wrong.</li>
          <li>Your place is kept on this device if you leave. Your score and a review of every answer are saved to your progress.</li>
        </ul>
        <button className="btn w-full sm:w-auto" onClick={() => begin("exam", "all", count)}>Start mock exam</button>
      </div>
    ) : (
      <div className="panel max-w-2xl">
        {resumeCard}
        <h1 className="text-2xl sm:text-3xl mb-1">{exam} practice</h1>
        <p className="text-mute mb-4">The answer and the reasoning show after each question.</p>
        <fieldset className="mb-5">
          <legend className="font-semibold mb-2">Topic</legend>
          <div className="grid gap-2 grid-cols-2">
            {(["all", ...TOPIC_KEYS] as Topic[]).map((k) => (
              <button key={k} type="button" aria-pressed={topic === k} onClick={() => setTopic(k)} disabled={!pool(k).length}
                className={`rounded-xl border-2 px-3 py-2.5 text-left leading-tight cursor-pointer disabled:opacity-50 motion-safe:transition ${topic === k ? "border-blue bg-soft" : "border-line hover:border-mute"} motion-safe:active:scale-[0.98]`}>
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
        <button className="btn w-full sm:w-auto" onClick={() => begin("practice", topic, count)}>
          Start practice · {Math.min(count || Infinity, pool(topic).length)} questions
        </button>
      </div>
    );
  }

  if (run.done) {
    return <Result run={run} QM={QM} exam={exam} save={save} onSaveAgain={() => payload.current && send(payload.current)}
      onNew={() => setRun(null)} onRetry={(ids) => begin("practice", run.topic, 0, ids)} />;
  }

  const it = run.items[run.i];
  const q = QM[it.id];
  const pick = run.picks[run.i] ?? null;
  const shown = run.mode === "practice" && pick !== null;
  const lastQ = run.i === run.items.length - 1;
  const left = run.deadline ? run.deadline - now : 0;
  const done = answered(run);
  const unanswered = run.items.length - done;
  const flagged = (run.flags ?? []).filter(Boolean).length;
  const correct = run.items.reduce((c, x, i) => c + (run.picks[i] === QM[x.id].answer ? 1 : 0), 0);
  const isFlagged = !!run.flags?.[run.i];
  const firstGap = run.items.findIndex((_, i) => run.picks[i] == null);

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex justify-between items-center gap-3 text-sm text-mute">
        <span><b className="text-ink">{exam}</b> · {run.mode === "exam" ? "Mock exam" : TOPICS[q.topic]}</span>
        {run.deadline
          ? <span className={`font-bold tabular-nums rounded-md px-2 py-0.5 ${left < 60_000 ? "bg-badbg text-bad" : left < 5 * 60_000 ? "bg-warnbg text-warn" : "text-ink"}`} role="timer" aria-label={`Time left ${clock(left)}`}>{clock(left)}</span>
          : done > 0 ? <span className="tabular-nums" aria-label={`${correct} correct out of ${done}`}><b className="text-ok">{correct}</b> / {done} correct</span> : null}
        <button className="font-semibold text-blued hover:underline cursor-pointer" aria-expanded={confirm === "quit"} onClick={quit}>Quit</button>
      </div>

      {confirm === "quit" && (
        <div role="alertdialog" aria-label="Stop this session?" className="mt-3 rounded-xl border-2 border-line bg-card p-4">
          {run.mode === "exam" ? (
            <>
              <p className="mb-3">Leave this mock exam? It won&apos;t be marked or saved.</p>
              <div className="flex flex-wrap gap-2"><button className="btn-danger" onClick={leave}>Leave without marking</button><button className="btn-ghost" onClick={() => setConfirm(null)}>Keep going</button></div>
            </>
          ) : (
            <>
              <p className="mb-3">Stop here? You can save the {done} answer{done === 1 ? "" : "s"} so far to your progress.</p>
              <div className="flex flex-wrap gap-2">
                <button className="btn" onClick={saveSoFar}>Save {done} and stop</button>
                <button className="btn-ghost" onClick={leave}>Discard</button>
                <button className="btn-ghost" onClick={() => setConfirm(null)}>Keep going</button>
              </div>
            </>
          )}
        </div>
      )}

      <div className="flex items-center gap-3 mt-3 mb-4">
        <div className="flex-1 h-1.5 bg-line rounded-full overflow-hidden" role="progressbar" aria-label="Progress" aria-valuemin={0} aria-valuemax={run.items.length} aria-valuenow={run.mode === "exam" ? done : run.i}>
          <i className="block h-full bg-blue rounded-full motion-safe:transition-[width]" style={{ width: `${((run.mode === "exam" ? done : run.i) / run.items.length) * 100}%` }} />
        </div>
        <span className="text-sm text-mute tabular-nums">{run.i + 1}/{run.items.length}</span>
      </div>

      {run.mode === "exam" && (
        <div className="mb-4">
          <button type="button" onClick={() => setShowMap((m) => !m)} aria-expanded={showMap} aria-controls="qmap"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blued hover:underline cursor-pointer">
            <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" /></svg>
            {showMap ? "Hide question map" : "Question map"}<span className="font-normal text-mute"> · {done} answered{flagged ? ` · ${flagged} flagged` : ""}</span>
          </button>
          {showMap && (
            <div id="qmap" className="panel !p-3 sm:!p-4 mt-2">
              <ol className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1.5">
                {run.items.map((_, i) => {
                  const a = run.picks[i] != null, f = !!run.flags?.[i];
                  return (
                    <li key={i}>
                      <button type="button" onClick={() => { go(i); setShowMap(false); }} aria-current={i === run.i ? "step" : undefined}
                        aria-label={`Question ${i + 1}, ${a ? "answered" : "not answered"}${f ? ", flagged" : ""}`}
                        className={`relative w-full h-11 rounded-lg border-2 text-sm font-semibold tabular-nums cursor-pointer ${i === run.i ? "border-blue ring-2 ring-blue/30" : a ? "border-transparent bg-soft text-blued" : "border-line"}`}>
                        {i + 1}{f && <span aria-hidden className="absolute top-1 right-1 size-2 rounded-full bg-gold" />}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
                <p className="text-xs text-mute">Shaded: answered · Outlined: not yet · Gold dot: flagged</p>
                <button className="btn !min-h-10" onClick={requestFinish}>Finish and mark</button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="panel" aria-live="polite">
        <div className="flex items-start justify-between gap-3 mb-5">
          <p className="text-xl sm:text-[22px] font-semibold leading-snug max-w-[60ch]">{q.question}</p>
          {run.mode === "exam" && (
            <button type="button" onClick={toggleFlag} aria-pressed={isFlagged} title="Flag to come back to this question (F)"
              className={`flex-none inline-flex items-center gap-1 rounded-lg border-2 px-2.5 min-h-10 text-sm font-semibold cursor-pointer ${isFlagged ? "border-gold text-gold bg-warnbg" : "border-line text-mute hover:border-mute"}`}>
              <svg viewBox="0 0 24 24" className="size-4" fill={isFlagged ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} strokeLinejoin="round" aria-hidden><path d="M5 21V4h11l-2 4 2 4H5" /></svg>
              {isFlagged ? "Flagged" : "Flag"}
            </button>
          )}
        </div>
        <div className="grid gap-2.5">
          {it.ord.map((o, k) => {
            let c = "border-line bg-card hover:border-mute";
            if (shown) { c = "border-line bg-card opacity-70"; if (o === q.answer) c = "border-ok bg-okbg"; else if (o === pick) c = "border-bad bg-badbg"; }
            else if (o === pick) c = "border-blue bg-soft";
            return (
              <button key={o} disabled={shown} aria-pressed={o === pick} onClick={() => choose(o)} aria-keyshortcuts={`${k + 1} ${L[k]}`}
                className={`flex gap-3 items-start text-left border-2 rounded-xl px-4 py-3 min-h-13 cursor-pointer disabled:cursor-default motion-safe:transition motion-safe:active:scale-[0.99] ${c}`}>
                <span className={`flex-none size-7 rounded-full grid place-items-center font-extrabold text-sm ${shown && o === q.answer ? "bg-ok text-white" : shown && o === pick ? "bg-bad text-white" : o === pick ? "bg-blue text-white" : "bg-bg border border-line text-mute"}`}>
                  {shown && o === q.answer ? "✓" : shown && o === pick ? "✕" : L[k]}
                </span>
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
        {confirm === "finish" && (
          <div role="alertdialog" aria-label="Finish the exam?" className="mt-5 rounded-xl bg-warnbg p-4">
            <p className="font-semibold mb-3">{unanswered} question{unanswered === 1 ? " is" : "s are"} not answered. Unanswered questions count as wrong.</p>
            <div className="flex flex-wrap gap-2">
              <button className="btn" onClick={() => finish(run)}>Finish and mark now</button>
              {firstGap >= 0 && <button className="btn-ghost" onClick={() => go(firstGap)}>Go to question {firstGap + 1}</button>}
            </div>
          </div>
        )}
        <div ref={actions} className="flex justify-between gap-3 mt-5 scroll-mb-24 sm:scroll-mb-4">
          <button className="btn-ghost" disabled={!run.i} onClick={back}>Back</button>
          <button className="btn" disabled={run.mode === "practice" && pick === null} onClick={next}>
            {lastQ ? (run.mode === "exam" ? "Finish and mark" : "Finish") : run.mode === "exam" && pick === null ? "Skip" : "Next"}
          </button>
        </div>
      </div>
      <p className="text-xs text-mute mt-3 text-center">
        <span className="hidden pointer-fine:inline">Keys: 1–4 or A–D to answer · Enter or → next · ← back{run.mode === "exam" ? " · F flag" : ""}. </span>
        Your place is kept on this device if you leave.
      </p>
    </div>
  );
}

function Result({ run, QM, exam, save, onSaveAgain, onNew, onRetry }: {
  run: Run; QM: Record<string, Question>; exam: ExamKey; save: Save; onSaveAgain: () => void; onNew: () => void; onRetry: (ids: string[]) => void;
}) {
  const res = run.items.map((it, i) => ({ q: QM[it.id], p: run.picks[i] ?? null, f: !!run.flags?.[i], n: i + 1 }));
  const ok = res.filter((r) => r.p === r.q.answer).length;
  const pct = Math.round((ok / Math.max(1, res.length)) * 100);
  const by: Record<string, [number, number]> = {};
  res.forEach((r) => { by[r.q.topic] ??= [0, 0]; by[r.q.topic][1]++; if (r.p === r.q.answer) by[r.q.topic][0]++; });
  const wrong = res.filter((r) => r.p !== r.q.answer);
  const flagged = res.filter((r) => r.f);
  const [view, setView] = useState<"all" | "wrong" | "flagged">(run.mode === "exam" || !wrong.length ? "all" : "wrong");
  const show = view === "wrong" ? wrong : view === "flagged" ? flagged : res;
  const base = `/study/${examSlug(exam)}`;
  const tab = (v: typeof view, label: string, n: number) => (
    <button type="button" aria-pressed={view === v} onClick={() => setView(v)}
      className={`rounded-lg border-2 px-3 min-h-10 text-sm font-semibold cursor-pointer ${view === v ? "border-blue bg-blue text-white" : "border-line"}`}>{label} ({n})</button>
  );
  return (
    <div className="panel max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center gap-5 mb-2">
        <span className={`text-6xl sm:text-7xl font-extrabold leading-none ${pct >= 80 ? "text-ok" : pct >= 60 ? "text-blued" : "text-bad"}`}>{pct}%</span>
        <div><b>{ok} of {res.length} correct</b><br /><span className="text-sm text-mute">{exam} · {run.topic === "all" ? "All topics" : TOPICS[run.topic]} · {run.mode === "exam" ? "Mock exam" : "Practice"}</span></div>
      </div>
      <p className="text-sm mb-5 min-h-6" role="status">
        {save === "saving" ? <span className="inline-flex gap-2 items-center text-mute"><Spinner /> Saving to your progress…</span>
          : save === "saved" ? <span className="text-ok font-semibold">✓ Saved to your progress</span>
          : <span className="text-bad">Couldn&apos;t save this result. Check your connection and <button onClick={onSaveAgain} className="underline font-semibold cursor-pointer">try again</button>.</span>}
      </p>
      <div className="grid gap-2.5 mb-5">{Object.entries(by).map(([t, [a, b]]) => <Bar key={t} label={TOPICS[t as TopicKey]} pct={(a / b) * 100} txt={`${a}/${b}`} />)}</div>
      <div className="flex flex-wrap gap-3">
        <button className="btn" onClick={onNew}>{run.mode === "exam" ? "New mock exam" : "New practice"}</button>
        {wrong.length > 0 && <button className="btn-ghost" onClick={() => onRetry(wrong.map((r) => r.q.id))}>Practise the {wrong.length} I missed</button>}
        <Link className="btn-ghost" href={`${base}/progress`}>See my progress</Link>
      </div>
      {wrong.length === 0 ? <p className="mt-5">Perfect score. Try a mock exam next.</p> : null}
      <h3 className="text-xl mt-6 mb-3">Review answers</h3>
      <div className="flex flex-wrap gap-2 mb-3">
        {tab("all", "All", res.length)}{tab("wrong", "Missed", wrong.length)}{flagged.length > 0 && tab("flagged", "Flagged", flagged.length)}
      </div>
      {!show.length ? <p className="text-mute">Nothing here.</p> : (
        <ul className="grid gap-2.5">{show.map((r) => {
          const right = r.p === r.q.answer;
          return (
            <li key={r.q.id} className={`bg-bg border border-line rounded-xl px-4 py-3 border-l-4 ${right ? "border-l-ok" : "border-l-bad"}`}>
              <span className="text-xs text-mute">Question {r.n} · {TOPICS[r.q.topic]}{r.f ? " · flagged" : ""}</span>
              <b className="block">{r.q.question}</b>
              <small className="block text-sm mt-1">
                <span className={right ? "text-ok" : "text-bad"}>{right ? "✓" : "✕"} Your answer: {r.p !== null ? r.q.options[r.p] : "none"}</span>
                {!right && <span className="text-ok"> · Correct: {r.q.options[r.q.answer]}</span>}
              </small>
              <details className="mt-1 text-sm text-mute"><summary className="cursor-pointer font-semibold text-blued">Why</summary><p className="mt-1">{r.q.explanation}</p></details>
            </li>
          );
        })}</ul>
      )}
    </div>
  );
}
