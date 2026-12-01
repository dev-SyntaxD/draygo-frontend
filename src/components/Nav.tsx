"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { displayName, useAuth } from "@/components/auth";
import { usePathname } from "next/navigation";
import { CONTACT_EMAIL, SUPPORT_CENTER_URL, asset, getLoginUrl, getRegisterUrl } from "@/lib/site";
import { SERVICES } from "@/content/marketplace";
import { AI_COLOR, AI_LOGO } from "@/content/ai";
import Icon, { type IconName } from "@/components/marketing/Icon";

type NavItem = { label: string; href: string; desc?: string; icon?: IconName; color?: string; soon?: boolean; wide?: boolean };
type NavGroup = { label: string; items: NavItem[] };

// Grouped by what a visitor is looking for: who it's for → what it does → why trust us.
const NAV: (NavItem | NavGroup)[] = [
  { label: "Load Board", href: "/load-board" },
  { label: "Jobs Map", href: "/jobs-map" },
  {
    label: "Tools",
    items: [
      { label: "Instant Quote", href: "/instant-quote", desc: "Itemised drayage price in seconds", icon: "bolt", color: "#fc0b05" },
      { label: "Track Container", href: "/track/container", desc: "Where your box is, door to door", icon: "search", color: "#f5b800" },
      { label: "Track Vessel", href: "/track/vessel", desc: "Ship position, ETA and cargo", icon: "ship", color: "#2563eb" },
      { label: "Track Terminal", href: "/track/terminal", desc: "Live 3D view of the terminal yard", icon: "building", color: "#22a447" },
    ],
  },
  {
    label: "Solutions",
    items: [
      { label: "For Shippers", href: "/shipper", desc: "Instant quotes, bookings and live container tracking", icon: "container", color: "#fc0b05" },
      { label: "For Brokers", href: "/broker", desc: "Quote customers, cover loads, vet carriers", icon: "gavel", color: "#00a5e7" },
      { label: "For Carriers", href: "/carriers", desc: "Live loads, fleet, IFTA & 1099 records", icon: "truck", color: "#27b30a" },
      { label: "For Dray Dispatch", href: "/dispatch", desc: "Assign drivers and track every truck live", icon: "route", color: "#f5b800" },
      { label: "For Drivers", href: "/drivers", desc: "Every job, stop and POD in the driver app", icon: "phone", color: "#65a30d" },
      { label: "Draygo AI", href: "/ai", desc: "Smart matching, empty returns and proactive alerts", icon: "sparkle", color: AI_COLOR, soon: true },
    ],
  },
  { label: "Features", href: "/features" },
  {
    label: "Marketplace",
    items: [
      ...SERVICES.map((sv) => ({ label: sv.name, href: `/marketplace/${sv.slug}`, desc: sv.label, icon: sv.icon, color: sv.color, soon: sv.status === "soon" })),
      { label: "View all services", href: "/marketplace", desc: "How every Draygo service connects", wide: true },
    ],
  },

  { label: "Pricing", href: "/pricing" },
  {
    label: "Company",
    items: [
      { label: "About", href: "/about", icon: "building", color: "#fc0b05" },
      { label: "Trust & Security", href: "/security", icon: "shield", color: "#fc0b05" },
      { label: "Contact", href: "/contact", icon: "message", color: "#fc0b05" },
    ],
  },
  {
    label: "Support",
    items: [
      { label: "Contact support", href: "/support", desc: "Send a request to our support team", icon: "help", color: "#fc0b05" },
      { label: "Support Center", href: SUPPORT_CENTER_URL, desc: "Signed in? Open a ticket and chat with us", icon: "message", color: "#00a5e7" },
      { label: "FAQ", href: "/faq", desc: "Answers about pricing, quotes, tracking and accounts", icon: "list", color: "#fc0b05" },
      { label: "Onboarding & demos", href: "/demo", desc: "A free walkthrough for you and your team", icon: "calendar", color: "#27b30a" },
    ],
  },

];

// Rotating announcements in the top bar. Each has a short form for small screens.
const ANNOUNCEMENTS: { tag: string; text: string; short: string; cta: string; href: string }[] = [
  { tag: "New", text: "The Draygo Marketplace is here: DrayRate, DrayRoute, DrayToll, DrayGPS and DrayChain in one place.", short: "The Draygo Marketplace is here.", cta: "Explore", href: "/marketplace" },
  { tag: "AI", text: "Draygo AI is coming: smart matching, empty returns and alerts that catch detention before it costs you.", short: "Draygo AI is coming soon.", cta: "Learn more", href: "/ai" },
  { tag: "Quotes", text: "Itemised drayage quotes in seconds: mileage, fuel, tolls, terminal rate and chassis on every line.", short: "Itemised drayage quotes in seconds.", cta: "See how", href: "/features/instant-quotes" },
  { tag: "Tracking", text: "Live GPS tracking with automatic arrival and departure events at every stop.", short: "Live GPS with automatic stop events.", cta: "Learn more", href: "/features/live-tracking" },
  { tag: "Demo", text: "See Draygo on your lanes in a free 30-minute demo with a drayage specialist.", short: "Book a free 30-minute demo.", cta: "Book a demo", href: "/demo" },
];

