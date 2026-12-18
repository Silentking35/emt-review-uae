"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { EXAM_KEYS, TOPIC_KEYS } from "@/lib/constants";
import { logActivity } from "@/lib/activity";

export async function saveQuestion(formData: FormData) {
  const { supabase, profile } = await requireRole(["instructor", "admin"]);
  const isAdmin = profile!.role === "admin";
  const intent = String(formData.get("intent"));
  const back = String(formData.get("back") || "/instructor");
  const topic = String(formData.get("topic"));
  const exams = formData.getAll("exams").map(String).filter((e) => EXAM_KEYS.includes(e as never));
  const options = [0, 1, 2, 3].map((i) => String(formData.get(`opt${i}`) || "").trim());
  const answer = Number(formData.get("answer"));
  const row = {
    topic,
    exams,
    question: String(formData.get("question") || "").trim(),
    options,
    answer,
    explanation: String(formData.get("explanation") || "").trim(),
    status: intent === "publish" && isAdmin ? "published" : intent === "submit" ? "pending" : "draft",
    replaces: (formData.get("replaces") as string) || null,
  };
  const err = !TOPIC_KEYS.includes(topic as never) ? "Pick a topic."
    : !exams.length ? "Pick at least one exam."
    : row.question.length < 10 ? "Write a longer question."
    : options.some((o) => !o) ? "Fill in all four options."
    : !(answer >= 0 && answer <= 3) ? "Mark the correct answer."
    : row.explanation.length < 10 ? "Add an explanation." : "";
  if (err) redirect(`${back}?error=${encodeURIComponent(err)}`);

  if (row.replaces && row.status === "published") {
    // Admin editing a published question directly: update it in place.
    const { replaces, ...fields } = row;
    const { error } = await supabase.from("questions").update(fields).eq("id", replaces);
    if (error) redirect(`${back}?error=${encodeURIComponent(error.message)}`);
    logActivity({ actorId: profile!.id, actorRole: profile!.role, category: "content", action: "edited published question", targetType: "question", targetId: replaces, detail: row.question.slice(0, 120) });
    revalidatePath("/admin");
    redirect(`${back}?message=${encodeURIComponent("Question updated.")}`);
  }

  const id = formData.get("id") as string | null;
  const { data: saved, error } = id
    ? await supabase.from("questions").update(row).eq("id", id).select("id").maybeSingle()
    : await supabase.from("questions").insert(row).select("id").single();
  if (error) redirect(`${back}?error=${encodeURIComponent(error.message)}`);
  const verb = row.status === "pending" ? "submitted question for review" : row.status === "published" ? "published question" : id ? "updated question draft" : "created question draft";
  logActivity({ actorId: profile!.id, actorRole: profile!.role, category: "content", action: row.replaces ? `${verb} (suggested edit)` : verb, targetType: "question", targetId: saved?.id ?? id, detail: row.question.slice(0, 120) });
  revalidatePath("/instructor");
  revalidatePath("/admin");
  redirect(`${back}?message=${encodeURIComponent(row.status === "pending" ? "Sent for review." : row.status === "published" ? "Published." : "Draft saved.")}`);
}

export async function deleteQuestion(formData: FormData) {
  const { supabase, profile } = await requireRole(["instructor", "admin"]);
  const id = String(formData.get("id"));
  const { count } = await supabase.from("questions").delete({ count: "exact" }).eq("id", id);
  if (count) logActivity({ actorId: profile!.id, actorRole: profile!.role, category: "content", action: "deleted question", targetType: "question", targetId: id });
  revalidatePath("/instructor");
  revalidatePath("/admin");
}
