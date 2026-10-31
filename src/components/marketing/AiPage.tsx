"use client";
import Link from "next/link";
import { FEATURE_BY_SLUG, featureHref, hrefForTitle } from "@/content/features";
import { AI_PAGE } from "@/content/ai";
import { asset, getRegisterUrl } from "@/lib/site";
import { AiMock } from "@/components/marketing/Mockups";
import Icon from "@/components/marketing/Icon";
import { BG, BeforeAfter, Btn, CtaBand, FaqList, FeatureGrid, PageHero, PageShell, Section, SectionHeading, SoonBadge, Steps } from "@/components/marketing/Sections";

export default function AiPage() {
  const { color } = AI_PAGE;
  const signup = getRegisterUrl();

  return (
    <PageShell logoSrc={asset(AI_PAGE.logo)}>
      <PageHero
        eyebrow={AI_PAGE.eyebrow}
        title={AI_PAGE.headline}
        highlight={AI_PAGE.highlight}
        sub={AI_PAGE.sub}
        color={color}
        media={AI_PAGE.heroMedia}
        primary={{ label: "Book early access", href: "/demo" }}
        secondary={{ label: "Create free account", href: signup }}
        note="Coming soon · Join the waitlist in a free demo"
        aside={<AiMock color={color} />}
      />

      <Section bg={BG.navy}>
        <SectionHeading eyebrow="Why switch" color={color} title={<>What changes when AI handles the busywork</>} />
        <BeforeAfter pains={AI_PAGE.pains} color={color} />
      </Section>

      <Section id="use-cases">
        <SectionHeading eyebrow="Use cases" color={color} title="Real situations, solved." sub="How shippers, brokers and carriers put DrayGo AI to work." />
        <div className="grid gap-5 md:grid-cols-3">
          {AI_PAGE.useCases.map((u, i) => (
            <div key={u.situation} className="mk-reveal flex flex-col rounded-2xl p-7 transition hover:-translate-y-0.5" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)", "--d": `${i * 100}ms` } as React.CSSProperties}>
              <div className="text-[11px] font-extrabold uppercase tracking-[0.14em]" style={{ color }}>The situation</div>
              <h3 className="mt-2 text-[19px] font-bold leading-snug">{u.situation}</h3>
              <p className="mt-3 text-[14.5px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{u.story}</p>
              <p className="mt-4 flex gap-2 text-[14.5px] font-semibold"><span style={{ color }} className="shrink-0 mt-0.5"><Icon name="check" size={17} strokeWidth={2.6} /></span>{u.outcome}</p>
              <div className="mt-auto pt-5 flex flex-wrap gap-2">
                {u.features.map((slug) => FEATURE_BY_SLUG[slug]).filter(Boolean).map((f) => (
                  <Link key={f.slug} href={featureHref(f.slug)} className="rounded-full px-3 py-1 text-[12px] font-semibold transition hover:opacity-80" style={{ background: `${color}14`, color, border: `1px solid ${color}40` }}>{f.title}</Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="features" bg={BG.navy}>
        <SectionHeading eyebrow="Capabilities" color={color}
          title={<>AI built for drayage operations.</>}
          sub="Matching, returns, alerts and answers — in the same place you already run jobs."
          action={<SoonBadge />} />
        <FeatureGrid features={AI_PAGE.features.map((f) => ({ ...f, href: hrefForTitle(f.title) }))} color={color} />
      </Section>

      <Section id="how">
        <SectionHeading eyebrow="How it works" color={color} title="Suggestions where you already work." />
        <Steps steps={AI_PAGE.steps} color={color} />
      </Section>

      <Section id="plans" bg={BG.navy}>
        <div className="rounded-2xl p-8 md:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6"
          style={{ background: `linear-gradient(120deg, ${color}1a, rgba(255,255,255,0.02))`, border: `1px solid ${color}40` }}>
          <div className="max-w-xl">
            <h2 className="text-[24px] md:text-[30px] font-black tracking-tight">Early access for DrayGo teams.</h2>
            <p className="mt-2 text-[15px] text-white/60 leading-relaxed">
              Create a free account today. Book a demo to see what&apos;s shipping next and get on the DrayGo AI waitlist.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Btn href="/demo" color={color}>Book a demo</Btn>
            <Btn href={signup} variant="ghost">Create free account</Btn>
          </div>
        </div>
      </Section>

      <Section>
        <div className="max-w-[860px] mx-auto">
          <SectionHeading center eyebrow="FAQ" color={color} title="Questions, answered." />
          <FaqList faqs={AI_PAGE.faqs} />
          <p className="mt-8 text-center text-[14px] text-white/50">More answers on the <Link href="/faq" className="font-semibold text-white underline underline-offset-4">FAQ page</Link>.</p>
        </div>
      </Section>

      <CtaBand color={color}
        title={<>Ready for AI that knows drayage?</>}
        sub="Book a demo for early access, or create a free DrayGo account and explore the platform today."
        primary={{ label: "Book early access", href: "/demo" }}
        secondary={{ label: "Create free account", href: signup }} />
    </PageShell>
  );
}