function AnnouncementBar({ ink = "#fff" }: { ink?: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % ANNOUNCEMENTS.length), 5000);
    return () => clearInterval(t);
  }, [paused]);
  const a = ANNOUNCEMENTS[i];
  return (
    <div className="flex items-center gap-2.5 min-w-0 flex-1" aria-live="polite"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <span className="shrink-0 rounded-sm px-1.5 py-[1px] text-[9.5px] font-bold uppercase tracking-[0.12em]" style={{ background: `${ink}33` }}>{a.tag}</span>
      <span key={i} className="truncate animate-[fadeIn_.4s_ease]">
        <span className="hidden sm:inline">{a.text}</span><span className="sm:hidden">{a.short}</span>
      </span>
      <Link href={a.href} className="shrink-0 font-semibold underline underline-offset-2 hover:opacity-85" style={{ color: ink }}>{a.cta} →</Link>
      <div className="hidden lg:flex items-center gap-1 ml-1 shrink-0" role="group" aria-label="Announcements">
        {ANNOUNCEMENTS.map((x, k) => (
          <button key={x.tag} type="button" onClick={() => setI(k)} aria-label={`Show announcement ${k + 1}`} aria-current={k === i}
            className="h-1.5 rounded-full transition-all" style={{ width: k === i ? 14 : 6, background: ink, opacity: k === i ? 1 : 0.45 }} />
        ))}
      </div>
    </div>
  );
}

const isGroup = (n: NavItem | NavGroup): n is NavGroup => "items" in n;

const linkCls = "text-[13px] font-medium text-white/80 hover:text-white transition-colors whitespace-nowrap outline-none focus:outline-none focus-visible:outline-none active:outline-none";

