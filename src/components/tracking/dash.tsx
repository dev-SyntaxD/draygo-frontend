"use client";
// Dashboard-style building blocks for the public tracking and quote pages. They copy the look
// of the Draygo dashboard (draygo-mono-repo/apps/dashboard): its dark theme colours, panels,
// metrics, details and timelines, so a visitor sees the same screens as in the product.
import Link from "next/link";
import type { ReactNode } from "react";
import Icon, { type IconName } from "@/components/marketing/Icon";

/** Dashboard dark theme (apps/dashboard/src/app/globals.css, .dark). */
export const D = {
  bg: "#0f172a",
  surface: "#1a202c",
  border: "#2d3748",
  muted: "#2d3748",
  text: "#f1f5f9",
  mutedText: "#94a3b8",
  primary: "#fc0b05",
} as const;

export function DashFrame({ children }: { children: ReactNode }) {
  return (
    <div className="py-5" style={{ background: D.bg, color: D.text, minHeight: "calc(100vh - 80px)" }}>
      <div className="mx-auto w-full max-w-[1400px] px-6">{children}</div>
    </div>
  );
}

/** Left column (scrolls) + right column (map, full height on large screens), like the dashboard. */
export function SplitView({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 lg:h-[calc(100vh-130px)] lg:min-h-[640px] lg:flex-row">
      <div className="space-y-4 overflow-y-auto pr-1 lg:w-[420px] lg:shrink-0">{left}</div>
      <div className="relative min-h-[420px] flex-1 overflow-hidden rounded-xl border" style={{ borderColor: D.border, background: "#0b1118" }}>
        {right}
      </div>
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mb-2 inline-flex items-center gap-1 text-sm hover:underline" style={{ color: D.mutedText }}>
      <span aria-hidden>←</span> {children}
    </Link>
  );
}

export function Pill({ children, color }: { children: ReactNode; color: string }) {
  return (
    <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase text-white" style={{ backgroundColor: color }}>
      {children}
    </span>
  );
}

export function DemoChip() {
  return (
    <span className="rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider"
      style={{ background: "rgba(245,184,0,0.15)", color: "#f5b800" }}
      title="Sample data for this preview. Sign in to Draygo for live tracking.">
      Demo data
    </span>
  );
}

export function SmallButton({ children, onClick, active = false, type = "button" }: { children: ReactNode; onClick?: () => void; active?: boolean; type?: "button" | "submit" }) {
  return (
    <button type={type} onClick={onClick}
      className="inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm font-medium transition hover:brightness-125"
      style={active ? { background: D.primary, borderColor: D.primary, color: "#fff" } : { background: D.surface, borderColor: D.border, color: D.text }}>
      {children}
    </button>
  );
}

