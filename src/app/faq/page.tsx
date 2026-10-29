"use client";
import Link from "next/link";
import { ALL_ROLES, GENERAL_FAQS, inSentence } from "@/content/platform";
import { CONTACT_EMAIL, asset } from "@/lib/site";
import { BG, CtaBand, FaqList, PageShell, Section } from "@/components/marketing/Sections";

const GROUPS = [
  { id: "general", title: "General", color: "#fc0b05", faqs: GENERAL_FAQS },
  ...ALL_ROLES.map((r) => ({ id: r.key, title: `For ${inSentence(r.plural)}`, color: r.color, faqs: r.faqs })),
];

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: GROUPS.flatMap((g) => g.faqs).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

export default function FaqPage() {
  return (
    <PageShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="relative overflow-hidden px-4 sm:px-6 pt-20 pb-14 md:pt-28 md:pb-20" style={{ background: BG.navy }}>
        <img src={asset("/media/port-aerial.jpg")} alt="" className="mk-kenburns absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(4,10,22,0.82), rgba(4,10,22,0.92))" }} />
        <div className="mk-hero-in relative max-w-[900px] mx-auto text-center">
          <h1 className="font-black tracking-[-0.03em] leading-[1.04] text-[38px] sm:text-[52px]">Frequently asked questions</h1>
          <p className="mt-5 text-[17px] text-white/65">Pricing, quotes, tracking, verification and accounts, answered for every role.</p>
          <nav className="mt-8 flex flex-wrap justify-center gap-2" aria-label="FAQ sections">
            {GROUPS.map((g) => (
              <a key={g.id} href={`#${g.id}`} className="rounded-full px-4 py-1.5 text-[13px] font-semibold bg-white/[0.06] hover:bg-white/[0.12] transition">{g.title}</a>
            ))}
          </nav>
        </div>
      </section>
      <Section bg={BG.navy}>
        <div className="max-w-[860px] mx-auto space-y-14">
          {GROUPS.map((g) => (
            <div key={g.id} id={g.id} className="scroll-mt-32">
              <h2 className="mb-5 text-[22px] font-black tracking-tight flex items-center gap-3"><span className="h-2.5 w-2.5 rounded-full" style={{ background: g.color }} />{g.title}</h2>
              <FaqList faqs={g.faqs} defaultOpen={null} />
            </div>
          ))}
          <p className="text-center text-[15px] text-white/55">
            Didn&apos;t find your answer? <Link href="/contact" className="font-semibold text-white underline underline-offset-4">Contact us</Link> or email <a href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-white underline underline-offset-4">{CONTACT_EMAIL}</a>.
          </p>
        </div>
      </Section>
      <CtaBand roles title="Ready when you are." />
    </PageShell>
  );
}
