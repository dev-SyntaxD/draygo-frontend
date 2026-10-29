"use client";
import Link from "next/link";
import { SERVICES, SERVICE_BY_SLUG, serviceHref } from "@/content/marketplace";
import Icon, { type IconName } from "@/components/marketing/Icon";
import ServiceCard, { ServiceMark } from "@/components/marketing/ServiceCard";
import { BG, CtaBand, ImageSplit, PageHero, PageShell, Section, SectionHeading } from "@/components/marketing/Sections";

// How the services feed each other, as three left-to-right flows.
const FLOWS: { title: string; desc: string; chain: string[] }[] = [
  { title: "Pricing a move", desc: "The route drives the miles, the miles find the tolls, and everything lands in one itemised rate.", chain: ["drayroute", "draytoll", "drayrate"] },
  { title: "Moving the container", desc: "Live GPS events become secure records, and verified milestones release payment.", chain: ["draygps", "drayblockchain", "draypay"] },
  { title: "Paying for services", desc: "One DrayChain balance pays for rates, permits and other paid actions.", chain: ["draychain", "drayoverweight", "drayrate"] },
];

const WHY: [IconName, string, string][] = [
  ["users", "One account", "Every service works with your DrayGo sign-in. No extra logins."],
  ["wallet", "One balance", "DrayChain credits pay for paid services across the platform."],
  ["route", "Shared data", "Routes, jobs and tracking flow between services automatically."],
  ["shield", "Verified network", "Phone-verified accounts and FMCSA-checked carriers and brokers."],
];

export default function MarketplacePage() {
  const available = SERVICES.filter((s) => s.status === "available");
  const soon = SERVICES.filter((s) => s.status === "soon");
  return (
    <PageShell>
      <PageHero
        eyebrow="DrayGo Marketplace"
        title="Connected services for"
        highlight="every part of the move."
        sub="Rates, routes, tolls, GPS, credits, permits, payments, smart contracts and AI. Each DrayGo service does one job well, and they all work together on one platform."
        media="/ecosystem-hero.mp4"
        primary={{ label: "Explore services", href: "#services" }}
        secondary={{ label: "Book a demo", href: "/demo" }}
      />

      <Section id="services" className="scroll-mt-28">
        <SectionHeading eyebrow="Available now" title={`${available.length} services you can use today.`} sub="Live on DrayGo and ready the moment you sign up." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {available.map((s) => <ServiceCard key={s.slug} s={s} />)}
        </div>
      </Section>

      <Section bg={BG.navy}>
        <SectionHeading eyebrow="Coming soon" color="#f59e0b" title="Next on the marketplace." sub="In development and coming to DrayGo. Book a demo to hear about early access." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {soon.map((s) => <ServiceCard key={s.slug} s={s} />)}
        </div>
      </Section>

      <Section>
        <SectionHeading center eyebrow="How it connects" title="Services that work together." sub="Every service shares data with the others, so a move is priced, tracked, secured and paid without re-entering anything." />
        <div className="space-y-5">
          {FLOWS.map((f) => (
            <div key={f.title} className="grid lg:grid-cols-[0.8fr_2fr] gap-5 items-center rounded-2xl p-6" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
              <div>
                <h3 className="text-[18px] font-bold">{f.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{f.desc}</p>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {f.chain.map((slug, i) => {
                  const s = SERVICE_BY_SLUG[slug];
                  return (
                    <div key={slug} className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
                      <Link href={serviceHref(slug)} className="flex-1 flex items-center gap-3 rounded-xl px-4 py-3 transition hover:opacity-80" style={{ background: `${s.color}0d`, border: `1px solid ${s.color}35` }}>
                        <ServiceMark s={s} size={36} />
                        <div className="min-w-0"><div className="text-[15px] font-bold">{s.name}</div><div className="text-[12px] truncate" style={{ color: "var(--mk-muted)" }}>{s.label}</div></div>
                      </Link>
                      {i < f.chain.length - 1 && <span className="self-center text-[#fc0b05] rotate-90 sm:rotate-0"><Icon name="arrow" size={20} strokeWidth={2.4} /></span>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section bg={BG.navy}>
        <ImageSplit image="/media/port-cranes-ship.jpg" alt="Container ship under cranes at a terminal" caption="From the ship to the warehouse"
          eyebrow="Built on DrayGo" flip
          title="Every service shares the same job, route and record."
          text="A rate from DrayRate, a route from DrayRoute, tolls from DrayToll and live position from DrayGPS all attach to the same container job. Nothing is re-entered, and everyone in the move works from the same facts."
          points={["One job record shared by every service", "One sign-in across the marketplace", "One DrayChain balance for paid services"]}
          cta={{ label: "Book a demo", href: "/demo" }} />
      </Section>

      <Section>
        <SectionHeading center eyebrow="Why the marketplace" title="One platform. Every service." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WHY.map(([icon, t, d]) => (
            <div key={t} className="rounded-2xl p-6" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
              <span className="text-[#fc0b05]"><Icon name={icon} /></span>
              <h3 className="mt-4 text-[17px] font-bold">{t}</h3>
              <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{d}</p>
            </div>
          ))}
        </div>
        <p className="mt-10 text-center text-[15px]" style={{ color: "var(--mk-muted)" }}>
          Need credits? <Link href="/pricing#buy-credits" className="font-semibold text-[#fc0b05] underline underline-offset-4">Buy DrayChain credits</Link> · Want the full picture? <Link href="/features" className="font-semibold text-[#fc0b05] underline underline-offset-4">See all features</Link>
        </p>
      </Section>

      <CtaBand roles title="Start with one service. Grow into all of them." sub="Create a free DrayGo account and the marketplace is ready when you are." />
    </PageShell>
  );
}
