import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

// Record a super admin override. Best effort: a failed log write never blocks the action itself.
export async function logAdmin(supabase: SupabaseClient, actorId: string, action: string, targetType: string, targetId: string, detail?: string | null) {
  await supabase.from("admin_log").insert({ actor_id: actorId, action, target_type: targetType, target_id: targetId, detail: detail?.slice(0, 500) || null });
}
