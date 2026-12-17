// A labelled score bar: red under 60%, yellow under 80%, green above, unless a tone is given.
export default function Bar({ label, pct, txt, tone }: { label: string; pct: number; txt: string; tone?: string }) {
  const c = tone ?? (pct < 60 ? "bg-bad" : pct < 80 ? "bg-yel" : "bg-ok");
  return (
    <div className="grid grid-cols-[minmax(0,9em)_minmax(0,1fr)_3.2em] gap-3 items-center text-sm">
      <span>{label}</span>
      <span className="h-3 rounded-full bg-line overflow-hidden"><i className={`block h-full ${c}`} style={{ width: `${Math.max(2, Math.min(100, pct))}%` }} /></span>
      <span className="text-right tabular-nums">{txt}</span>
    </div>
  );
}
