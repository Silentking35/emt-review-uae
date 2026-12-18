// Bulk question upload: turns spreadsheet rows (CSV or Excel) into questions, with a reason for every row
// that can't be saved. Runs in the browser for the preview and again on the server before anything is saved,
// so the server never trusts what the browser sent.
import { EXAM_KEYS, TOPICS, TOPIC_KEYS, type ExamKey, type TopicKey } from "@/lib/constants";

export const MAX_ROWS = 500;
export const LIMITS = { questionMin: 10, questionMax: 1000, option: 300, explanationMin: 10, explanationMax: 2000 };

// The template's columns, in order. Each column also accepts a few other spellings.
export const COLUMNS = ["Question", "Option A", "Option B", "Option C", "Option D", "Correct answer", "Explanation", "Topic", "Exams"] as const;
type Field = "question" | "a" | "b" | "c" | "d" | "correct" | "explanation" | "topic" | "exams";
const HEADER_ALIASES: Record<Field, string[]> = {
  question: ["question", "question text", "stem"],
  a: ["option a", "a", "choice a", "answer a", "option 1"],
  b: ["option b", "b", "choice b", "answer b", "option 2"],
  c: ["option c", "c", "choice c", "answer c", "option 3"],
  d: ["option d", "d", "choice d", "answer d", "option 4"],
  correct: ["correct answer", "correct", "answer", "correct option", "key", "answer key"],
  explanation: ["explanation", "rationale", "reason", "why"],
  topic: ["topic", "category", "subject"],
  exams: ["exams", "exam", "exam tags", "tags", "applies to"],
};

// Example rows in the template start with this. They are refused so nobody uploads them by mistake.
export const EXAMPLE_PREFIX = "EXAMPLE:";

export type BulkRow = {
  line: number; // spreadsheet row number, header = 1
  question: string;
  options: string[];
  answer: number; // 0-3, or -1 when unreadable
  explanation: string;
  topic: TopicKey | null;
  exams: ExamKey[];
  errors: string[];
  warnings: string[];
};

export type Defaults = { topic: TopicKey | null; exams: ExamKey[] };

const clean = (v: unknown) => (v == null ? "" : String(v)).replace(/\r\n?/g, "\n").replace(/\u00a0/g, " ").trim();
const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
// Used to spot the same question twice: case, spacing and punctuation don't count.
export const fingerprint = (q: string) => key(q);

const TOPIC_LOOKUP: Record<string, TopicKey> = {};
for (const k of TOPIC_KEYS) {
  TOPIC_LOOKUP[k] = k;
  TOPIC_LOOKUP[key(TOPICS[k])] = k;
}
Object.assign(TOPIC_LOOKUP, {
  airway: "air", breathing: "air", respiratory: "air",
  cardiac: "car", cardiology: "car", resuscitation: "car", cpr: "car", cardiovascular: "car",
  trauma: "tra", injuries: "tra",
  medical: "med", "medical emergencies": "med",
  obstetrics: "obp", paediatrics: "obp", pediatrics: "obp", "obstetrics pediatrics": "obp", "ob peds": "obp", "special populations": "obp",
  operations: "ops", ethics: "ops", "operations ethics": "ops", "ems operations": "ops", "medical legal": "ops",
} satisfies Record<string, TopicKey>);

export function parseTopic(v: string): TopicKey | null {
  const k = key(v.replace(/&/g, " "));
  return k ? TOPIC_LOOKUP[k] ?? null : null;
}

// "DOH, DCAS", "DOH/MOH", "all", "MOHAP" ... -> exam keys. Returns null if any part is unknown.
export function parseExams(v: string): ExamKey[] | null {
  const parts = v.toUpperCase().split(/[,;/|+&\s]+/).map((p) => p.trim()).filter(Boolean).filter((p) => p !== "AND");
  if (!parts.length) return [];
  const out = new Set<ExamKey>();
  for (const p of parts) {
    if (p === "ALL" || p === "ANY") EXAM_KEYS.forEach((e) => out.add(e));
    else if (p === "MOHAP") out.add("MOH");
    else if ((EXAM_KEYS as string[]).includes(p)) out.add(p as ExamKey);
    else return null;
  }
  return EXAM_KEYS.filter((e) => out.has(e));
}

