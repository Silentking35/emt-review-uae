import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { VIDEO_BUCKET, embedUrl, type Playable, type Video } from "@/lib/video";

// Turn video rows into playable sources. Uploaded files get short-lived signed URLs; storage
// policies decide who may sign them (author, admin, or a subscriber once the video is published).
export async function toPlayable(supabase: SupabaseClient, videos: Video[], expiresIn = 60 * 60 * 3): Promise<Record<string, Playable>> {
  const paths = videos.filter((v) => v.source === "upload" && v.storage_path).map((v) => v.storage_path!);
  const signed: Record<string, string> = {};
  if (paths.length) {
    const { data } = await supabase.storage.from(VIDEO_BUCKET).createSignedUrls(paths, expiresIn);
    (data ?? []).forEach((s) => { if (s.path && s.signedUrl) signed[s.path] = s.signedUrl; });
  }
  return Object.fromEntries(videos.map((v) => [v.id, {
    id: v.id, title: v.title, description: v.description, topic: v.topic, question_id: v.question_id,
    src: v.storage_path ? signed[v.storage_path] ?? null : null,
    embed: v.source === "link" ? embedUrl(v.url) : null,
  }]));
}
