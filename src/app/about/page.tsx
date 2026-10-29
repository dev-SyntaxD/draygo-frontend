"use client";
import { asset } from "@/lib/site";
import { ALL_ROLES } from "@/content/platform";
import Icon, { type IconName } from "@/components/marketing/Icon";
import { BG, Btn, CtaBand, PageHero, PageShell, Section, SectionHeading, SoonBadge } from "@/components/marketing/Sections";

const PROBLEMS: [IconName, string, string][] = [
  ["message", "Rates by phone and email", "Shippers wait hours, sometimes days, for a drayage price that's out of date by the time it arrives."],
  ["map", "No visibility", "Once the container leaves the terminal, the only way to find it is to call someone."],
  ["clock", "Surprise charges", "Detention, chassis days and layovers show up on the invoice, not before the move."],
  ["folder", "Paper everywhere", "PODs, gate tickets, IFTA miles and 1099s live in inboxes, glove boxes and spreadsheets."],
];

const PRINCIPLES: [IconName, string, string][] = [
  ["calculator", "Show the math", "Every quote is itemised: mileage, fuel, surcharge, terminal rate, tolls, chassis. No black boxes."],
  ["users", "One record, every party", "Shipper, broker, carrier and driver work from the same job, so the truth is shared, not forwarded."],
  ["badge", "Trust by default", "Verified phones, FMCSA-checked authority and business verification, built in rather than bolted on."],
  ["bolt", "Fair and simple pricing", "Free to join. Pay a few credits for the actions that create value, or choose a plan."],
];

const ROADMAP: { title: string; desc: string; logo?: string }[] = [
  { title: "Payments & invoicing", desc: "Invoices generated on delivery and secure card payments, built on Stripe and in final testing." },
  { title: "DrayPay carrier payouts", desc: "Payouts for completed loads straight to the carrier's bank account, with no factoring.", logo: "/logo-draypay-white.png" },
  { title: "In-app chat & masked calling", desc: "Talk to the driver or dispatch about a job without sharing personal numbers." },
  { title: "DrayChain-verified records", desc: "Tamper-evident job milestones and documents, so disputes are settled by the record.", logo: "/logo-draychain.png" },
];

export default function AboutPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="About DrayGo"
        title="We're rebuilding drayage"
        highlight="around one shared record."
        sub="Drayage is the first and last mile of every container, and it still runs on phone calls, emails and paper. DrayGo puts shippers, brokers, carriers and drivers on one platform, so every move is priced, tracked and documented in the open."
        media="/about-hero.jpg"
        primary={{ label: "See the platform", href: "/features" }}
        secondary={{ label: "Contact us", href: "/contact" }}
      />

      <Section bg={BG.navy}>
        <SectionHeading eyebrow="The problem" title="The shortest leg causes the most friction." sub="Almost every container that crosses a U.S. port moves by truck. That short leg is where most of the cost surprises, delays and disputes happen." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROBLEMS.map(([icon, t, d]) => (
            <div key={t} className="rounded-2xl p-6" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
              <span className="text-white/50"><Icon name={icon} /></span>
              <h3 className="mt-4 text-[17px] font-bold">{t}</h3>
              <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{d}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <img src={asset("/media/port-aerial.jpg")} alt="Aerial view of a container port" className="mk-reveal rounded-2xl w-full h-[420px] object-cover" loading="lazy" />
          <div>
            <SectionHeading eyebrow="Our mission" title="Make every container move predictable." />
            <p className="-mt-6 text-[16.5px] text-white/65 leading-relaxed">We want a shipper to know the price before they book, a broker to cover a load without picking up the phone, a carrier to fill their trucks and keep their paperwork in order, and a driver to finish the job without calling dispatch. That&apos;s what DrayGo does today, and it&apos;s the bar for everything we ship next.</p>
            <div className="mt-8 grid grid-cols-2 gap-3">
              {ALL_ROLES.map((r) => (
                <a key={r.key} href={r.href} className="rounded-xl px-4 py-3 text-[14px] font-semibold flex items-center justify-between transition hover:bg-white/[0.06]" style={{ border: `1px solid ${r.color}55` }}>
                  <span>{r.plural}</span><span style={{ color: r.color }}><Icon name="arrow" size={16} strokeWidth={2.5} /></span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section bg={BG.navy}>
        <SectionHeading center eyebrow="How we build" title="Four principles." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PRINCIPLES.map(([icon, t, d]) => (
            <div key={t} className="rounded-2xl p-6" style={{ background: "rgba(252,11,5,0.06)", border: "1px solid rgba(252,11,5,0.22)" }}>
              <span className="text-[#fc0b05]"><Icon name={icon} /></span>
              <h3 className="mt-4 text-[17px] font-bold">{t}</h3>
              <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{d}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <SectionHeading eyebrow="What's next" title="The road ahead." sub="Quoting, booking, tracking, fleet management and compliance are live today. Here&apos;s what we&apos;re bringing to the platform next." action={<Btn href="/features" variant="link">See what&apos;s live today</Btn>} />
        <div className="grid gap-4 md:grid-cols-2">
          {ROADMAP.map((r) => (
            <div key={r.title} className="rounded-2xl p-7 flex gap-5" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap"><h3 className="text-[18px] font-bold">{r.title}</h3><SoonBadge /></div>
                <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{r.desc}</p>
              </div>
              {r.logo && <img src={asset(r.logo)} alt="" className="h-8 w-auto opacity-80 shrink-0" />}
            </div>
          ))}
        </div>
      </Section>

      <CtaBand roles title="Join us on the first and last mile." sub="Create a free account, or talk to our team about your operation." />
    </PageShell>
  );
}
