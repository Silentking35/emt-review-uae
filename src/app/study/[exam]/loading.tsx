import { Line } from "@/components/Skeleton";

// Shown inside the exam header while a tab (Overview, Mock exam, Practice, Progress) loads.
export default function Loading() {
  return (
    <div className="wrap py-6 sm:py-8" role="status" aria-label="Loading">
      <div className="panel max-w-3xl grid gap-4">
        <Line w="w-1/2" h="h-7" /><Line w="w-3/4" />
        <div className="grid gap-2 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <Line key={i} h="h-14" />)}</div>
        <Line w="w-40" h="h-11" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
