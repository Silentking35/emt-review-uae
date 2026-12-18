import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { logActivity } from "@/lib/activity";

// Record a super admin action in the activity log. Best effort: a failed log write never blocks the action.
// (Kept as a thin wrapper so existing callers stay unchanged. The old admin_log table is no longer written;
// migration 0008 copied its history into activity_log.)
export async function logAdmin(_supabase: SupabaseClient, actorId: string, action: string, targetType: string, targetId: string, detail?: string | null) {
  logActivity({ actorId, actorRole: "admin", category: "admin", action, targetType, targetId, detail });
}
