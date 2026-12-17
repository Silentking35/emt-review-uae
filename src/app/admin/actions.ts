"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";

const done = () => revalidatePath("/admin");

export async function setRole(formData: FormData) {
  const { supabase, profile } = await requireRole(["admin"]);
  const id = String(formData.get("id"));
  const role = String(formData.get("role"));
  if (id === profile!.id || !["student", "instructor", "admin"].includes(role)) return; // can't demote yourself
  await supabase.from("profiles").update({ role }).eq("id", id);
  done();
}

export async function grantAccess(formData: FormData) {
  const { supabase } = await requireRole(["admin"]);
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
  done();
}

export async function revokeAccess(formData: FormData) {
  const { supabase } = await requireRole(["admin"]);
  await supabase.from("subscriptions").update({ status: "canceled", updated_at: new Date().toISOString() }).eq("user_id", String(formData.get("id"))).in("source", ["manual", "trial"]);
  done();
}

export async function reviewQuestion(formData: FormData) {
  const { supabase } = await requireRole(["admin"]);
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
  done();
}

export async function unpublish(formData: FormData) {
  const { supabase } = await requireRole(["admin"]);
  await supabase.from("questions").update({ status: "draft" }).eq("id", String(formData.get("id")));
  done();
}
