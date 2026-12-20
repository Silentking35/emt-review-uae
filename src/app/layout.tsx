import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import Nav, { NavShell } from "@/components/Nav";
import { siteUrl } from "@/lib/site";
import { BRAND, BRAND_FULL, BRAND_LONG, TAGLINE } from "@/lib/brand";
import InviteHashRedirect from "@/components/InviteHashRedirect";
import SiteAnalytics from "@/components/SiteAnalytics";
import "./globals.css";

// Modern sans fonts: Plus Jakarta Sans for headings and the brand, Inter for reading text.
const body = Inter({ variable: "--font-body", subsets: ["latin"] });
const display = Plus_Jakarta_Sans({ variable: "--font-display", subsets: ["latin"] });

const description = "Structured preparation for the DOH, DCAS and MOH EMT licensing examinations in the UAE: a reviewed question bank with rationales, timed mock examinations and performance reports by domain.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${BRAND} · ${BRAND_FULL} · Preparation for the DOH, DCAS and MOH examinations`, template: `%s · ${BRAND}` },
  description,
  applicationName: BRAND,
  keywords: ["EMT exam UAE", "DOH EMT exam", "DCAS exam", "MOH EMT exam", "paramedic exam Abu Dhabi", "EMT practice questions Dubai"],
  openGraph: { type: "website", siteName: BRAND_LONG, title: BRAND_LONG, description, locale: "en_AE" },
  twitter: { card: "summary_large_image", title: BRAND_LONG, description },
  appleWebApp: { capable: true, title: BRAND, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#0a2a5c" }, { media: "(prefers-color-scheme: dark)", color: "#0d1a30" }],
  width: "device-width",
  initialScale: 1,
};

// Sets light or dark before the first paint, so the page never flashes the wrong colours.
// A saved choice (theme switch in the header) wins; otherwise it follows the phone or computer setting.
const themeScript = `(function(){try{var d=document.documentElement,s=localStorage.getItem("theme"),m=matchMedia("(prefers-color-scheme: dark)");function a(){d.dataset.theme=localStorage.getItem("theme")||(m.matches?"dark":"light")}a();if(!s)m.addEventListener("change",a)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} h-full antialiased`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="min-h-full flex flex-col font-sans text-base leading-relaxed">
        <InviteHashRedirect />
        <Suspense fallback={<NavShell />}><Nav /></Suspense>
        <main className="flex-1"><Suspense fallback={<div className="wrap py-16 text-mute">Loading…</div>}>{children}</Suspense></main>
        <footer className="chrome border-t border-line bg-card text-mute text-sm">
          <div className="wrap py-8 grid gap-6 sm:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element -- small fixed-size logo */}
              <img src="/logo-160.png" alt={`${BRAND} logo`} width={56} height={56} className="size-14 mb-2" loading="lazy" />
              <p className="serif text-ink text-base font-semibold mb-1">{BRAND}</p>
              <p className="text-ink mb-1">{BRAND_FULL}</p>
              <p className="italic text-ink/80 mb-2">{TAGLINE}</p>
              <p>Preparation for the UAE emergency medical technician licensing examinations.</p>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink mb-2">Policies</p>
              <ul className="grid gap-1"><li><Link href="/terms">Terms of use</Link></li><li><Link href="/privacy">Privacy policy</Link></li><li><Link href="/refunds">Refund policy</Link></li></ul>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink mb-2">Academic notice</p>
              <p>All questions are original and for study only. They do not replace accredited training or your service&apos;s clinical protocols. Not affiliated with DOH, DCAS or MOHAP.</p>
            </div>
          </div>
          <div className="border-t border-line"><p className="wrap py-3 text-xs">© {BRAND}: {BRAND_FULL}. All rights reserved.</p></div>
        </footer>
        <SiteAnalytics />
      </body>
    </html>
  );
}
