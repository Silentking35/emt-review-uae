import { getViewer } from "@/lib/auth";

// PDPL right of access and portability: a signed-in user downloads everything we hold about them as JSON.
export async function GET() {
  const { supabase, user } = await getViewer();
  if (!user) return new Response("Please log in first.", { status: 401 });
  const [profile, subscription, attempts, instructorRequest, questions, videos] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("subscriptions").select("status, plan, source, current_period_end, cancel_at_period_end, updated_at").eq("user_id", user.id).maybeSingle(),
    supabase.from("attempts").select("*").eq("user_id", user.id).order("created_at"),
    supabase.from("instructor_requests").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("questions").select("*").eq("author_id", user.id),
    supabase.from("videos").select("*").eq("author_id", user.id),
  ]);
  const body = {
    exported_at: new Date().toISOString(),
    account: { id: user.id, email: user.email },
    profile: profile.data,
    subscription: subscription.data,
    quiz_attempts: attempts.data ?? [],
    instructor_request: instructorRequest.data,
    questions_written: questions.data ?? [],
    videos_added: videos.data ?? [],
    note: "Card details are held by Stripe, not by us. Ask Stripe or contact us for billing records.",
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="emt-review-my-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
