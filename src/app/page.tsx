"use client";
import Link from "next/link";
import QuickActions from "@/components/QuickActions";
import HeroStats from "@/components/HeroStats";
import Chat from "@/components/Chat";
import RevealInit from "@/components/RevealInit";
import Icon, { type IconName } from "@/components/marketing/Icon";
import { LoadBoardMock, QuoteLinesCard, TrackingMock } from "@/components/marketing/Mockups";
import { AppBadges, BG, Btn, CtaBand, Eyebrow, FaqList, FeatureGrid, PageShell, RoleCards, Section, SectionHeading, SoonBadge, Steps } from "@/components/marketing/Sections";
import { CREDIT_PRICE_USD, GENERAL_FAQS, ROLES, TRUST_POINTS } from "@/content/platform";
import { asset, getRegisterUrl } from "@/lib/site";
import { FEATURES, FEATURE_BY_SLUG, featureHref } from "@/content/features";
import { SERVICES, serviceHref } from "@/content/marketplace";

const HOME_FEATURES = ["instant-quotes", "container-jobs", "carrier-bids", "live-tracking", "geofence-events", "detention-tracking", "mc-dot-verification", "analytics"];

// Move types Draygo prices and books (API job types: drayage, intermodal, port-to-port; dry and reefer boxes).
const MOVES: { icon: IconName; title: string; desc: string; href: string; image: string }[] = [
  { icon: "container", title: "Import delivery", desc: "Terminal to your warehouse or DC, one-way or round trip with the empty returned.", href: "/features/instant-quotes", image: "/media/truck-container-sunset.jpg" },
  { icon: "upload", title: "Export moves", desc: "Empty out, loaded back to the terminal, booked and tracked like any other job.", href: "/features/container-jobs", image: "/media/container-truck-yard.jpg" },
  { icon: "route", title: "Intermodal rail", desc: "Moves to and from rail ramps, priced as intermodal.", href: "/features/instant-quotes", image: "/media/rail-containers.jpg" },
  { icon: "anchor", title: "Port-to-port", desc: "Terminal-to-terminal transfers, priced as port-to-port.", href: "/features/terminal-directory", image: "/media/port-vehicle.jpg" },
  { icon: "bolt", title: "Urgent containers", desc: "Last free day? Post as Driver Express at a fixed express price.", href: "/features/driver-express", image: "/media/truck-night-road.jpg" },
  { icon: "fuel", title: "Dry & reefer", desc: "Dry and refrigerated containers, with fuel and surcharges priced in.", href: "/features/fuel-pricing", image: "/media/container-stacks.jpg" },
];

const COMPARE: [string, string, string][] = [
  ["Getting a price", "Email truckers and wait hours or days", "An itemised instant quote in seconds"],
  ["Finding a truck", "Phone calls and texts", "A load board and bids from verified carriers"],
  ["Urgent containers", "Scramble by phone as free time runs out", "Driver Express at a fixed express price"],
  ["Knowing where the box is", "Call dispatch, who calls the driver", "Live GPS, ETA and automatic stop events"],
  ["Detention", "Found on the invoice", "A clock that starts at arrival, visible to all"],
  ["Paperwork", "PODs in texts and glove boxes", "Documents and a timeline on every job"],
  ["Vetting carriers", "Manual FMCSA lookups, if any", "MC/DOT checked against FMCSA data"],
  ["Fleet records", "Filing cabinets and spreadsheets", "Trucks, IFTA and 1099 records in one place"],
];

const PILLARS: [IconName, string, string][] = [
  ["calculator", "Instant, itemised quotes", "Mileage, fuel, tolls, terminal rate, chassis"],
  ["map", "Live tracking", "GPS, ETA and automatic stop events"],
  ["badge", "Verified network", "Phone-verified, FMCSA-checked accounts"],
  ["receipt", "Fleet & compliance", "Trucks, drivers, IFTA and 1099 records"],
];

const LIFECYCLE = [
  { title: "Quote", desc: "An all-in, itemised drayage price in seconds." },
  { title: "Post & book", desc: "Post the job, compare carrier bids and book." },
  { title: "Track", desc: "Live GPS, ETA, geofence events and detention." },
  { title: "Deliver", desc: "POD and documents on the job, reports update." },
];

