import { getViewer } from "@/lib/auth";
import { getMyData } from "@/lib/my-data";
import { logActivity } from "@/lib/activity";

// Machine-readable copy (JSON), for the PDPL right to data portability.
export async function GET() {
  const { supabase, user } = await getViewer();
  if (!user) return new Response("Please log in first.", { status: 401 });
  const body = await getMyData(supabase, user);
  logActivity({ actorId: user.id, category: "account", action: "downloaded personal data", detail: "JSON copy" });
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="emt-review-my-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
