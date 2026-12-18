"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut } from "@/app/(auth)/actions";
import SubmitButton from "./SubmitButton";

type Item = { href: string; label: string; cta?: boolean };

// Header links. The current section is underlined in gold. On phones the links fold into a
// Menu button so the header stays one line; the main action (Study, or Enrol) stays visible.
export default function NavLinks({ signedIn, role }: { signedIn: boolean; role?: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const items: Item[] = signedIn
    ? [
        { href: "/study", label: "Study" },
        { href: "/videos", label: "Lectures" },
        ...(role === "instructor" || role === "admin" ? [{ href: "/instructor", label: "Instructor" }] : []),
        ...(role === "admin" ? [{ href: "/admin", label: "Admin" }] : []),
        { href: "/account", label: "Account" },
      ]
    : [{ href: "/pricing", label: "Pricing" }, { href: "/login", label: "Sign in" }, { href: "/signup", label: "Enrol", cta: true }];
  const on = (h: string) => path === h || path.startsWith(h + "/");
  const primary = signedIn ? items[0] : items[items.length - 1];

  // Close the phone menu after navigating, on Escape, or on a tap outside it.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const tap = (e: PointerEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    addEventListener("keydown", key); addEventListener("pointerdown", tap);
    return () => { removeEventListener("keydown", key); removeEventListener("pointerdown", tap); };
  }, [open]);

  const cls = (it: Item) => it.cta
    ? "border border-[#e2b740] text-white rounded-md px-2.5 sm:px-3 py-1.5 hover:bg-[#e2b740] hover:text-[#0a2a5c]"
    : `py-1 border-b-2 hover:text-white ${on(it.href) ? "text-white border-[#e2b740]" : "border-transparent"}`;
  const signOutBtn = (c: string) => <form action={signOut}><SubmitButton className={c} pendingText="Signing out">Sign out</SubmitButton></form>;

  return (
    <>
      <div className="hidden sm:flex flex-wrap items-center gap-x-4 gap-y-1">
        {items.map((it) => <Link key={it.href} href={it.href} aria-current={on(it.href) ? "page" : undefined} className={cls(it)}>{it.label}</Link>)}
        {signedIn && signOutBtn("inline-flex items-center gap-1.5 hover:text-white hover:underline cursor-pointer")}
      </div>
      <div ref={box} className="sm:hidden flex items-center gap-1">
        <Link href={primary.href} aria-current={on(primary.href) ? "page" : undefined} className={`${cls(primary)} mr-1 whitespace-nowrap`}>{primary.label}</Link>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="phone-menu" aria-label="Menu"
          className="grid place-items-center size-9 sm:size-10 rounded-lg hover:bg-white/10 cursor-pointer">
          <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
        {open && (
          <div id="phone-menu" className="absolute left-0 right-0 top-full z-30 bg-head border-t border-white/15 shadow-lg">
            <ul className="wrap py-2 grid">
              {items.filter((it) => it !== primary).map((it) => (
                <li key={it.href}><Link href={it.href} aria-current={on(it.href) ? "page" : undefined}
                  className={`flex items-center min-h-12 text-base border-l-4 pl-3 ${on(it.href) ? "border-[#e2b740] text-white font-semibold" : "border-transparent"}`}>{it.label}</Link></li>
              ))}
              {signedIn && <li>{signOutBtn("flex items-center gap-2 w-full min-h-12 text-base pl-4 cursor-pointer")}</li>}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
