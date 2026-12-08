"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function StatsLive() {
  const router = useRouter();
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const updateTimer = () => {
      clearInterval(timer);
      if (!document.hidden) timer = setInterval(() => router.refresh(), 30_000);
    };
    updateTimer();
    document.addEventListener("visibilitychange", updateTimer);
    return () => {
      document.removeEventListener("visibilitychange", updateTimer);
      clearInterval(timer);
    };
  }, [enabled, router]);

  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-slate-700">
      <input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} className="h-4 w-4" />
      Live refresh (30 seconds)
    </label>
  );
}
