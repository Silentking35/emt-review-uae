import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // pdfkit reads its own font metric files at run time, so load it from node_modules rather than bundling it.
  serverExternalPackages: ["pdfkit"],
  // The "Download my data" PDF embeds these fonts (Latin + Arabic).
  outputFileTracingIncludes: { "/account/export/pdf": ["./src/assets/fonts/*.ttf"] },
  partialPrefetching: true,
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
