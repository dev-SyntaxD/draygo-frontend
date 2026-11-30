"use client";
import Link from "next/link";
import { useState } from "react";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import Icon from "@/components/marketing/Icon";
import MarketingMotion from "@/components/marketing/MarketingMotion";
import { asset, getRegisterUrl } from "@/lib/site";
export { default as AppBadges } from "@/components/marketing/AppBadges";
import { MAIN_ROLES, type Faq, type Feature, type Role, type Step } from "@/content/platform";

// Building blocks shared by every marketing page, so they all read as one site.

// Dark tones for heroes, nav, footer and CTA bands.
export const BG = { navy: "#08192b", deep: "#060f1e", ink: "#050b16" } as const;
// Content sections are white; the `bg` prop picks one of two alternating light tones.
const LIGHT_BG: Record<string, string> = { [BG.navy]: "#f5f7fb", [BG.deep]: "#ffffff", [BG.ink]: "#ffffff" };

export function PageShell({ children, logoSrc }: { children: React.ReactNode; logoSrc?: string }) {
  return (
    <div className="text-white" style={{ background: "#ffffff" }}>
      <MarketingMotion />
      <Nav logoSrc={logoSrc} />
      <main id="main">{children}</main>
      <Footer />
    </div>
  );
}

export function Section({ children, bg = BG.deep, className = "", id }: { children: React.ReactNode; bg?: string; className?: string; id?: string }) {
  return (
    <section id={id} className={`mk-light relative px-4 sm:px-6 py-20 md:py-28 ${className}`} style={{ background: LIGHT_BG[bg] ?? bg }}>
      <div className="relative max-w-[1200px] mx-auto">{children}</div>
    </section>
  );
}

export function Eyebrow({ children, color = "#fc0b05" }: { children: React.ReactNode; color?: string }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-md px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-[0.16em] mb-5"
      style={{ color, background: `${color}1c`, border: `1px solid ${color}55` }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {children}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, sub, color, center = false, action }: { eyebrow?: string; title: React.ReactNode; sub?: React.ReactNode; color?: string; center?: boolean; action?: React.ReactNode }) {
  return (
    <div className={`mk-reveal mb-12 md:mb-14 ${center ? "text-center max-w-2xl mx-auto" : "flex flex-col md:flex-row md:items-end justify-between gap-6"}`}>
      <div className={center ? "" : "max-w-2xl"}>
        {eyebrow && <Eyebrow color={color}>{eyebrow}</Eyebrow>}
        <h2 className="font-black tracking-[-0.025em] leading-[1.06] text-[30px] sm:text-[36px] md:text-[48px]">{title}</h2>
        {sub && <p className="mt-4 text-[16px] md:text-[17px] text-white/60 leading-relaxed">{sub}</p>}
      </div>
      {action && <div className={center ? "mt-6" : "shrink-0"}>{action}</div>}
    </div>
  );
}

export function Accent({ children, color = "#fc0b05" }: { children: React.ReactNode; color?: string }) {
  return <span style={{ color }}>{children}</span>;
}

// ── Buttons ────────────────────────────────────────────────────────────────
type BtnProps = { href: string; children: React.ReactNode; color?: string; variant?: "solid" | "ghost" | "link"; size?: "md" | "lg"; className?: string };

export function Btn({ href, children, color = "#fc0b05", variant = "solid", size = "md", className = "" }: BtnProps) {
  const pad = size === "lg" ? "px-7 py-4 text-[15.5px]" : "px-5 py-3 text-[14px]";
  const base = `inline-flex items-center justify-center gap-2 rounded-lg font-bold transition whitespace-nowrap ${pad} ${className}`;
  const cls =
    variant === "solid" ? `${base} hover:brightness-110` :
    variant === "ghost" ? `${base} border border-white/25 bg-white/[0.05] hover:bg-white/[0.12] text-white` :
    `inline-flex items-center gap-1.5 font-semibold text-[14px] text-white/80 hover:text-white transition ${className}`;
  const style = variant === "solid" ? { background: color, color: isLight(color) ? "#08192b" : "#fff" } : undefined;
  const content = <>{children}{variant !== "ghost" && <Icon name="arrow" size={variant === "link" ? 14 : 16} strokeWidth={2.5} />}</>;
  const external = /^https?:/.test(href);
  return external
    ? <a href={href} className={cls} style={style}>{content}</a>
    : <Link href={href} className={cls} style={style}>{content}</Link>;
}

