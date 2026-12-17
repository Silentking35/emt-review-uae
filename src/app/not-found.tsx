import Link from "next/link";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="wrap py-16 sm:py-24 max-w-xl">
      <p className="text-blued font-extrabold mb-2">404</p>
      <h1 className="text-4xl font-extrabold mb-3">We couldn&apos;t find that page</h1>
      <p className="text-mute mb-6">The link may be old or mistyped.</p>
      <div className="flex flex-wrap gap-3">
        <Link className="btn" href="/study">Go to study</Link>
        <Link className="btn-ghost" href="/">Home</Link>
      </div>
    </div>
  );
}
