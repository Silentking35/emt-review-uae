import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { signOut } from "@/app/(auth)/actions";
import ThemeToggle from "./ThemeToggle";

// Monogram in a fine gold frame, set in the heading serif, with a small-capitals descriptor.
const Brand = () => (
  <Link href="/" className="flex items-center gap-2.5 leading-none">
    <span aria-hidden className="grid place-items-center size-9 rounded-sm border border-[#e2b740]/70 serif text-[19px] font-semibold text-white">E</span>
    <span className="grid gap-1">
      <span className="serif text-lg sm:text-xl font-semibold tracking-tight">EMT Review UAE</span>
      <span className="hidden sm:block text-[10.5px] uppercase tracking-[0.18em] text-white/70">Licensing examination preparation</span>
    </span>
  </Link>
);

export default async function Nav() {
  const { user, profile } = await getViewer();
  const role = profile?.role;
  return (
    <header className="chrome bg-head text-white on-blue">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5">
        <Brand />
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] font-medium text-white/85">
          {user ? (
            <>
              <Link href="/study" className="hover:text-white">Study</Link>
              <Link href="/videos" className="hover:text-white">Lectures</Link>
              {(role === "instructor" || role === "admin") && <Link href="/instructor" className="hover:text-white">Instructor</Link>}
              {role === "admin" && <Link href="/admin" className="hover:text-white">Admin</Link>}
              <Link href="/account" className="hover:text-white">Account</Link>
              <form action={signOut}><button className="hover:text-white hover:underline cursor-pointer">Sign out</button></form>
            </>
          ) : (
            <>
              <Link href="/pricing" className="hover:text-white">Pricing</Link>
              <Link href="/login" className="hover:text-white">Sign in</Link>
              <Link href="/signup" className="border border-[#e2b740] text-white rounded-md px-3 py-1.5 hover:bg-[#e2b740] hover:text-[#0a2a5c]">Enrol</Link>
            </>
          )}
          <ThemeToggle />
        </nav>
      </div>
      <div className="rule" />
    </header>
  );
}

export function NavShell() {
  return (
    <header className="chrome bg-head text-white on-blue">
      <div className="wrap py-2.5 min-h-[64px] flex items-center"><Brand /></div>
      <div className="rule" />
    </header>
  );
}
