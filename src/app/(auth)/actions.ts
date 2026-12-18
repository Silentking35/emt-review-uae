"use server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/stripe";
import { emailFingerprint, logActivity } from "@/lib/activity";
import { getViewer } from "@/lib/auth";

const safeNext = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/study";
};
const q = (path: string, key: string, val: string) => `${path}?${key}=${encodeURIComponent(val)}`;

export async function signIn(formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get("email") || "").trim();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: String(formData.get("password") || "") });
  if (error) {
    logActivity({ category: "auth", action: "sign-in failed", targetType: "email fingerprint", targetId: emailFingerprint(email), detail: error.message });
    redirect(q("/login", "error", error.message));
  }
  logActivity({ actorId: data.user.id, category: "auth", action: "signed in" });
  redirect(safeNext(formData.get("next")));
}

export async function signUp(formData: FormData) {
  const password = String(formData.get("password") || "");
  if (password.length < 8) redirect(q("/signup", "error", "Use at least 8 characters for your password."));
  if (!formData.get("agree")) redirect(q("/signup", "error", "Please accept the terms and privacy policy."));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: String(formData.get("email") || "").trim(),
    password,
    options: {
      data: { full_name: String(formData.get("full_name") || "").trim().slice(0, 120) },
      emailRedirectTo: `${siteUrl()}/auth/confirm?next=/study`,
    },
  });
  if (error) redirect(q("/signup", "error", error.message));
  // An already-registered email returns a user with no identities; don't log that as a new account.
  if (data.user && data.user.identities?.length) logActivity({ actorId: data.user.id, actorRole: "student", category: "auth", action: "account created", detail: "Accepted terms and privacy policy" });
  if (data.session) redirect("/study");
  redirect(q("/login", "message", "Check your email to confirm your account. Your free trial starts when you confirm."));
}

export async function forgotPassword(formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get("email") || "").trim();
  logActivity({ category: "auth", action: "password reset requested", targetType: "email fingerprint", targetId: emailFingerprint(email) });
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/confirm?next=/reset`,
  });
  // Same message either way so the form doesn't reveal which emails have accounts.
  redirect(q("/login", "message", "If that email has an account, a reset link is on its way."));
}

export async function resetPassword(formData: FormData) {
  const password = String(formData.get("password") || "");
  if (password.length < 8) redirect(q("/reset", "error", "Use at least 8 characters."));
  const supabase = await createClient();
  const { data, error } = await supabase.auth.updateUser({ password });
  if (error) redirect(q("/reset", "error", error.message));
  logActivity({ actorId: data.user.id, category: "auth", action: "password changed" });
  redirect(q("/study", "message", "Password updated."));
}

export async function signOut() {
  const { supabase, user, profile } = await getViewer();
  if (user) logActivity({ actorId: user.id, actorRole: profile?.role, category: "auth", action: "signed out" });
  await supabase.auth.signOut();
  redirect("/");
}
