"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { logAdmin } from "@/lib/audit";
import { buildRows, fingerprint, MAX_ROWS } from "@/lib/bulk-questions";
import { EXAM_KEYS, TOPIC_KEYS, type ExamKey, type TopicKey } from "@/lib/constants";
import { createAdminClient } from "@/lib/supabase/admin";

export type BulkSaveResult = { ok: true; saved: number; skipped: number; status: string } | { ok: false; error: string };

// Saves the rows of an uploaded sheet. The browser sends the raw cells; every row is checked again here.
export async function saveBulkQuestions(input: {
  grid: string[][];
  defaults: { topic: string | null; exams: string[] };
  intent: "publish" | "submit" | "draft";
  fileName: string;
}): Promise<BulkSaveResult> {
  const { supabase, profile } = await requireRole(["instructor", "admin"]);
  const isAdmin = profile!.role === "admin";
  if (!Array.isArray(input?.grid) || input.grid.length > MAX_ROWS + 10) return { ok: false, error: `Upload at most ${MAX_ROWS} questions at a time.` };
  const grid = input.grid.map((r) => (Array.isArray(r) ? r.slice(0, 40).map((c) => String(c ?? "").slice(0, 5000)) : []));
  const defaults = {
    topic: TOPIC_KEYS.includes(input.defaults?.topic as TopicKey) ? (input.defaults.topic as TopicKey) : null,
    exams: (input.defaults?.exams ?? []).filter((e): e is ExamKey => EXAM_KEYS.includes(e as ExamKey)),
  };
  const status = input.intent === "publish" && isAdmin ? "published" : input.intent === "draft" ? "draft" : isAdmin ? "draft" : "pending";

  // Questions already in the bank (everything this user can see), so the same question isn't added twice.
  const { data: existingRows, error: readErr } = await supabase.from("questions").select("question").neq("status", "rejected").limit(20000);
  if (readErr) return { ok: false, error: "Couldn't check the question bank. Try again." };
  const existing = new Set((existingRows ?? []).map((q) => fingerprint(q.question)));

  const { rows, fileError } = buildRows(grid, defaults, existing);
  if (fileError) return { ok: false, error: fileError };
  const good = rows.filter((r) => !r.errors.length);
  if (!good.length) return { ok: false, error: "No row is ready to save. Fix the rows marked in red and upload again." };

  // One insert, so either every valid row is saved or none is.
  const { error } = await supabase.from("questions").insert(good.map((r) => ({
    topic: r.topic!, exams: r.exams, question: r.question, options: r.options, answer: r.answer, explanation: r.explanation, status, author_id: profile!.id,
  })));
  if (error) return { ok: false, error: `Nothing was saved: ${error.message}` };

  // Activity log. Instructors can't write the log themselves, so the server writes it with the service key.
  try {
    const exams = EXAM_KEYS.filter((e) => good.some((r) => r.exams.includes(e))).join("/");
    const fileName = String(input.fileName || "file").replace(/[^\w .()-]+/g, "_").slice(0, 80);
    await logAdmin(createAdminClient(), profile!.id, "bulk upload", "questions", `${good.length} questions`,
      `${good.length} saved as ${status}, ${rows.length - good.length} skipped, exams ${exams}, from ${fileName}`);
  } catch { /* logging is best effort */ }

  revalidatePath("/instructor");
  revalidatePath("/admin");
  revalidatePath("/admin/log");
  return { ok: true, saved: good.length, skipped: rows.length - good.length, status };
}
