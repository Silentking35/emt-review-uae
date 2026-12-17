import type { Playable } from "@/lib/video";

export default function VideoPlayer({ v, compact }: { v: Playable; compact?: boolean }) {
  return (
    <figure className="grid gap-2">
      <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
        {v.embed ? (
          <iframe src={v.embed} title={v.title} className="size-full" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        ) : v.src ? (
          // preload="none": nothing downloads until the student presses play, which saves bandwidth.
          <video src={v.src} controls playsInline preload="none" className="size-full" controlsList="nodownload" />
        ) : (
          <p className="text-white/80 p-4">Video unavailable.</p>
        )}
      </div>
      {!compact && (
        <figcaption><b>{v.title}</b>{v.description && <span className="block text-[15px] text-mute whitespace-pre-line">{v.description}</span>}</figcaption>
      )}
    </figure>
  );
}
