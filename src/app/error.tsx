"use client";
import Link from "next/link";
import { useEffect } from "react";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="wrap py-16 sm:py-24 max-w-xl" role="alert">
      <h1 className="text-4xl font-extrabold mb-3">Something went wrong</h1>
      <p className="text-mute mb-6">Your progress is saved. Please try again. If it keeps happening, check your connection or come back in a few minutes.{error.digest ? ` (Reference ${error.digest})` : ""}</p>
      <div className="flex flex-wrap gap-3">
        <button className="btn" onClick={() => reset()}>Try again</button>
        <Link className="btn-ghost" href="/">Home</Link>
      </div>
    </div>
  );
}
