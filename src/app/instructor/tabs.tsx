"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/instructor", label: "Questions" },
  { href: "/instructor/upload", label: "Bulk upload" },
  { href: "/instructor/videos", label: "Videos" },
];

// Questions / Videos tabs at the top of the instructor workspace.
export function InstructorTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Instructor workspace" className="wrap pt-5 flex flex-wrap gap-2">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={path === t.href ? "page" : undefined}
          className={`px-4 py-2 rounded-lg font-semibold ${path === t.href ? "bg-blue text-white" : "border border-line"}`}>{t.label}</Link>
      ))}
    </nav>
  );
}
