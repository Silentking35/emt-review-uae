import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import Nav, { NavShell } from "@/components/Nav";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "EMT Review UAE", template: "%s · EMT Review UAE" },
  description: "Practice questions and mock exams for the DOH, DCAS and MOH EMT exams in the UAE.",
  appleWebApp: { capable: true, title: "EMT Review", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#0b3d91", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans text-base leading-relaxed">
        <Suspense fallback={<NavShell />}><Nav /></Suspense>
        <main className="flex-1"><Suspense fallback={<div className="wrap py-16 text-mute">Loading…</div>}>{children}</Suspense></main>
        <footer className="border-t border-line text-mute text-sm py-6">
          <div className="wrap flex flex-wrap gap-x-5 gap-y-2 justify-between">
            <span>Original practice questions. Not affiliated with DOH, DCAS or MOHAP.</span>
            <span className="flex gap-4"><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link><Link href="/refunds">Refunds</Link></span>
          </div>
        </footer>
      </body>
    </html>
  );
}
