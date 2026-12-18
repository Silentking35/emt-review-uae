"use server";
import { getViewer } from "@/lib/auth";
import { EXAM_KEYS, TOPIC_KEYS } from "@/lib/constants";
import { logActivity } from "@/lib/activity";

export async function saveAttempt(input: { exam: string; topic: string; mode: string; results: [string, 0 | 1][] }) {
  const { supabase, user, hasAccess } = await getViewer();
  if (!user || !hasAccess) return { ok: false };
  if (!EXAM_KEYS.includes(input.exam as never) || !(input.topic === "all" || TOPIC_KEYS.includes(input.topic as never))) return { ok: false };
  const results = input.results.slice(0, 300).map(([id, ok]) => [String(id).slice(0, 40), ok ? 1 : 0]);
  const score = results.filter((r) => r[1]).length;
  const { error } = await supabase.from("attempts").insert({
    user_id: user.id, exam: input.exam, topic: input.topic, mode: input.mode === "exam" ? "exam" : "practice",
    score, total: results.length, results,
  });
  if (!error) {
    const mode = input.mode === "exam" ? "mock examination" : "practice set";
    logActivity({ actorId: user.id, category: "study", action: `completed ${mode}`, targetType: "exam", targetId: input.exam,
      detail: `Topic: ${input.topic === "all" ? "all topics" : input.topic} · Score ${score}/${results.length} (${Math.round((score / Math.max(1, results.length)) * 100)}%)` });
  }
  return { ok: !error };
}