// "B", "b)", "2", or the full text of the right option -> 0-3. -1 if it can't be read.
export function parseAnswer(v: string, options: string[]): number {
  const s = v.trim().replace(/^option\s+/i, "").replace(/[).:\s]+$/, "");
  if (/^[A-Da-d]$/.test(s)) return s.toUpperCase().charCodeAt(0) - 65;
  if (/^[1-4]$/.test(s)) return Number(s) - 1;
  const hit = options.findIndex((o) => o && key(o) === key(v));
  return hit;
}

// Small CSV reader: quoted fields, "" escapes, tabs, commas or semicolons, new lines inside quotes.
export function parseCsv(text: string): string[][] {
  text = text.replace(/^\ufeff/, "");
  const firstLine = text.slice(0, text.search(/\r?\n|$/));
  // Tabs win (rows pasted from Excel or Google Sheets), then whichever of ; or , the header uses more.
  const sep = firstLine.includes("\t") ? "\t" : (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += ch;
    } else if (ch === '"' && field === "") quoted = true;
    else if (ch === sep) { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// Finds the header row (within the first 5 rows) and maps each field to a column.
// No header but 7+ columns (e.g. rows pasted from a spreadsheet): the template's column order is assumed.
const FIELDS: Field[] = ["question", "a", "b", "c", "d", "correct", "explanation", "topic", "exams"];
function mapHeader(rows: unknown[][]): { at: number; cols: Partial<Record<Field, number>> } | null {
  for (let r = 0; r < Math.min(rows.length, 5); r++) {
    const cells = rows[r].map((c) => key(clean(c)));
    const cols: Partial<Record<Field, number>> = {};
    (Object.keys(HEADER_ALIASES) as Field[]).forEach((f) => {
      const i = cells.findIndex((c) => HEADER_ALIASES[f].includes(c));
      if (i >= 0) cols[f] = i;
    });
    if (cols.question !== undefined && cols.a !== undefined) return { at: r, cols };
  }
  const first = rows.find((r) => r.some((c) => clean(c)));
  if (first && first.length >= 7) return { at: -1, cols: Object.fromEntries(FIELDS.map((f, i) => [f, i])) };
  return null;
}

// One question's cells in template column order (see COLUMNS), with its row number in the file.
export type RawRow = { line: number; cells: string[] };

// Pulls the question rows out of a sheet, whatever its column order, into template column order.
export function extractRows(grid: unknown[][]): { rows: RawRow[]; fileError?: string } {
  const header = mapHeader(grid);
  if (!header) return { rows: [], fileError: `Couldn't find the header row. The first row should have the column names from the template: ${COLUMNS.join(", ")}.` };
  const missing = (["question", "a", "b", "c", "d", "correct", "explanation"] as Field[]).filter((f) => header.cols[f] === undefined);
  if (missing.length) {
    return { rows: [], fileError: `Missing column${missing.length > 1 ? "s" : ""}: ${missing.map((m) => COLUMNS[FIELDS.indexOf(m)]).join(", ")}. Download the template to see the layout.` };
  }
  const rows: RawRow[] = [];
  for (let r = header.at + 1; r < grid.length; r++) {
    const cells = grid[r] ?? [];
    if (cells.every((c) => !clean(c))) continue; // blank line
    rows.push({ line: r + 1, cells: FIELDS.map((f) => (header.cols[f] === undefined ? "" : clean(cells[header.cols[f]!]))) });
  }
  if (!rows.length) return { rows, fileError: "There are no questions to check." };
  if (rows.length > MAX_ROWS) return { rows: [], fileError: `There are ${rows.length} questions. Upload at most ${MAX_ROWS} at a time; split them into smaller files.` };
  return { rows };
}

// Back to a sheet with the template header, e.g. to send edited rows to the server or download them.
export const toGrid = (rows: RawRow[]): string[][] => [[...COLUMNS], ...rows.map((r) => r.cells)];

export type ParseResult = { rows: BulkRow[]; fileError?: string };

// grid: the sheet as a grid of cells, header included. existing: fingerprints of questions already in the bank.
export function buildRows(grid: unknown[][], defaults: Defaults, existing: Set<string> = new Set()): ParseResult {
  const extracted = extractRows(grid);
  if (extracted.fileError) return { rows: [], fileError: extracted.fileError };
  return checkRows(extracted.rows, defaults, existing);
}

// Checks every row and gives the reasons a row can't be saved.
export function checkRows(raw: RawRow[], defaults: Defaults, existing: Set<string> = new Set()): ParseResult {
  const rows: BulkRow[] = [];
  const seen = new Map<string, number>();
  for (const { line, cells } of raw) {
    const [question, a, b, c, d, correctRaw, explanation, topicRaw, examsRaw] = cells.map(clean);
    const options = [a, b, c, d];
    const errors: string[] = [];
    const warnings: string[] = [];

    if (question.toUpperCase().startsWith(EXAMPLE_PREFIX)) errors.push("This is an example row from the template. Replace it with your own question or delete it.");
    if (question.length < LIMITS.questionMin) errors.push(question ? "Question is too short (10 characters or more)." : "Question is empty.");
    if (question.length > LIMITS.questionMax) errors.push(`Question is too long (${question.length} of ${LIMITS.questionMax} characters).`);
    options.forEach((o, i) => {
      if (!o) errors.push(`Option ${"ABCD"[i]} is empty.`);
      else if (o.length > LIMITS.option) errors.push(`Option ${"ABCD"[i]} is too long (${o.length} of ${LIMITS.option} characters).`);
    });
    const filled = options.filter(Boolean).map(key);
    if (new Set(filled).size < filled.length) errors.push("Two options are the same.");
    const answer = correctRaw ? parseAnswer(correctRaw, options) : -1;
    if (!correctRaw) errors.push("Correct answer is empty. Use A, B, C or D.");
    else if (answer < 0) errors.push(`Correct answer "${correctRaw}" isn't A, B, C or D.`);
    if (explanation.length < LIMITS.explanationMin) errors.push(explanation ? "Explanation is too short (10 characters or more)." : "Explanation is empty.");
    if (explanation.length > LIMITS.explanationMax) errors.push(`Explanation is too long (${explanation.length} of ${LIMITS.explanationMax} characters).`);

    let topic: TopicKey | null = null;
    if (topicRaw) {
      topic = parseTopic(topicRaw);
      if (!topic) errors.push(`Unknown topic "${topicRaw}". Use one of: ${TOPIC_KEYS.map((k) => TOPICS[k]).join("; ")}.`);
    } else if (defaults.topic) topic = defaults.topic;
    else errors.push("Topic is empty. Fill it in or pick a default topic above.");

    let exams: ExamKey[] = [];
    if (examsRaw) {
      const parsed = parseExams(examsRaw);
      if (!parsed) errors.push(`Unknown exam in "${examsRaw}". Use DOH, DCAS, MOH or ALL, separated by commas.`);
      else exams = parsed;
    } else if (defaults.exams.length) exams = defaults.exams;
    else errors.push("Exams is empty. Fill it in or pick default exams above.");

    const fp = fingerprint(question);
    if (question.length >= LIMITS.questionMin) {
      if (seen.has(fp)) errors.push(`Same question as row ${seen.get(fp)}.`);
      else seen.set(fp, line);
      if (existing.has(fp)) errors.push("This question is already in the question bank.");
    }
    if (!topicRaw && topic) warnings.push("Default topic used.");
    if (!examsRaw && exams.length) warnings.push("Default exams used.");

    rows.push({ line, question, options, answer, explanation, topic, exams, errors, warnings });
  }
  if (!rows.length) return { rows, fileError: "There are no questions to check." };
  if (rows.length > MAX_ROWS) return { rows: [], fileError: `There are ${rows.length} questions. Upload at most ${MAX_ROWS} at a time; split them into smaller files.` };
  return { rows };
}
