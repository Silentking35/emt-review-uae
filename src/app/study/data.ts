import "server-only";
import { cache } from "react";
import { getViewer } from "@/lib/auth";
import type { ExamKey, Question, TopicKey } from "@/lib/constants";
import { VIDEO_COLUMNS, type Playable, type Video } from "@/lib/video";
import { toPlayable } from "@/lib/videos-server";
import type { Attempt } from "./progress";

// Published questions for one exam. cache(): layout and page share one fetch per request.
export const getExamQuestions = cache(async (exam: ExamKey) => {
  const { supabase } = await getViewer();
  const { data } = await supabase.from("questions").select("id, topic, exams, question, options, answer, explanation").eq("status", "published").contains("exams", [exam]);
  return (data ?? []) as Question[];
});

// The student's saved quizzes for one exam, newest first, and the topic of every question they cover.
export const getExamAttempts = cache(async (exam: ExamKey) => {
  const { supabase, profile } = await getViewer();
  const { data } = await supabase.from("attempts").select("id, exam, topic, mode, score, total, results, created_at").eq("user_id", profile!.id).eq("exam", exam).order("created_at", { ascending: false }).limit(200);
  const attempts = (data ?? []) as Attempt[];
  const ids = [...new Set(attempts.flatMap((a) => (a.results ?? []).map((r) => r[0])))];
  const { data: qs } = ids.length ? await supabase.from("questions").select("id, topic").in("id", ids) : { data: [] };
  const topicOf: Record<string, TopicKey> = Object.fromEntries((qs ?? []).map((q) => [q.id, q.topic]));
  return { attempts, topicOf };
});

// One video per question (the newest), shown under its explanation in practice mode.
export async function getQuestionVideos() {
  const { supabase } = await getViewer();
  const { data } = await supabase.from("videos").select(VIDEO_COLUMNS).eq("status", "published").not("question_id", "is", null).order("updated_at", { ascending: false }).returns<Video[]>();
  const rows = data ?? [];
  const playable = await toPlayable(supabase, rows);
  const videos: Record<string, Playable> = {};
  for (const v of rows) if (v.question_id && !videos[v.question_id]) videos[v.question_id] = playable[v.id];
  return videos;
}
