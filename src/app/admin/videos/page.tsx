import Link from "next/link";
import AdminSubnav from "@/components/AdminSubnav";
import Notice from "@/components/Notice";
import VideoForm from "@/components/VideoForm";
import VideoPlayer from "@/components/VideoPlayer";
import { requireRole } from "@/lib/auth";
import { TOPICS } from "@/lib/constants";
import { VIDEO_BADGE, VIDEO_COLUMNS, fmtSize, type Video } from "@/lib/video";
import { toPlayable } from "@/lib/videos-server";
import { deleteVideo } from "@/app/instructor/video-actions";
import { reviewVideo } from "../override-actions";
import SubmitButton from "@/components/SubmitButton";

export const metadata = { title: "Videos" };

const FILTERS = ["pending", "published", "draft", "rejected", "all"] as const;

export default async function AdminVideos({ searchParams }: PageProps<"/admin/videos">) {
  const sp = await searchParams;
  const { supabase, profile } = await requireRole(["admin"]);
  const filter = (FILTERS as readonly string[]).includes(String(sp.status)) ? String(sp.status) : "pending";
  const edit = typeof sp.edit === "string" ? sp.edit : undefined;
  let query = supabase.from("videos").select(VIDEO_COLUMNS).order("updated_at", { ascending: false }).limit(200);
  if (filter !== "all") query = query.eq("status", filter);
  const [{ data: list }, { data: questions }, { data: all }] = await Promise.all([
    query.returns<Video[]>(),
    supabase.from("questions").select("id, topic, question").eq("status", "published").order("topic"),
    supabase.from("videos").select("status, size_bytes, source"),
  ]);
  const editing = edit ? (await supabase.from("videos").select(VIDEO_COLUMNS).eq("id", edit).maybeSingle<Video>()).data : null;
  const videos = list ?? [];
  const play = await toPlayable(supabase, videos);
  const authors = [...new Set(videos.map((v) => v.author_id).filter(Boolean))] as string[];
  const { data: people } = authors.length ? await supabase.from("profiles").select("id, full_name, email").in("id", authors) : { data: [] };
  const who = Object.fromEntries((people ?? []).map((p) => [p.id, p.full_name || p.email]));
  const qText = Object.fromEntries((questions ?? []).map((q) => [q.id, q.question]));
  const used = (all ?? []).reduce((n, v) => n + (v.size_bytes ?? 0), 0);
  const count = (s: string) => (all ?? []).filter((v) => s === "all" || v.status === s).length;

  return (
    <div className="wrap py-8">
      <h1 className="text-4xl mb-5">Videos</h1>
      <AdminSubnav active="videos" />
      <Notice error={typeof sp.error === "string" ? sp.error : undefined} message={typeof sp.message === "string" ? sp.message : undefined} />
      <p className="text-sm text-mute mb-4">Uploaded files use {fmtSize(used) || "0 KB"} of the 1 GB included in the Supabase Free plan. Each play of an uploaded video also counts toward the 5 GB a month of free download traffic; YouTube and Vimeo links cost nothing.</p>

      {editing && (
        <section className="panel mb-8">
          <h2 className="text-2xl mb-3">Edit video</h2>
          <VideoForm key={editing.id} video={editing} questions={questions ?? []} isAdmin userId={profile!.id} back="/admin/videos" />
          <Link href="/admin/videos" className="inline-block mt-4 text-blued underline">Close</Link>
        </section>
      )}

      <nav className="flex flex-wrap gap-2 mb-5">{FILTERS.map((f) => (
        <Link key={f} href={`/admin/videos?status=${f}`} className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${filter === f ? "bg-blue text-white" : "border border-line"}`}>{f === "pending" ? "Waiting for review" : f[0].toUpperCase() + f.slice(1)} ({count(f)})</Link>
      ))}<Link href="/instructor/videos" className="px-3 py-1.5 rounded-lg text-sm font-semibold border border-line">Add a video</Link></nav>

      {!videos.length ? <p className="text-mute">No videos here.</p> : (
        <div className="grid gap-5 md:grid-cols-2">{videos.map((v) => (
          <div key={v.id} className="panel !p-4 grid gap-2 content-start">
            <div className="flex justify-between gap-2 text-sm"><span className="text-mute">{TOPICS[v.topic]} · by {v.author_id ? who[v.author_id] ?? "instructor" : "deleted account"}{v.source === "upload" ? ` · ${fmtSize(v.size_bytes)}` : " · link"}</span>
              <span className="flex gap-1">{v.locked && <span className="rounded px-2 bg-badbg text-bad">locked</span>}<span className={`rounded px-2 ${VIDEO_BADGE[v.status]}`}>{v.status}</span></span></div>
            <VideoPlayer v={play[v.id]} />
            {v.question_id && qText[v.question_id] && <p className="text-sm text-mute">Question: {qText[v.question_id]}</p>}
            {v.review_note && <p className="text-sm text-mute">Note: {v.review_note}</p>}
            <form action={reviewVideo} className="flex flex-wrap gap-2 items-center">
              <input type="hidden" name="id" value={v.id} />
              {v.status !== "published" && <input className="input !w-auto flex-1 !min-h-9" name="note" placeholder="Note to instructor (for rejections)" maxLength={500} />}
              {v.status !== "published" && <SubmitButton className="btn !px-3 !min-h-9" name="decision" value="approve" pendingText="Publishing">Publish</SubmitButton>}
              {v.status === "pending" && <SubmitButton className="btn-ghost !px-3 !min-h-9" name="decision" value="reject" pendingText="Rejecting">Reject</SubmitButton>}
              {v.status === "published" && <SubmitButton className="btn-ghost !px-3 !min-h-9" name="decision" value="unpublish" pendingText="Unpublishing">Unpublish</SubmitButton>}
              <button className="btn-ghost !px-3 !min-h-9" name="decision" value={v.locked ? "unlock" : "lock"} title="A locked video can't be edited or deleted by its instructor">{v.locked ? "Unlock" : "Lock"}</button>
            </form>
            <div className="flex gap-4 text-sm">
              <Link className="text-blued underline" href={`/admin/videos?status=${filter}&edit=${v.id}`}>Edit or replace file</Link>
              <form action={deleteVideo}><input type="hidden" name="id" value={v.id} /><input type="hidden" name="back" value="/admin/videos" /><SubmitButton className="text-bad underline cursor-pointer" pendingText="Deleting">Delete</SubmitButton></form>
            </div>
          </div>))}</div>
      )}
    </div>
  );
}
