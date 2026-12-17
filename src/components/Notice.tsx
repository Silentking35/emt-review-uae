export default function Notice({ error, message }: { error?: string; message?: string }) {
  if (!error && !message) return null;
  return (
    <p role="status" className={`rounded-lg px-4 py-3 mb-4 text-[15px] ${error ? "bg-badbg text-bad" : "bg-okbg text-ok"}`}>
      {error || message}
    </p>
  );
}