function Spotlight({ eyebrow, color, title, body, points, cta, mock, flip = false, bg }: {
  eyebrow: string; color: string; title: React.ReactNode; body: string; points: string[]; cta: { label: string; href: string }; mock?: React.ReactNode; flip?: boolean; bg: string;
}) {
  return (
    <Section bg={bg}>
      <div className={`grid gap-12 lg:gap-16 items-center ${mock ? "lg:grid-cols-2" : ""}`}>
        <div className={`mk-reveal ${flip ? "lg:order-2" : ""}`}>
          <Eyebrow color={color}>{eyebrow}</Eyebrow>
          <h2 className="font-black tracking-[-0.025em] leading-[1.06] text-[30px] sm:text-[38px] md:text-[48px]">{title}</h2>
          <p className="mt-5 text-[16.5px] text-white/62 leading-relaxed max-w-[520px]" style={{ color: "var(--mk-muted)" }}>{body}</p>
          <ul className="mt-6 space-y-2.5">
            {points.map((p) => (
              <li key={p} className="flex gap-2.5 text-[15px] text-white/85"><span style={{ color }} className="mt-0.5 shrink-0"><Icon name="check" size={17} strokeWidth={2.6} /></span>{p}</li>
            ))}
          </ul>
          <div className="mt-8"><Btn href={cta.href} color={color}>{cta.label}</Btn></div>
        </div>
        {mock && <div className={`mk-reveal flex justify-center lg:justify-end ${flip ? "lg:order-1 lg:justify-start" : ""}`} style={{ "--d": "140ms" } as React.CSSProperties}><div className="mk-float w-full flex justify-center lg:justify-end">{mock}</div></div>}
      </div>
    </Section>
  );
}

