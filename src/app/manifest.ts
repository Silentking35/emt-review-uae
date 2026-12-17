import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EMT Review UAE",
    short_name: "EMT Review",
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
    // Long-press the home-screen icon to jump straight in. The instructor workspace still checks approval.
    shortcuts: [
      { name: "Study", url: "/study" },
      { name: "Videos", url: "/videos" },
      { name: "Instructor workspace", short_name: "Instructor", url: "/instructor" },
    ],
  };
}
