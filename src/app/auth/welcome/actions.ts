"use server";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { logActivity } from "@/lib/activity";

export type WelcomeState = { error?: string } | null;

// An invited instructor chooses their password, then lands in their workspace.
export async function setWelcomePassword(_prev: WelcomeState, formData: FormData): Promise<WelcomeState> {
  const password = String(formData.get("password") || "");
  if (password.length < 8) return { error: "Use at least 8 characters." };
  const { supabase, user, profile } = await getViewer();
  if (!user) return { error: "Your invitation link has expired. Ask the super admin to resend it." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  logActivity({ actorId: user.id, actorRole: profile?.role, category: "auth", action: "accepted invitation and set password" });
  const staff = profile?.role === "instructor" || profile?.role === "admin";
  redirect(staff ? `/instructor?message=${encodeURIComponent("Welcome! This is your instructor workspace.")}` : "/study");
}