// Role colours bright enough to need dark text on top (driver green, dispatch yellow).
const isLight = (c: string) => ["#65a30d", "#f5b800"].includes(c.toLowerCase());

export function SoonBadge() {
  return <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-amber-300 bg-amber-300/10 border border-amber-300/30">Coming soon</span>;
}

// ── Hero ───────────────────────────────────────────────────────────────────
export function PageHero({ eyebrow, title, highlight, sub, color = "#fc0b05", media, primary, secondary, note, aside }: {
  eyebrow: string; title: React.ReactNode; highlight?: React.ReactNode; sub: React.ReactNode; color?: string;
  media?: string; primary?: { label: string; href: string }; secondary?: { label: string; href: string }; note?: string; aside?: React.ReactNode;
}) {
  const isVideo = media?.endsWith(".mp4");
  return (
    <section className="relative overflow-hidden px-4 sm:px-6">
      {media && (isVideo
        ? <video className="absolute inset-0 w-full h-full object-cover" autoPlay muted loop playsInline aria-hidden="true"><source src={asset(media)} type="video/mp4" /></video>
        : <img className="mk-kenburns absolute inset-0 w-full h-full object-cover" src={asset(media)} alt="" />)}
      <div className="absolute inset-0" style={{ background: media ? "linear-gradient(100deg, rgba(4,10,22,0.95) 0%, rgba(4,10,22,0.82) 50%, rgba(4,10,22,0.55) 100%)" : BG.navy }} />
      <div className="absolute inset-0 pointer-events-none" style={{ background: `radial-gradient(700px 420px at 15% 20%, ${color}22, transparent 65%)` }} />
      <div className={`relative max-w-[1200px] mx-auto py-20 md:py-28 ${aside ? "grid lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center" : ""}`}>
        <div className="mk-hero-in max-w-[720px]">
          <Eyebrow color={color}>{eyebrow}</Eyebrow>
          <h1 className="font-black tracking-[-0.03em] leading-[1.03] text-[38px] sm:text-[48px] md:text-[64px]">
            {title}{highlight && <> <Accent color={color}>{highlight}</Accent></>}
          </h1>
          <p className="mt-6 text-[16.5px] md:text-[19px] text-white/70 leading-relaxed max-w-[620px]">{sub}</p>
          {(primary || secondary) && (
            <div className="mt-9 flex flex-wrap gap-3">
              {primary && <Btn href={primary.href} color={color} size="lg">{primary.label}</Btn>}
              {secondary && <Btn href={secondary.href} variant="ghost" size="lg">{secondary.label}</Btn>}
            </div>
          )}
          {note && <p className="mt-4 text-[13px] text-white/45">{note}</p>}
        </div>
        {aside && <div className="hidden lg:block mk-float">{aside}</div>}
      </div>
    </section>
  );
}

// ── Content blocks ─────────────────────────────────────────────────────────
export function FeatureGrid({ features, color = "#fc0b05", cols = 3 }: { features: Feature[]; color?: string; cols?: 2 | 3 | 4 }) {
  const grid = cols === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : cols === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3";
  return (
    <div className={`grid gap-4 md:gap-5 ${grid}`}>
      {features.map((f, idx) => {
        const body = (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="h-11 w-11 rounded-xl flex items-center justify-center" style={{ background: `${color}1f`, color }}>
                <Icon name={f.icon} />
              </div>
              {f.status === "soon" && <SoonBadge />}
              {f.href && <span className="text-white/40 group-hover:text-white transition"><Icon name="arrow" size={18} /></span>}
            </div>
            <h3 className="mt-5 text-[17px] font-bold leading-snug">{f.title}</h3>
            <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{f.desc}</p>
          </>
        );
        const cls = "mk-reveal group block rounded-2xl p-6 transition hover:bg-white/[0.06] hover:-translate-y-0.5";
        const style = { background: "var(--mk-card)", border: "1px solid var(--mk-line)", "--d": `${(idx % 3) * 80}ms` } as React.CSSProperties;
        return f.href
          ? <Link key={f.title} href={f.href} className={cls} style={style}>{body}</Link>
          : <div key={f.title} className={cls} style={style}>{body}</div>;
      })}
    </div>
  );
}

