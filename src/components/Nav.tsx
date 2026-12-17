import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { signOut } from "@/app/(auth)/actions";

export default async function Nav() {
  const { user, profile } = await getViewer();
  const role = profile?.role;
  return (
    <header className="bg-blue text-white relative on-blue">
      <div className="wrap flex flex-wrap items-center justify-between gap-3 py-3 pb-5">
        <Link href="/" className="text-xl font-extrabold tracking-tight">EMT Review UAE</Link>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] font-semibold">
          {user ? (
            <>
              <Link href="/study">Study</Link>
              <Link href="/videos">Videos</Link>
              {(role === "instructor" || role === "admin") && <Link href="/instructor">Instructor</Link>}
              {role === "admin" && <Link href="/admin">Admin</Link>}
              <Link href="/account">Account</Link>
              <form action={signOut}><button className="underline-offset-2 hover:underline cursor-pointer">Sign out</button></form>
            </>
          ) : (
            <>
              <Link href="/pricing">Pricing</Link>
              <Link href="/login">Log in</Link>
              <Link href="/signup" className="bg-yel text-blue rounded-lg px-3 py-1.5">Sign up</Link>
            </>
          )}
        </nav>
      </div>
      <div className="stripes absolute inset-x-0 bottom-0 h-2" />
    </header>
  );
}

export function NavShell() {
  return (
    <header className="bg-blue text-white relative on-blue">
      <div className="wrap py-3 pb-5"><Link href="/" className="text-xl font-extrabold tracking-tight">EMT Review UAE</Link></div>
      <div className="stripes absolute inset-x-0 bottom-0 h-2" />
    </header>
  );
}
