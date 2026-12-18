"use client";
import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { EXAM_KEYS, TOPICS, TOPIC_KEYS, type ExamKey, type TopicKey } from "@/lib/constants";
import { buildRows, MAX_ROWS, parseCsv, type BulkRow } from "@/lib/bulk-questions";
import { saveBulkQuestions, type BulkSaveResult } from "./actions";

const cellText = (v: unknown) => (v == null ? "" : v instanceof Date ? v.toISOString().slice(0, 10) : String(v));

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

export default function BulkUpload({ isAdmin, existing }: { isAdmin: boolean; existing: string[] }) {
  const existingSet = useMemo(() => new Set(existing), [existing]);
  const inputRef = useRef<HTMLInputElement>(null);
  const [grid, setGrid] = useState<string[][] | null>(null);
  const [fileName, setFileName] = useState("");
  const [readError, setReadError] = useState("");
  const [topic, setTopic] = useState<TopicKey | "">("");
  const [exams, setExams] = useState<ExamKey[]>([]);
  const [onlyProblems, setOnlyProblems] = useState(false);
  const [result, setResult] = useState<BulkSaveResult | null>(null);
  const [pending, start] = useTransition();

  const parsed = useMemo(() => (grid ? buildRows(grid, { topic: topic || null, exams }, existingSet) : null), [grid, topic, exams, existingSet]);
  const rows = parsed?.rows ?? [];
  const good = rows.filter((r) => !r.errors.length).length;
  const bad = rows.length - good;
  const shown = onlyProblems ? rows.filter((r) => r.errors.length) : rows;

  async function onFile(file: File | undefined) {
    setResult(null); setReadError(""); setGrid(null); setOnlyProblems(false);
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setReadError("That file is over 5 MB. Split it into smaller files."); return; }
    setFileName(file.name);
    try { setGrid(await readFile(file)); }
    catch (e) { setReadError(e instanceof Error ? e.message : "Couldn't read that file."); }
  }

  function reset() {
    setGrid(null); setFileName(""); setReadError(""); setOnlyProblems(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  function save(intent: "publish" | "submit" | "draft") {
    if (!grid) return;
    start(async () => {
      const r = await saveBulkQuestions({ grid, defaults: { topic: topic || null, exams }, intent, fileName });
      setResult(r);
      if (r.ok) reset();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  const toggleExam = (e: ExamKey) => setExams((xs) => (xs.includes(e) ? xs.filter((x) => x !== e) : EXAM_KEYS.filter((k) => k === e || xs.includes(k))));

  return (
    <div className="grid gap-6">
      {result && (
        <p role="status" className={`rounded-lg px-4 py-3 text-[15px] ${result.ok ? "bg-okbg text-ok" : "bg-badbg text-bad"}`}>
          {result.ok
            ? <>Saved {result.saved} question{result.saved === 1 ? "" : "s"} as {result.status === "pending" ? "sent for review" : result.status}{result.skipped ? `, skipped ${result.skipped} with problems` : ""}. <Link href="/instructor" className="underline font-semibold">See your questions</Link></>
            : result.error}
        </p>
      )}

      <section className="panel grid gap-5">
        <div>
          <h2 className="text-xl font-bold mb-1">1. Get the template</h2>
          <p className="text-mute text-[15px] mb-3">Fill in one question per row. The Excel template has drop-down lists for the answer, topic and exams, and an Instructions sheet. Delete the two example rows before you upload.</p>
          <div className="flex flex-wrap gap-3">
            <a className="btn-ghost" href="/templates/emt-questions-template.xlsx" download>Download Excel template</a>
            <a className="btn-ghost" href="/templates/emt-questions-template.csv" download>Download CSV template</a>
          </div>
          <details className="mt-3 text-[15px]">
            <summary className="cursor-pointer text-blued font-semibold">Column guide</summary>
            <ul className="mt-2 grid gap-1 text-mute list-disc pl-5">
              <li><b className="text-ink">Question</b>: 10 to 1,000 characters.</li>
              <li><b className="text-ink">Option A to D</b>: all four filled in, up to 300 characters each, no two the same.</li>
              <li><b className="text-ink">Correct answer</b>: A, B, C or D.</li>
              <li><b className="text-ink">Explanation</b>: why the answer is right, 10 to 2,000 characters.</li>
              <li><b className="text-ink">Topic</b>: {TOPIC_KEYS.map((k) => TOPICS[k]).join("; ")}.</li>
              <li><b className="text-ink">Exams</b>: DOH, DCAS, MOH, several separated by commas, or ALL.</li>
              <li>Topic and Exams can be left empty if you pick defaults below. At most {MAX_ROWS} questions per file.</li>
            </ul>
          </details>
        </div>

        <div>
          <h2 className="text-xl font-bold mb-1">2. Defaults for empty cells (optional)</h2>
          <p className="text-mute text-[15px] mb-3">Used only where a row leaves Topic or Exams empty. A value in the file always wins.</p>
          <div className="flex flex-wrap gap-6 items-end">
            <label className="field">Default topic
              <select className="input" value={topic} onChange={(e) => setTopic(e.target.value as TopicKey | "")}>
                <option value="">None (use the Topic column)</option>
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
        </div>

        <div>
          <h2 className="text-xl font-bold mb-1">3. Choose your file</h2>
          <label className="field max-w-md">Excel (.xlsx) or CSV file
            <input ref={inputRef} type="file" className="input py-2" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
          {readError && <p role="alert" className="mt-3 rounded-lg px-4 py-3 bg-badbg text-bad text-[15px]">{readError}</p>}
          {parsed?.fileError && <p role="alert" className="mt-3 rounded-lg px-4 py-3 bg-badbg text-bad text-[15px]">{parsed.fileError}</p>}
        </div>
      </section>

      {rows.length > 0 && !parsed?.fileError && (
        <section className="panel grid gap-4" aria-labelledby="preview-h">
          <div className="flex flex-wrap justify-between gap-3 items-baseline">
            <h2 id="preview-h" className="text-xl font-bold">4. Check and save</h2>
            <p className="text-[15px]" aria-live="polite">
              <span className="text-mute">{fileName}: </span>
              <b className="text-ok">{good} ready</b>{bad > 0 && <>, <b className="text-bad">{bad} with problems</b></>}
            </p>
          </div>
          {bad > 0 && (
            <div className="flex flex-wrap gap-4 items-center text-[15px]">
              <p className="text-mute">Rows with problems are skipped. Fix them in your file and upload it again, or save the ready ones now.</p>
              <label className="flex items-center gap-2"><input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} className="size-5 accent-blue" />Show only problems</label>
            </div>
          )}
          <ol className="grid gap-2">
            {shown.map((r) => <PreviewRow key={r.line} r={r} />)}
          </ol>
          <div className="flex flex-wrap gap-3 pt-2 border-t border-line">
            {isAdmin
              ? <button className="btn" disabled={pending || !good} onClick={() => save("publish")}>{pending ? "Saving…" : `Publish ${good} question${good === 1 ? "" : "s"}`}</button>
              : <button className="btn" disabled={pending || !good} onClick={() => save("submit")}>{pending ? "Saving…" : `Send ${good} for review`}</button>}
            <button className="btn-ghost" disabled={pending || !good} onClick={() => save("draft")}>Save {good} as drafts</button>
            <button className="btn-ghost" disabled={pending} onClick={reset}>Cancel</button>
          </div>
        </section>
      )}
    </div>
  );
}

function PreviewRow({ r }: { r: BulkRow }) {
  const ok = !r.errors.length;
  return (
    <li className={`border rounded-xl p-3 text-[15px] ${ok ? "border-line" : "border-bad bg-badbg/40"}`}>
      <div className="flex flex-wrap justify-between gap-2 text-sm mb-1">
        <span className="text-mute">Row {r.line}{r.topic ? ` · ${TOPICS[r.topic]}` : ""}{r.exams.length ? ` · ${r.exams.join(", ")}` : ""}</span>
        <span className={`rounded px-2 font-semibold ${ok ? "bg-okbg text-ok" : "bg-badbg text-bad"}`}>{ok ? "Ready" : "Problem"}</span>
      </div>
      <p className="font-semibold whitespace-pre-line">{r.question || <span className="text-mute italic">No question</span>}</p>
      <ul className="mt-1 grid gap-0.5 sm:grid-cols-2">
        {r.options.map((o, i) => (
          <li key={i} className={i === r.answer ? "text-ok font-semibold" : "text-mute"}>{"ABCD"[i]}. {o || "—"}{i === r.answer && " ✓"}</li>
        ))}
      </ul>
      {r.explanation && <p className="mt-1 text-sm text-mute line-clamp-2">{r.explanation}</p>}
      {!ok && <ul className="mt-2 text-sm text-bad list-disc pl-5">{r.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
    </li>
  );
}
