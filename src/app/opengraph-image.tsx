import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { BRAND, BRAND_FULL } from "@/lib/brand";

export const alt = `${BRAND}, ${BRAND_FULL}: practice for the DOH, DCAS and MOH EMT exams`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const logo = `data:image/png;base64,${(await readFile(join(process.cwd(), "src/assets/logo.png"))).toString("base64")}`;

// The preview card shown when the site is shared on WhatsApp, LinkedIn, X and so on.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#0a2a5c", color: "white", fontFamily: "sans-serif" }}>
        <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 56, padding: "0 72px" }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ fontSize: 48, fontWeight: 800 }}>{BRAND}</div>
            <div style={{ fontSize: 26, opacity: 0.85, marginTop: 6 }}>{BRAND_FULL}</div>
            <div style={{ fontSize: 68, fontWeight: 800, lineHeight: 1.05, marginTop: 48 }}>Pass your UAE EMT exam</div>
            <div style={{ fontSize: 32, marginTop: 18, opacity: 0.92 }}>Practice questions and mock exams for DOH, DCAS and MOH</div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse needs a plain img */}
          <img src={logo} width={340} height={340} alt="" />
        </div>
        <div style={{ display: "flex", height: 14, width: "100%", background: "#e2b740" }} />
      </div>
    ),
    size,
  );
}
