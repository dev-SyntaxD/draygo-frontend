"use client";
import { useEffect, useState } from "react";
import { asset, getLoginUrl } from "@/lib/site";

// Shapes match Draychain's GET /catalog/packages (public, no platform key needed).
type Plan = {
  id: string;
  name: string;
  description: string | null;
  credits: number;
  bonusCredits: number;
  totalCredits: number;
  priceCents: number;
  currency: string;
  isRecommended: boolean;
  promoLabel: string | null;
};

type Checkout = {
  purchasesEnabled: boolean;
  customAmount: { enabled: boolean; minCredits: number; maxCredits: number; centsPerCredit: number };
};

// DrayGo brand red, matching the nav and the rest of the site.
const ACCENT = "#fc0b05";
const DRAYCHAIN_API_URL = (process.env.NEXT_PUBLIC_DRAYCHAIN_API_URL || "https://draychain.com/api/v1").replace(/\/+$/, "");

// Shown until (or instead of) the live catalog; mirrors Draychain's seeded plans.
const SAMPLE_PLANS: Plan[] = [
  { id: "starter", name: "Starter", description: "Try Draychain with a small balance.", credits: 50, bonusCredits: 0, totalCredits: 50, priceCents: 5000, currency: "USD", isRecommended: false, promoLabel: null },
  { id: "basic", name: "Basic", description: "For occasional tolls and permits.", credits: 100, bonusCredits: 0, totalCredits: 100, priceCents: 10000, currency: "USD", isRecommended: false, promoLabel: null },
  { id: "growth", name: "Growth", description: "Our most popular plan for active carriers.", credits: 500, bonusCredits: 0, totalCredits: 500, priceCents: 50000, currency: "USD", isRecommended: true, promoLabel: null },
  { id: "pro", name: "Pro", description: "For fleets with steady drayage volume.", credits: 1000, bonusCredits: 0, totalCredits: 1000, priceCents: 100000, currency: "USD", isRecommended: false, promoLabel: null },
  { id: "business", name: "Business", description: "For larger fleets and heavy monthly use.", credits: 2000, bonusCredits: 0, totalCredits: 2000, priceCents: 200000, currency: "USD", isRecommended: false, promoLabel: null },
];

const SAMPLE_CHECKOUT: Checkout = {
  purchasesEnabled: true,
  customAmount: { enabled: true, minCredits: 10, maxCredits: 50000, centsPerCredit: 100 },
};

const STEPS = ["Connect company", "Verify code", "Checkout"];

function money(cents: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
}

const check = (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={ACCENT} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
);

// What the buyer receives for the price shown above it.
function YouGet({ credits, bonus = 0 }: { credits: number; bonus?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, background: "rgba(252,11,5,0.08)", border: "1px solid rgba(252,11,5,0.28)", borderRadius: 10, padding: "12px 16px", margin: "8px 0 16px" }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: "rgba(255,255,255,0.6)", textTransform: "uppercase", letterSpacing: "0.08em" }}>You get</span>
      <span style={{ textAlign: "right" }}>
        <span style={{ fontSize: 22, fontWeight: 800, color: ACCENT }}>{(credits + bonus).toLocaleString()}</span>
        <span style={{ fontSize: 13, color: "rgba(255,255,255,0.7)", marginLeft: 6 }}>credits</span>
        {bonus > 0 && <span style={{ display: "block", fontSize: 11, color: "rgba(255,255,255,0.5)" }}>{credits.toLocaleString()} + {bonus.toLocaleString()} bonus</span>}
      </span>
    </div>
  );
}

type Selection = { name: string; credits: number; totalCents: number; currency: string };

