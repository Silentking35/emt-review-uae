import Link from "next/link";
import Notice from "@/components/Notice";
import VideoForm from "@/components/VideoForm";
import VideoPlayer from "@/components/VideoPlayer";
import { requireRole } from "@/lib/auth";
import { TOPICS } from "@/lib/constants";
import { VIDEO_BADGE, VIDEO_COLUMNS, fmtSize, type Video } from "@/lib/video";
import { toPlayable } from "@/lib/videos-server";
import { deleteVideo } from "../video-actions";
import SubmitButton from "@/components/SubmitButton";

export const metadata = { title: "Instructor videos" };



export default async function InstructorVideos({ searchParams }: PageProps<"/instructor/videos">) {
  const sp = await searchParams;
  const { supabase, profile } = await requireRole(["instructor", "admin"]);
  const edit = typeof sp.edit === "string" ? sp.edit : undefined;
  const question = typeof sp.question === "string" ? sp.question : undefined;
  const [{ data: mine }, { data: questions }] = await Promise.all([
    supabase.from("videos").select(VIDEO_COLUMNS).eq("author_id", profile!.id).order("updated_at", { ascending: false }).returns<Video[]>(),
    supabase.from("questions").select("id, topic, question").eq("status", "published").order("topic"),
  ]);
  const videos = mine ?? [];
  const editing = videos.find((v) => v.id === edit);
  const play = await toPlayable(supabase, videos);
  const qText = Object.fromEntries((questions ?? []).map((q) => [q.id, q.question]));

  return (
    <div className="wrap py-8 grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-start">
      <section className="panel">
        <h1 className="text-3xl mb-1">{editing ? "Edit video" : "Add an explanatory video"}</h1>
        <p className="text-mute mb-4">Short videos that explain a topic or walk through one question. Students see them after review.</p>
        <Notice error={typeof sp.error === "string" ? sp.error : undefined} message={typeof sp.message === "string" ? sp.message : undefined} />
        {editing?.locked ? (
          <p className="rounded-lg px-4 py-3 bg-badbg text-bad">A super admin locked this video, so it can&apos;t be edited.</p>
        ) : editing?.status === "published" && profile!.role !== "admin" ? (
          <p className="rounded-lg px-4 py-3 bg-warnbg">This video is live. Ask a super admin to unpublish it if it needs changes.</p>
        ) : (
          <VideoForm key={edit ?? "new"} video={editing} questions={questions ?? []} isAdmin={profile!.role === "admin"} userId={profile!.id} back="/instructor/videos" presetQuestion={question} />
        )}
        {edit && <Link href="/instructor/videos" className="inline-block mt-4 text-blued underline">Add a new video instead</Link>}
      </section>
      <section>
        <h2 className="text-2xl mb-3">Your videos</h2>
        {!videos.length ? <p className="text-mute">Nothing yet.</p> : (
          <ul className="grid gap-4">{videos.map((v) => (
            <li key={v.id} className="border border-line rounded-xl p-3 grid gap-2">
              <div className="flex justify-between gap-2 text-sm"><span className="text-mute">{TOPICS[v.topic]}{v.source === "upload" ? ` · ${fmtSize(v.size_bytes)}` : " · link"}</span>
                <span className="flex gap-1">{v.locked && <span className="rounded px-2 bg-badbg text-bad">locked</span>}<span className={`rounded px-2 ${VIDEO_BADGE[v.status]}`}>{v.status}</span></span></div>
              <VideoPlayer v={play[v.id]} compact />
              <b>{v.title}</b>
              {v.question_id && qText[v.question_id] && <p className="text-sm text-mute">Question: {qText[v.question_id]}</p>}
              {v.review_note && <p className="text-sm text-bad">Reviewer: {v.review_note}</p>}
              {v.status !== "published" && !v.locked && (
                <div className="flex gap-4 text-sm">
                  <Link className="text-blued underline" href={`/instructor/videos?edit=${v.id}`}>Edit</Link>
                  {v.status !== "pending" && <form action={deleteVideo}><input type="hidden" name="id" value={v.id} /><SubmitButton className="text-mute underline cursor-pointer" pendingText="Deleting">Delete</SubmitButton></form>}
                </div>
              )}
            </li>))}</ul>
        )}
      </section>
    </div>
  );
}
