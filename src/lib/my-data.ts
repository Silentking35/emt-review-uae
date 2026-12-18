import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

// Everything we hold about one signed-in user (UAE PDPL right of access and portability).
// Row-level security already limits every query to the caller's own rows.
export async function getMyData(supabase: SupabaseClient, user: { id: string; email: string | undefined }) {
  const [profile, subscription, attempts, instructorRequest, questions, videos, activity] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("subscriptions").select("status, plan, source, current_period_end, cancel_at_period_end, updated_at").eq("user_id", user.id).maybeSingle(),
    supabase.from("attempts").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("instructor_requests").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("questions").select("*").eq("author_id", user.id).order("created_at"),
    supabase.from("videos").select("*").eq("author_id", user.id).order("created_at"),
    supabase.from("activity_log").select("created_at, category, action, target_type, target_id, detail").eq("actor_id", user.id).order("created_at", { ascending: false }).limit(1000),
  ]);
  return {
    exported_at: new Date().toISOString(),
    account: { id: user.id, email: user.email },
    profile: profile.data as { full_name: string; email: string; role: string; created_at: string } | null,
    subscription: subscription.data as { status: string; plan: string | null; source: string; current_period_end: string | null; cancel_at_period_end: boolean; updated_at: string } | null,
    quiz_attempts: (attempts.data ?? []) as { exam: string; topic: string; mode: string; score: number; total: number; results: unknown; created_at: string }[],
    instructor_request: instructorRequest.data as { status: string; credentials: string; created_at: string; reviewed_at: string | null } | null,
    questions_written: (questions.data ?? []) as { question: string; status: string; topic: string; created_at: string }[],
    videos_added: (videos.data ?? []) as { title: string; status: string; topic: string; created_at: string }[],
    activity_log: (activity.data ?? []) as { created_at: string; category: string; action: string; target_type: string | null; target_id: string | null; detail: string | null }[],
    note: "Card details are held by Stripe, not by us. Contact us for billing records.",
  };
}
export type MyData = Awaited<ReturnType<typeof getMyData>>;