export function BeforeAfter({ pains, color = "#fc0b05" }: { pains: Role["pains"]; color?: string }) {
  return (
    <div className="mk-reveal rounded-2xl overflow-hidden" style={{ border: "1px solid var(--mk-line)" }}>
      <div className="hidden md:grid grid-cols-2 text-[11px] font-extrabold uppercase tracking-[0.16em]">
        <div className="px-6 py-4 text-white/45" style={{ background: "var(--mk-card)" }}>Without Draygo</div>
        <div className="px-6 py-4" style={{ background: `${color}14`, color }}>With Draygo</div>
      </div>
      {pains.map((p) => (
        <div key={p.before} className="grid md:grid-cols-2 border-t border-white/[0.08] first:border-t-0 md:first:border-t">
          <div className="flex gap-3 px-6 py-5 text-[14.5px] text-white/50" style={{ background: "var(--mk-card)" }}>
            <Icon name="x" size={18} className="shrink-0 mt-0.5 text-white/30" />{p.before}
          </div>
          <div className="flex gap-3 px-6 py-5 text-[14.5px] text-white/90" style={{ background: `${color}0a` }}>
            <span style={{ color }} className="shrink-0 mt-0.5"><Icon name="check" size={18} strokeWidth={2.6} /></span>{p.after}
          </div>
        </div>
      ))}
    </div>
  );
}

