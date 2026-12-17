import type { TopicKey } from "@/lib/constants";

// Supabase Free plan: 50 MB per file, 1 GB total storage, 5 GB uncached + 5 GB cached egress a month.
export const VIDEO_MAX_BYTES = 50 * 1024 * 1024;
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
export const VIDEO_BUCKET = "videos";

export type VideoStatus = "draft" | "pending" | "published" | "rejected";
export type Video = {
  id: string;
  title: string;
  description: string;
  topic: TopicKey;
  question_id: string | null;
  source: "upload" | "link";
  storage_path: string | null;
  url: string | null;
  size_bytes: number | null;
  status: VideoStatus;
  review_note: string | null;
  locked: boolean;
  author_id: string | null;
  updated_at: string;
};
// What a player needs: a signed file URL (uploads) or an embed URL (links).
export type Playable = { id: string; title: string; description: string; topic: TopicKey; question_id: string | null; src: string | null; embed: string | null };

export const VIDEO_COLUMNS = "id, title, description, topic, question_id, source, storage_path, url, size_bytes, status, review_note, locked, author_id, updated_at";

// Only YouTube and Vimeo links are accepted, and they are played through their official embed players.
export function embedUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.replace(/^www\.|^m\./, "");
  const id = (s: string | null | undefined, re: RegExp) => (s && re.test(s) ? s : null);
  const yt = /^[A-Za-z0-9_-]{6,20}$/;
  if (host === "youtu.be") { const v = id(u.pathname.slice(1), yt); return v && `https://www.youtube-nocookie.com/embed/${v}`; }
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const parts = u.pathname.split("/").filter(Boolean);
    const v = parts[0] === "watch" ? u.searchParams.get("v") : ["embed", "shorts", "live"].includes(parts[0]) ? parts[1] : null;
    const ok = id(v, yt);
    return ok && `https://www.youtube-nocookie.com/embed/${ok}`;
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const v = u.pathname.split("/").filter(Boolean).find((p) => /^\d{5,12}$/.test(p));
    const h = u.pathname.split("/").filter(Boolean).find((p, i, a) => i > 0 && /^\d+$/.test(a[i - 1]) && /^[a-f0-9]{6,20}$/.test(p)) ?? u.searchParams.get("h");
    return v ? `https://player.vimeo.com/video/${v}${h && /^[a-f0-9]{6,20}$/.test(h) ? `?h=${h}` : ""}` : null;
  }
  return null;
}

export const fmtSize = (b: number | null) => (b == null ? "" : b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`);
export const VIDEO_BADGE: Record<string, string> = { draft: "bg-line", pending: "bg-yel text-[#16171a]", published: "bg-okbg text-ok", rejected: "bg-badbg text-bad" };
