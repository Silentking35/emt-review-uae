import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import Nav, { NavShell } from "@/components/Nav";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"] });

const description = "Practice questions, explanations and mock exams for the DOH, DCAS and MOH EMT exams in the UAE. Start with a 3-day free trial.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "EMT Review UAE · DOH, DCAS and MOH exam practice", template: "%s · EMT Review UAE" },
  description,
  applicationName: "EMT Review UAE",
  keywords: ["EMT exam UAE", "DOH EMT exam", "DCAS exam", "MOH EMT exam", "paramedic exam Abu Dhabi", "EMT practice questions Dubai"],
  openGraph: { type: "website", siteName: "EMT Review UAE", title: "EMT Review UAE", description, locale: "en_AE" },
  twitter: { card: "summary_large_image", title: "EMT Review UAE", description },
  appleWebApp: { capable: true, title: "EMT Review", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#0b3d91" }, { media: "(prefers-color-scheme: dark)", color: "#0d1a30" }],
  width: "device-width",
  initialScale: 1,
};

// Sets light or dark before the first paint, so the page never flashes the wrong colours.
// A saved choice (theme switch in the header) wins; otherwise it follows the phone or computer setting.
const themeScript = `(function(){try{var d=document.documentElement,s=localStorage.getItem("theme"),m=matchMedia("(prefers-color-scheme: dark)");function a(){d.dataset.theme=localStorage.getItem("theme")||(m.matches?"dark":"light")}a();if(!s)m.addEventListener("change",a)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} h-full antialiased`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="min-h-full flex flex-col font-sans text-base leading-relaxed">
        <Suspense fallback={<NavShell />}><Nav /></Suspense>
        <main className="flex-1"><Suspense fallback={<div className="wrap py-16 text-mute">Loading…</div>}>{children}</Suspense></main>
        <footer className="chrome border-t border-line text-mute text-sm py-6">
          <div className="wrap flex flex-wrap gap-x-5 gap-y-2 justify-between">
            <span>Original practice questions. Not affiliated with DOH, DCAS or MOHAP.</span>
            <span className="flex gap-4"><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/refunds">Refunds</Link></span>
          </div>
        </footer>
      </body>
    </html>
  );
}
