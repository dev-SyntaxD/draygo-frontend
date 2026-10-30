"use client";
import DraychainPurchaseFlow from "@/components/DraychainPurchaseFlow";
import { asset } from "@/lib/site";
import { CREDIT_ACTIONS, CREDIT_PRICE_USD, GENERAL_FAQS } from "@/content/platform";
import Icon from "@/components/marketing/Icon";
import { BG, Btn, Eyebrow, FaqList, PageShell, Section, SectionHeading } from "@/components/marketing/Sections";

const PRICING_FAQS = GENERAL_FAQS.filter((f) => /cost|credits|pay/i.test(f.q));

export default function PricingPage() {
  return (
    <PageShell>
      <section className="relative isolate overflow-hidden px-4 sm:px-6" style={{ background: BG.navy }}>
        <img src={asset("/draychain-hero.jpg")} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#08192b]/70 via-[#08192b]/85 to-[#08192b]" aria-hidden />
        <div className="max-w-[1200px] mx-auto pt-20 pb-12 md:pt-28 text-center">
          <Eyebrow>Pricing</Eyebrow>
          <h1 className="font-black tracking-[-0.03em] leading-[1.04] text-[38px] sm:text-[52px] md:text-[62px]">Free to join.<br className="sm:hidden" /> <span className="text-[#fc0b05]">Pay only when you act.</span></h1>
          <p className="mt-5 text-[17px] md:text-[19px] text-white/70 max-w-[680px] mx-auto leading-relaxed">Create an account at no cost. Buy DrayChain credits and use them for paid actions, at ${CREDIT_PRICE_USD} per credit.</p>
          <div className="mt-8 flex justify-center"><Btn href="#buy-credits">Buy credits</Btn></div>
        </div>
      </section>

      <Section>
        <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-10 items-start">
          <div>
            <SectionHeading eyebrow="Credits" title="Pay as you go, action by action." sub={`Every paid action costs 3 credits, and 1 credit is $${CREDIT_PRICE_USD}.`} />
            <ul className="-mt-4 space-y-2 text-[14px] text-white/65">
              <li className="flex gap-2"><span className="text-[#27b30a] mt-0.5"><Icon name="check" size={16} strokeWidth={2.6} /></span>Signing up, browsing and tracking your jobs are free</li>
              <li className="flex gap-2"><span className="text-[#27b30a] mt-0.5"><Icon name="check" size={16} strokeWidth={2.6} /></span>Credits are a one-time purchase, with no subscription</li>
              <li className="flex gap-2"><span className="text-[#27b30a] mt-0.5"><Icon name="check" size={16} strokeWidth={2.6} /></span>The rate a carrier charges for a load is separate from credits</li>
            </ul>
          </div>
          <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid var(--mk-line)" }}>
            <table className="w-full text-left">
              <thead className="text-[11px] uppercase tracking-[0.14em] text-white/45" style={{ background: "var(--mk-card)" }}>
                <tr><th className="px-6 py-3 font-bold">Action</th><th className="px-6 py-3 font-bold text-right">Credits</th><th className="px-6 py-3 font-bold text-right">Cost</th></tr>
              </thead>
              <tbody className="divide-y divide-white/[0.07]">
                {CREDIT_ACTIONS.map((c) => (
                  <tr key={c.action}>
                    <td className="px-6 py-4"><div className="text-[14.5px] font-semibold">{c.action}</div><div className="text-[12.5px] text-white/50">{c.desc}</div></td>
                    <td className="px-6 py-4 text-right font-bold tabular-nums">{c.credits}</td>
                    <td className="px-6 py-4 text-right text-white/70 tabular-nums">${(c.credits * CREDIT_PRICE_USD).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <section id="buy-credits" className="dc-buy px-4 sm:px-6 py-20 md:py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <Eyebrow>Buy credits</Eyebrow>
            <h2 className="font-black tracking-[-0.025em] text-[30px] sm:text-[40px] text-[#091631]">Top up your balance</h2>
            <p className="mt-3 text-[16px] text-[#091631]/70 max-w-xl mx-auto">Pick a package, review the total and pay. Credits are added to your organization&apos;s balance once the payment is confirmed.</p>
            <div className="mt-6 inline-flex items-center flex-wrap justify-center gap-3 font-semibold rounded-lg px-5 py-2.5 text-[15px]"
              style={{ background: "linear-gradient(rgba(252,11,5,0.12), rgba(252,11,5,0.12)), #091631", border: "1px solid rgba(252,11,5,0.4)", color: "#fff" }}>
              <img src={asset("/draychain-coin.png")} alt="" style={{ width: 26, height: 26 }} />
              <span>Credits powered by</span>
              <img src={asset("/draychain-wordmark.png")} alt="DrayChain" style={{ height: 20, width: "auto" }} />
            </div>
          </div>
          <DraychainPurchaseFlow />
        </div>
      </section>

      <Section bg={BG.navy}>
        <div className="max-w-[860px] mx-auto">
          <SectionHeading center eyebrow="FAQ" title="Pricing questions" />
          <FaqList faqs={PRICING_FAQS} />
        </div>
      </Section>
    </PageShell>
  );
}
