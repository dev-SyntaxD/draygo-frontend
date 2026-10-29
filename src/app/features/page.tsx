"use client";
import Link from "next/link";
import { FEATURES, FEATURE_CATEGORIES, featureHref } from "@/content/features";
import Icon from "@/components/marketing/Icon";
import { BG, CtaBand, PageHero, PageShell, Section, SoonBadge } from "@/components/marketing/Sections";

export default function FeaturesPage() {
  const accent = "#fc0b05";
  const groups = FEATURE_CATEGORIES
    .map((c) => ({ ...c, items: FEATURES.filter((f) => f.category === c.name) }))
    .filter((g) => g.items.length);

  const live = FEATURES.filter((f) => f.status === "live" && !f.free).length;
  const free = FEATURES.filter((f) => f.free).length;
  const soon = FEATURES.filter((f) => f.status === "soon").length;

  return (
    <PageShell>
      <PageHero
        eyebrow="All features"
        title="Every feature, explained."
        highlight="Find the one that fixes your problem."
        sub={`${live} platform features live today, ${free} free calculators anyone can use, and ${soon} more on the way. Open any feature to see the problem it solves, how it works, and what you gain.`}
        media="/ecosystem-hero.mp4"
        primary={{ label: "Book a demo", href: "/demo" }}
        secondary={{ label: "Explore the marketplace", href: "/marketplace" }}
      />

      {groups.map((g, i) => (
        <Section key={g.name} id={g.name.replace(/\W+/g, "-").toLowerCase()} bg={i % 2 ? BG.navy : BG.deep} className="!py-14 md:!py-20 scroll-mt-40">
          <div className="mk-reveal mb-8">
            <div className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-[#fc0b05]">{String(i + 1).padStart(2, "0")} · {g.items.length} {g.items.length === 1 ? "feature" : "features"}</div>
            <h2 className="mt-2 text-[28px] md:text-[38px] font-black tracking-tight">{g.name}</h2>
            <p className="mt-1 text-[15.5px] text-white/55">{g.blurb}</p>
          </div>
          <div className="grid gap-4 md:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((f, k) => {
              const color = f.status === "soon" ? "#f59e0b" : accent;
              return (
                <Link key={f.slug} href={featureHref(f.slug)} className="mk-reveal group flex flex-col rounded-2xl p-6 transition hover:bg-white/[0.06] hover:-translate-y-0.5"
                  style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)", "--d": `${(k % 3) * 80}ms` } as React.CSSProperties}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="h-11 w-11 rounded-xl flex items-center justify-center" style={{ background: `${color}1f`, color }}><Icon name={f.icon} /></div>
                    {f.status === "soon" && <SoonBadge />}
                    {f.free && <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#16a34a] bg-[#16a34a]/10 border border-[#16a34a]/30">Free · Try it</span>}
                  </div>
                  <h3 className="mt-5 text-[17px] font-bold leading-snug">{f.title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{f.summary}</p>
                  <div className="mt-4 pt-4 border-t border-white/[0.07] text-[13px] text-white/50"><span className="font-semibold text-white/70">Solves:</span> {f.before[0]}</div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-white/80 group-hover:text-white">{f.free ? "Use it free" : "See how it works"} <Icon name="arrow" size={14} strokeWidth={2.5} /></span>
                </Link>
              );
            })}
          </div>
        </Section>
      ))}

      <CtaBand roles title="Pick your role and get started." sub="Every account is free to create. You only pay for the actions you take, or choose a plan." />
    </PageShell>
  );
}
