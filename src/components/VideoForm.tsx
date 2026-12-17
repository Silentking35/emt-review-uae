"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { TOPICS, TOPIC_KEYS, type TopicKey } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { VIDEO_BUCKET, VIDEO_MAX_BYTES, VIDEO_TYPES, embedUrl, fmtSize, type Video } from "@/lib/video";
import { discardUpload, saveVideo, type VideoInput } from "@/app/instructor/video-actions";

type Q = { id: string; topic: string; question: string };

// Uploads go straight from the phone or computer to Supabase Storage (with a progress bar),
// then the server saves the video record. Files never pass through the Vercel function.
function upload(file: File, path: string, token: string, onProgress: (pct: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/${VIDEO_BUCKET}/${path}`);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("apikey", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
    xhr.setRequestHeader("x-upsert", "false");
    xhr.setRequestHeader("cache-control", "3600");
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      if (xhr.status < 300) return resolve();
      let msg = `Upload failed (${xhr.status}).`;
      try { msg = JSON.parse(xhr.responseText).message || msg; } catch {}
      reject(new Error(msg));
    };
    xhr.onerror = () => reject(new Error("Upload failed. Check your connection and try again."));
    xhr.send(file);
  });
}

export default function VideoForm({ video, questions, isAdmin, userId, back, presetQuestion }: {
  video?: Video; questions: Q[]; isAdmin: boolean; userId: string; back: string; presetQuestion?: string;
}) {
  const router = useRouter();
  const preset = questions.find((q) => q.id === presetQuestion);
  const [source, setSource] = useState<"upload" | "link">(video?.source ?? "upload");
  const [topic, setTopic] = useState<TopicKey>((video?.topic ?? preset?.topic ?? "air") as TopicKey);
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const othersVideo = !!video && video.author_id !== userId;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const intent = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value as VideoInput["intent"] ?? "draft";
    setError("");
    const url = String(fd.get("url") || "");
    if (source === "link" && !embedUrl(url)) return setError("Paste a YouTube or Vimeo link (for example https://youtu.be/…).");
    if (source === "upload" && !file && !video?.storage_path) return setError("Choose a video file.");
    if (file && file.size > VIDEO_MAX_BYTES) return setError(`That file is ${fmtSize(file.size)}. The limit is 50 MB. Shorten or compress it, or upload it to YouTube as unlisted and paste the link.`);
    if (file && !VIDEO_TYPES.includes(file.type)) return setError("Use an MP4, WebM or MOV video.");

    setBusy(true);
    let path = source === "upload" ? video?.storage_path ?? null : null;
    let size = source === "upload" ? video?.size_bytes ?? null : null;
    let uploaded: string | null = null;
    try {
      if (source === "upload" && file) {
        const { data } = await createClient().auth.getSession();
        if (!data.session) throw new Error("Your session expired. Log in again.");
        const ext = file.type === "video/webm" ? "webm" : file.type === "video/quicktime" ? "mov" : "mp4";
        uploaded = `${userId}/${crypto.randomUUID()}.${ext}`;
        setProgress(0);
        await upload(file, uploaded, data.session.access_token, setProgress);
        path = uploaded;
        size = file.size;
      }
      const res = await saveVideo({
        id: video?.id, title: String(fd.get("title") || ""), description: String(fd.get("description") || ""), topic,
        question_id: String(fd.get("question_id") || "") || null, source, storage_path: path, size_bytes: size, url: source === "link" ? url : null, intent,
      });
      if (!res.ok) throw new Error(res.error);
      router.push(`${back}?message=${encodeURIComponent(res.message)}`);
      router.refresh();
    } catch (err) {
      if (uploaded) await discardUpload(uploaded).catch(() => {});
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      {error && <p role="alert" className="rounded-lg px-4 py-3 text-[15px] bg-badbg text-bad">{error}</p>}
      {othersVideo && <p className="rounded-lg px-4 py-3 text-[15px] bg-warnbg">Super admin override: you are editing another instructor&apos;s video. The change is logged.</p>}
      <label className="field">Title<input className="input" name="title" defaultValue={video?.title} required minLength={3} maxLength={150} /></label>
      <label className="field">What it explains (optional)<textarea className="input min-h-20" name="description" defaultValue={video?.description} maxLength={2000} /></label>
      <div className="flex flex-wrap gap-4">
        <label className="field">Topic
          <select className="input" value={topic} onChange={(e) => setTopic(e.target.value as TopicKey)}>
            {TOPIC_KEYS.map((k) => <option key={k} value={k}>{TOPICS[k]}</option>)}
          </select>
        </label>
        <label className="field flex-1">Attach to a question (optional)
          <select className="input" name="question_id" defaultValue={video?.question_id ?? preset?.id ?? ""} key={topic}>
            <option value="">Whole topic, no single question</option>
            {questions.filter((q) => q.topic === topic).map((q) => <option key={q.id} value={q.id}>{q.question.length > 90 ? q.question.slice(0, 90) + "…" : q.question}</option>)}
          </select>
        </label>
      </div>
      <fieldset className="grid gap-2"><legend className="text-sm text-mute mb-1">Video</legend>
        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2"><input type="radio" checked={source === "upload"} onChange={() => setSource("upload")} className="size-5 accent-blue" />Upload a file</label>
          <label className="flex items-center gap-2"><input type="radio" checked={source === "link"} onChange={() => setSource("link")} className="size-5 accent-blue" />YouTube or Vimeo link</label>
        </div>
        {source === "upload" ? (
          <>
            {video?.storage_path && !file && <p className="text-sm text-mute">Current file: {fmtSize(video.size_bytes)}. Choose a new one to replace it.</p>}
            <input className="input" type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            <p className="text-sm text-mute">MP4, WebM or MOV, up to 50 MB (about 5 minutes at 720p). You can record straight from your phone camera.</p>
          </>
        ) : (
          <>
            <input className="input" name="url" type="url" inputMode="url" defaultValue={video?.url ?? ""} placeholder="https://youtu.be/…" />
            <p className="text-sm text-mute">Best for longer videos, and it costs nothing in storage. Set YouTube videos to Unlisted so they stay out of search (anyone who has the link can still watch).</p>
          </>
        )}
      </fieldset>
      {progress !== null && (
        <div aria-live="polite" className="grid gap-1 text-sm"><span>Uploading… {progress}%</span><span className="h-2 bg-line rounded overflow-hidden"><i className="block h-full bg-blue" style={{ width: `${progress}%` }} /></span></div>
      )}
      <div className="flex flex-wrap gap-3">
        {isAdmin && <button className="btn" name="intent" value="publish" disabled={busy}>Publish</button>}
        {!othersVideo && <button className={isAdmin ? "btn-ghost" : "btn"} name="intent" value="submit" disabled={busy}>Submit for review</button>}
        <button className="btn-ghost" name="intent" value="draft" disabled={busy}>{othersVideo ? "Save changes" : "Save draft"}</button>
      </div>
      {!isAdmin && <p className="text-sm text-mute">A super admin reviews every video before students see it.</p>}
    </form>
  );
}
