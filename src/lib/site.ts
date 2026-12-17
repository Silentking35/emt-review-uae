// Safe to import from anywhere (no secrets). Vercel sets VERCEL_PROJECT_PRODUCTION_URL on every deploy.
export function siteUrl() {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL
    || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "")
    || "http://localhost:3000";
  return fromEnv.replace(/\/$/, "");
}
