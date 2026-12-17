import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // Signed-in areas are useless to search engines and only redirect to the login page.
    rules: { userAgent: "*", allow: "/", disallow: ["/study", "/videos", "/account", "/instructor", "/admin", "/auth", "/api", "/reset"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
