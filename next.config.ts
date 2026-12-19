import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // pdfkit reads its own font metric files at run time, so load it from node_modules rather than bundling it.
  serverExternalPackages: ["pdfkit"],
  // The "Download my data" PDF embeds these fonts (Latin + Arabic) and the logo; the share card embeds the logo.
  outputFileTracingIncludes: { "/account/export/pdf": ["./src/assets/fonts/*.ttf", "./src/assets/logo.png"], "/opengraph-image": ["./src/assets/logo.png"] },
  partialPrefetching: true,
  // Bulk question upload sends up to 500 rows in one Server Action (Vercel allows 4.5 MB per request).
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
