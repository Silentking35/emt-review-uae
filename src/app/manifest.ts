import type { MetadataRoute } from "next";
import { BRAND, BRAND_LONG } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND_LONG,
    short_name: BRAND,
    description: "Practice questions and mock exams for the DOH, DCAS and MOH EMT exams.",
    start_url: "/study",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0b3d91",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Long-press the home-screen icon to jump straight into an exam. The instructor workspace still checks approval.
    shortcuts: [
      { name: "DOH Abu Dhabi", short_name: "DOH", url: "/study/doh" },
      { name: "DCAS Dubai", short_name: "DCAS", url: "/study/dcas" },
      { name: "MOH (MOHAP)", short_name: "MOH", url: "/study/moh" },
      { name: "Videos", url: "/videos" },
      { name: "Instructor workspace", short_name: "Instructor", url: "/instructor" },
    ],
  };
}
