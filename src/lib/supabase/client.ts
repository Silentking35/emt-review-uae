import { createBrowserClient } from "@supabase/ssr";

// Browser client: used only to upload video files straight to Supabase Storage,
// so large files never pass through the Vercel function (4.5 MB request limit).
export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
}
