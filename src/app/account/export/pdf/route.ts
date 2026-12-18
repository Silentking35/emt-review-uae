import { NextResponse, type NextRequest } from "next/server";
import { getViewer } from "@/lib/auth";
import { buildDataPdf } from "@/lib/data-pdf";
import { getMyData } from "@/lib/my-data";
import { logActivity } from "@/lib/activity";

const back = (req: NextRequest, error: string) =>
  NextResponse.redirect(new URL(`/account?error=${encodeURIComponent(error)}#your-data`, req.url), 303);

// Password-protected PDF of the user's data. The password comes from the form, is used once to encrypt
// the file, and is never stored or logged.
export async function POST(req: NextRequest) {
  const { supabase, user } = await getViewer();
  if (!user) return NextResponse.redirect(new URL("/login?next=/account", req.url), 303);
  const form = await req.formData();
  const password = String(form.get("pdf_password") ?? "");
  const confirm = String(form.get("pdf_password_confirm") ?? "");
  if (password.length < 8 || password.length > 64) return back(req, "Choose a PDF password of 8 to 64 characters.");
  if (password !== confirm) return back(req, "The two PDF passwords don't match.");

  const pdf = await buildDataPdf(await getMyData(supabase, user), password);
  logActivity({ actorId: user.id, category: "account", action: "downloaded personal data", detail: "Password-protected PDF" });
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="emt-review-my-data-${new Date().toISOString().slice(0, 10)}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
