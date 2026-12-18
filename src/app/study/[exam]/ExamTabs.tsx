"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { LAST_EXAM_COOKIE } from "@/lib/exams";

const I = {
  home: "M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
  practice: "M4 5h11a3 3 0 0 1 3 3v12H7a3 3 0 0 1-3-3zm14 3h2v12M8 9h6M8 13h6",
  mock: "M9 3h6v3H9zM6 5H5v16h14V5h-1M12 10v4l2.5 2",
  progress: "M4 20V10M10 20V4M16 20v-7M22 20H2",
};
const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);

// Exam sections: tabs under the exam header on larger screens, a bottom tab bar on phones.
export default function ExamTabs({ slug }: { slug: string }) {
  const path = usePathname();
  const base = `/study/${slug}`;
  const tabs = [
    { href: base, label: "Overview", icon: I.home },
    { href: `${base}/mock`, label: "Mock exam", icon: I.mock },
    { href: `${base}/practice`, label: "Practice", icon: I.practice },
    { href: `${base}/progress`, label: "Progress", icon: I.progress },
  ];
  const on = (h: string) => (h === base ? path === base : path.startsWith(h));
  return (
    <>
      <nav aria-label="Exam sections" className="chrome hidden sm:block">
        <div className="wrap flex gap-1">
          {tabs.map((t) => (
            <Link key={t.href} href={t.href} aria-current={on(t.href) ? "page" : undefined}
              className={`px-4 py-2.5 font-semibold border-b-4 ${on(t.href) ? "border-blue text-blued" : "border-transparent text-mute hover:text-ink"}`}>{t.label}</Link>
          ))}
        </div>
      </nav>
      <nav aria-label="Exam sections" className="chrome sm:hidden fixed inset-x-0 bottom-0 z-20 bg-bg border-t border-line pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-4">
          {tabs.map((t) => (
            <Link key={t.href} href={t.href} aria-current={on(t.href) ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 pt-2 pb-2 min-h-14 text-xs font-semibold ${on(t.href) ? "text-blued" : "text-mute"}`}>
              <span className={`rounded-full px-4 py-0.5 ${on(t.href) ? "bg-soft text-blued" : ""}`}><Icon d={t.icon} /></span>{t.label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}

export function RememberExam({ slug }: { slug: string }) {
  useEffect(() => {
    document.cookie = `${LAST_EXAM_COOKIE}=${slug}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
  }, [slug]);
  return null;
}
