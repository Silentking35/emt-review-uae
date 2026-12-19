import Link from "next/link";
import { getViewer } from "@/lib/auth";
import NavLinks from "./NavLinks";
import ThemeToggle from "./ThemeToggle";
import { BRAND, BRAND_FULL } from "@/lib/brand";

// The IESDM seal, with the short name and a small-capitals descriptor.
const Brand = () => (
  <Link href="/" className="flex items-center gap-2 sm:gap-2.5 leading-none">
    {/* eslint-disable-next-line @next/next/no-img-element -- small fixed-size logo, already sized */}
    <img src="/logo-160.png" alt="" width={40} height={40} className="size-10 shrink-0" />
    <span className="grid gap-1">
      <span className="serif text-base min-[400px]:text-lg sm:text-xl font-semibold tracking-tight whitespace-nowrap">{BRAND}</span>
      <span className="hidden sm:block text-[10.5px] uppercase tracking-[0.18em] text-white/70">{BRAND_FULL}</span>
    </span>
  </Link>
);

export default async function Nav() {
  const { user, profile } = await getViewer();
  const role = profile?.role;
  return (
    <header className="chrome relative bg-head text-white on-blue">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5">
        <Brand />
        <nav aria-label="Main" className="flex items-center gap-x-1 sm:gap-x-4 text-[15px] font-medium text-white/85">
          <NavLinks signedIn={!!user} role={role} />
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
