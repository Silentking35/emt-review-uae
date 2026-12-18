import Link from "next/link";

// Links to the super admin pages that live outside the main /admin tabs.
export default function AdminSubnav({ active }: { active?: "instructors" | "videos" | "log" }) {
  const item = (k: "instructors" | "videos" | "log", label: string) => (
    <Link href={`/admin/${k}`} aria-current={active === k ? "page" : undefined}
      className={`px-4 py-2 rounded-lg font-semibold ${active === k ? "bg-blue text-white" : "border border-line"}`}>{label}</Link>
  );
  return (
    <nav aria-label="Super admin" className="flex flex-wrap gap-2 mb-5">
      <Link href="/admin" className="px-4 py-2 rounded-lg font-semibold border border-line">Users, questions</Link>
      {item("instructors", "Instructors")}
      {item("videos", "Videos")}
      {item("log", "Activity log")}
    </nav>
  );
}

// Same links, for the tab row on the main /admin page.
export function AdminExtraTabs() {
  return (
    <>
      <Link href="/admin/instructors" className="px-4 py-2 rounded-lg font-semibold border border-line">Instructors</Link>
      <Link href="/admin/videos" className="px-4 py-2 rounded-lg font-semibold border border-line">Videos</Link>
      <Link href="/admin/log" className="px-4 py-2 rounded-lg font-semibold border border-line">Activity log</Link>
    </>
  );
}
