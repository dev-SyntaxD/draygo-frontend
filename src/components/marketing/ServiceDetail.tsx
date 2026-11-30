"use client";
import Link from "next/link";
import { asset, getRegisterUrl } from "@/lib/site";
import { ALL_ROLES } from "@/content/platform";
import { FEATURE_BY_SLUG, featureHref } from "@/content/features";
import { SERVICES, SERVICE_BY_SLUG, serviceHref } from "@/content/marketplace";
import Icon from "@/components/marketing/Icon";
import ServiceCard, { AvailableBadge } from "@/components/marketing/ServiceCard";
import { BG, Btn, CtaBand, Eyebrow, PageShell, Section, SectionHeading, SoonBadge } from "@/components/marketing/Sections";

export default function ServiceDetailView({ slug }: { slug: string }) {
  const s = SERVICE_BY_SLUG[slug];
  const soon = s.status === "soon";
  const roles = ALL_ROLES.filter((r) => s.roles.includes(r.key));
  const connects = s.connects.map((c) => SERVICE_BY_SLUG[c]).filter(Boolean);
  const features = s.features.map((f) => FEATURE_BY_SLUG[f]).filter(Boolean);
  const idx = SERVICES.findIndex((x) => x.slug === slug);
  const prev = SERVICES[(idx - 1 + SERVICES.length) % SERVICES.length];
  const next = SERVICES[(idx + 1) % SERVICES.length];
  const primary = s.cta ?? (soon ? { label: "Book a demo for early access", href: "/demo" } : { label: `Try ${s.name} free`, href: getRegisterUrl() });

  return (
    <PageShell>
      {/* Hero */}
      <section className="relative overflow-hidden px-4 sm:px-6" style={{ background: BG.navy }}>
        <img src={asset(s.image)} alt="" className="mk-kenburns absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(100deg, rgba(4,10,22,0.96) 0%, rgba(4,10,22,0.86) 55%, rgba(4,10,22,0.55) 100%)" }} />
        <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(760px 420px at 12% 10%, ${s.color}2e, transparent 65%)` }} />
        <div className="relative max-w-[1200px] mx-auto pt-10 pb-16 md:pb-24">
          <nav aria-label="Breadcrumb" className="text-[13px] text-white/50 mb-10">
            <Link href="/marketplace" className="hover:text-white">Marketplace</Link>
            <span className="mx-2">/</span>
            <span className="text-white/80">{s.name}</span>
          </nav>
          <div className="grid lg:grid-cols-[1.3fr_0.7fr] gap-10 items-start">
            <div className="mk-hero-in">
              <div className="flex items-center gap-3 flex-wrap mb-5">
                <Eyebrow color={s.color}>{s.label}</Eyebrow>
                <div className="mb-5">{soon ? <SoonBadge /> : <AvailableBadge />}</div>
              </div>
              <div className="flex items-center gap-4">
                <span className="h-16 w-16 rounded-2xl flex items-center justify-center shrink-0" style={{ background: `${s.color}26`, color: s.color, border: `1px solid ${s.color}55` }}><Icon name={s.icon} size={32} /></span>
                <h1 className="font-black tracking-[-0.03em] leading-[1.02] text-[42px] sm:text-[56px] md:text-[68px]">{s.name}</h1>
              </div>
              <p className="mt-6 text-[22px] md:text-[28px] font-bold leading-snug" style={{ color: s.color }}>{s.tagline}</p>
              <p className="mt-4 text-[16.5px] md:text-[18px] text-white/70 leading-relaxed max-w-[640px]">{s.summary}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Btn href={primary.href} color={s.color} size="lg">{primary.label}</Btn>
                <Btn href={soon ? "/marketplace" : "/demo"} variant="ghost" size="lg">{soon ? "See available services" : "Book a demo"}</Btn>
              </div>
            </div>
            <aside className="mk-reveal rounded-2xl p-6" style={{ background: "rgba(8,25,43,0.55)", border: "1px solid rgba(255,255,255,0.14)", backdropFilter: "blur(12px)" }}>
              {s.logo && <img src={asset(s.logo)} alt={s.name} className="h-9 w-auto mb-5" />}
              <div className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/45">Built for</div>
              <ul className="mt-3 space-y-2">
                {roles.map((r) => (
                  <li key={r.key}>
                    <Link href={r.href} className="flex items-center justify-between rounded-lg px-4 py-2.5 text-[14px] font-semibold transition hover:bg-white/[0.06]" style={{ border: `1px solid ${r.color}45` }}>
                      <span className="flex items-center gap-2.5"><span className="h-2 w-2 rounded-full" style={{ background: r.color }} />{r.plural}</span>
                      <Icon name="arrow" size={15} strokeWidth={2.5} />
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-5 pt-5 border-t border-white/10 text-[13px] text-white/60">
                <span className="font-semibold text-white/85">Status: </span>{soon ? "Coming soon" : "Available on Draygo"}
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Problem */}
      <Section>
        <div className="grid lg:grid-cols-[0.4fr_1fr] gap-6 lg:gap-12">
          <div><Eyebrow color="#ef4444">The problem</Eyebrow><h2 className="font-black tracking-[-0.025em] text-[28px] md:text-[36px] leading-tight">Why {s.name} exists</h2></div>
          <p className="text-[19px] md:text-[23px] leading-relaxed">{s.problem}</p>
        </div>
      </Section>

      {/* Capabilities */}
      <Section bg={BG.navy}>
        <SectionHeading eyebrow="What it does" color={s.color} title={soon ? `What ${s.name} will do` : `What ${s.name} does`} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {s.capabilities.map((c) => (
            <div key={c.title} className="rounded-2xl p-6" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
              <span className="h-8 w-8 rounded-full flex items-center justify-center" style={{ background: `${s.color}18`, color: s.color }}><Icon name="check" size={16} strokeWidth={2.8} /></span>
              <h3 className="mt-4 text-[17px] font-bold">{c.title}</h3>
              <p className="mt-1.5 text-[14.5px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{c.desc}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* How it works */}
      <Section>
        <SectionHeading eyebrow="How it works" color={s.color} title={soon ? "How it will work" : "How it works"} />
        <ol className="grid gap-5 md:grid-cols-3">
          {s.how.map((h, i) => (
            <li key={h.title} className="rounded-2xl p-7" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
              <div className="text-[44px] font-black leading-none tabular-nums" style={{ color: `${s.color}66` }}>{String(i + 1).padStart(2, "0")}</div>
              <h3 className="mt-4 text-[18px] font-bold">{h.title}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{h.desc}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Benefits */}
      <Section bg={BG.navy}>
        <SectionHeading eyebrow="Advantages" color={s.color} title="What you gain" />
        <div className="grid gap-5 md:grid-cols-3">
          {s.benefits.map((b) => (
            <div key={b.title} className="rounded-2xl p-7" style={{ background: `${s.color}0d`, border: `1px solid ${s.color}38` }}>
              <span style={{ color: s.color }}><Icon name="sparkle" size={22} /></span>
              <h3 className="mt-4 text-[19px] font-bold">{b.title}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{b.desc}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Connects with */}
      <Section>
        <SectionHeading eyebrow="Connects with" color={s.color} title={`Works with other Draygo services`} action={<Btn href="/marketplace" variant="link">All services</Btn>} />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {connects.map((c) => <ServiceCard key={c.slug} s={c} />)}
        </div>
        {features.length > 0 && (
          <div className="mt-10">
            <div className="text-[12px] font-extrabold uppercase tracking-[0.14em]" style={{ color: "var(--mk-muted)" }}>Related platform features</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {features.map((f) => (
                <Link key={f.slug} href={featureHref(f.slug)} className="rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition hover:opacity-80" style={{ background: `${s.color}12`, color: s.color, border: `1px solid ${s.color}40` }}>{f.title}</Link>
              ))}
            </div>
          </div>
        )}
      </Section>

      {/* Prev / next */}
      <nav aria-label="More services" className="mk-light px-4 sm:px-6 py-8 border-t border-white/10" style={{ background: "#f5f7fb" }}>
        <div className="max-w-[1200px] mx-auto grid grid-cols-2 gap-4">
          <Link href={serviceHref(prev.slug)} className="group rounded-xl px-5 py-4 transition hover:bg-white/[0.05]">
            <div className="text-[12px] uppercase tracking-[0.14em] text-white/40">← Previous</div>
            <div className="mt-1 text-[15px] font-bold text-white/85">{prev.name} · <span className="font-medium">{prev.label}</span></div>
          </Link>
          <Link href={serviceHref(next.slug)} className="group rounded-xl px-5 py-4 text-right transition hover:bg-white/[0.05]">
            <div className="text-[12px] uppercase tracking-[0.14em] text-white/40">Next →</div>
            <div className="mt-1 text-[15px] font-bold text-white/85">{next.name} · <span className="font-medium">{next.label}</span></div>
          </Link>
        </div>
      </nav>

      <CtaBand roles title={soon ? `Want early access to ${s.name}?` : `Start using ${s.name} today.`}
        sub={soon ? "Book a demo and we'll show you what's coming and when." : "Create a free Draygo account, or book a demo for a guided tour."} />
    </PageShell>
  );
}
