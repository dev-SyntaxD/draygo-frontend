"use client";
import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { asset, getLoginUrl, getRegisterUrl } from "@/lib/site";

const NAV_LINKS = [
  { label: "Load Board", href: "/load-board" },
  { label: "Jobs Map", href: "/jobs-map" },
  { label: "Home", href: "/" },
  { label: "Shipper", href: "/shipper" },
  { label: "Carrier", href: "/carriers" },
  { label: "Broker", href: "/broker" },
  { label: "How it Works", href: "/how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const linkCls = "text-[13px] font-medium text-white/80 hover:text-white transition-colors whitespace-nowrap outline-none focus:outline-none focus-visible:outline-none active:outline-none";

export default function Nav({ logoSrc }: { logoSrc?: string } = {}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const showBar = true;
  const isBroker = pathname?.startsWith("/broker");
  const isCarriers = pathname?.startsWith("/carriers");
  const isShipper = pathname?.startsWith("/shipper");

  let currentRole: string | undefined = undefined;
  if (isShipper) currentRole = "shipper";
  else if (isBroker) currentRole = "broker";
  else if (isCarriers) currentRole = "carriers";

  const accentColor = isBroker ? "#00a5e7" : isCarriers ? "#27b30a" : "#fc0b05";

  // Static export uses trailing slashes ("/pricing/"), so compare without them.
  const current = (pathname || "/").replace(/\/+$/, "") || "/";
  const isActive = (href: string) => (href === "/" ? current === "/" : current === href || current.startsWith(`${href}/`));

  return (
    <>
    <header className="sticky top-0 z-40" style={{ background: "#08192b" }}>
      <div style={{ overflow: "hidden", transition: "height 0.22s ease", height: showBar ? 32 : 0 }}>
        <div className="text-[11px] font-medium" style={{ background: accentColor, color: "#fff", height: 32 }}>
          <div className="max-w-[1400px] mx-auto px-6 h-8 flex items-center justify-between">
            <div className="flex items-center gap-5">
              <span className="flex items-center gap-2">
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#fff", display: "inline-block", boxShadow: "0 0 0 2px rgba(255,255,255,0.4)", animation: "pulse 2s infinite" }} />
                <span>Network <b>LIVE</b></span>
              </span>
              <span className="hidden sm:inline" style={{ opacity: 0.6 }}>·</span>
              <span className="hidden sm:inline"><b>12,431</b> active routes</span>
              <span className="hidden md:inline" style={{ opacity: 0.6 }}>·</span>
              <span className="hidden md:inline">Diesel <b>$3.82</b>/gal · FSC <b>17%</b></span>
              <span className="hidden lg:inline" style={{ opacity: 0.6 }}>·</span>
              <span className="hidden lg:inline">Port congestion <b>Low</b></span>
            </div>
            <div className="flex items-center gap-4" style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: "0.14em" }}>
              <span style={{ opacity: 0.7 }}>v2026.07</span>
              <a href="/load-board" style={{ color: "#fff", opacity: 0.9, textDecoration: "none" }}>Load Board →</a>
            </div>
          </div>
        </div>
      </div>
      <div style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
      <div className="max-w-[1400px] mx-auto" style={{ height: 64, paddingLeft: 24, paddingRight: 24, display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center" }}>

        {/* Logo — left col */}
        <Link href="/" className="flex items-center">
          <img src={logoSrc ?? asset("/logo-draygo.png")} alt="DrayGo" className="h-9 md:h-10 w-auto" />
        </Link>

        {/* Desktop nav links — always centered col */}
        <nav className="hidden lg:flex items-center gap-0 text-[13px]">
          {NAV_LINKS.map((l) => (
            isActive(l.href) ? (
              <Link key={l.label} href={l.href} aria-current="page"
                className="text-[13px] font-semibold text-white whitespace-nowrap outline-none focus:outline-none focus-visible:outline-none active:outline-none relative"
                style={{ padding: "6px 12px" }}>
                {l.label}
                <span className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full" style={{ background: accentColor }} />
              </Link>
            ) : (
              <Link key={l.label} href={l.href} className={linkCls} style={{ padding: "6px 12px" }}>
                {l.label}
              </Link>
            )
          ))}
        </nav>

        {/* Right actions — right col (pinned, since the centered nav is hidden on mobile) */}
        <div className="col-start-3 flex items-center gap-2 justify-end">
          <a href={getLoginUrl(currentRole)} className="hidden sm:inline text-[13px] font-semibold text-white/90 hover:text-white transition whitespace-nowrap outline-none focus:outline-none focus-visible:outline-none" style={{ padding: "6px 12px" }}>
            Sign in
          </a>
          <a
            href={getRegisterUrl(currentRole)}
            className="hidden sm:inline-flex text-[13px] font-semibold text-white rounded-lg items-center gap-[6px] transition hover:opacity-90 whitespace-nowrap outline-none focus:outline-none focus-visible:outline-none"
            style={{ background: accentColor, padding: "8px 16px", transition: "background 0.22s ease" }}
          >
            Get Started
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </a>

          {/* Mobile hamburger */}
          <button
            className="lg:hidden p-2 text-white/80 hover:text-white"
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
        <div className="lg:hidden border-t border-white/10 px-6 py-4 space-y-1" style={{ background: "#08192b" }}>
          <div className="border-t border-white/10 pt-1">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={`block py-2.5 px-3 text-[14px] rounded-md ${isActive(l.href) ? "font-semibold text-white bg-white/5" : "text-white/80 hover:text-white"}`}
                style={{ borderLeft: `3px solid ${isActive(l.href) ? accentColor : "transparent"}` }}
                onClick={() => setMobileOpen(false)}
              >
                {l.label}
              </Link>
            ))}
          </div>
          <div className="pt-3">
            <a href={getRegisterUrl(currentRole)} className="block text-center py-3 rounded-lg text-[14px] font-semibold text-white" style={{ background: "#fc0b05" }} onClick={() => setMobileOpen(false)}>
              Get Started →
            </a>
          </div>
        </div>
      )}
      </div>
    </header>
    </>
  );
}