export function Steps({ steps, color = "#fc0b05" }: { steps: Step[]; color?: string }) {
  return (
    <ol className={`grid gap-4 md:gap-5 sm:grid-cols-2 ${steps.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
      {steps.map((s, i) => (
        <li key={s.title} className="mk-reveal relative rounded-2xl p-6" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)", "--d": `${i * 90}ms` } as React.CSSProperties}>
          <div className="h-9 w-9 rounded-full flex items-center justify-center text-[14px] font-black" style={{ background: color, color: isLight(color) ? "#08192b" : "#fff" }}>{i + 1}</div>
          <h3 className="mt-5 text-[17px] font-bold">{s.title}</h3>
          <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{s.desc}</p>
        </li>
      ))}
    </ol>
  );
}

export function FaqList({ faqs, defaultOpen = 0 }: { faqs: Faq[]; defaultOpen?: number | null }) {
  const [open, setOpen] = useState<number | null>(defaultOpen);
  return (
    <div className="mk-reveal divide-y divide-white/10 rounded-2xl" style={{ border: "1px solid var(--mk-line)", background: "var(--mk-card)" }}>
      {faqs.map((f, i) => {
        const isOpen = open === i;
        const id = `faq-${f.q.replace(/\W+/g, "-").toLowerCase()}`;
        return (
          <div key={f.q}>
            <h3>
              <button type="button" aria-expanded={isOpen} aria-controls={id} onClick={() => setOpen(isOpen ? null : i)}
                className="w-full flex items-center justify-between gap-4 text-left px-5 sm:px-6 py-5 text-[15.5px] font-semibold hover:text-white/90">
                {f.q}
                <span className="shrink-0 text-white/50 transition-transform duration-200" style={{ transform: isOpen ? "rotate(45deg)" : "none" }} aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
                </span>
              </button>
            </h3>
            <div id={id} hidden={!isOpen} className="px-5 sm:px-6 pb-5 -mt-1 text-[14.5px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{f.a}</div>
          </div>
        );
      })}
    </div>
  );
}

export function RoleCards() {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {MAIN_ROLES.map((r, i) => (
        <div key={r.key} className="mk-reveal flex flex-col rounded-2xl p-7 transition hover:-translate-y-1" style={{ background: `linear-gradient(180deg, ${r.color}14, rgba(255,255,255,0.02))`, border: `1px solid ${r.color}45`, "--d": `${i * 100}ms` } as React.CSSProperties}>
          <div className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: r.color }}>{r.plural}</div>
          <h3 className="mt-3 text-[22px] font-bold leading-snug">{r.headline}</h3>
          <p className="mt-3 text-[14px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{r.sub}</p>
          <ul className="mt-5 mb-7 space-y-2.5">
            {r.features.slice(0, 4).map((f) => (
              <li key={f.title} className="flex items-start gap-2.5 text-[13.5px] text-white/85">
                <span style={{ color: r.color }} className="shrink-0 mt-0.5"><Icon name="check" size={15} strokeWidth={2.6} /></span>{f.title}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-col gap-1.5">
            <Btn href={getRegisterUrl(r.registerRole)} color={r.color}>{r.cta}, free</Btn>
            <Btn href={r.href} variant="link" className="justify-center py-2">Explore {r.label.toLowerCase()} features</Btn>
          </div>
        </div>
      ))}
    </div>
  );
}

export function CtaBand({ title, sub, color = "#fc0b05", primary, secondary, roles = false }: {
  title: React.ReactNode; sub?: React.ReactNode; color?: string;
  primary?: { label: string; href: string }; secondary?: { label: string; href: string }; roles?: boolean;
}) {
  // A navy card on the white page. Every layer sits on an opaque navy base, so accent glows
  // never mix with the page background behind the section.
  return (
    <section className="px-4 sm:px-6 py-16 md:py-24" style={{ background: "#ffffff" }}>
      <div className="mk-reveal relative max-w-[1200px] mx-auto overflow-hidden rounded-[28px] px-6 py-16 md:px-12 md:py-20 text-white"
        style={{
          background: `radial-gradient(640px 320px at 50% -10%, ${color}55, transparent 70%), radial-gradient(520px 320px at 100% 100%, rgba(58,95,192,0.35), transparent 70%), linear-gradient(140deg, #0b2350 0%, #08192b 55%, #061428 100%)`,
          borderTop: `3px solid ${color}`,
        }}>
        <div className="absolute inset-0 pointer-events-none opacity-[0.35]" aria-hidden="true"
          style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)", backgroundSize: "44px 44px", maskImage: "radial-gradient(ellipse at center, #000 30%, transparent 75%)", WebkitMaskImage: "radial-gradient(ellipse at center, #000 30%, transparent 75%)" }} />
        <div className="relative max-w-[860px] mx-auto text-center">
          <div className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white/80 bg-white/[0.08] border border-white/15">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />Get started with Draygo
          </div>
          <h2 className="mt-6 font-black tracking-[-0.03em] leading-[1.05] text-[32px] sm:text-[42px] md:text-[54px]">{title}</h2>
          {sub && <p className="mt-5 text-[16px] md:text-[18px] text-white/70 max-w-xl mx-auto leading-relaxed">{sub}</p>}
          {roles ? (
            <div className="mt-10 grid gap-3 sm:grid-cols-3 max-w-[720px] mx-auto">
              {MAIN_ROLES.map((r) => (
                <Btn key={r.key} href={getRegisterUrl(r.registerRole)} color={r.color} size="lg">I&apos;m a {r.label.toLowerCase()}</Btn>
              ))}
            </div>
          ) : (
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              {primary && <Btn href={primary.href} color={color} size="lg">{primary.label}</Btn>}
              {secondary && <Btn href={secondary.href} variant="ghost" size="lg">{secondary.label}</Btn>}
            </div>
          )}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13px] text-white/60">
            <span className="inline-flex items-center gap-1.5"><span className="text-[#4ade80]"><Icon name="check" size={14} strokeWidth={2.8} /></span>Free to sign up</span>
            <span className="inline-flex items-center gap-1.5"><span className="text-[#4ade80]"><Icon name="check" size={14} strokeWidth={2.8} /></span>No credit card required</span>
            {roles && <Link href="/demo" className="inline-flex items-center gap-1.5 font-semibold text-white hover:text-white/80"><Icon name="calendar" size={14} />Book a demo instead</Link>}
          </div>
        </div>
      </div>
    </section>
  );
}

