import "server-only";
import { createHash } from "node:crypto";
import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

// The platform activity log (table activity_log, migration 0008). Writes use the service role, so no
// signed-in user can add, edit or remove records. Logging runs after the response is sent (next/server
// `after`), so it never slows a page down, and a failed write never blocks the action itself.
//
// Privacy (UAE PDPL): never pass passwords, answers, card data or full emails of people who are not
// signed in. Use emailFingerprint() for those. Records are deleted automatically after 12 months.

export type ActivityCategory = "auth" | "study" | "account" | "content" | "admin" | "billing";
export type ActorRole = "student" | "instructor" | "admin" | "system";

export type ActivityEntry = {
  actorId?: string | null;
  actorRole?: ActorRole | null;
  category: ActivityCategory;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  detail?: string | null;
};

export const ACTIVITY_CATEGORIES: Record<ActivityCategory, string> = {
  auth: "Sign-in and security",
  study: "Study and assessments",
  account: "Account and personal data",
  content: "Teaching content",
  admin: "Administration",
  billing: "Billing",
};

export const ACTIVITY_RETENTION_MONTHS = 12;

// One-way fingerprint of an email, the same normalisation as the database's email_fingerprint().
// Lets an admin spot repeated failed sign-ins for one address without the log holding the address.
export function emailFingerprint(addr: string) {
  const e = addr.trim().toLowerCase();
  let [local = "", domain = ""] = e.split("@");
  local = local.split("+")[0];
  if (domain === "gmail.com" || domain === "googlemail.com") { local = local.replaceAll(".", ""); domain = "gmail.com"; }
  return createHash("sha256").update(`${local}@${domain}`).digest("hex").slice(0, 16);
}

function row(e: ActivityEntry) {
  return {
    actor_id: e.actorId ?? null,
    actor_role: e.actorRole ?? null,
    category: e.category,
    action: e.action.slice(0, 80),
    target_type: e.targetType?.slice(0, 40) ?? null,
    target_id: e.targetId?.slice(0, 120) ?? null,
    detail: e.detail?.trim().slice(0, 500) || null,
  };
}

async function write(e: ActivityEntry) {
  try {
    const db = createAdminClient();
    if (e.actorId && !e.actorRole) {
      // Snapshot the role at the time of the action, so the record still reads correctly after a role change.
      const { data } = await db.from("profiles").select("role").eq("id", e.actorId).maybeSingle();
      e = { ...e, actorRole: (data?.role as ActorRole | undefined) ?? null };
    }
    const { error } = await db.from("activity_log").insert(row(e));
    if (error) console.error("activity_log write failed:", error.message);
  } catch (err) {
    console.error("activity_log write failed:", err);
  }
}

// Schedule a log record. Safe to call right before redirect().
export function logActivity(e: ActivityEntry) {
  try {
    after(() => write(e));
  } catch {
    // Outside a request (should not happen): write directly, without waiting.
    void write(e);
  }
}

// Write now and wait. For the few places where the record must exist before the next step,
// for example right before an account is erased.
export async function logActivityNow(e: ActivityEntry) {
  await write(e);
}
