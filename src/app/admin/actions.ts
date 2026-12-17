"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { logAdmin } from "@/lib/audit";

const done = () => revalidatePath("/admin");

export async function setRole(formData: FormData) {
  const { supabase, profile } = await requireRole(["admin"]);
  const id = String(formData.get("id"));
  const role = String(formData.get("role"));
  if (id === profile!.id || !["student", "instructor", "admin"].includes(role)) return; // can't demote yourself
  const { data: before } = await supabase.from("profiles").select("role, email").eq("id", id).maybeSingle();
  if (!before || before.role === role) return;
  await supabase.from("profiles").update({ role }).eq("id", id);
  if (role === "student") {
    // Removing staff rights: show the person why if they open the instructor workspace again.
    await supabase.from("instructor_requests").update({ status: "revoked", reviewed_by: profile!.id, reviewed_at: new Date().toISOString() }).eq("user_id", id);
  }
  await logAdmin(supabase, profile!.id, `set role ${role}`, "user", id, `${before.email} was ${before.role}`);
  done();
}

export async function grantAccess(formData: FormData) {
  const { supabase, profile } = await requireRole(["admin"]);
  const id = String(formData.get("id"));
  const months = Math.min(24, Math.max(1, Number(formData.get("months")) || 1));
  const { data: cur } = await supabase.from("subscriptions").select("source, status, current_period_end").eq("user_id", id).maybeSingle();
  if (cur?.source === "stripe" && ["active", "trialing"].includes(cur.status)) return; // don't overwrite a paying subscription
  const base = cur?.current_period_end && new Date(cur.current_period_end) > new Date() ? new Date(cur.current_period_end) : new Date();
  base.setMonth(base.getMonth() + months);
  await supabase.from("subscriptions").upsert({
    user_id: id, source: "manual", status: "active", plan: `${months} month${months > 1 ? "s" : ""} (manual)`,
    current_period_end: base.toISOString(), note: String(formData.get("note") || "").slice(0, 200) || null, updated_at: new Date().toISOString(),
  });
  await logAdmin(supabase, profile!.id, "grant access", "user", id, `${months} month(s)`);
  done();
}

export async function revokeAccess(formData: FormData) {
  const { supabase, profile } = await requireRole(["admin"]);
  const id = String(formData.get("id"));
  await supabase.from("subscriptions").update({ status: "canceled", updated_at: new Date().toISOString() }).eq("user_id", id).in("source", ["manual", "trial"]);
  await logAdmin(supabase, profile!.id, "revoke access", "user", id);
  done();
}

export async function reviewQuestion(formData: FormData) {
  const { supabase, profile } = await requireRole(["admin"]);
  const id = String(formData.get("id"));
  const decision = String(formData.get("decision"));
  const note = String(formData.get("note") || "").slice(0, 500) || null;
  const { data: q } = await supabase.from("questions").select("*").eq("id", id).single();
  if (!q) return;
  if (decision === "approve" && q.replaces) {
    // Apply the suggested edit to the original, then drop the suggestion.
    await supabase.from("questions").update({ topic: q.topic, exams: q.exams, question: q.question, options: q.options, answer: q.answer, explanation: q.explanation }).eq("id", q.replaces);
    await supabase.from("questions").delete().eq("id", id);
  } else {
    await supabase.from("questions").update({ status: decision === "approve" ? "published" : "rejected", review_note: note }).eq("id", id);
  }
  await logAdmin(supabase, profile!.id, `${decision === "approve" ? (q.replaces ? "apply edit to" : "publish") : "reject"} question`, "question", q.replaces ?? id, note);
  done();
}

export async function unpublish(formData: FormData) {
  const { supabase, profile } = await requireRole(["admin"]);
  const id = String(formData.get("id"));
  await supabase.from("questions").update({ status: "draft" }).eq("id", id);
  await logAdmin(supabase, profile!.id, "unpublish question", "question", id);
  done();
}