export default function Home() {
  return (
    <PageShell>
      <RevealInit />

      {/* HERO: quick actions (quote, track container / vessel / terminal) + value proposition */}
      <section className="relative overflow-hidden px-4 sm:px-6">
        <video className="absolute inset-0 w-full h-full object-cover" autoPlay muted loop playsInline aria-hidden="true"><source src={asset("/hero-cargo.mp4")} type="video/mp4" /></video>
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg,rgba(1,7,26,0.84) 0%,rgba(1,7,26,0.6) 42%,rgba(1,7,26,0.9) 100%)" }} />
        <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(820px 520px at 86% 82%,rgba(252,11,5,0.18),transparent 60%)" }} />
        <div className="relative z-10 max-w-[1232px] mx-auto py-14 md:py-16 grid lg:grid-cols-[1fr_610px] gap-10 lg:gap-10 items-center">
          {/* Left: value proposition, checklist, actions and stats. Right: the instant quote form. */}
          <div className="mk-hero-in">
            <h1 className="font-black tracking-[-0.03em] leading-[1.03] text-[40px] sm:text-[48px] md:text-[52px]">
              Quote, book and track every container. <span className="text-[#fc0b05]">On one platform.</span>
            </h1>
            <ul className="mt-7 space-y-3">
              {[
                <>All-in drayage rates for <span className="ml-1 rounded-md bg-[#fc0b05]/15 px-2 py-0.5 text-[13px] font-bold text-[#ff5a55]">85+ US &amp; Canadian ports</span></>,
                <>Live load board of verified carriers, and GPS tracking from terminal to door</>,
                <>Built for shippers, brokers, carriers and drivers who need a clear price, fast</>,
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-[15.5px] md:text-[17px] text-white/80">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#fc0b05] text-white"><Icon name="check" size={13} strokeWidth={3} /></span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Btn href="#quick-actions" size="lg">Calculate instant quote</Btn>
              <Btn href={getRegisterUrl()} variant="ghost" size="lg">Get started free</Btn>
            </div>
            <div className="mt-10 border-t border-white/10 pt-8">
              <HeroStats />
            </div>
            <div className="mt-8"><AppBadges /></div>
          </div>
          <div id="quick-actions" className="scroll-mt-28 mx-auto w-full max-w-[610px] lg:mr-0">
            <QuickActions />
              <div className="mt-4 flex items-start gap-3 rounded-md border border-white/10 bg-white/[0.04] p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-white" style={{ background: "#fc0b05" }}>
                  <Icon name="bolt" size={17} />
                </span>
                <p className="text-[13px] leading-relaxed text-white/65">
                  Rates include linehaul, fuel surcharge, and chassis — benchmarked daily against{" "}
                  <strong className="font-bold text-white">12K+ priced lanes</strong> so you quote with real market data, not guesses.
                </p>
              </div>
          </div>
        </div>
        <div className="relative z-10 border-t border-white/10" style={{ background: "var(--mk-card-2)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)" }}>
          <ul className="max-w-[1200px] mx-auto grid grid-cols-2 lg:grid-cols-4">
            {PILLARS.map(([icon, t, d], i) => (
              <li key={t} className={`flex gap-3 py-6 ${i % 2 ? "pl-4 sm:pl-6 border-l border-white/[0.08]" : ""} ${i === 2 ? "lg:pl-6 lg:border-l lg:border-white/[0.08]" : ""}`}>
                <span className="text-[#fc0b05] shrink-0 mt-0.5"><Icon name={icon} /></span>
                <div><div className="text-[14px] sm:text-[15px] font-bold leading-snug">{t}</div><div className="mt-0.5 text-[12px] sm:text-[13px] text-white/50 leading-snug">{d}</div></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Section bg={BG.navy}>
        <SectionHeading center eyebrow="Who it's for" title={<>One platform for <span className="text-[#fc0b05]">every side</span> of the move.</>}
          sub="Shippers, brokers and carriers work from the same jobs, rates and documents, so containers move faster and nobody has to chase anybody." />
        <RoleCards />
        <p className="mt-8 text-center text-[14.5px] text-white/55">Driving for a fleet? <Link href="/drivers" className="font-semibold text-white underline underline-offset-4">See the Draygo driver app</Link>.</p>
      </Section>

      <Section>
        <SectionHeading eyebrow="How it works" title="From quote to delivered in four steps." />
        <Steps steps={LIFECYCLE} />
      </Section>

      <Section bg={BG.navy}>
        <SectionHeading center eyebrow="Every kind of move" title="Built for the moves drayage actually runs." sub="Import, export, rail and port-to-port, dry or reefer, routine or urgent. Price it, book it and track it the same way." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MOVES.map((m, i) => (
            <Link key={m.title} href={m.href} className="mk-reveal mk-zoom group flex flex-col rounded-2xl overflow-hidden transition hover:-translate-y-1" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)", "--d": `${(i % 3) * 90}ms` } as React.CSSProperties}>
              <div className="relative h-44 overflow-hidden">
                <img src={asset(m.image)} alt="" loading="lazy" className="h-full w-full object-cover" />
                <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 40%, rgba(8,25,43,0.65))" }} />
                <span className="absolute left-4 bottom-4 h-10 w-10 rounded-xl flex items-center justify-center text-white" style={{ background: "#fc0b05" }}><Icon name={m.icon} size={20} /></span>
              </div>
              <div className="p-6">
                <h3 className="text-[18px] font-bold">{m.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{m.desc}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#fc0b05]">Learn more <span className="transition group-hover:translate-x-1"><Icon name="arrow" size={14} strokeWidth={2.5} /></span></span>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <Spotlight bg={BG.deep} eyebrow="Instant quotes" color={ROLES.shipper.color}
        title={<>Know the price <span className="text-[#fc0b05]">before you book.</span></>}
        body="Draygo prices the actual route: mileage on every leg, fuel at state prices, the fuel surcharge, the terminal's drayage rate, tolls, chassis days and layover. Every line is on the quote."
        points={["Drayage, intermodal and port-to-port", "One-way or round trip", "Export an itemised PDF for your customer", "Turn a quote into a job in one click"]}
        cta={{ label: "Start quoting free", href: getRegisterUrl("shipper") }}
        mock={<QuoteLinesCard />} />

      <Spotlight bg={BG.navy} flip eyebrow="Live tracking" color={ROLES.broker.color}
        title={<>Stop calling to ask <span style={{ color: ROLES.broker.color }}>where the box is.</span></>}
        body="Drivers share their location from the Draygo app. You see the truck on the map, the ETA, and arrival and departure at every stop, logged automatically."
        points={["Live position, ETA and route history", "Geofence events at pickup, delivery and empty return", "Detention clock from the moment the truck arrives", "PODs, photos and a full job timeline"]}
        cta={{ label: "See broker features", href: "/broker" }}
        mock={<TrackingMock />} />

      <Spotlight bg={BG.deep} eyebrow="For carriers" color={ROLES.carrier.color}
        title={<>Fill your trucks. <span style={{ color: ROLES.carrier.color }}>Run your fleet.</span></>}
        body="Find drayage loads that fit your lanes, bid in a tap, and manage your drivers, trucks and paperwork in the same place."
        points={["Live load board with bids", "Drivers, dispatchers and sub-carriers", "Truck registration, insurance and inspections", "IFTA sticker and 1099 records"]}
        cta={{ label: "Start hauling free", href: getRegisterUrl("carrier") }}
        mock={<LoadBoardMock />} />

      {/* Photo band */}
      <section className="relative overflow-hidden px-4 sm:px-6 py-24 md:py-32 text-white">
        <img src={asset("/media/port-cranes-ship.jpg")} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(100deg, rgba(4,10,22,0.92) 0%, rgba(4,10,22,0.75) 55%, rgba(4,10,22,0.35) 100%)" }} />
        <div className="relative max-w-[1200px] mx-auto">
          <div className="mk-reveal max-w-[640px]">
            <Eyebrow>Built at the port</Eyebrow>
            <h2 className="font-black tracking-[-0.03em] leading-[1.04] text-[34px] sm:text-[44px] md:text-[56px]">The first and last mile of every container, <span className="text-[#fc0b05]">finally connected.</span></h2>
            <p className="mt-5 text-[17px] text-white/75 leading-relaxed">Ships, rail and warehouses all depend on a truck making it from the terminal on time. Draygo gives everyone in that move the same price, the same live location and the same paperwork.</p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-3 max-w-[900px]">
            {[["calculator", "Priced upfront", "Itemised quotes before you book"], ["map", "Tracked live", "GPS and automatic stop events"], ["folder", "Documented", "PODs and timelines on every job"]].map(([icon, t, d], i) => (
              <div key={t} className="mk-reveal rounded-2xl p-5" style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.16)", backdropFilter: "blur(10px)", "--d": `${i * 100}ms` } as React.CSSProperties}>
                <span className="text-[#fc0b05]"><Icon name={icon as IconName} /></span>
                <div className="mt-3 text-[17px] font-bold">{t}</div>
                <div className="mt-1 text-[13.5px] text-white/65">{d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Section bg={BG.navy}>
        <SectionHeading center eyebrow="Why Draygo" title="The old way vs. Draygo." sub="Drayage still runs on phone calls, email and paper. Here's what changes when it runs on one platform." />
        <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid var(--mk-line)", background: "var(--mk-card)" }}>
          <div className="hidden md:grid grid-cols-[1fr_1.2fr_1.2fr] text-[11px] font-extrabold uppercase tracking-[0.14em]">
            <div className="px-6 py-4 text-white/45"> </div>
            <div className="px-6 py-4 text-white/45">Phone, email & spreadsheets</div>
            <div className="px-6 py-4 text-[#fc0b05]" style={{ background: "rgba(252,11,5,0.06)" }}>Draygo</div>
          </div>
          {COMPARE.map(([k, old, now]) => (
            <div key={k} className="grid md:grid-cols-[1fr_1.2fr_1.2fr] border-t border-white/[0.08]">
              <div className="px-6 pt-5 md:py-5 text-[15px] font-bold">{k}</div>
              <div className="px-6 py-2 md:py-5 flex gap-2.5 text-[14.5px]" style={{ color: "var(--mk-muted)" }}><span className="shrink-0 mt-0.5 text-white/30"><Icon name="x" size={16} /></span>{old}</div>
              <div className="px-6 pb-5 md:py-5 flex gap-2.5 text-[14.5px] font-medium" style={{ background: "rgba(252,11,5,0.04)" }}><span className="shrink-0 mt-0.5 text-[#27b30a]"><Icon name="check" size={16} strokeWidth={2.6} /></span>{now}</div>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Btn href={getRegisterUrl()}>Get started free</Btn>
          <Btn href="/demo" variant="ghost">Book a demo</Btn>
        </div>
      </Section>

      <Section bg={BG.deep}>
        <SectionHeading eyebrow="All features" title={<>{FEATURES.filter((f) => f.status === "live" && !f.free).length} features live today. <span className="text-white/40">Every one explained.</span></>}
          sub="Open any feature to see the problem it solves, how it works and what you gain."
          action={<Btn href="/features">Explore all features</Btn>} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {HOME_FEATURES.map((slug) => FEATURE_BY_SLUG[slug]).map((f) => (
            <Link key={f.slug} href={featureHref(f.slug)} className="mk-reveal group rounded-xl p-5 transition hover:bg-white/[0.07] hover:-translate-y-0.5" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
              <span className="text-[#fc0b05]"><Icon name={f.icon} /></span>
              <div className="mt-3 text-[15.5px] font-bold">{f.title}</div>
              <div className="mt-1 text-[13px] text-white/55 leading-snug">{f.summary}</div>
            </Link>
          ))}
        </div>
      </Section>

      <Section bg={BG.navy}>
        <SectionHeading eyebrow="Marketplace" title={<>Connected services. <span className="text-white/40">One platform.</span></>}
          sub="DrayRate, DrayRoute, DrayToll, DrayGPS and DrayChain are live today, with more on the way. Each service does one job well, and they all work together."
          action={<Btn href="/marketplace">Explore the marketplace</Btn>} />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((sv) => (
            <Link key={sv.slug} href={serviceHref(sv.slug)} className="mk-reveal group rounded-xl p-5 transition hover:bg-white/[0.07] hover:-translate-y-0.5" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
              <div className="flex items-start justify-between gap-2">
                <span style={{ color: sv.color }}><Icon name={sv.icon} /></span>
                {sv.status === "soon" && <SoonBadge />}
              </div>
              <div className="mt-3 text-[15.5px] font-bold">{sv.name} <span className="font-medium text-white/45">· {sv.label}</span></div>
              <div className="mt-1 text-[13px] text-white/55 leading-snug">{sv.summary}</div>
            </Link>
          ))}
        </div>
      </Section>

      <Section bg={BG.deep}>
        <SectionHeading eyebrow="Trust & security" color="#27b30a" title="A network you can verify." action={<Btn href="/security" variant="link">How we keep the network safe</Btn>} />
        <FeatureGrid features={TRUST_POINTS.slice(0, 4)} color="#27b30a" cols={4} />
      </Section>

      <Section bg={BG.navy}>
        <div className="rounded-3xl p-8 md:p-12 grid lg:grid-cols-[1.2fr_0.8fr] gap-8 items-center" style={{ background: "linear-gradient(120deg, rgba(252,11,5,0.14), rgba(255,255,255,0.02))", border: "1px solid rgba(252,11,5,0.3)" }}>
          <div>
            <Eyebrow>Pricing</Eyebrow>
            <h2 className="font-black tracking-[-0.025em] leading-[1.06] text-[30px] sm:text-[40px]">Free to join. Pay only when you act.</h2>
            <p className="mt-4 text-[16px] text-white/65 leading-relaxed max-w-[560px]">Paid actions such as posting a load, booking a driver or exporting a PDF quote cost 3 credits, and a credit is ${CREDIT_PRICE_USD}. Or choose a plan that covers them all.</p>
          </div>
          <div className="flex flex-wrap gap-3 lg:justify-end">
            <Btn href="/pricing" size="lg">See plans & pricing</Btn>
            <Btn href={getRegisterUrl()} variant="ghost" size="lg">Sign up free</Btn>
          </div>
        </div>
      </Section>

      <Section bg={BG.deep}>
        <div className="max-w-[860px] mx-auto">
          <SectionHeading center eyebrow="FAQ" color="#27b30a" title="Questions, answered." />
          <FaqList faqs={GENERAL_FAQS.slice(0, 6)} />
          <p className="mt-8 text-center text-[14.5px] text-white/55">More in the <Link href="/faq" className="font-semibold text-white underline underline-offset-4">full FAQ</Link>, or <Link href="/contact" className="font-semibold text-white underline underline-offset-4">talk to our team</Link>.</p>
        </div>
      </Section>

      <CtaBand roles title={<>Move your next container <span className="text-[#fc0b05]">the faster way.</span></>} sub="Create a free account and pick your role." />
      <Chat />
    </PageShell>
  );
}
