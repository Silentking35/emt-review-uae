"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { logAdmin } from "@/lib/audit";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/site";

// A super admin adds an instructor directly, without the person having to request access.
// - Existing account: the role changes to instructor straight away.
// - No account yet: Supabase emails an invitation. The link opens /auth/welcome, where the person sets a
//   password and lands in their instructor workspace. If the email cannot be sent (the free Supabase mailer
//   allows only a few emails an hour), the admin gets a one-time invitation link to pass on instead.
// The role on profiles stays the single source of truth; an approved instructor_requests row records who
// added the person, so it shows under "Earlier decisions" like an approved request.

export type AddInstructorState = { ok?: string; error?: string; link?: string; email?: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const welcomeUrl = () => `${siteUrl()}/auth/welcome`;

async function markApproved(userId: string, adminId: string, note: string | null) {
  const admin = createAdminClient();
  await admin.from("instructor_requests").upsert({
    user_id: userId,
    credentials: "Added directly by a super admin",
    status: "approved",
    review_note: note,
    reviewed_by: adminId,
    reviewed_at: new Date().toISOString(),
  });
}

function refresh() {
  revalidatePath("/admin/instructors");
  revalidatePath("/admin");
}

export async function addInstructor(_prev: AddInstructorState, formData: FormData): Promise<AddInstructorState> {
  const { profile } = await requireRole(["admin"]);
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const fullName = String(formData.get("full_name") || "").trim().slice(0, 120);
  const note = String(formData.get("note") || "").trim().slice(0, 500) || null;
  if (!EMAIL.test(email) || email.length > 254) return { error: "Enter a valid email address.", email };

  const admin = createAdminClient();
  const { data: existing } = await admin.from("profiles").select("id, role, full_name").eq("email", email).maybeSingle();

  if (existing) {
    if (existing.role === "admin") return { error: "That person is already a super admin, so they already have the instructor workspace.", email };
    if (existing.role === "instructor") return { error: "That person is already an instructor.", email };
    const update: { role: string; full_name?: string } = { role: "instructor" };
    if (!existing.full_name && fullName) update.full_name = fullName;
    const { error } = await admin.from("profiles").update(update).eq("id", existing.id);
    if (error) return { error: "Could not change the role. Please try again.", email };
    await markApproved(existing.id, profile!.id, note);
    await logAdmin(admin, profile!.id, "add instructor (existing account)", "user", existing.id, [email, note].filter(Boolean).join(" · "));
    refresh();
    return { ok: `${email} is now an instructor. Next time they open the app they will see the Instructor workspace in the menu.` };
  }

  // New person: invite by email. The account is created now; the person chooses a password from the link.
  let userId: string | undefined;
  let link: string | undefined;
  const invite = await admin.auth.admin.inviteUserByEmail(email, { data: { full_name: fullName }, redirectTo: welcomeUrl() });
  if (!invite.error) userId = invite.data.user?.id;
  else {
    // Usually the email rate limit. Create the invitation without an email and give the admin the link.
    const gen = await admin.auth.admin.generateLink({ type: "invite", email, options: { data: { full_name: fullName }, redirectTo: welcomeUrl() } });
    if (gen.error || !gen.data.user) return { error: `Could not create the invitation: ${invite.error.message}`, email };
    userId = gen.data.user.id;
    link = gen.data.properties.action_link;
  }
  if (!userId) return { error: "Could not create the invitation. Please try again.", email };

  // The sign-up trigger created a student profile; make it an instructor (service key, so the role guard allows it).
  const { error } = await admin.from("profiles").update({ role: "instructor", ...(fullName ? { full_name: fullName } : {}) }).eq("id", userId);
  if (error) return { error: "The invitation was created but the role could not be set. Add them again to retry.", email };
  await markApproved(userId, profile!.id, note);
  await logAdmin(admin, profile!.id, link ? "invite instructor (link)" : "invite instructor (email)", "user", userId, [email, note].filter(Boolean).join(" · "));
  refresh();
  return link
    ? { ok: `Invitation created for ${email}, but the email could not be sent right now. Send them this one-time link yourself (by WhatsApp or email). It works once and expires in 24 hours.`, link }
    : { ok: `Invitation sent to ${email}. When they open the link and choose a password, their instructor workspace is ready.` };
}

// Send a new invitation to an instructor who has not joined yet (expired or lost link).
export async function resendInvite(_prev: AddInstructorState, formData: FormData): Promise<AddInstructorState> {
  const { profile } = await requireRole(["admin"]);
  const id = String(formData.get("id"));
  const admin = createAdminClient();
  const { data: target } = await admin.from("profiles").select("id, email, role").eq("id", id).maybeSingle();
  if (!target || target.role !== "instructor") return { error: "That person is not an instructor." };
  const { data: auth } = await admin.auth.admin.getUserById(id);
  if (auth.user?.last_sign_in_at) return { error: "They have already joined. They can use Forgot password if needed." };

  const invite = await admin.auth.admin.inviteUserByEmail(target.email, { redirectTo: welcomeUrl() });
  let link: string | undefined;
  if (invite.error) {
    const gen = await admin.auth.admin.generateLink({ type: "invite", email: target.email, options: { redirectTo: welcomeUrl() } });
    if (gen.error) return { error: `Could not create a new invitation: ${invite.error.message}` };
    link = gen.data.properties.action_link;
  }
  await logAdmin(admin, profile!.id, link ? "re-invite instructor (link)" : "re-invite instructor (email)", "user", id, target.email);
  refresh();
  return link
    ? { ok: "The email could not be sent right now. Send them this one-time link yourself:", link }
    : { ok: `A new invitation was sent to ${target.email}.` };
}
