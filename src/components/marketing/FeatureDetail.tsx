"use client";
import Link from "next/link";
import { getRegisterUrl } from "@/lib/site";
import { ALL_ROLES, ROLES } from "@/content/platform";
import { CATEGORY_IMAGES, FEATURES, FEATURE_BY_SLUG, featureHref } from "@/content/features";
import { asset } from "@/lib/site";
import Icon from "@/components/marketing/Icon";
import { CALCULATORS } from "@/components/calculators";
import { BG, Btn, CtaBand, Eyebrow, PageShell, Section, SectionHeading, SoonBadge } from "@/components/marketing/Sections";

export default function FeatureDetailView({ slug }: { slug: string }) {
  const f = FEATURE_BY_SLUG[slug];
  const soon = f.status === "soon";
  const Calculator = f.calculator ? CALCULATORS[f.calculator] : null;
  const color = soon ? "#f59e0b" : ROLES[f.roles[0]].color;
  const roles = ALL_ROLES.filter((r) => f.roles.includes(r.key));
  const primaryRole = roles.find((r) => r.registerRole);
  const related = f.related.map((s) => FEATURE_BY_SLUG[s]).filter(Boolean);
  const idx = FEATURES.findIndex((x) => x.slug === slug);
  const prev = FEATURES[(idx - 1 + FEATURES.length) % FEATURES.length];
  const next = FEATURES[(idx + 1) % FEATURES.length];

  return (
    <PageShell>
      {/* Hero */}
      <section className="relative overflow-hidden px-4 sm:px-6" style={{ background: BG.navy }}>
        <img src={asset(CATEGORY_IMAGES[f.category])} alt="" className="mk-kenburns absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(100deg, rgba(4,10,22,0.96) 0%, rgba(4,10,22,0.86) 55%, rgba(4,10,22,0.6) 100%)" }} />
        <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(760px 420px at 12% 10%, ${color}26, transparent 65%)` }} />
        <div className="relative max-w-[1200px] mx-auto pt-10 pb-16 md:pb-24">
          <nav aria-label="Breadcrumb" className="text-[13px] text-white/50 mb-10">
            <Link href="/features" className="hover:text-white">All features</Link>
            <span className="mx-2">/</span>
            <Link href={`/features#${f.category.replace(/\W+/g, "-").toLowerCase()}`} className="hover:text-white">{f.category}</Link>
            <span className="mx-2">/</span>
            <span className="text-white/80">{f.title}</span>
          </nav>
          <div className="grid lg:grid-cols-[1.3fr_0.7fr] gap-10 items-start">
            <div className="mk-hero-in">
              <div className="flex items-center gap-3 flex-wrap">
                <Eyebrow color={color}>{f.category}</Eyebrow>
                {soon && <div className="mb-5"><SoonBadge /></div>}
              </div>
              <div className="flex items-center gap-4">
                <span className="h-14 w-14 rounded-2xl flex items-center justify-center shrink-0" style={{ background: `${color}22`, color }}><Icon name={f.icon} size={28} /></span>
                <h1 className="font-black tracking-[-0.03em] leading-[1.04] text-[34px] sm:text-[44px] md:text-[54px]">{f.title}</h1>
              </div>
              <p className="mt-6 text-[22px] md:text-[26px] font-bold leading-snug" style={{ color }}>{f.tagline}</p>
              <p className="mt-4 text-[16.5px] md:text-[18px] text-white/70 leading-relaxed max-w-[640px]">{f.summary}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                {Calculator
                  ? <Btn href="#try-it" color={color} size="lg">Use it free</Btn>
                  : soon
                  ? <Btn href="/demo" color={color} size="lg">Book a demo to learn more</Btn>
                  : <Btn href={getRegisterUrl(primaryRole?.registerRole)} color={color} size="lg">Try it free</Btn>}
                <Btn href={soon ? "/features" : "/demo"} variant="ghost" size="lg">{soon ? "See what's live today" : "Book a demo"}</Btn>
              </div>
            </div>
            <aside className="mk-reveal rounded-2xl p-6" style={{ background: "rgba(8,25,43,0.55)", border: "1px solid rgba(255,255,255,0.14)", backdropFilter: "blur(12px)" }}>
              <div className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/45">Built for</div>
              <ul className="mt-4 space-y-2">
                {roles.map((r) => (
                  <li key={r.key}>
                    <Link href={r.href} className="flex items-center justify-between rounded-lg px-4 py-3 text-[14.5px] font-semibold transition hover:bg-white/[0.06]" style={{ border: `1px solid ${r.color}45` }}>
                      <span className="flex items-center gap-2.5"><span className="h-2 w-2 rounded-full" style={{ background: r.color }} />{r.plural}</span>
                      <Icon name="arrow" size={15} strokeWidth={2.5} />
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-5 pt-5 border-t border-white/10 text-[13px] text-white/55">
                <span className="font-semibold text-white/80">Status: </span>{Calculator ? "Free to use, no account needed" : soon ? "Coming soon" : "Live in the Draygo dashboard"}
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Interactive calculator */}
      {Calculator && (
        <section id="try-it" className="px-4 sm:px-6 py-16 md:py-20 scroll-mt-28" style={{ background: "#f5f7fb", color: "#0b1220" }}>
          <div className="max-w-[1000px] mx-auto">
            <div className="text-center mb-10">
              <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#16a34a] bg-[#16a34a]/10 border border-[#16a34a]/30">
                <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />Free · No account needed
              </div>
              <h2 className="mt-4 font-black tracking-[-0.025em] text-[30px] md:text-[40px]">Try it now</h2>
            </div>
            <Calculator />
          </div>
        </section>
      )}

      {/* Problem */}
      <Section bg={BG.deep}>
        <div className="grid lg:grid-cols-[0.4fr_1fr] gap-6 lg:gap-12">
          <div><Eyebrow color="#ff6b62">The problem</Eyebrow><h2 className="font-black tracking-[-0.025em] text-[28px] md:text-[36px] leading-tight">Why this matters</h2></div>
          <p className="text-[19px] md:text-[23px] leading-relaxed text-white/85">{f.problem}</p>
        </div>
      </Section>

      {/* Before / after */}
      <Section bg={BG.navy}>
        <SectionHeading center eyebrow="Before & after" color={color} title={<>What changes with {f.title}</>} />
        <div className="grid md:grid-cols-2 gap-5">
          <div className="rounded-2xl p-7" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
            <div className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-white/45">Before: without Draygo</div>
            <ul className="mt-5 space-y-4">
              {f.before.map((b) => (
                <li key={b} className="flex gap-3 text-[15.5px] text-white/60"><span className="shrink-0 mt-0.5 h-6 w-6 rounded-full flex items-center justify-center bg-white/[0.06] text-white/40"><Icon name="x" size={14} strokeWidth={2.6} /></span>{b}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl p-7" style={{ background: `linear-gradient(160deg, ${color}1c, rgba(255,255,255,0.02))`, border: `1px solid ${color}55` }}>
            <div className="text-[12px] font-extrabold uppercase tracking-[0.16em]" style={{ color }}>{soon ? "After: with Draygo (coming soon)" : "After: with Draygo"}</div>
            <ul className="mt-5 space-y-4">
              {f.after.map((a) => (
                <li key={a} className="flex gap-3 text-[15.5px] text-white/90"><span className="shrink-0 mt-0.5 h-6 w-6 rounded-full flex items-center justify-center" style={{ background: color, color: "#08192b" }}><Icon name="check" size={14} strokeWidth={3} /></span>{a}</li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      {/* How it works */}
      <Section bg={BG.deep}>
        <SectionHeading eyebrow="How it works" color={color} title={soon ? "How it will work" : "How it works"} />
        <ol className="grid gap-5 md:grid-cols-3">
          {f.how.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl p-7" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
              <div className="text-[44px] font-black leading-none tabular-nums" style={{ color: `${color}55` }}>{String(i + 1).padStart(2, "0")}</div>
              <h3 className="mt-4 text-[18px] font-bold">{s.title}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{s.desc}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Advantages */}
      <Section bg={BG.navy}>
        <SectionHeading eyebrow="Advantages" color={color} title="What you gain" />
        <div className="grid gap-5 md:grid-cols-3">
          {f.benefits.map((b) => (
            <div key={b.title} className="rounded-2xl p-7" style={{ background: `${color}0f`, border: `1px solid ${color}38` }}>
              <span style={{ color }}><Icon name="sparkle" size={22} /></span>
              <h3 className="mt-4 text-[19px] font-bold">{b.title}</h3>
              <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{b.desc}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Related */}
      {related.length > 0 && (
        <Section bg={BG.deep}>
          <SectionHeading eyebrow="Works well with" color={color} title="Related features" action={<Btn href="/features" variant="link">All features</Btn>} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((r) => (
              <Link key={r.slug} href={featureHref(r.slug)} className="group rounded-2xl p-5 transition hover:bg-white/[0.06]" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
                <div className="flex items-center justify-between">
                  <span className="text-white/70"><Icon name={r.icon} /></span>
                  {r.status === "soon" && <SoonBadge />}
                </div>
                <h3 className="mt-4 text-[16px] font-bold">{r.title}</h3>
                <p className="mt-1.5 text-[13.5px] text-white/55 leading-relaxed">{r.summary}</p>
              </Link>
            ))}
          </div>
        </Section>
      )}

      {/* Prev / next */}
      <nav aria-label="More features" className="mk-light px-4 sm:px-6 py-8 border-t border-white/10" style={{ background: "#f5f7fb" }}>
        <div className="max-w-[1200px] mx-auto grid grid-cols-2 gap-4">
          <Link href={featureHref(prev.slug)} className="group rounded-xl px-5 py-4 transition hover:bg-white/[0.05]">
            <div className="text-[12px] uppercase tracking-[0.14em] text-white/40">← Previous</div>
            <div className="mt-1 text-[15px] font-bold group-hover:text-white text-white/85">{prev.title}</div>
          </Link>
          <Link href={featureHref(next.slug)} className="group rounded-xl px-5 py-4 text-right transition hover:bg-white/[0.05]">
            <div className="text-[12px] uppercase tracking-[0.14em] text-white/40">Next →</div>
            <div className="mt-1 text-[15px] font-bold group-hover:text-white text-white/85">{next.title}</div>
          </Link>
        </div>
      </nav>

      <CtaBand roles color={soon ? "#fc0b05" : color} title={soon ? "Want early access?" : `Start using ${f.title.toLowerCase()} today.`}
        sub={soon ? "Book a demo and we'll show you what's coming and when." : "Create a free account for your role, or book a demo for a guided tour."} />
    </PageShell>
  );
}