const Chevron = () => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export default function Nav({ logoSrc }: { logoSrc?: string } = {}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  // Signed in on the website (common login, src/components/auth): show the account instead of "Sign in".
  const auth = useAuth();
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const pathname = usePathname();
  const showBar = true;
  const isBroker = pathname?.startsWith("/broker");
  // The load board is for carriers, so it gets the carrier green theme too.
  const isCarriers = pathname?.startsWith("/carriers") || pathname?.startsWith("/load-board");
  const isShipper = pathname?.startsWith("/shipper");
  const isDispatch = pathname?.startsWith("/dispatch");
  const isAi = pathname?.startsWith("/ai");

  let currentRole: string | undefined = undefined;
  if (isShipper) currentRole = "shipper";
  else if (isBroker) currentRole = "broker";
  else if (isCarriers) currentRole = "carriers";

  const accentColor = isBroker ? "#00a5e7" : isCarriers ? "#27b30a" : isDispatch ? "#f5b800" : isAi ? AI_COLOR : "#fc0b05";
  // Text on the accent: the dispatch yellow is too bright for white.
  const accentInk = isDispatch ? "#08192b" : "#fff";

  // Static export uses trailing slashes ("/pricing/"), so compare without them.
  const current = (pathname || "/").replace(/\/+$/, "") || "/";
  const isActive = (href: string) => (href === "/" ? current === "/" : current === href || current.startsWith(`${href}/`));
  const groupActive = (g: NavGroup) => g.items.some((i) => isActive(i.href));
  const underline = <span className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full" style={{ background: accentColor }} />;

  return (
    <>
    <header className="sticky top-0 z-40" style={{ background: "#08192b" }}>
      <div style={{ overflow: "hidden", transition: "height 0.22s ease", height: showBar ? 32 : 0 }}>
        <div className="text-[11px] font-medium" style={{ background: accentColor, color: accentInk, height: 32 }}>
          <div className="max-w-[1400px] mx-auto px-6 h-8 flex items-center justify-between">
            <AnnouncementBar ink={accentInk} />
            <nav aria-label="Quick links" className="hidden md:flex shrink-0 items-center gap-4" style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.14em" }}>
              <span className="hidden xl:inline-flex items-center gap-1.5 opacity-90"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>Free to sign up · No credit card</span>
              <span className="hidden xl:inline opacity-50">·</span>
              <Link href="/features" className="opacity-90 hover:opacity-100">All features</Link>
              <span className="opacity-50">·</span>
              <a href={`mailto:${CONTACT_EMAIL}`} className="opacity-90 hover:opacity-100 normal-case tracking-normal" style={{ fontSize: 11 }}>{CONTACT_EMAIL}</a>
            </nav>
          </div>
        </div>
      </div>
      <div style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
      <div className="max-w-[1400px] mx-auto" style={{ height: 64, paddingLeft: 24, paddingRight: 24, display: "flex", alignItems: "center", gap: 16 }}>

        {/* Logo — left col */}
        <Link href="/" className="flex items-center shrink-0 min-w-[96px]">
          <img src={logoSrc ?? asset(isAi ? AI_LOGO : isCarriers ? "/logo-carrier-green.png" : "/logo-draygo.png")} alt="Draygo" className="h-9 md:h-10 w-auto max-w-none shrink-0" />
        </Link>

        {/* Desktop nav links — always centered col */}
        <nav className="hidden xl:flex flex-1 [--nav-item-px:7px] 2xl:[--nav-item-px:10px] justify-center items-center gap-0 text-[13px] min-w-0">
          {NAV.map((n) => {
            if (!isGroup(n)) {
              const active = isActive(n.href);
              return (
                <Link key={n.label} href={n.href} aria-current={active ? "page" : undefined}
                  className={active ? "text-[13px] font-semibold text-white whitespace-nowrap outline-none relative" : `${linkCls} relative`}
                  style={{ padding: "6px var(--nav-item-px)" }}>
                  {n.label}
                  {active && underline}
                </Link>
              );
            }
            const open = openGroup === n.label;
            const active = groupActive(n);
            return (
              <div key={n.label} className="relative"
                onMouseEnter={() => setOpenGroup(n.label)}
                onMouseLeave={() => setOpenGroup(null)}
                onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpenGroup(null); }}
                onKeyDown={(e) => { if (e.key === "Escape") setOpenGroup(null); }}>
                <button type="button" aria-expanded={open} aria-haspopup="true"
                  onClick={() => setOpenGroup(open ? null : n.label)}
                  className={`${active ? "font-semibold text-white" : "font-medium text-white/80 hover:text-white"} text-[13px] whitespace-nowrap outline-none relative inline-flex items-center gap-1.5`}
                  style={{ padding: "6px var(--nav-item-px)" }}>
                  {n.label} <Chevron />
                  {active && underline}
                </button>
                {open && (
                  <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2 z-50">
                    <div className={`rounded-xl p-2 ${n.items.length > 6 ? "w-[600px] grid grid-cols-2 gap-x-1" : n.items.some((i) => i.desc) ? "w-[330px]" : "w-[200px]"}`}
                      style={{ background: "#ffffff", border: "1px solid rgba(11,18,32,0.1)", boxShadow: "0 18px 40px -12px rgba(11,18,32,0.25)" }}>
                      {n.items.map((i) => (
                        <Link key={i.href} href={i.href} aria-current={isActive(i.href) ? "page" : undefined}
                          onClick={() => setOpenGroup(null)}
                          className={`group/item flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-[#f3f5f9] ${isActive(i.href) ? "bg-[#fff3f2]" : ""} ${i.wide ? "col-span-2 mt-1 border-t border-[#0b1220]/[0.08] rounded-t-none pt-3" : ""}`}>
                          {i.icon && (
                            <span className="mt-0.5 h-8 w-8 shrink-0 rounded-lg flex items-center justify-center" style={{ background: `${i.color}14`, color: i.color }}>
                              <Icon name={i.icon} size={17} />
                            </span>
                          )}
                          <span className="min-w-0">
                            <span className="flex items-center gap-2 text-[13.5px] font-semibold text-[#0b1220]">
                              {i.label}
                              {i.soon && <span className="rounded-full px-1.5 py-[1px] text-[9px] font-bold uppercase tracking-[0.08em] text-[#b45309] bg-[#f59e0b]/12 border border-[#f59e0b]/35">Soon</span>}
                              {i.wide && <span className="text-[#fc0b05] transition group-hover/item:translate-x-0.5"><Icon name="arrow" size={14} strokeWidth={2.5} /></span>}
                            </span>
                            {i.desc && <span className="block text-[12px] text-[#5b6473] mt-0.5 leading-snug">{i.desc}</span>}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Right actions — right col (pinned, since the centered nav is hidden on mobile) */}
        <div className="ml-auto xl:ml-0 shrink-0 flex items-center gap-2 justify-end">
          <Link href="/demo" className={`hidden xl:inline-flex text-[13px] font-semibold rounded-md border whitespace-nowrap transition hover:bg-white/10 ${isActive("/demo") ? "border-white text-white" : "border-white/25 text-white/90"}`} style={{ padding: "7px 14px" }}>
            Book a demo
          </Link>
          {auth.ready && auth.signedIn ? (
            <span className="hidden sm:inline-flex items-center gap-2 text-[13px] font-semibold text-white/90 whitespace-nowrap" style={{ padding: "6px 10px" }}>
              <span className="h-2 w-2 rounded-full bg-[#22c55e]" aria-hidden />
              <span className="max-w-[140px] truncate" title={auth.user?.email}>{displayName(auth.user)}</span>
              <button type="button" onClick={() => void auth.signOut()} className="text-white/60 hover:text-white underline-offset-2 hover:underline">Sign out</button>
            </span>
          ) : (
            <a href={getLoginUrl(currentRole)} className="hidden sm:inline text-[13px] font-semibold text-white/90 hover:text-white transition whitespace-nowrap outline-none focus:outline-none focus-visible:outline-none" style={{ padding: "6px 10px" }}>
              Sign in
            </a>
          )}
          <a
            href={getRegisterUrl(currentRole)}
            className="hidden sm:inline-flex text-[13px] font-semibold rounded-md items-center gap-[6px] transition hover:opacity-90 whitespace-nowrap outline-none focus:outline-none focus-visible:outline-none"
            style={{ background: accentColor, color: accentInk, padding: "8px 16px", transition: "background 0.22s ease" }}
          >
            Get Started Free
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </a>

          {/* Mobile hamburger */}
          <button
            className="xl:hidden p-2 text-white/80 hover:text-white"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {mobileOpen
              ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
            }
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="xl:hidden px-6 py-4 space-y-1 max-h-[calc(100vh-96px)] overflow-y-auto" style={{ background: "#ffffff", borderTop: "1px solid rgba(11,18,32,0.08)" }}>
          <div className="pt-1">
            {NAV.map((n) => {
              const items = isGroup(n) ? n.items : [n];
              return (
                <div key={n.label} className={isGroup(n) ? "pt-3" : ""}>
                  {isGroup(n) && <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0b1220]/45">{n.label}</div>}
                  {items.map((l) => (
                    <Link
                      key={l.href}
                      href={l.href}
                      aria-current={isActive(l.href) ? "page" : undefined}
                      className={`flex items-center gap-2 py-2.5 px-3 text-[14px] rounded-md ${isActive(l.href) ? "font-semibold text-[#0b1220] bg-[#f3f5f9]" : "text-[#0b1220]/80 hover:bg-[#f3f5f9]"}`}
                      style={{ borderLeft: `3px solid ${isActive(l.href) ? accentColor : "transparent"}` }}
                      onClick={() => setMobileOpen(false)}
                    >
                      {l.icon && <span style={{ color: l.color }}><Icon name={l.icon} size={16} /></span>}
                      {l.label}
                      {l.soon && <span className="rounded-full px-1.5 py-[1px] text-[9px] font-bold uppercase tracking-[0.08em] text-[#b45309] bg-[#f59e0b]/12 border border-[#f59e0b]/35">Soon</span>}
                    </Link>
                  ))}
                </div>
              );
            })}
          </div>
          <Link href="/demo" onClick={() => setMobileOpen(false)} className="mt-3 block text-center py-3 rounded-lg text-[14px] font-semibold text-[#0b1220] border border-[#0b1220]/20">
            Book a demo
          </Link>
          <div className="pt-2 grid grid-cols-2 gap-2">
            {auth.ready && auth.signedIn ? (
              <button type="button" className="block text-center py-3 rounded-md text-[14px] font-semibold text-[#0b1220] border border-[#0b1220]/20" onClick={() => { void auth.signOut(); setMobileOpen(false); }}>
                Sign out ({displayName(auth.user)})
              </button>
            ) : (
              <a href={getLoginUrl(currentRole)} className="block text-center py-3 rounded-lg text-[14px] font-semibold text-[#0b1220] border border-[#0b1220]/20" onClick={() => setMobileOpen(false)}>
                Sign in
              </a>
            )}
            <a href={getRegisterUrl(currentRole)} className="block text-center py-3 rounded-lg text-[14px] font-semibold" style={{ background: accentColor, color: accentInk }} onClick={() => setMobileOpen(false)}>
              Get Started Free →
            </a>
          </div>
        </div>
      )}
      </div>
    </header>
    </>
  );
}
