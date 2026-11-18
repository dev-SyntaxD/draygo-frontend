"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { OPEN_CONSENT_EVENT, readConsent, saveConsent } from "@/lib/consent";

const CATEGORIES = [
  { key: "necessary", label: "Strictly necessary", desc: "Sign-in, security and remembering this choice. Always on." },
  { key: "analytics", label: "Analytics", desc: "Anonymous traffic stats that help us improve the site." },
  { key: "marketing", label: "Marketing", desc: "Measure campaigns and show relevant DrayGo ads elsewhere." },
] as const;

export default function CookieConsent() {
  const [open, setOpen] = useState(false);
  const [customize, setCustomize] = useState(false);
  const [prefs, setPrefs] = useState({ analytics: false, marketing: false });

  useEffect(() => {
    const existing = readConsent();
    if (!existing) setOpen(true);
    else setPrefs({ analytics: existing.analytics, marketing: existing.marketing });

    const reopen = () => {
      const c = readConsent();
      if (c) setPrefs({ analytics: c.analytics, marketing: c.marketing });
      setCustomize(true);
      setOpen(true);
    };
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, []);

  if (!open) return null;

  const decide = (choice: { analytics: boolean; marketing: boolean }) => {
    saveConsent(choice);
    setPrefs(choice);
    setOpen(false);
    setCustomize(false);
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-labelledby="cookie-consent-title"
      className="mk-light fixed z-[9500] left-4 right-4 bottom-4 sm:left-6 sm:right-auto sm:bottom-6 sm:max-w-[420px] rounded-2xl p-5"
      style={{ background: "#ffffff", border: "1px solid rgba(11,18,32,0.14)", borderTop: "3px solid #fc0b05" }}
    >
      <div id="cookie-consent-title" className="text-[15px] font-semibold">
        We use cookies
      </div>
      <p className="mt-1.5 text-[13px] leading-relaxed text-white/70">
        We use essential cookies to run DrayGo. With your OK, we&apos;d also use analytics and marketing cookies.
        See our{" "}
        <Link href="/privacy#cookies" className="underline underline-offset-2 text-white hover:text-white/80">
          Privacy Policy
        </Link>
        .
      </p>

      {customize && (
        <ul className="mt-4 space-y-3">
          {CATEGORIES.map((c) => {
            const locked = c.key === "necessary";
            const checked = locked ? true : prefs[c.key];
            return (
              <li key={c.key} className="flex items-start gap-3">
                <input
                  id={`consent-${c.key}`}
                  type="checkbox"
                  checked={checked}
                  disabled={locked}
                  onChange={(e) => !locked && setPrefs((p) => ({ ...p, [c.key]: e.target.checked }))}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#fc0b05] disabled:opacity-60"
                />
                <label htmlFor={`consent-${c.key}`} className="text-[13px] leading-snug">
                  <span className="font-medium">{c.label}</span>
                  <span className="block text-white/55 text-[12px]">{c.desc}</span>
                </label>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {customize ? (
          <button
            type="button"
            onClick={() => decide(prefs)}
            className="flex-1 h-10 px-4 rounded-lg text-[13px] font-semibold whitespace-nowrap on-color bg-[#fc0b05] hover:bg-[#d90a04] transition-colors"
          >
            Save preferences
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCustomize(true)}
            className="h-10 px-4 rounded-lg text-[13px] font-medium text-white/80 hover:text-white border border-white/20 hover:border-white/40 transition-colors"
          >
            Customize
          </button>
        )}
        <button
          type="button"
          onClick={() => decide({ analytics: false, marketing: false })}
          className="flex-1 h-10 px-4 rounded-lg text-[13px] font-semibold whitespace-nowrap bg-white/10 hover:bg-white/20 border border-white/15 transition-colors"
        >
          Reject all
        </button>
        <button
          type="button"
          onClick={() => decide({ analytics: true, marketing: true })}
          className="flex-1 h-10 px-4 rounded-lg text-[13px] font-semibold whitespace-nowrap on-color bg-[#fc0b05] hover:bg-[#d90a04] transition-colors"
        >
          Accept all
        </button>
      </div>
    </div>
  );
}
