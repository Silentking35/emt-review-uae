"use client";
import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { EXAM_KEYS, TOPICS, TOPIC_KEYS, type ExamKey, type TopicKey } from "@/lib/constants";
import { checkRows, COLUMNS, extractRows, LIMITS, MAX_ROWS, parseCsv, parseExams, parseTopic, toGrid, type BulkRow, type RawRow } from "@/lib/bulk-questions";
import { saveBulkQuestions, type BulkSaveResult } from "./actions";

const PAGE = 30;
const cellText = (v: unknown) => (v == null ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v));
const C = { question: 0, a: 1, correct: 5, explanation: 6, topic: 7, exams: 8 } as const;

// Reads a CSV or Excel file into a grid of text cells.
async function readFile(file: File): Promise<string[][]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".csv") || name.endsWith(".tsv") || name.endsWith(".txt") || file.type === "text/csv") {
    return parseCsv(await file.text());
  }
  if (name.endsWith(".xlsx")) {
    const { default: readXlsxFile } = await import("read-excel-file/browser");
    const sheets = await readXlsxFile(file);
    const sheet = sheets.find((s) => s.sheet.trim().toLowerCase() === "questions") ?? sheets[0];
    return (sheet?.data ?? []).map((row) => row.map(cellText));
  }
  if (name.endsWith(".xls")) throw new Error("Old .xls files can't be read. In Excel, choose File > Save As > Excel Workbook (.xlsx), or save as CSV.");
  throw new Error("Choose an Excel (.xlsx) or CSV file.");
}

