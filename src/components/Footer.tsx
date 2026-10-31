"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { asset, getLoginUrl, getRegisterUrl } from "@/lib/site";
import { openConsentSettings } from "@/lib/consent";
import { AI_COLOR, AI_LOGO } from "@/content/ai";
import AppBadges from "@/components/marketing/AppBadges";

const FOOTER_LINKS = [
    {
        title: "Solutions",
        links: [
            { label: "For Shippers", href: "/shipper" },
            { label: "For Brokers", href: "/broker" },
            { label: "For Carriers", href: "/carriers" },
            { label: "For Dray Dispatch", href: "/dispatch" },
            { label: "For Drivers", href: "/drivers" },
            { label: "DrayGo AI", href: "/ai" },
            { label: "All Features", href: "/features" },
        ],
    },
    {
        title: "Platform",
        links: [
            { label: "Marketplace", href: "/marketplace" },
            { label: "Pricing", href: "/pricing" },
            { label: "Load Board", href: "/load-board" },
            { label: "Jobs Map", href: "/jobs-map" },
            { label: "Free Calculators", href: "/features#free-calculators" },
        ],
    },
    {
        title: "Company",
        links: [
            { label: "Book a Demo", href: "/demo" },
            { label: "About", href: "/about" },
            { label: "Trust & Security", href: "/security" },
            { label: "Support", href: "/support" },
            { label: "FAQ", href: "/faq" },
            { label: "Contact", href: "/contact" },
        ],
    },
];

export default function Footer() {
    const pathname = usePathname();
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

    const loginUrl = getLoginUrl(currentRole);
    const logoSrc = isBroker
        ? asset("/logo-broker-blue.png")
        : isCarriers
          ? asset("/logo-carrier-green.png")
          : isDispatch
            ? asset("/logo-dispatch-yellow.png")
            : isAi
              ? asset(AI_LOGO)
              : asset("/logo-draygo.png");
    const borderColor = isBroker
        ? "#00a5e7"
        : isCarriers
          ? "#27b30a"
          : isDispatch
            ? "#f5b800"
            : isAi
              ? AI_COLOR
              : "#fc0b05";

    return (
        <footer
            className="text-white/85 py-14"
            style={{
                background: "#08192b",
                borderTop: `2px solid ${borderColor}`,
            }}
        >
            <div className="max-w-[1400px] mx-auto px-6">
                <div className="grid md:grid-cols-[1.5fr_1fr_1fr_1fr] gap-10 mb-12">
                    <div>
                        <img
                            src={logoSrc}
                            alt="DrayGo"
                            className="h-14 w-auto"
                        />
                        <p className="mt-3 max-w-sm text-white/60 text-[13px] leading-relaxed">
                            The drayage platform for shippers, brokers, and
                            carriers. Instant rates across every U.S. container
                            port.
                        </p>
                        <a
                            href={getRegisterUrl(currentRole)}
                            className="inline-flex items-center gap-2 mt-5 rounded-lg px-5 py-2.5 text-[13px] font-semibold transition hover:opacity-90"
                            style={{ background: borderColor, color: isDispatch ? "#08192b" : "#fff" }}
                        >
                            Get Started Free →
                        </a>
                        <div className="mt-5">
                            <AppBadges />
                        </div>
                    </div>
                    {FOOTER_LINKS.map((col) => (
                        <div key={col.title}>
                            <div className="text-[12px] font-extrabold uppercase tracking-[0.14em] text-white mb-4">
                                {col.title}
                            </div>
                            <ul className="space-y-3">
                                {col.links.map((l) => (
                                    <li key={l.label}>
                                        <Link
                                            href={l.href}
                                            className="text-[13px] font-medium text-white/60 hover:text-white transition"
                                        >
                                            {l.label}
                                        </Link>
                                    </li>
                                ))}
                                {col.title === "Company" && (
                                    <li>
                                        <a
                                            href={loginUrl}
                                            className="text-[13px] font-medium text-white/60 hover:text-white transition"
                                        >
                                            Sign in
                                        </a>
                                    </li>
                                )}
                            </ul>
                        </div>
                    ))}
                </div>
                <div className="border-t border-white/10 pt-6 flex flex-wrap items-center justify-between gap-3 text-[11px] text-white/45 num">
                    <span>© {new Date().getFullYear()} DrayGo LLC · All rights reserved</span>
                    <div className="flex items-center gap-4">
                        <a
                            href="/privacy"
                            className="hover:text-white/70 transition-colors"
                            style={{ color: "inherit", textDecoration: "none" }}
                        >
                            Privacy Policy
                        </a>
                        <a
                            href="/terms"
                            className="hover:text-white/70 transition-colors"
                            style={{ color: "inherit", textDecoration: "none" }}
                        >
                            Terms &amp; Conditions
                        </a>
                        <button
                            type="button"
                            onClick={openConsentSettings}
                            className="hover:text-white/70 transition-colors"
                        >
                            Cookie Settings
                        </button>
                    </div>
                </div>
            </div>
        </footer>
    );
}
