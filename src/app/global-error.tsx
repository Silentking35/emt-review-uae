"use client";

// Last-resort page if the root layout itself fails. It can't use the site's CSS, so it styles itself.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 32, maxWidth: 560, margin: "0 auto" }}>
        <h1>Something went wrong</h1>
        <p>Please try again in a moment.</p>
        <button onClick={() => reset()} style={{ padding: "10px 18px", background: "#c8102e", color: "white", border: 0, borderRadius: 8, fontWeight: 700 }}>Try again</button>
      </body>
    </html>
  );
}