export function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const id = `panel-${title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section aria-labelledby={id} className="rounded-xl border p-4" style={{ background: D.surface, borderColor: D.border }}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 id={id} className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Metric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg px-3 py-2" style={{ background: "rgba(45,55,72,0.5)" }}>
      <dt className="text-[11px] font-medium" style={{ color: D.mutedText }}>{label}</dt>
      <dd className="text-sm font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

export function Detail({ label, value, wide = false }: { label: string; value?: ReactNode; wide?: boolean }) {
  return (
    <div className={`min-w-0 ${wide ? "col-span-2" : ""}`}>
      <dt className="text-[11px] font-medium" style={{ color: D.mutedText }}>{label}</dt>
      <dd className="truncate text-sm">{value || "—"}</dd>
    </div>
  );
}

type LiveTone = "live" | "stale" | "off";
const TONE: Record<LiveTone, { dot: string; chip: string; label: string }> = {
  live: { dot: "#22c55e", chip: "rgba(34,197,94,0.15)", label: "Live" },
  stale: { dot: "#f59e0b", chip: "rgba(245,158,11,0.15)", label: "Delayed" },
  off: { dot: "#94a3b8", chip: "rgba(148,163,184,0.15)", label: "Not tracking" },
};
export function LiveChip({ tone = "live" }: { tone?: LiveTone }) {
  const t = TONE[tone];
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold" style={{ background: t.chip, color: t.dot }}>
      <span className="h-2 w-2 rounded-full" style={{ background: t.dot }} aria-hidden /> {t.label}
    </span>
  );
}

export type StepState = "done" | "active" | "pending";
export interface Step {
  title: string;
  subtitle?: string;
  time?: string;
  state: StepState;
}
const STEP_COLOR: Record<StepState, string> = { done: "#22c55e", active: "#f97316", pending: D.border };

/** Milestone timeline (Shipment booked → … → Delivered), like the dashboard's job timeline. */
export function Timeline({ steps }: { steps: Step[] }) {
  return (
    <ol className="relative">
      {steps.map((s, i) => (
        <li key={s.title} className="relative flex gap-3 pb-5 last:pb-0">
          {i < steps.length - 1 && (
            <span aria-hidden className="absolute top-6 bottom-0 left-[11px] w-0.5" style={{ background: s.state === "done" ? "#22c55e" : D.border }} />
          )}
          <span aria-hidden className="relative mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2"
            style={{ borderColor: STEP_COLOR[s.state], background: s.state === "done" ? "#22c55e" : D.surface }}>
            {s.state === "active" && <span className="h-2.5 w-2.5 animate-pulse rounded-full" style={{ background: "#f97316" }} />}
            {s.state === "done" && <span className="h-2 w-2 rounded-full bg-white" />}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold" style={{ color: s.state === "active" ? "#f97316" : s.state === "pending" ? D.mutedText : D.text }}>{s.title}</p>
            {s.subtitle && <p className="text-sm" style={{ color: D.mutedText }}>{s.subtitle}</p>}
            {s.time && <p className="mt-0.5 font-mono text-xs tracking-wider" style={{ color: D.mutedText }}>{s.time}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

/** Two-stop progress (pickup → delivery, last berth → destination), like the dashboard. */
export function StopProgress({ stops }: { stops: { type: string; name: string; state: string; when?: string; done: boolean; active: boolean }[] }) {
  return (
    <ol className="relative space-y-4 pl-7">
      <span aria-hidden className="absolute top-2 bottom-2 left-[9px] w-0.5" style={{ background: D.border }} />
      {stops.map((stop) => {
        const c = stop.done ? "#10b981" : stop.active ? "#f59e0b" : D.border;
        return (
          <li key={stop.type} className="relative">
            <span aria-hidden className="absolute top-0.5 -left-7 inline-flex h-5 w-5 items-center justify-center rounded-full border-2" style={{ borderColor: c, background: D.surface }}>
              <span className="h-2 w-2 rounded-full" style={{ background: c }} />
            </span>
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: D.mutedText }}>{stop.type}</p>
              <span className="text-[11px] font-semibold" style={{ color: D.mutedText }}>{stop.state}</span>
            </div>
            <p className="text-sm font-medium">{stop.name}</p>
            {stop.when && <p className="text-xs" style={{ color: D.mutedText }}>{stop.when}</p>}
          </li>
        );
      })}
    </ol>
  );
}

export function PersonRow({ role, name, sub, icon }: { role: string; name: string; sub?: string; icon: IconName }) {
  return (
    <div className="flex items-center gap-3">
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-full" style={{ background: "rgba(252,11,5,0.15)", color: D.primary }}>
        <Icon name={icon} size={16} />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide" style={{ color: D.mutedText }}>{role}</p>
        <p className="truncate text-sm font-semibold">{name}</p>
        {sub && <p className="truncate text-xs" style={{ color: D.mutedText }}>{sub}</p>}
      </div>
    </div>
  );
}

/** Compact "track another" search in the page header. */
export function HeaderSearch({ value, onChange, onSubmit, placeholder, label, error }: {
  value: string; onChange: (v: string) => void; onSubmit: () => void; placeholder: string; label: string; error?: string | null;
}) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} noValidate className="w-full">
      <label htmlFor="dash-search" className="sr-only">{label}</label>
      <div className="flex gap-2">
        <input id="dash-search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
          autoComplete="off" spellCheck={false} aria-invalid={!!error}
          className="min-w-0 flex-1 rounded-md border px-3 py-1.5 text-sm outline-none focus:border-[#94a3b8]"
          style={{ background: D.bg, borderColor: D.border, color: D.text }} />
        <SmallButton type="submit" active>Track</SmallButton>
      </div>
      {error && <p className="mt-1 text-xs text-[#f87171]">{error}</p>}
    </form>
  );
}

/** Reads ?q= on the client (static export: there are no server-side search params). */
export function readQuery(): string | null {
  if (typeof window === "undefined") return null;
  const q = new URLSearchParams(window.location.search).get("q");
  return q && q.trim() ? q.trim() : null;
}

export function setQuery(value: string) {
  const url = new URL(window.location.href);
  url.searchParams.set("q", value);
  window.history.pushState(null, "", url);
}
