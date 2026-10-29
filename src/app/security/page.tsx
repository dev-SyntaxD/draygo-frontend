"use client";
import { TRUST_POINTS } from "@/content/platform";
import { getRegisterUrl } from "@/lib/site";
import { BG, CtaBand, FeatureGrid, ImageSplit, PageHero, PageShell, Section, SectionHeading } from "@/components/marketing/Sections";
import Icon from "@/components/marketing/Icon";

export default function SecurityPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Trust & security"
        title="Know who's moving your freight."
        highlight="And who can see your data."
        sub="Every account is phone-verified, carriers and brokers are checked against FMCSA data, and you stay in control of your sessions, your team's access and your account."
        color="#27b30a"
        media="/hero-port-day.jpg"
        primary={{ label: "Create a verified account", href: getRegisterUrl() }}
        secondary={{ label: "Read our privacy policy", href: "/privacy" }}
      />

      <Section bg={BG.navy}>
        <SectionHeading eyebrow="Built in" color="#27b30a" title="Trust is part of the product." sub="These protections are on for every account. You don't have to turn anything on." />
        <FeatureGrid features={TRUST_POINTS} color="#27b30a" cols={4} />
      </Section>

      <Section>
        <ImageSplit image="/media/port-gate.jpg" alt="Inside a container terminal gate" caption="Checked before the gate"
          eyebrow="Before the first move" color="#27b30a"
          title="Know who's hauling your container before it leaves the terminal."
          text="Fraud and double-brokering cost the industry real money. DrayGo ties every account to a verified phone, checks carrier and broker authority against FMCSA data, and supports business verification, so trust is built in from the first load."
          points={["Phone-verified accounts only", "MC/DOT authority checked against FMCSA", "KYB business verification for companies"]}
          cta={{ label: "Create a verified account", href: getRegisterUrl() }} />
      </Section>

      <Section bg={BG.navy}>
        <div className="grid lg:grid-cols-2 gap-10 items-start">
          <div>
            <SectionHeading eyebrow="Verification" color="#27b30a" title="Every carrier and broker is checked." />
            <p className="-mt-6 text-[16px] text-white/60 leading-relaxed">Carrier and broker sign-up asks for an MC/DOT number. From the dashboard, that number is verified against the FMCSA record, so you can confirm operating authority before a container ever leaves the terminal. Businesses can also complete KYB verification.</p>
          </div>
          <ol className="space-y-3">
            {["Phone number verified with a one-time code", "Company details and location on file", "MC/DOT number checked against FMCSA", "Optional KYB business verification", "Ready to quote, post, bid or haul"].map((s, i) => (
              <li key={s} className="flex items-center gap-4 rounded-xl px-5 py-4" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
                <span className="h-8 w-8 rounded-full flex items-center justify-center text-[13px] font-black shrink-0" style={{ background: i === 4 ? "#27b30a" : "rgba(39,179,10,0.18)", color: i === 4 ? "#fff" : "#27b30a" }}>{i === 4 ? <Icon name="check" size={16} strokeWidth={3} /> : i + 1}</span>
                <span className="text-[15px]">{s}</span>
              </li>
            ))}
          </ol>
        </div>
      </Section>

      <Section>
        <SectionHeading center eyebrow="Your data" color="#27b30a" title="Your account, your control." />
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ["lock", "Sign out anywhere", "See every device that's signed in to your account and end any session, or all of them, from My Account."],
            ["users", "Least-privilege roles", "Dispatchers, drivers and sub-carriers only see what their role needs. Permissions are enforced by the API, not just hidden in the app."],
            ["trash", "Delete when you want", "Request account deletion from the dashboard. A grace period lets you cancel if you change your mind."],
          ].map(([icon, t, d]) => (
            <div key={t} className="rounded-2xl p-7" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
              <span className="text-[#27b30a]"><Icon name={icon as "lock"} /></span>
              <h3 className="mt-4 text-[18px] font-bold">{t}</h3>
              <p className="mt-2 text-[14px] text-white/58 leading-relaxed" style={{ color: "var(--mk-muted)" }}>{d}</p>
            </div>
          ))}
        </div>
        <p className="mt-10 text-center text-[14px] text-white/50">Found a security issue? Email <a className="font-semibold text-white underline underline-offset-4" href="mailto:info@draygo.net?subject=Security%20report">info@draygo.net</a> with the subject &ldquo;Security report&rdquo;.</p>
      </Section>

      <CtaBand roles color="#27b30a" title="Join a verified drayage network." />
    </PageShell>
  );
}
