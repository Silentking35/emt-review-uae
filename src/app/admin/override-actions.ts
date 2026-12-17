"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { logAdmin } from "@/lib/audit";

// Super admin overrides for instructors and their videos. Every action is written to admin_log.

const refreshVideos = () => { revalidatePath("/admin/videos"); revalidatePath("/instructor/videos"); revalidatePath("/videos"); revalidatePath("/study"); };

export async function decideInstructorRequest(formData: FormData) {
  const { supabase, profile } = await requireRole(["admin"]);
  const id = String(formData.get("id"));
  const approve = formData.get("decision") === "approve";
  const note = String(formData.get("note") || "").trim().slice(0, 500) || null;
  const { data: target } = await supabase.from("profiles").select("id, role, email").eq("id", id).maybeSingle();
  if (!target) return;
  await supabase.from("instructor_requests").update({ status: approve ? "approved" : "rejected", review_note: note, reviewed_by: profile!.id, reviewed_at: new Date().toISOString() }).eq("user_id", id);
  if (approve && target.role === "student") await supabase.from("profiles").update({ role: "instructor" }).eq("id", id);
  await logAdmin(supabase, profile!.id, approve ? "approve instructor" : "reject instructor", "user", id, [target.email, note].filter(Boolean).join(" · "));
  revalidatePath("/admin/instructors");
  revalidatePath("/admin");
}

export async function revokeInstructor(formData: FormData) {
  const { supabase, profile } = await requireRole(["admin"]);
  const id = String(formData.get("id"));
  const note = String(formData.get("note") || "").trim().slice(0, 500) || null;
  if (id === profile!.id) return;
  const { data: target } = await supabase.from("profiles").select("id, role, email").eq("id", id).maybeSingle();
  if (target?.role !== "instructor") return;
  await supabase.from("profiles").update({ role: "student" }).eq("id", id);
  // Keep a request row so the person sees why on their next visit.
  const outcome = { status: "revoked", review_note: note, reviewed_by: profile!.id, reviewed_at: new Date().toISOString() };
  const { count } = await supabase.from("instructor_requests").update(outcome, { count: "exact" }).eq("user_id", id);
  if (!count) await supabase.from("instructor_requests").insert({ user_id: id, credentials: "Made instructor by a super admin", ...outcome });
  await logAdmin(supabase, profile!.id, "revoke instructor", "user", id, [target.email, note].filter(Boolean).join(" · "));
  revalidatePath("/admin/instructors");
  revalidatePath("/admin");
}

export async function reviewVideo(formData: FormData) {
  const { supabase, profile } = await requireRole(["admin"]);
  const id = String(formData.get("id"));
  const decision = String(formData.get("decision"));
  const note = String(formData.get("note") || "").trim().slice(0, 500) || null;
  const { data: v } = await supabase.from("videos").select("id, title, status, locked").eq("id", id).maybeSingle();
  if (!v) return;
  const update =
    decision === "approve" ? { status: "published", review_note: null }
    : decision === "reject" ? { status: "rejected", review_note: note }
    : decision === "unpublish" ? { status: "draft", review_note: note }
    : decision === "lock" ? { locked: true }
    : decision === "unlock" ? { locked: false }
    : null;
  if (!update) return;
  await supabase.from("videos").update(update).eq("id", id);
  await logAdmin(supabase, profile!.id, `${decision} video`, "video", id, [v.title, note].filter(Boolean).join(" · "));
  refreshVideos();
}
