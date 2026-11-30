"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PageShell } from "@/components/marketing/Sections";
import Icon from "@/components/marketing/Icon";
import { CONTACT_EMAIL } from "@/lib/site";

export type LegalSection = { id: string; title: string; body: React.ReactNode };
export type LegalDoc = {
  title: string;
  crumb: string;
  intro: React.ReactNode;
  effective: string;
  sections: LegalSection[];
  /** Section ids for the "Jump to" row under the title. */
  jump: string[];
  other: { label: string; href: string };
};

const RED = "#fc0b05";
const num = (i: number) => String(i + 1).padStart(2, "0");

/** Highlights the section currently in view (the last one whose heading has scrolled past the header). */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    const onScroll = () => {
      const line = 140; // just below the sticky header
      let current = els[0]?.id;
      for (const el of els) if (el.getBoundingClientRect().top - line <= 0) current = el.id;
      // At the very bottom, the last section is the one being read.
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) current = els[els.length - 1]?.id;
      if (current) setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [ids]);
  return active;
}

export default function LegalPage({ doc }: { doc: LegalDoc }) {
  const ids = doc.sections.map((s) => s.id);
  const active = useActiveSection(ids);
  const activeIdx = Math.max(0, ids.indexOf(active));
  const [tocOpen, setTocOpen] = useState(false);

  const toc = (onPick?: () => void) => (
    <ol className="space-y-0.5">
      {doc.sections.map((s, i) => {
        const on = s.id === active;
        return (
          <li key={s.id}>
            <a href={`#${s.id}`} onClick={onPick} aria-current={on ? "true" : undefined}
              className={`flex gap-2.5 rounded-md px-2.5 py-1.5 text-[12.5px] leading-snug transition-colors ${on ? "font-semibold text-[#0b1220] bg-[#fc0b05]/[0.06]" : "text-[#0b1220]/55 hover:text-[#0b1220] hover:bg-[#0b1220]/[0.04]"}`}>
              <span className="num shrink-0 text-[11px] font-bold" style={{ color: on ? RED : "rgba(11,18,32,0.35)" }}>{num(i)}</span>
              {s.title}
            </a>
          </li>
        );
      })}
    </ol>
  );

  return (
    <PageShell>
      {/* Hero */}
      <section className="px-4 sm:px-6" style={{ background: "linear-gradient(150deg,#040d1a 0%,#081929 60%,#060e20 100%)" }}>
        <div className="max-w-[1100px] mx-auto pt-10 pb-14 md:pt-12 md:pb-16">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[12.5px] text-white/50">
            <Link href="/" className="inline-flex items-center gap-1.5 hover:text-white"><span className="rotate-180 inline-flex"><Icon name="arrow" size={13} strokeWidth={2.4} /></span>Back to home</Link>
            <span aria-hidden="true">·</span>
            <span>Draygo</span><span aria-hidden="true">/</span><span className="text-white/80">{doc.crumb}</span>
          </nav>
          <h1 className="mt-6 font-black tracking-[-0.03em] leading-[1.05] text-[36px] sm:text-[46px] md:text-[56px]">{doc.title}</h1>
          <div className="mt-4 max-w-[720px] text-[15.5px] md:text-[16.5px] text-white/65 leading-relaxed">{doc.intro}</div>
          <div className="mt-6 flex flex-wrap items-center gap-2 text-[12.5px]">
            <span className="rounded-full px-3 py-1 font-semibold text-white/80 bg-white/[0.06] border border-white/10">Effective {doc.effective}</span>
            <span className="rounded-full px-3 py-1 font-semibold text-white/80 bg-white/[0.06] border border-white/10">{doc.sections.length} sections</span>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2 text-[13px]">
            <span className="text-white/45 mr-1">Jump to</span>
            {doc.jump.map((id) => {
              const i = ids.indexOf(id);
              if (i < 0) return null;
              return (
                <a key={id} href={`#${id}`} className="rounded-md px-3 py-1.5 font-semibold text-white/85 border border-white/15 hover:bg-white/10 transition">
                  <span className="num mr-1.5" style={{ color: RED }}>{num(i)}</span>{doc.sections[i].title}
                </a>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mk-light" style={{ background: "#ffffff" }}>
        {/* Compact contents for phones and tablets: shows where you are, opens the full list */}
        <div className="lg:hidden sticky top-[96px] z-30 border-b border-[#0b1220]/10 bg-white/95 backdrop-blur px-4 sm:px-6">
          <button type="button" onClick={() => setTocOpen((o) => !o)} aria-expanded={tocOpen} aria-controls="legal-toc-mobile"
            className="w-full flex items-center justify-between gap-3 py-3 text-left">
            <span className="min-w-0 flex items-center gap-2 text-[13px]">
              <span className="shrink-0 text-[10.5px] font-extrabold uppercase tracking-[0.16em] text-[#0b1220]/45">On this page</span>
              <span className="truncate font-semibold text-[#0b1220]">{doc.sections[activeIdx].title}</span>
            </span>
            <span className="shrink-0 flex items-center gap-2 text-[12px] font-bold text-[#0b1220]/50 num">
              {activeIdx + 1}/{doc.sections.length}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true" style={{ transform: tocOpen ? "rotate(180deg)" : "none", transition: "transform .2s" }}><path d="m6 9 6 6 6-6" /></svg>
            </span>
          </button>
          {tocOpen && <div id="legal-toc-mobile" className="pb-4 max-h-[60vh] overflow-y-auto">{toc(() => setTocOpen(false))}</div>}
        </div>

        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-14 md:py-16 lg:grid lg:grid-cols-[250px_1fr] lg:gap-14">
          {/* Sticky contents for desktop */}
          <aside className="hidden lg:block">
            <div className="sticky top-[120px] max-h-[calc(100vh-140px)] overflow-y-auto pr-1">
              <div className="flex items-center justify-between mb-3 px-2.5">
                <span className="text-[10.5px] font-extrabold uppercase tracking-[0.18em] text-[#0b1220]/45">On this page</span>
                <span className="text-[11px] font-bold text-[#0b1220]/40 num">{activeIdx + 1}/{doc.sections.length}</span>
              </div>
              {toc()}
            </div>
          </aside>

          <article className="legal min-w-0">
            {doc.sections.map((s, i) => (
              <section key={s.id} id={s.id} className="legal-section">
                <div className="flex items-start gap-4">
                  <span className="num shrink-0 w-[46px] md:w-[52px] text-[34px] md:text-[40px] font-black leading-none tracking-tight" style={{ color: "rgba(252,11,5,0.18)" }}>{num(i)}</span>
                  <h2 className="group pt-1 text-[21px] md:text-[23px] font-bold leading-snug text-[#0b1220]">
                    {s.title}
                    <a href={`#${s.id}`} className="ml-2 align-middle text-[#0b1220]/25 opacity-0 group-hover:opacity-100 focus:opacity-100 transition" aria-label={`Link to section ${num(i)}: ${s.title}`}>#</a>
                  </h2>
                </div>
                <div className="legal-body mt-4">{s.body}</div>
              </section>
            ))}

            {/* Need a human? */}
            <div className="mt-14 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6" style={{ background: "#08192b" }}>
              <div className="mk-dark">
                <div className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: RED }}>Need a human?</div>
                <h2 className="mt-2 text-[22px] font-bold text-white">Questions about this policy?</h2>
                <p className="mt-1.5 text-[14px] text-white/65">Our team answers Monday to Friday and replies within one business day.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/contact" className="on-color rounded-lg px-5 py-3 text-[14px] font-bold text-white hover:brightness-110 transition" style={{ background: RED }}>Contact us</Link>
                <a href={`mailto:${CONTACT_EMAIL}`} className="rounded-lg px-5 py-3 text-[14px] font-bold text-white border border-white/25 hover:bg-white/10 transition mk-dark">{CONTACT_EMAIL}</a>
              </div>
            </div>

            <div className="mt-10 pt-6 border-t border-[#0b1220]/10 flex flex-wrap gap-4 items-center justify-between text-[13px]">
              <span className="text-[#0b1220]/45">© {new Date().getFullYear()} Draygo LLC. All rights reserved.</span>
              <Link href={doc.other.href} className="font-semibold" style={{ color: RED }}>{doc.other.label} →</Link>
            </div>
          </article>
        </div>
      </div>
    </PageShell>
  );
}
