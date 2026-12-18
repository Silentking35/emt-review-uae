"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer, requireRole } from "@/lib/auth";
import { logAdmin } from "@/lib/audit";
import { logActivity } from "@/lib/activity";
import { TOPIC_KEYS } from "@/lib/constants";
import { VIDEO_BUCKET, VIDEO_MAX_BYTES, embedUrl } from "@/lib/video";

const refresh = () => { revalidatePath("/instructor/videos"); revalidatePath("/admin/videos"); revalidatePath("/videos"); revalidatePath("/study"); };

// Anyone signed in can ask for instructor access. A super admin decides.
export async function requestInstructorAccess(formData: FormData) {
  const { supabase, user, profile } = await getViewer();
  if (!user) redirect("/login?next=/instructor");
  if (profile?.role !== "student") redirect("/instructor");
  const credentials = String(formData.get("credentials") || "").trim().slice(0, 1000);
  if (credentials.length < 10) redirect(`/instructor?error=${encodeURIComponent("Tell us a little more about your qualifications (10 characters or more).")}`);
  const { error } = await supabase.from("instructor_requests").upsert({ user_id: user.id, credentials });
  if (error) redirect(`/instructor?error=${encodeURIComponent(error.message)}`);
  logActivity({ actorId: user.id, actorRole: "student", category: "content", action: "requested instructor access" });
  revalidatePath("/instructor");
  revalidatePath("/admin/instructors");
  redirect(`/instructor?message=${encodeURIComponent("Request sent. A super admin will review it.")}`);
}

export type VideoInput = {
  id?: string;
  title: string;
  description: string;
  topic: string;
  question_id: string | null;
  source: "upload" | "link";
  storage_path?: string | null;
  size_bytes?: number | null;
  url?: string | null;
  intent: "draft" | "submit" | "publish";
};

export async function saveVideo(input: VideoInput): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const { supabase, profile } = await requireRole(["instructor", "admin"]);
  const isAdmin = profile!.role === "admin";
  const title = String(input.title || "").trim().slice(0, 150);
  const description = String(input.description || "").trim().slice(0, 2000);
  const topic = String(input.topic);
  const source = input.source === "link" ? "link" : "upload";
  const url = source === "link" ? String(input.url || "").trim() : null;
  const path = source === "upload" ? (input.storage_path || null) : null;
  const err = title.length < 3 ? "Give the video a title (3 characters or more)."
    : !TOPIC_KEYS.includes(topic as never) ? "Pick a topic."
    : source === "link" && !embedUrl(url) ? "Paste a YouTube or Vimeo link."
    : source === "upload" && !path ? "Choose a video file."
    : input.size_bytes && input.size_bytes > VIDEO_MAX_BYTES ? "The file is over 50 MB." : "";
  if (err) return { ok: false, error: err };

  let questionId: string | null = input.question_id ? String(input.question_id).slice(0, 40) : null;
  if (questionId) {
    const { data: q } = await supabase.from("questions").select("id, topic").eq("id", questionId).maybeSingle();
    if (!q) questionId = null;
  }
  const status = input.intent === "publish" && isAdmin ? "published" : input.intent === "submit" ? "pending" : "draft";
  const row = { title, description, topic, question_id: questionId, source, storage_path: path, url, size_bytes: path ? input.size_bytes ?? null : null, status };

  if (input.id) {
    const { data: old } = await supabase.from("videos").select("id, storage_path, author_id, status").eq("id", input.id).maybeSingle();
    if (!old) return { ok: false, error: "Video not found." };
    // Admin edits to someone else's video keep it in its current state unless the admin chose otherwise.
    const { error, count } = await supabase.from("videos").update(isAdmin && input.intent === "draft" && old.author_id !== profile!.id ? { ...row, status: old.status } : row, { count: "exact" }).eq("id", input.id);
    if (error) return { ok: false, error: error.message };
    if (!count) return { ok: false, error: "This video can't be edited now. Published or locked videos can only be changed by an admin." };
    if (old.storage_path && old.storage_path !== path) await supabase.storage.from(VIDEO_BUCKET).remove([old.storage_path]);
    if (isAdmin && old.author_id !== profile!.id) {
      await logAdmin(supabase, profile!.id, old.storage_path !== path ? "replace video" : "edit video", "video", input.id, title);
    } else {
      logActivity({ actorId: profile!.id, actorRole: profile!.role, category: "content", action: status === "pending" ? "submitted video for review" : status === "published" ? "published video" : "updated video", targetType: "video", targetId: input.id, detail: title });
    }
  } else {
    const { data: created, error } = await supabase.from("videos").insert(row).select("id").single();
    if (error) return { ok: false, error: error.message };
    logActivity({ actorId: profile!.id, actorRole: profile!.role, category: "content", action: status === "pending" ? "added video for review" : status === "published" ? "published video" : "added video draft", targetType: "video", targetId: created?.id, detail: title });
  }
  refresh();
  return { ok: true, message: status === "published" ? "Published." : status === "pending" ? "Sent for review." : "Saved." };
}

export async function deleteVideo(formData: FormData) {
  const { supabase, profile } = await requireRole(["instructor", "admin"]);
  const id = String(formData.get("id"));
  const back = String(formData.get("back") || "/instructor/videos");
  const { data: v } = await supabase.from("videos").select("id, title, storage_path, author_id").eq("id", id).maybeSingle();
  if (!v) redirect(back);
  const { error, count } = await supabase.from("videos").delete({ count: "exact" }).eq("id", id);
  if (error || !count) redirect(`${back}?error=${encodeURIComponent(error?.message ?? "You can't delete this video now. Published or locked videos need an admin.")}`);
  if (v.storage_path) await supabase.storage.from(VIDEO_BUCKET).remove([v.storage_path]);
  if (profile!.role === "admin" && v.author_id !== profile!.id) await logAdmin(supabase, profile!.id, "delete video", "video", id, v.title);
  else logActivity({ actorId: profile!.id, actorRole: profile!.role, category: "content", action: "deleted video", targetType: "video", targetId: id, detail: v.title });
  refresh();
  redirect(`${back}?message=${encodeURIComponent("Video deleted.")}`);
}

// Remove an uploaded file that never got saved (for example the save failed).
export async function discardUpload(path: string) {
  const { supabase, profile } = await requireRole(["instructor", "admin"]);
  if (!path.startsWith(profile!.id + "/")) return;
  await supabase.storage.from(VIDEO_BUCKET).remove([path]);
}
