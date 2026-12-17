import Link from "next/link";
import VideoPlayer from "@/components/VideoPlayer";
import { getViewer } from "@/lib/auth";
import { TOPICS, TOPIC_KEYS, type TopicKey } from "@/lib/constants";
import { VIDEO_COLUMNS, type Video } from "@/lib/video";
import { toPlayable } from "@/lib/videos-server";

export const metadata = { title: "Videos" };

export default async function Videos({ searchParams }: PageProps<"/videos">) {
  const sp = await searchParams;
  const { supabase, profile, hasAccess } = await getViewer();
  if (!hasAccess) {
    return (
      <div className="wrap py-14"><div className="panel max-w-xl">
        <h1 className="text-3xl font-extrabold mb-3">Explanatory videos</h1>
        <p className="mb-5">Hi{profile?.full_name ? ` ${profile.full_name}` : ""}. Instructors explain the hardest topics and questions on video. Subscribe to watch.</p>
        <Link className="btn" href="/pricing">See plans</Link>
      </div></div>
    );
  }
  const topic = TOPIC_KEYS.includes(sp.topic as TopicKey) ? (sp.topic as TopicKey) : null;
  let q = supabase.from("videos").select(VIDEO_COLUMNS).eq("status", "published").order("topic").order("updated_at", { ascending: false }).limit(200);
  if (topic) q = q.eq("topic", topic);
  const { data } = await q.returns<Video[]>();
  const videos = data ?? [];
  const play = await toPlayable(supabase, videos);
  const ids = videos.map((v) => v.question_id).filter(Boolean) as string[];
  const { data: qs } = ids.length ? await supabase.from("questions").select("id, question").in("id", ids) : { data: [] };
  const qText = Object.fromEntries((qs ?? []).map((x) => [x.id, x.question]));

  return (
    <div className="wrap py-8">
      <h1 className="text-4xl font-extrabold mb-2">Explanatory videos</h1>
      <p className="text-mute mb-5">Short explanations from instructors, reviewed before they appear here.</p>
      <nav className="flex flex-wrap gap-2 mb-6">
        <Link href="/videos" className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${!topic ? "bg-blue text-white" : "border border-line"}`}>All topics</Link>
        {TOPIC_KEYS.map((k) => <Link key={k} href={`/videos?topic=${k}`} className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${topic === k ? "bg-blue text-white" : "border border-line"}`}>{TOPICS[k]}</Link>)}
      </nav>
      {!videos.length ? <p className="text-mute">No videos {topic ? "for this topic " : ""}yet.</p> : (
        <div className="grid gap-6 md:grid-cols-2">{videos.map((v) => (
          <div key={v.id} className="grid gap-1 content-start">
            <span className="text-sm text-mute">{TOPICS[v.topic]}</span>
            <VideoPlayer v={play[v.id]} />
            {v.question_id && qText[v.question_id] && <p className="text-sm text-mute">Explains: {qText[v.question_id]}</p>}
          </div>))}</div>
      )}
    </div>
  );
}
