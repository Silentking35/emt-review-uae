import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { signOut } from "@/app/(auth)/actions";
import ThemeToggle from "./ThemeToggle";

const Brand = () => (
  <Link href="/" className="flex items-center gap-2 text-lg sm:text-xl font-extrabold tracking-tight">
    <span aria-hidden className="grid place-items-center size-7 rounded-md bg-white text-[#0b3d91] text-sm font-black">+</span>EMT Review UAE
  </Link>
);

export default async function Nav() {
  const { user, profile } = await getViewer();
  const role = profile?.role;
  return (
    <header className="chrome bg-head text-white on-blue">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5">
        <Brand />
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] font-semibold text-white/90">
          {user ? (
            <>
              <Link href="/study" className="hover:text-white">Study</Link>
              <Link href="/videos" className="hover:text-white">Videos</Link>
              {(role === "instructor" || role === "admin") && <Link href="/instructor" className="hover:text-white">Instructor</Link>}
              {role === "admin" && <Link href="/admin" className="hover:text-white">Admin</Link>}
              <Link href="/account" className="hover:text-white">Account</Link>
              <form action={signOut}><button className="hover:text-white hover:underline cursor-pointer">Sign out</button></form>
            </>
          ) : (
            <>
              <Link href="/pricing" className="hover:text-white">Pricing</Link>
              <Link href="/login" className="hover:text-white">Log in</Link>
              <Link href="/signup" className="bg-yel text-[#0b2a63] rounded-lg px-3 py-1.5">Sign up</Link>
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
      <div className="wrap py-2.5 min-h-[60px] flex items-center"><Brand /></div>
      <div className="rule" />
    </header>
  );
}