function csvOf(grid: string[][]) {
  return "\ufeff" + grid.map((r) => r.map((c) => (/[",\n\r]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(",")).join("\r\n");
}

type Filter = "all" | "ready" | "problems";

export default function BulkUpload({ isAdmin, existing }: { isAdmin: boolean; existing: string[] }) {
  const existingSet = useMemo(() => new Set(existing), [existing]);
  const inputRef = useRef<HTMLInputElement>(null);
  const reviewRef = useRef<HTMLElement>(null);
  const [raw, setRaw] = useState<RawRow[] | null>(null);
  const [source, setSource] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"file" | "paste">("file");
  const [pasted, setPasted] = useState("");
  const [dragging, setDragging] = useState(false);
  const [topic, setTopic] = useState<TopicKey | "">("");
  const [exams, setExams] = useState<ExamKey[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [limit, setLimit] = useState(PAGE);
  const [editing, setEditing] = useState<number | null>(null);
  const [removed, setRemoved] = useState<{ row: RawRow; at: number }[] | null>(null);
  const [result, setResult] = useState<BulkSaveResult | null>(null);
  const [pending, start] = useTransition();

  const checked = useMemo(() => (raw?.length ? checkRows(raw, { topic: topic || null, exams }, existingSet) : null), [raw, topic, exams, existingSet]);
  const rows = checked?.rows ?? [];
  const good = rows.filter((r) => !r.errors.length).length;
  const bad = rows.length - good;
  // The row being edited stays in view even once it no longer matches the filter.
  const shown = rows.filter((r) => r.line === editing || (filter === "ready" ? !r.errors.length : filter === "problems" ? r.errors.length : true));
  const step = result?.ok ? 4 : raw?.length ? 3 : 2;

  function load(grid: string[][], name: string) {
    const { rows: found, fileError } = extractRows(grid);
    if (fileError) { setLoadError(fileError); return; }
    setRaw(found); setSource(name); setFilter("all"); setLimit(PAGE); setEditing(null); setRemoved(null);
    requestAnimationFrame(() => reviewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function onFile(file: File | undefined) {
    setResult(null); setLoadError("");
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setLoadError("That file is over 5 MB. Split it into smaller files."); return; }
    setLoading(true);
    try { load(await readFile(file), file.name); }
    catch (e) { setLoadError(e instanceof Error ? e.message : "Couldn't read that file."); }
    finally { setLoading(false); if (inputRef.current) inputRef.current.value = ""; }
  }

  function onPaste() {
    setResult(null); setLoadError("");
    if (!pasted.trim()) { setLoadError("Paste some rows first."); return; }
    load(parseCsv(pasted), "Pasted rows");
  }

  function reset() {
    setRaw(null); setSource(""); setLoadError(""); setEditing(null); setRemoved(null); setPasted("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const setCell = (line: number, col: number, value: string) =>
    setRaw((rs) => rs!.map((r) => (r.line === line ? { ...r, cells: r.cells.map((c, i) => (i === col ? value : c)) } : r)));

  function remove(lines: number[]) {
    const set = new Set(lines);
    setRemoved(raw!.flatMap((row, at) => (set.has(row.line) ? [{ row, at }] : [])));
    setRaw((rs) => rs!.filter((r) => !set.has(r.line)));
    if (editing && set.has(editing)) setEditing(null);
  }
  function undo() {
    if (!removed) return;
    setRaw((rs) => { const next = [...rs!]; removed.forEach(({ row, at }) => next.splice(Math.min(at, next.length), 0, row)); return next; });
    setRemoved(null);
  }

  function fixNext() {
    const after = rows.find((r) => r.errors.length && (editing === null || r.line > editing)) ?? rows.find((r) => r.errors.length);
    if (!after) return;
    if (filter === "ready") setFilter("all");
    const idx = (filter === "problems" ? rows.filter((r) => r.errors.length) : rows).findIndex((r) => r.line === after.line);
    if (idx >= limit) setLimit(idx + PAGE);
    setEditing(after.line);
    requestAnimationFrame(() => document.getElementById(`row-${after.line}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  }

  function downloadProblems() {
    const problems = rows.filter((r) => r.errors.length);
    const grid = [[...COLUMNS, "Problems"], ...problems.map((p) => [...raw!.find((r) => r.line === p.line)!.cells, p.errors.join(" ")])];
    const url = URL.createObjectURL(new Blob([csvOf(grid)], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "questions-to-fix.csv" });
    a.click(); URL.revokeObjectURL(url);
  }

  function save(intent: "publish" | "submit" | "draft") {
    if (!raw) return;
    start(async () => {
      const r = await saveBulkQuestions({ grid: toGrid(raw), defaults: { topic: topic || null, exams }, intent, fileName: source });
      setResult(r);
      if (r.ok) { setRaw(null); setEditing(null); setRemoved(null); setPasted(""); }
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  const toggleExam = (e: ExamKey) => setExams((xs) => (xs.includes(e) ? xs.filter((x) => x !== e) : EXAM_KEYS.filter((k) => k === e || xs.includes(k))));

  return (
    <div className="grid gap-6">
      <Stepper step={step} />

      {result?.ok && (
        <section role="status" className="panel border-ok text-center grid gap-3 justify-items-center">
          <p className="text-4xl" aria-hidden>✓</p>
          <h2 className="text-2xl font-bold">
            {result.saved} question{result.saved === 1 ? "" : "s"} {result.status === "pending" ? "sent for review" : result.status === "published" ? "published" : "saved as drafts"}
          </h2>
          {result.skipped > 0 && <p className="text-mute">{result.skipped} row{result.skipped === 1 ? " was" : "s were"} skipped because of problems.</p>}
          <div className="flex flex-wrap gap-3 justify-center">
            <button className="btn" onClick={() => setResult(null)}>Upload more</button>
            <Link className="btn-ghost" href="/instructor">See your questions</Link>
            {isAdmin && result.status !== "published" && <Link className="btn-ghost" href="/admin">Review queue</Link>}
          </div>
        </section>
      )}
      {result && !result.ok && <p role="alert" className="rounded-lg px-4 py-3 bg-badbg text-bad text-[15px]">{result.error}</p>}

      {!raw && !result?.ok && (
        <section className="panel grid gap-6">
          <div className="grid gap-2">
            <h2 className="text-xl font-bold">Get the template</h2>
            <p className="text-mute text-[15px]">One question per row. The Excel template has drop-down lists and an Instructions sheet. Delete the two example rows before uploading.</p>
            <div className="flex flex-wrap gap-3">
              <a className="btn-ghost" href="/templates/emt-questions-template.xlsx" download>Excel template</a>
              <a className="btn-ghost" href="/templates/emt-questions-template.csv" download>CSV template</a>
            </div>
            <details className="text-[15px]">
              <summary className="cursor-pointer text-blued font-semibold">What goes in each column</summary>
              <ul className="mt-2 grid gap-1 text-mute list-disc pl-5">
                <li><b className="text-ink">Question</b>: 10 to 1,000 characters.</li>
                <li><b className="text-ink">Option A to D</b>: all four, up to 300 characters each, no two the same.</li>
                <li><b className="text-ink">Correct answer</b>: A, B, C or D.</li>
                <li><b className="text-ink">Explanation</b>: why the answer is right, 10 to 2,000 characters.</li>
                <li><b className="text-ink">Topic</b>: {TOPIC_KEYS.map((k) => TOPICS[k]).join("; ")}.</li>
                <li><b className="text-ink">Exams</b>: DOH, DCAS, MOH, several separated by commas, or ALL.</li>
              </ul>
            </details>
          </div>

          <div className="grid gap-3">
            <div className="flex flex-wrap justify-between items-center gap-3">
              <h2 className="text-xl font-bold">Add your questions</h2>
              <div role="tablist" aria-label="How to add questions" className="inline-flex rounded-lg border border-line p-1 text-sm font-semibold">
                {(["file", "paste"] as const).map((m) => (
                  <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setLoadError(""); }}
                    className={`px-3 py-1.5 rounded-md cursor-pointer ${mode === m ? "bg-blue text-white" : "text-mute"}`}>{m === "file" ? "Upload a file" : "Paste from Excel"}</button>
                ))}
              </div>
            </div>

            {mode === "file" ? (
              <label
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); onFile(e.dataTransfer.files?.[0]); }}
                className={`grid place-items-center gap-2 text-center rounded-2xl border-2 border-dashed p-8 sm:p-12 cursor-pointer motion-safe:transition-colors ${dragging ? "border-blue bg-blue/5" : "border-line hover:border-blued"}`}>
                <span className="text-3xl" aria-hidden>⇪</span>
                <span className="font-semibold text-lg">{loading ? "Reading your file…" : dragging ? "Drop it here" : "Drop your Excel or CSV file here"}</span>
                <span className="text-mute text-sm">or <span className="text-blued underline">choose a file</span> · .xlsx or .csv · up to {MAX_ROWS} questions</span>
                <input ref={inputRef} type="file" className="sr-only" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={(e) => onFile(e.target.files?.[0])} />
              </label>
            ) : (
              <div className="grid gap-2">
                <label className="field">Copy the rows in Excel or Google Sheets (with or without the header row) and paste them here
                  <textarea className="input min-h-40 font-mono text-sm" value={pasted} onChange={(e) => setPasted(e.target.value)}
                    placeholder={COLUMNS.join("\t")} />
                </label>
                <div><button className="btn" onClick={onPaste} disabled={!pasted.trim()}>Check these rows</button></div>
              </div>
            )}
            {loadError && <p role="alert" className="rounded-lg px-4 py-3 bg-badbg text-bad text-[15px]">{loadError}</p>}
          </div>
        </section>
      )}

      {raw && rows.length > 0 && (
        <section ref={reviewRef} className="panel grid gap-4 scroll-mt-4" aria-labelledby="review-h">
          <div className="flex flex-wrap justify-between gap-3 items-start">
            <div>
              <h2 id="review-h" className="text-xl font-bold">Review and fix</h2>
              <p className="text-mute text-sm">{source} · {rows.length} question{rows.length === 1 ? "" : "s"}. Click any question to edit it here; no need to upload again.</p>
            </div>
            <button className="btn-ghost" onClick={reset}>Start over</button>
          </div>

          <div className="h-2 rounded-full bg-line overflow-hidden" aria-hidden>
            <div className="h-full bg-ok motion-safe:transition-all" style={{ width: `${(good / rows.length) * 100}%` }} />
          </div>

          <details className="text-[15px] rounded-xl border border-line px-4 py-3" open={raw.some((x) => !x.cells[C.topic] || !x.cells[C.exams])}>
            <summary className="cursor-pointer font-semibold">Defaults for empty Topic or Exams cells{topic || exams.length ? `: ${[topic && TOPICS[topic], exams.join(", ")].filter(Boolean).join(" · ")}` : ""}</summary>
            <div className="flex flex-wrap gap-6 items-end mt-3">
              <label className="field">Default topic
                <select className="input" value={topic} onChange={(e) => setTopic(e.target.value as TopicKey | "")}>
                  <option value="">None</option>
                  {TOPIC_KEYS.map((k) => <option key={k} value={k}>{TOPICS[k]}</option>)}
                </select>
              </label>
              <fieldset className="field"><legend className="mb-1">Default exams</legend>
                <div className="flex gap-4 min-h-11 items-center text-ink">
                  {EXAM_KEYS.map((e) => (
                    <label key={e} className="flex items-center gap-2"><input type="checkbox" checked={exams.includes(e)} onChange={() => toggleExam(e)} className="size-5 accent-blue" />{e}</label>
                  ))}
                </div>
              </fieldset>
            </div>
          </details>

          <div className="flex flex-wrap gap-2 items-center">
            {([["all", `All ${rows.length}`], ["ready", `Ready ${good}`], ["problems", `Problems ${bad}`]] as [Filter, string][]).map(([f, label]) => (
              <button key={f} aria-pressed={filter === f} onClick={() => { setFilter(f); setLimit(PAGE); }}
                className={`px-3 py-1.5 rounded-full text-sm font-semibold border cursor-pointer ${filter === f ? (f === "problems" ? "bg-bad text-white border-bad" : f === "ready" ? "bg-ok text-white border-ok" : "bg-blue text-white border-blue") : "border-line"}`}>{label}</button>
            ))}
            {bad > 0 && (
              <span className="flex flex-wrap gap-x-4 gap-y-1 ml-auto text-sm">
                <button className="text-blued underline cursor-pointer" onClick={fixNext}>Fix next problem</button>
                <button className="text-blued underline cursor-pointer" onClick={downloadProblems}>Download problem rows</button>
                <button className="text-bad underline cursor-pointer" onClick={() => remove(rows.filter((r) => r.errors.length).map((r) => r.line))}>Remove all {bad} problem rows</button>
              </span>
            )}
          </div>

          {removed && (
            <p role="status" className="rounded-lg px-4 py-2 bg-line/60 text-[15px] flex flex-wrap gap-3 items-center">
              Removed {removed.length === 1 ? `row ${removed[0].row.line}` : `${removed.length} rows`}.
              <button className="text-blued underline font-semibold cursor-pointer" onClick={undo}>Undo</button>
            </p>
          )}

          {!shown.length ? <p className="text-mute py-4 text-center">{filter === "problems" ? "No problems left. Everything is ready to save." : "Nothing here."}</p> : (
            <ol className="grid gap-2">
              {shown.slice(0, limit).map((r) => (
                <RowCard key={r.line} r={r} cells={raw.find((x) => x.line === r.line)!.cells} open={editing === r.line}
                  onOpen={() => setEditing(editing === r.line ? null : r.line)} onRemove={() => remove([r.line])}
                  onChange={(col, v) => setCell(r.line, col, v)} defaults={{ topic, exams }} />
              ))}
            </ol>
          )}
          {shown.length > limit && <button className="btn-ghost justify-self-center" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, shown.length - limit)} more of {shown.length - limit}</button>}

          <div className="sticky bottom-0 -mx-5 sm:-mx-7 -mb-5 sm:-mb-7 px-5 sm:px-7 py-4 bg-card border-t border-line rounded-b-2xl flex flex-wrap gap-3 items-center">
            <p className="text-[15px] w-full sm:w-auto sm:mr-auto" aria-live="polite">
              <b className="text-ok">{good} ready</b>{bad > 0 && <> · <b className="text-bad">{bad} need fixing</b> <span className="text-mute">(skipped if not fixed)</span></>}
            </p>
            <button className="btn-ghost flex-1 sm:flex-none" disabled={pending || !good} onClick={() => save("draft")}>Save as drafts</button>
            <button className="btn flex-1 sm:flex-none" disabled={pending || !good} onClick={() => save(isAdmin ? "publish" : "submit")}>
              {pending ? `Saving ${good}…` : isAdmin ? `Publish ${good}` : `Send ${good} for review`}
            </button>
          </div>
        </section>
      )}
      {raw && !raw.length && (
        <p className="panel text-center text-mute">All rows removed. <button className="text-blued underline cursor-pointer" onClick={removed ? undo : reset}>{removed ? "Undo" : "Start over"}</button></p>
      )}
    </div>
  );
}

function Stepper({ step }: { step: number }) {
  const steps = ["Template", "Add questions", "Review and fix", "Saved"];
  return (
    <ol className="flex flex-wrap gap-x-2 gap-y-2 text-sm" aria-label="Steps">
      {steps.map((s, i) => {
        const n = i + 1, done = n < step, now = n === step;
        return (
          <li key={s} aria-current={now ? "step" : undefined} className={`flex items-center gap-2 ${now ? "font-semibold text-ink" : "text-mute"}`}>
            <span className={`grid place-items-center size-7 rounded-full border-2 text-xs font-bold ${done ? "bg-ok border-ok text-white" : now ? "border-blue text-blue" : "border-line"}`}>{done ? "✓" : n}</span>
            {s}{n < steps.length && <span className="text-line mx-1" aria-hidden>—</span>}
          </li>
        );
      })}
    </ol>
  );
}

function RowCard({ r, cells, open, onOpen, onRemove, onChange, defaults }: {
  r: BulkRow; cells: string[]; open: boolean; onOpen: () => void; onRemove: () => void;
  onChange: (col: number, v: string) => void; defaults: { topic: TopicKey | ""; exams: ExamKey[] };
}) {
  const ok = !r.errors.length;
  const cellTopic = parseTopic(cells[C.topic]);
  const cellExams = parseExams(cells[C.exams]) ?? [];
  const setExam = (e: ExamKey) => {
    const next = cellExams.includes(e) ? cellExams.filter((x) => x !== e) : EXAM_KEYS.filter((k) => k === e || cellExams.includes(k));
    onChange(C.exams, next.join(", "));
  };
  return (
    <li id={`row-${r.line}`} className={`border rounded-xl text-[15px] scroll-mt-24 ${ok ? "border-line" : "border-bad"} ${open ? "ring-2 ring-blue/30" : ""}`}>
      <div className="p-3">
        <div className="flex flex-wrap gap-x-2 gap-y-1 text-sm mb-1 items-center">
          <span className={`rounded px-2 font-semibold ${ok ? "bg-okbg text-ok" : "bg-badbg text-bad"}`}>{ok ? "Ready" : `${r.errors.length} to fix`}</span>
          <span className="text-mute">Row {r.line}{r.topic ? ` · ${TOPICS[r.topic]}` : ""}{r.exams.length ? ` · ${r.exams.join(", ")}` : ""}</span>
          <span className="ml-auto flex gap-4">
            <button className="text-blued underline cursor-pointer" onClick={onOpen}>{open ? "Done" : ok ? "Edit" : "Fix"}</button>
            <button className="text-mute underline cursor-pointer" onClick={onRemove} aria-label={`Remove row ${r.line}`}>Remove</button>
          </span>
        </div>
        <button className="w-full text-left cursor-pointer" onClick={onOpen} aria-expanded={open}>
          <span className="font-semibold block whitespace-pre-line">{r.question || <span className="text-mute italic">No question</span>}</span>
          {!open && r.answer >= 0 && r.options[r.answer] && (
            <span className="block mt-1 text-sm text-mute">Answer: <span className="text-ok font-semibold">{"ABCD"[r.answer]}. {r.options[r.answer]}</span></span>
          )}
          {!open && !ok && <span className="block mt-1 text-sm text-bad">{r.errors[0]}{r.errors.length > 1 ? ` (+${r.errors.length - 1} more)` : ""}</span>}
        </button>
      </div>

      {open && (
        <div className="border-t border-line p-3 grid gap-3 bg-soft">
          {!ok && <ul className="text-sm text-bad list-disc pl-5" aria-live="polite">{r.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
          <label className="field"><span className="flex justify-between">Question<span className="text-xs tabular-nums">{cells[C.question].length}/{LIMITS.questionMax}</span></span>
            <textarea className="input min-h-20" value={cells[C.question]} onChange={(e) => onChange(C.question, e.target.value)} autoFocus />
          </label>
          <fieldset className="grid gap-2"><legend className="text-sm text-mute mb-1">Options (tick the correct one)</legend>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex gap-3 items-center">
                <input type="radio" name={`ans-${r.line}`} checked={r.answer === i} onChange={() => onChange(C.correct, "ABCD"[i])}
                  aria-label={`Option ${"ABCD"[i]} is correct`} className="size-5 accent-blue flex-none" />
                <input className="input" value={cells[C.a + i]} onChange={(e) => onChange(C.a + i, e.target.value)} placeholder={`Option ${"ABCD"[i]}`} />
              </div>
            ))}
          </fieldset>
          <label className="field">Explanation
            <textarea className="input min-h-20" value={cells[C.explanation]} onChange={(e) => onChange(C.explanation, e.target.value)} />
          </label>
          <div className="flex flex-wrap gap-6 items-end">
            <label className="field">Topic
              <select className="input" value={cellTopic ?? ""} onChange={(e) => onChange(C.topic, e.target.value ? TOPICS[e.target.value as TopicKey] : "")}>
                <option value="">{defaults.topic ? `Default (${TOPICS[defaults.topic]})` : "Choose a topic"}</option>
                {TOPIC_KEYS.map((k) => <option key={k} value={k}>{TOPICS[k]}</option>)}
              </select>
            </label>
            <fieldset className="field"><legend className="mb-1">Exams{!cells[C.exams] && defaults.exams.length ? ` (default: ${defaults.exams.join(", ")})` : ""}</legend>
              <div className="flex gap-4 min-h-11 items-center text-ink">
                {EXAM_KEYS.map((e) => (
                  <label key={e} className="flex items-center gap-2"><input type="checkbox" checked={cellExams.includes(e)} onChange={() => setExam(e)} className="size-5 accent-blue" />{e}</label>
                ))}
              </div>
            </fieldset>
          </div>
          <div><button className="btn" onClick={onOpen}>Done</button></div>
        </div>
      )}
    </li>
  );
}
