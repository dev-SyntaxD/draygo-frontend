"use client";
// Home hero stats row. The rate coverage figures are DrayRate's (Draygo quotes are powered by
// Drayagerate.net); the load board figure is live from the public board (GET /jobs, scope=board).
import { useEffect, useState } from "react";
import { fetchBoardJobs } from "@/lib/load-board-api";

function compact(n: number): string {
  if (n >= 10_000) return `${Math.floor(n / 1000)}K+`;
  if (n >= 1_000) return `${(Math.floor(n / 100) / 10).toFixed(1).replace(/\.0$/, "")}K+`;
  return String(n);
}

export default function HeroStats() {
  const [jobs, setJobs] = useState<number | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    fetchBoardJobs({ limit: 1 }, ctrl.signal)
      .then((p) => setJobs(p.total ?? null))
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  const stats: [string, string][] = [
    ["85+", "Port markets"],
    ["12K+", "Lanes priced"],
    ["48", "States covered"],
    [jobs != null ? compact(jobs) : "—", "Load board jobs"],
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
      {stats.map(([v, l]) => (
        <div key={l}>
          <dt className="sr-only">{l}</dt>
          <dd className="font-black tracking-tight text-[30px] md:text-[34px] leading-none tabular-nums">{v}</dd>
          <dd className="mt-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">{l}</dd>
        </div>
      ))}
    </dl>
  );
}