// Explainer + call to action for utility pages (load board, jobs map, rate map).
export function ExplainerBand({ eyebrow, title, sub, points, primary, secondary, color = "#fc0b05", image }: {
  eyebrow: string; title: React.ReactNode; sub?: React.ReactNode;
  points: { icon: Feature["icon"]; title: string; desc: string; href?: string }[];
  primary: { label: string; href: string }; secondary?: { label: string; href: string }; color?: string; image?: string;
}) {
  const intro = (
    <div className="mk-reveal">
      <Eyebrow color={color}>{eyebrow}</Eyebrow>
      <h2 className="font-black tracking-[-0.025em] leading-[1.06] text-[30px] sm:text-[38px] md:text-[44px]">{title}</h2>
      {sub && <p className="mt-4 text-[16px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{sub}</p>}
      <div className="mt-8 flex flex-wrap gap-3">
        <Btn href={primary.href} color={color}>{primary.label}</Btn>
        {secondary && <Btn href={secondary.href} variant="ghost">{secondary.label}</Btn>}
      </div>
    </div>
  );
  const cards = points.map((p, i) => {
    const body = (
      <>
        <span className="h-10 w-10 rounded-xl flex items-center justify-center" style={{ background: `${color}14`, color }}><Icon name={p.icon} /></span>
        <h3 className="mt-4 text-[16.5px] font-bold">{p.title}</h3>
        <p className="mt-1.5 text-[14px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{p.desc}</p>
        {p.href && <span className="mt-auto pt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold" style={{ color }}>Learn more <Icon name="arrow" size={13} strokeWidth={2.5} /></span>}
      </>
    );
    const cls = "mk-reveal flex flex-col h-full rounded-2xl p-6 transition hover:-translate-y-0.5 hover:bg-white/[0.06]";
    const style = { background: "var(--mk-card)", border: "1px solid var(--mk-line)", "--d": `${i * 80}ms` } as React.CSSProperties;
    return p.href
      ? <Link key={p.title} href={p.href} className={cls} style={style}>{body}</Link>
      : <div key={p.title} className={cls} style={style}>{body}</div>;
  });

  // With a photo: text beside the photo, then the cards in one even row underneath.
  if (image) {
    return (
      <Section bg={BG.navy}>
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
          {intro}
          <figure className="mk-reveal mk-zoom relative rounded-3xl" style={{ border: "1px solid var(--mk-line)", "--d": "120ms" } as React.CSSProperties}>
            <img src={asset(image)} alt="" loading="lazy" className="h-[280px] sm:h-[340px] w-full object-cover" />
            <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(180deg, transparent 60%, rgba(8,25,43,0.45))" }} />
            <span className="absolute top-0 left-0 h-1 w-24" style={{ background: color }} />
          </figure>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{cards}</div>
      </Section>
    );
  }

  return (
    <Section bg={BG.navy}>
      <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-10 lg:gap-14 items-start">
        {intro}
        <div className="grid gap-4 sm:grid-cols-2">{cards}</div>
      </div>
    </Section>
  );
}

// Photo + copy, side by side. Used for the "in the real world" bands on marketing pages.
export function ImageSplit({ image, alt, eyebrow, title, text, points, color = "#fc0b05", flip = false, cta, caption }: {
  image: string; alt: string; eyebrow: string; title: React.ReactNode; text: React.ReactNode; points?: string[];
  color?: string; flip?: boolean; cta?: { label: string; href: string }; caption?: string;
}) {
  return (
    <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
      <figure className={`mk-reveal mk-zoom relative rounded-3xl ${flip ? "lg:order-2" : ""}`} style={{ border: "1px solid var(--mk-line)" }}>
        <img src={asset(image)} alt={alt} loading="lazy" className="w-full h-[320px] sm:h-[420px] object-cover" />
        <div className="absolute inset-0 pointer-events-none" style={{ background: `linear-gradient(180deg, transparent 55%, rgba(8,25,43,0.55))` }} />
        {caption && <figcaption className="absolute left-5 bottom-5 rounded-full px-3.5 py-1.5 text-[12px] font-semibold text-white" style={{ background: "rgba(8,25,43,0.7)", backdropFilter: "blur(8px)" }}>{caption}</figcaption>}
        <span className="absolute top-0 left-0 h-1 w-24" style={{ background: color }} />
      </figure>
      <div className={`mk-reveal ${flip ? "lg:order-1" : ""}`} style={{ "--d": "120ms" } as React.CSSProperties}>
        <Eyebrow color={color}>{eyebrow}</Eyebrow>
        <h2 className="font-black tracking-[-0.025em] leading-[1.06] text-[30px] sm:text-[38px] md:text-[46px]">{title}</h2>
        <p className="mt-5 text-[16.5px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{text}</p>
        {points && (
          <ul className="mt-6 space-y-3">
            {points.map((p) => (
              <li key={p} className="flex gap-3 text-[15px]">
                <span className="mt-0.5 h-6 w-6 shrink-0 rounded-full flex items-center justify-center" style={{ background: `${color}18`, color }}><Icon name="check" size={14} strokeWidth={2.8} /></span>
                {p}
              </li>
            ))}
          </ul>
        )}
        {cta && <div className="mt-8"><Btn href={cta.href} color={color}>{cta.label}</Btn></div>}
      </div>
    </div>
  );
}
