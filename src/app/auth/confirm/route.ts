import { type EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logActivity } from "@/lib/activity";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") || "/study";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/study";

  const supabase = await createClient();
  let ok = false;
  let userId: string | undefined;
  if (tokenHash && type) {
    const r = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    ok = !r.error; userId = r.data.user?.id;
  } else if (code) {
    const r = await supabase.auth.exchangeCodeForSession(code);
    ok = !r.error; userId = r.data.user?.id;
  }
  if (ok) {
    const action = type === "signup" || type === "email" ? "email confirmed" : type === "recovery" ? "password reset link used" : type === "email_change" ? "email change confirmed" : "email link used";
    logActivity({ actorId: userId, category: "auth", action });
  } else logActivity({ category: "auth", action: "invalid or expired email link" });

  return NextResponse.redirect(ok ? `${origin}${next}` : `${origin}/login?error=${encodeURIComponent("That link is invalid or has expired.")}`);
}
