import { ImageResponse } from "next/og";
import { BRAND, BRAND_FULL } from "@/lib/brand";

export const alt = `${BRAND}, ${BRAND_FULL}: practice for the DOH, DCAS and MOH EMT exams`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The preview card shown when the site is shared on WhatsApp, LinkedIn, X and so on.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0b3d91", color: "white", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 44, fontWeight: 800 }}>{BRAND}</div>
          <div style={{ fontSize: 28, opacity: 0.9, marginTop: 6 }}>{BRAND_FULL}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05 }}>Pass your UAE EMT exam</div>
          <div style={{ fontSize: 36, marginTop: 20, opacity: 0.92 }}>Practice questions and mock exams for DOH, DCAS and MOH</div>
        </div>
        <div style={{ display: "flex", height: 18, width: "100%", background: "repeating-linear-gradient(135deg, #c8102e 0 36px, #ffd23f 36px 72px, #ffffff 72px 108px)" }} />
      </div>
    ),
    size,
  );
}