export default function DraychainPlans() {
  const [plans, setPlans] = useState<Plan[]>(SAMPLE_PLANS);
  const [checkout, setCheckout] = useState<Checkout>(SAMPLE_CHECKOUT);
  const [customDollars, setCustomDollars] = useState(250);
  const [selected, setSelected] = useState<Selection | null>(null);

  useEffect(() => {
    if (!DRAYCHAIN_API_URL) return;
    const ctrl = new AbortController();
    fetch(`${DRAYCHAIN_API_URL}/catalog/packages`, { signal: ctrl.signal, headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { data?: { items: Plan[]; checkout: Checkout } } | null) => {
        if (json?.data?.items?.length) {
          setPlans(json.data.items);
          setCheckout(json.data.checkout);
        }
      })
      .catch(() => undefined);
    return () => ctrl.abort();
  }, []);

  const custom = checkout.customAmount;
  const customCredits = Number.isFinite(customDollars) ? Math.floor((customDollars * 100) / custom.centsPerCredit) : 0;
  const customValid = customCredits >= custom.minCredits && customCredits <= custom.maxCredits;
  const minDollars = (custom.minCredits * custom.centsPerCredit) / 100;
  const maxDollars = (custom.maxCredits * custom.centsPerCredit) / 100;

  return (
    <section id="draychain" style={{ background: "radial-gradient(ellipse 70% 90% at 15% 50%, rgba(252,11,5,0.10) 0%, transparent 65%), radial-gradient(ellipse 60% 70% at 85% 30%, rgba(252,11,5,0.06) 0%, transparent 55%), #060f1e", padding: "80px 24px 96px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
      <style>{`
        .dc-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:28px}
        .dc-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}
        @media (max-width:1024px){.dc-grid{grid-template-columns:repeat(2,1fr)}}
        @media (max-width:640px){.dc-grid,.dc-steps{grid-template-columns:1fr}}
        .dc-input{width:100%;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.14);border-radius:8px;padding:12px 14px;color:#fff;font-size:15px;outline:none}
        .dc-input:focus{border-color:${ACCENT}}
      `}</style>
      <div style={{ maxWidth: 1400, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <img src={asset("/logo-draychain.png")} alt="DrayChain" style={{ height: 96, width: "auto", margin: "0 auto 20px", display: "block" }} />
          <h2 style={{ fontSize: "clamp(32px,4vw,52px)", fontWeight: 900, color: "#fff", lineHeight: 1.05, margin: "0 0 14px" }}>
            Pricing
          </h2>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 text-[11px] font-semibold mb-5 rounded" style={{ background: "rgba(252,11,5,0.12)", border: "1px solid rgba(252,11,5,0.4)", color: "#fff" }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: ACCENT, display: "inline-block" }} />
            Powered by DrayChain
          </div>
          <p style={{ color: "rgba(255,255,255,0.55)", fontSize: 16, maxWidth: 560, margin: "0 auto" }}>
            Connect your company&apos;s DrayChain organization once, then buy credits for tolls, permits and verified documents. Every shipper, carrier and broker on your team draws from the same balance.
          </p>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10, marginTop: 20, padding: "8px 16px", borderRadius: 999, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.12)", fontSize: 14, color: "rgba(255,255,255,0.75)" }}>
            <b style={{ color: "#fff" }}>{money(custom.centsPerCredit)}</b>
            <span style={{ color: ACCENT }}>=</span>
            <b style={{ color: ACCENT }}>1 credit</b>
          </div>
        </div>

        {/* How it works */}
        <div className="dc-steps" style={{ maxWidth: 960, margin: "0 auto 56px" }}>
          {[
            { t: "Connect your company", d: "Enter the email of a DrayChain member who can buy credits for your organization." },
            { t: "Verify the code", d: "DrayChain emails a 6-digit code to that member. Enter it to link the two accounts." },
            { t: "Checkout securely", d: "Pick a plan and pay on DrayChain checkout. Credits land on your DrayGo account." },
          ].map((s, i) => (
            <div key={s.t} style={{ display: "flex", gap: 14, alignItems: "flex-start", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "18px 20px" }}>
              <span style={{ flexShrink: 0, width: 28, height: 28, borderRadius: "50%", background: "rgba(252,11,5,0.14)", border: "1px solid rgba(252,11,5,0.5)", color: ACCENT, fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</span>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#fff", marginBottom: 4 }}>{s.t}</div>
                <div style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", lineHeight: 1.5 }}>{s.d}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="dc-grid">
          {plans.map((p) => {
            const hi = p.isRecommended;
            return (
              <div key={p.id} style={{ background: hi ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.03)", backdropFilter: "blur(12px)", border: hi ? `1px solid ${ACCENT}` : "1px solid rgba(255,255,255,0.09)", borderRadius: 16, padding: "32px 28px", display: "flex", flexDirection: "column", position: "relative" }}>
                {(hi || p.promoLabel) && (
                  <div style={{ position: "absolute", top: -13, left: "50%", transform: "translateX(-50%)", background: ACCENT, color: "#fff", fontSize: 11, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", padding: "4px 14px", borderRadius: 4, whiteSpace: "nowrap" }}>
                    {p.promoLabel || "Most popular"}
                  </div>
                )}
                <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: ACCENT, marginBottom: 16 }}>{p.name}</div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 8 }}>
                  <span style={{ fontSize: 48, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{money(p.priceCents, p.currency)}</span>
                  <span style={{ fontSize: 13, color: "rgba(255,255,255,0.5)" }}>one-time</span>
                </div>
                <YouGet credits={p.credits} bonus={p.bonusCredits} />
                <p style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", marginBottom: 24, lineHeight: 1.5 }}>{p.description}</p>
                <ul style={{ listStyle: "none", padding: 0, margin: "0 0 28px", flex: 1 }}>
                  {[
                    "Shared across your company",
                    "Credits never expire",
                    "Receipt & invoice by email",
                  ].map((f) => (
                    <li key={f} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, fontSize: 14, color: "rgba(255,255,255,0.75)" }}>
                      {check}
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  disabled={!checkout.purchasesEnabled}
                  onClick={() => setSelected({ name: p.name, credits: p.totalCredits, totalCents: p.priceCents, currency: p.currency })}
                  style={{ marginTop: "auto", display: "block", width: "100%", textAlign: "center", padding: "13px 20px", borderRadius: 8, background: hi ? ACCENT : "rgba(255,255,255,0.07)", border: hi ? "none" : "1px solid rgba(255,255,255,0.16)", color: hi ? "#fff" : "#fff", fontSize: 14, fontWeight: 700, cursor: checkout.purchasesEnabled ? "pointer" : "not-allowed", opacity: checkout.purchasesEnabled ? 1 : 0.5 }}
                >
                  Buy {p.name}
                </button>
              </div>
            );
          })}

          {custom.enabled && (
            <div style={{ background: "rgba(255,255,255,0.03)", backdropFilter: "blur(12px)", border: "1px dashed rgba(252,11,5,0.4)", borderRadius: 16, padding: "32px 28px", display: "flex", flexDirection: "column" }}>
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: ACCENT, marginBottom: 16 }}>Custom amount</div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 8 }}>
                <span style={{ fontSize: 48, fontWeight: 800, color: "#fff", lineHeight: 1 }}>{money(customValid ? customCredits * custom.centsPerCredit : 0)}</span>
                <span style={{ fontSize: 13, color: "rgba(255,255,255,0.5)" }}>one-time</span>
              </div>
              <YouGet credits={customValid ? customCredits : 0} />
              <p style={{ fontSize: 13, color: "rgba(255,255,255,0.5)", marginBottom: 20, lineHeight: 1.5 }}>
                Enter how much you want to spend, from {money(minDollars * 100)} to {money(maxDollars * 100)}.
              </p>
              <label style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", marginBottom: 8 }} htmlFor="dc-custom">Amount (USD)</label>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "rgba(255,255,255,0.5)", fontSize: 15 }}>$</span>
                <input
                  id="dc-custom"
                  className="dc-input"
                  type="number"
                  inputMode="decimal"
                  min={minDollars}
                  max={maxDollars}
                  value={Number.isFinite(customDollars) ? customDollars : ""}
                  onChange={(e) => setCustomDollars(e.target.value === "" ? NaN : Number(e.target.value))}
                  style={{ paddingLeft: 28 }}
                />
              </div>
              {!customValid && (
                <div style={{ fontSize: 12, color: "#ff8a80", marginTop: 8 }}>
                  Enter between {money(minDollars * 100)} and {money(maxDollars * 100)}.
                </div>
              )}
              <div style={{ flex: 1, minHeight: 20 }} />
              <button
                type="button"
                disabled={!customValid || !checkout.purchasesEnabled}
                onClick={() => setSelected({ name: "Custom", credits: customCredits, totalCents: customCredits * custom.centsPerCredit, currency: "USD" })}
                style={{ display: "block", width: "100%", textAlign: "center", padding: "13px 20px", borderRadius: 8, background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.16)", color: "#fff", fontSize: 14, fontWeight: 700, cursor: customValid ? "pointer" : "not-allowed", opacity: customValid ? 1 : 0.5 }}
              >
                Buy {customValid ? customCredits.toLocaleString() : ""} credits
              </button>
            </div>
          )}
        </div>

        <div style={{ textAlign: "center", marginTop: 48, fontSize: 13, color: "rgba(255,255,255,0.35)" }}>
          Payments are processed by DrayChain · One DrayChain organization per DrayGo company · Disconnect anytime
        </div>
      </div>

      {selected && <PurchaseModal selection={selected} onClose={() => setSelected(null)} />}
    </section>
  );
}

// Design of the connect → verify → checkout flow. Not wired yet: these steps will call the DrayGo
// API (/draychain/connect, /connect/verify, /purchases), which holds the Draychain platform key.
function PurchaseModal({ selection, onClose }: { selection: Selection; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const codeValid = /^\d{6}$/.test(code);

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="dc-modal-title" onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(3,10,20,0.75)", backdropFilter: "blur(6px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 460, background: "#0b2038", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 16, padding: 28, color: "#fff", boxShadow: "0 30px 80px rgba(0,0,0,0.5)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: "0.12em", textTransform: "uppercase", color: ACCENT, marginBottom: 6 }}>DrayChain · {selection.name}</div>
            <h3 id="dc-modal-title" style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>{STEPS[step]}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", color: "rgba(255,255,255,0.6)", cursor: "pointer", padding: 4 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <div style={{ display: "flex", gap: 6, marginBottom: 24 }}>
          {STEPS.map((s, i) => (
            <div key={s} style={{ flex: 1, height: 4, borderRadius: 2, background: i <= step ? ACCENT : "rgba(255,255,255,0.12)", transition: "background 0.2s" }} />
          ))}
        </div>

        {step === 0 && (
          <form onSubmit={(e) => { e.preventDefault(); if (emailValid) setStep(1); }}>
            <p style={{ fontSize: 14, color: "rgba(255,255,255,0.6)", lineHeight: 1.6, margin: "0 0 18px" }}>
              Link your DrayGo company to its DrayChain organization. Use the email of a DrayChain member who is allowed to buy credits.
            </p>
            <label htmlFor="dc-email" style={{ display: "block", fontSize: 12, color: "rgba(255,255,255,0.6)", marginBottom: 8 }}>DrayChain account email</label>
            <input id="dc-email" className="dc-input" type="email" autoComplete="email" placeholder="billing@yourcompany.com" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
            <ModalButton disabled={!emailValid}>Send code</ModalButton>
          </form>
        )}

        {step === 1 && (
          <form onSubmit={(e) => { e.preventDefault(); if (codeValid) setStep(2); }}>
            <p style={{ fontSize: 14, color: "rgba(255,255,255,0.6)", lineHeight: 1.6, margin: "0 0 18px" }}>
              If <b style={{ color: "#fff" }}>{email.trim()}</b> belongs to a DrayChain member who can buy credits, a 6-digit code is on its way. It expires in 10 minutes.
            </p>
            <label htmlFor="dc-code" style={{ display: "block", fontSize: 12, color: "rgba(255,255,255,0.6)", marginBottom: 8 }}>Verification code</label>
            <input id="dc-code" className="dc-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} autoFocus style={{ letterSpacing: "0.5em", fontSize: 20, textAlign: "center" }} />
            <ModalButton disabled={!codeValid}>Verify &amp; connect</ModalButton>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14, fontSize: 13 }}>
              <button type="button" onClick={() => setStep(0)} style={{ background: "none", border: "none", color: "rgba(255,255,255,0.55)", cursor: "pointer", padding: 0 }}>← Change email</button>
              <button type="button" style={{ background: "none", border: "none", color: ACCENT, cursor: "pointer", padding: 0 }}>Resend code</button>
            </div>
          </form>
        )}

        {step === 2 && (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(39,179,10,0.12)", border: "1px solid rgba(39,179,10,0.4)", borderRadius: 8, padding: "10px 14px", fontSize: 13, marginBottom: 20 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#27b30a" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
              Company connected to DrayChain
            </div>
            <div style={{ border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, overflow: "hidden", marginBottom: 8 }}>
              {[
                ["Plan", selection.name],
                ["You get", `${selection.credits.toLocaleString()} credits`],
                ["Billed to", email.trim()],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "12px 16px", fontSize: 14, borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                  <span style={{ color: "rgba(255,255,255,0.55)" }}>{k}</span>
                  <span style={{ fontWeight: 600 }}>{v}</span>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", padding: "14px 16px", fontSize: 16, background: "rgba(252,11,5,0.06)" }}>
                <span style={{ fontWeight: 700 }}>Total</span>
                <span style={{ fontWeight: 800, color: ACCENT }}>{money(selection.totalCents, selection.currency)}</span>
              </div>
            </div>
            <p style={{ fontSize: 12, color: "rgba(255,255,255,0.45)", lineHeight: 1.5, margin: "10px 0 0" }}>
              You&apos;ll finish payment on DrayChain&apos;s secure checkout.
            </p>
            <a href={getLoginUrl()} style={{ display: "block", textAlign: "center", marginTop: 20, padding: "14px 20px", borderRadius: 8, background: ACCENT, color: "#fff", fontSize: 15, fontWeight: 800, textDecoration: "none" }}>
              Continue to checkout →
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

function ModalButton({ disabled, children }: { disabled: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" disabled={disabled} style={{ display: "block", width: "100%", marginTop: 20, padding: "14px 20px", borderRadius: 8, border: "none", background: ACCENT, color: "#fff", fontSize: 15, fontWeight: 800, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.5 : 1 }}>
      {children}
    </button>
  );
}
