"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

const q = (path: string, key: string, val: string) => `${path}?${key}=${encodeURIComponent(val)}`;

export async function updateName(formData: FormData) {
  const { supabase, user } = await getViewer();
  if (!user) return;
  await supabase.from("profiles").update({ full_name: String(formData.get("full_name") || "").trim().slice(0, 120) }).eq("id", user.id);
  revalidatePath("/account");
}

// PDPL right to erasure. Deleting the sign-in user cascades to the profile, subscription row,
// quiz attempts and instructor request. Questions and videos an instructor wrote stay, with no author.
export async function deleteAccount(formData: FormData) {
  const { supabase, user, profile, access, hasAccess } = await getViewer();
  if (!user) redirect("/login");
  if (String(formData.get("confirm") || "").trim().toUpperCase() !== "DELETE") {
    redirect(q("/account", "error", "Type DELETE in the box to confirm."));
  }
  if (profile?.role === "admin") {
    redirect(q("/account", "error", "Super admin accounts can't be deleted here. Make another account super admin first, then ask them to remove yours."));
  }
  if (access?.source === "stripe" && hasAccess && !access.cancel_at_period_end) {
    redirect(q("/account", "error", "Please cancel your paid subscription under Manage billing first, so you aren't charged again."));
  }
  const { error } = await createAdminClient().auth.admin.deleteUser(user.id);
  if (error) redirect(q("/account", "error", "We couldn't delete your account just now. Please try again or contact us."));
  await supabase.auth.signOut();
  redirect(q("/login", "message", "Your account and study data have been deleted."));
}
