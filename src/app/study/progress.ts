import { TOPIC_KEYS, type ExamKey, type TopicKey } from "@/lib/constants";

export type Attempt = { id: string; exam: ExamKey; topic: string; mode: string; score: number; total: number; results: [string, number][]; created_at: string };

// Progress for one exam from its saved attempts (newest first) and each question's topic.
export function examStats(attempts: Attempt[], topicOf: Record<string, TopicKey>) {
  const answers = attempts.flatMap((a) => a.results || []);
  const last = answers.slice(0, 50);
  const ready = last.length ? Math.round((last.filter((r) => r[1]).length / last.length) * 100) : null;
  const by: Partial<Record<TopicKey, [number, number]>> = {};
  for (const [id, ok] of answers) {
    const t = topicOf[id];
    if (!t) continue;
    const v = (by[t] ??= [0, 0]);
    v[1]++;
    if (ok) v[0]++;
  }
  const weak = TOPIC_KEYS.filter((t) => (by[t]?.[1] ?? 0) >= 3).sort((a, b) => by[a]![0] / by[a]![1] - by[b]![0] / by[b]![1])[0] ?? null;
  const mocks = attempts.filter((a) => a.mode === "exam");
  const best = mocks.length ? Math.max(...mocks.map((a) => Math.round((a.score / Math.max(1, a.total)) * 100))) : null;
  return { answered: answers.length, lastCount: last.length, ready, by, weak, mocks, best, quizzes: attempts.length };
}
