export default function Loading() {
  return <div role="status" className="space-y-4 motion-safe:animate-pulse">
    <span className="sr-only">Loading Ads admin</span>
    <div aria-hidden className="h-28 rounded-3xl bg-slate-200" />
    <div aria-hidden className="grid gap-4 md:grid-cols-2">
      <div className="h-36 rounded-2xl bg-white" /><div className="h-36 rounded-2xl bg-white" />
    </div>
  </div>;
}
