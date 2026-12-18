// Placeholder shapes shown the moment a page is tapped, while its data loads.
export const Line = ({ w = "w-full", h = "h-4" }: { w?: string; h?: string }) => <span className={`block ${w} ${h} rounded bg-line motion-safe:animate-pulse`} />;

export function PageSkeleton({ cards = 3, label = "Loading" }: { cards?: number; label?: string }) {
  return (
    <div className="wrap py-6 sm:py-10" role="status" aria-label={label}>
      <div className="grid gap-3 mb-6"><Line w="w-28" h="h-3" /><Line w="w-2/3 max-w-md" h="h-8" /><Line w="w-full max-w-xl" /></div>
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="panel grid gap-3"><Line w="w-16" h="h-16" /><Line w="w-3/4" h="h-5" /><Line w="w-1/2" /></div>
        ))}
      </div>
      <span className="sr-only">{label}…</span>
    </div>
  );
}
