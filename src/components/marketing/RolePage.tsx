"use client";
import Link from "next/link";
import { FEATURE_BY_SLUG, featureHref, hrefForTitle } from "@/content/features";
import { asset, getRegisterUrl } from "@/lib/site";
import { CREDIT_ACTIONS, ROLES, ROLE_PHOTOS, USE_CASES, inSentence, type Role } from "@/content/platform";
import { BG, BeforeAfter, ImageSplit, Btn, CtaBand, FaqList, FeatureGrid, PageHero, PageShell, Section, SectionHeading, Steps, AppBadges } from "@/components/marketing/Sections";
import Icon from "@/components/marketing/Icon";

// One template for the Shipper, Broker, Carrier, Dispatch and Driver pages, driven by content/platform.ts.
export default function RolePage({ role, mock, creditActions }: { role: Role; mock: React.ReactNode; creditActions?: string[] }) {
  const signup = getRegisterUrl(role.registerRole);
  const credits = creditActions ? CREDIT_ACTIONS.filter((c) => creditActions.includes(c.action)) : [];
  const pricingHref = `/pricing?role=${role.planRole ?? role.key}`;

  return (
    <PageShell logoSrc={role.key === "broker" || role.key === "carrier" || role.key === "dispatch" ? asset(role.logo) : undefined}>
      <PageHero
        eyebrow={role.eyebrow}
        title={role.headline}
        highlight={role.highlight}
        sub={role.sub}
        color={role.color}
        media={role.heroMedia}
        primary={{ label: `${role.cta}, free`, href: signup }}
        secondary={{ label: "Book a demo", href: "/demo" }}
        note={role.registerRole ? "Free to sign up · Verify your phone and you're in" : undefined}
        aside={mock}
      />

      <Section bg={BG.navy}>
        <SectionHeading eyebrow="Why switch" color={role.color} title={<>What changes when you move to DrayGo</>} />
        <BeforeAfter pains={role.pains} color={role.color} />
      </Section>

      <Section id="use-cases">
        <SectionHeading eyebrow="Use cases" color={role.color} title="Real situations, solved." sub={`How ${inSentence(role.plural)} use DrayGo day to day.`} />
        <div className="grid gap-5 md:grid-cols-3">
          {USE_CASES[role.key].map((u) => (
            <div key={u.situation} className="mk-reveal flex flex-col rounded-2xl p-7 transition hover:-translate-y-0.5" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)", "--d": `${USE_CASES[role.key].indexOf(u) * 100}ms` } as React.CSSProperties}>
              <div className="text-[11px] font-extrabold uppercase tracking-[0.14em]" style={{ color: role.color }}>The situation</div>
              <h3 className="mt-2 text-[19px] font-bold leading-snug">{u.situation}</h3>
              <p className="mt-3 text-[14.5px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{u.story}</p>
              <p className="mt-4 flex gap-2 text-[14.5px] font-semibold"><span style={{ color: role.color }} className="shrink-0 mt-0.5"><Icon name="check" size={17} strokeWidth={2.6} /></span>{u.outcome}</p>
              <div className="mt-auto pt-5 flex flex-wrap gap-2">
                {u.features.map((slug) => FEATURE_BY_SLUG[slug]).filter(Boolean).map((f) => (
                  <Link key={f.slug} href={featureHref(f.slug)} className="rounded-full px-3 py-1 text-[12px] font-semibold transition hover:opacity-80" style={{ background: `${role.color}14`, color: role.color, border: `1px solid ${role.color}40` }}>{f.title}</Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section bg={BG.navy}>
        <ImageSplit {...ROLE_PHOTOS[role.key]} color={role.color} cta={{ label: `${role.cta}, free`, href: signup }} />
      </Section>

      <Section id="features">
        <SectionHeading eyebrow="Features" color={role.color}
          title={<>Everything {inSentence(role.plural)} need, in one place.</>}
          sub="Available in your DrayGo dashboard from day one." />
        <FeatureGrid features={role.features.map((f) => ({ ...f, href: hrefForTitle(f.title) }))} color={role.color} />
      </Section>

      <Section id="how" bg={BG.navy}>
        <SectionHeading eyebrow="How it works" color={role.color} title="Up and running in four steps." />
        <Steps steps={role.steps} color={role.color} />
        {role.key === "driver" && <div className="mt-10"><AppBadges /></div>}
      </Section>

      {credits.length > 0 && (
        <Section id="plans">
          <div className="grid lg:grid-cols-[1fr_1fr] gap-10 items-center">
            <div>
              <SectionHeading eyebrow="Pricing" color={role.color} title="Free to join. Pay only when you act."
                sub="Sign up at no cost. Paid actions use credits ($1 each), or pick a subscription plan that covers them." />
              <div className="flex flex-wrap gap-3 -mt-4">
                <Btn href={pricingHref} color={role.color}>Compare plans</Btn>
                <Btn href={signup} variant="ghost">Create free account</Btn>
              </div>
            </div>
            <ul className="rounded-2xl divide-y divide-white/[0.08]" style={{ border: "1px solid var(--mk-line)", background: "var(--mk-card)" }}>
              {credits.map((c) => (
                <li key={c.action} className="flex items-center justify-between gap-4 px-6 py-4">
                  <div className="flex items-center gap-3">
                    <span style={{ color: role.color }}><Icon name="check" size={18} strokeWidth={2.5} /></span>
                    <div><div className="text-[14.5px] font-semibold">{c.action}</div><div className="text-[12.5px] text-white/50">{c.desc}</div></div>
                  </div>
                  <div className="text-[14px] font-bold tabular-nums whitespace-nowrap">{c.credits} credits</div>
                </li>
              ))}
            </ul>
          </div>
        </Section>
      )}

      {credits.length === 0 && (
        <Section id="plans">
          <div className="rounded-2xl p-8 md:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6"
            style={{ background: `linear-gradient(120deg, ${role.color}1a, rgba(255,255,255,0.02))`, border: `1px solid ${role.color}40` }}>
            <div className="max-w-xl">
              <h2 className="text-[24px] md:text-[30px] font-black tracking-tight">Free to join. Plans when you grow.</h2>
              <p className="mt-2 text-[15px] text-white/60 leading-relaxed">{role.planRole
                ? `${role.plural} are covered by their ${ROLES[role.planRole].label.toLowerCase()}'s plan. Start free and move up when the fleet needs more.`
                : `Start on the free plan and move up to a paid ${role.label.toLowerCase()} plan when you need more.`}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Btn href={pricingHref} color={role.color}>Compare plans</Btn>
              <Btn href={signup} variant="ghost">Create free account</Btn>
            </div>
          </div>
        </Section>
      )}

      <Section bg={BG.navy}>
        <div className="max-w-[860px] mx-auto">
          <SectionHeading center eyebrow="FAQ" color={role.color} title="Questions, answered." />
          <FaqList faqs={role.faqs} />
          <p className="mt-8 text-center text-[14px] text-white/50">More answers on the <Link href="/faq" className="font-semibold text-white underline underline-offset-4">FAQ page</Link>.</p>
        </div>
      </Section>

      <CtaBand color={role.color}
        title={<>Ready to {role.cta.toLowerCase()}?</>}
        sub={role.registerRole ? `Create your free ${role.label.toLowerCase()} account in a few steps.` : role.joinNote ?? "Download the app, or ask your carrier to add you to their fleet."}
        primary={{ label: `${role.cta}, free`, href: signup }}
        secondary={{ label: "Book a demo", href: "/demo" }} />
    </PageShell>
  );
}
