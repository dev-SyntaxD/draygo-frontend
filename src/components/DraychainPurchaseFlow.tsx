"use client";
import { useEffect, useMemo, useState } from "react";

// Port of draychain.com/buy-coins (choose package → review order → payment). Draygo can't place a
// Draychain order itself (that needs a Draychain session), so the last step hands off to Draychain's
// /buy-coins with the same selection, where the buyer signs in and pays on Stripe.

// Shapes match Draychain's GET /catalog/packages (public, no platform key needed).
type Plan = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  credits: number;
  bonusCredits: number;
  priceCents: number;
  currency: string;
  isRecommended: boolean;
  promoLabel: string | null;
};

type CustomAmount = { enabled: boolean; minCredits: number; maxCredits: number; centsPerCredit: number };

type Checkout = {
  provider: "STRIPE" | "SANDBOX" | null;
  purchasesEnabled: boolean;
  customAmount: CustomAmount;
};

type PaymentMethod = { id: string; label: string; available: boolean; note: string };

const DRAYCHAIN_API_URL = (process.env.NEXT_PUBLIC_DRAYCHAIN_API_URL || "https://draychain.com/api/v1").replace(/\/+$/, "");
const DRAYCHAIN_SITE_URL = (process.env.NEXT_PUBLIC_DRAYCHAIN_SITE_URL || "https://draychain.com").replace(/\/+$/, "");

// Shown until (or instead of) the live catalog; mirrors Draychain's seeded plans.
const SAMPLE_PLANS: Plan[] = [
  { id: "starter", slug: "starter", name: "Starter", description: "Try Draychain with a small balance.", credits: 50, bonusCredits: 0, priceCents: 5000, currency: "USD", isRecommended: false, promoLabel: null },
  { id: "basic", slug: "basic", name: "Basic", description: "For occasional tolls and permits.", credits: 100, bonusCredits: 0, priceCents: 10000, currency: "USD", isRecommended: false, promoLabel: null },
  { id: "growth", slug: "growth", name: "Growth", description: "Our most popular plan for active carriers.", credits: 500, bonusCredits: 0, priceCents: 50000, currency: "USD", isRecommended: true, promoLabel: null },
  { id: "pro", slug: "pro", name: "Pro", description: "For fleets with steady drayage volume.", credits: 1000, bonusCredits: 0, priceCents: 100000, currency: "USD", isRecommended: false, promoLabel: null },
  { id: "business", slug: "business", name: "Business", description: "For larger fleets and heavy monthly use.", credits: 2000, bonusCredits: 0, priceCents: 200000, currency: "USD", isRecommended: false, promoLabel: null },
];

const SAMPLE_CHECKOUT: Checkout = {
  provider: "STRIPE",
  purchasesEnabled: true,
  customAmount: { enabled: true, minCredits: 10, maxCredits: 10000, centsPerCredit: 100 },
};

const CUSTOM_ID = "custom";
const STEP_LABELS = ["Choose package", "Review order", "Payment"] as const;
type Step = 1 | 2 | 3;

const formatMoney = (cents: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(cents / 100);
const formatCoins = (units: number) => new Intl.NumberFormat("en-US").format(units);

function paymentMethods(checkout: Checkout): PaymentMethod[] {
  const provider = checkout.purchasesEnabled ? checkout.provider : null;
  const options: PaymentMethod[] = [];
  if (provider === "SANDBOX") {
    options.push({ id: "sandbox", label: "Test payment (sandbox)", available: true, note: "Development only. No money is charged." });
  }
  options.push({
    id: "card",
    label: "Debit or credit card",
    available: provider === "STRIPE",
    note: "Paid on Stripe's secure checkout page. Draychain never sees your card number.",
  });
  return options;
}

// Custom plan: the buyer types a price and credits are rounded down to whole credits.
// Draychain recomputes the price from the credits; nothing typed here is trusted as an amount.
type CustomQuote = { credits: number; chargeCents: number; rounded: boolean };

function parseDollarsToCents(value: string) {
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(value.trim().replace(/^\$/, ""));
  if (!match) return Number.NaN;
  return Number(match[1]) * 100 + Number((match[2] ?? "0").padEnd(2, "0"));
}

function quoteCustomAmount(value: string, o: CustomAmount): { quote: CustomQuote | null; error: string | null } {
  const cents = parseDollarsToCents(value);
  if (Number.isNaN(cents) || cents <= 0) return { quote: null, error: "Enter an amount in dollars, such as 40." };
  const credits = Math.floor(cents / o.centsPerCredit);
  if (credits < o.minCredits) return { quote: null, error: `The minimum is ${formatMoney(o.minCredits * o.centsPerCredit)}.` };
  if (credits > o.maxCredits) return { quote: null, error: `The maximum is ${formatMoney(o.maxCredits * o.centsPerCredit)} per order.` };
  const chargeCents = credits * o.centsPerCredit;
  return { quote: { credits, chargeCents, rounded: chargeCents !== cents }, error: null };
}

const defaultCustomDollars = (o: CustomAmount) =>
  String((Math.min(Math.max(o.minCredits, 100), o.maxCredits) * o.centsPerCredit) / 100);

const customRangeHint = (o: CustomAmount) =>
  `${formatMoney(o.minCredits * o.centsPerCredit)} to ${formatMoney(o.maxCredits * o.centsPerCredit)} · ${formatMoney(o.centsPerCredit)} = 1 credit`;

// Lucide icon paths, inlined so the site doesn't need the icon package.
const ICONS = {
  arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16.5 12"/>',
  card: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
};

function Icon({ name, className }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden dangerouslySetInnerHTML={{ __html: ICONS[name] }} />
  );
}

export default function DraychainPurchaseFlow() {
  const [plans, setPlans] = useState<Plan[]>(SAMPLE_PLANS);
  const [checkout, setCheckout] = useState<Checkout>(SAMPLE_CHECKOUT);
  const [step, setStep] = useState<Step>(1);
  const [customInput, setCustomInput] = useState(() => defaultCustomDollars(SAMPLE_CHECKOUT.customAmount));
  const [selectedId, setSelectedId] = useState<string | null>(
    () => SAMPLE_PLANS.find((p) => p.isRecommended)?.id ?? SAMPLE_PLANS[0]?.id ?? null,
  );
  const [method, setMethod] = useState<string | null>("card");
  const [termsAccepted, setTermsAccepted] = useState(false);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch(`${DRAYCHAIN_API_URL}/catalog/packages`, { signal: ctrl.signal, headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { data?: { items: Plan[]; checkout: Checkout } } | null) => {
        const data = json?.data;
        if (!data?.items?.length) return;
        setPlans(data.items);
        setCheckout(data.checkout);
        setSelectedId((id) =>
          id === CUSTOM_ID || data.items.some((p) => p.id === id)
            ? id
            : data.items.find((p) => p.isRecommended)?.id ?? data.items[0].id,
        );
        setMethod(paymentMethods(data.checkout).find((m) => m.available)?.id ?? null);
      })
      .catch(() => undefined);
    return () => ctrl.abort();
  }, []);

  const custom = checkout.customAmount;
  const customEnabled = custom.enabled && custom.maxCredits >= custom.minCredits;
  const methods = paymentMethods(checkout);
  const { quote: customQuote, error: customError } = quoteCustomAmount(customInput, custom);

  const selected = useMemo(() => {
    if (selectedId === CUSTOM_ID) {
      if (!customQuote) return null;
      return { id: CUSTOM_ID, slug: CUSTOM_ID, name: "Custom", coins: customQuote.credits, bonusCoins: 0, totalCents: customQuote.chargeCents, currency: "USD" };
    }
    const p = plans.find((x) => x.id === selectedId);
    return p ? { id: p.id, slug: p.slug, name: p.name, coins: p.credits, bonusCoins: p.bonusCredits, totalCents: p.priceCents, currency: p.currency } : null;
  }, [plans, selectedId, customQuote]);

  const next = () => {
    if (step === 1 && selected) setStep(2);
    else if (step === 2 && termsAccepted) setStep(3);
  };

  // Draychain's /buy-coins reads ?package= (and ?amount= for custom) and preselects it.
  // Signing in on Draychain returns to /buy-coins with this selection, ready to place the order.
  const buyPath = selected
    ? `/buy-coins?package=${encodeURIComponent(selected.slug)}${
        selected.id === CUSTOM_ID ? `&amount=${(selected.totalCents / 100).toFixed(2).replace(/\.00$/, "")}` : ""
      }`
    : "/buy-coins";
  const loginUrl = `${DRAYCHAIN_SITE_URL}/login?redirect=${encodeURIComponent(buyPath)}`;

  // Primary action shown in the summary. It is the same control on every step.
  const primary =
    step === 1
      ? { label: "Review order", onClick: next, disabled: !selected, icon: "arrowRight" as const }
      : step === 2
        ? { label: "Continue to payment", onClick: next, disabled: !termsAccepted, icon: "arrowRight" as const }
        : {
            label: "Sign in to buy",
            onClick: () => window.location.assign(loginUrl),
            disabled: !method || !selected,
            icon: "arrowRight" as const,
          };

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-8">
        <Stepper current={step} onJump={(s) => s < step && setStep(s)} />

        {step === 1 && (
          <section aria-labelledby="pick-package" className="space-y-5">
            <div>
              <h2 id="pick-package" className="text-xl font-black text-[#091631]">Choose a credit package</h2>
              <p className="mt-1 text-sm text-[#78839A]">$1 = 1 credit. Every package shows the total you pay, plus any bonus credits.</p>
            </div>
            <div role="radiogroup" aria-label="Credit packages" className="grid gap-5 sm:grid-cols-2">
              {plans.map((p) => (
                <PackageCard key={p.id} plan={p} selected={p.id === selectedId} onSelect={() => setSelectedId(p.id)} />
              ))}
              {customEnabled && (
                <CustomAmountCard
                  options={custom}
                  value={customInput}
                  error={customError}
                  selected={selectedId === CUSTOM_ID}
                  onSelect={() => setSelectedId(CUSTOM_ID)}
                  onChange={(value) => {
                    setCustomInput(value);
                    setSelectedId(CUSTOM_ID);
                  }}
                />
              )}
            </div>
          </section>
        )}

        {step === 2 && selected && (
          <section aria-labelledby="review" className="space-y-5">
            <div>
              <h2 id="review" className="text-xl font-black text-[#091631]">Review your order</h2>
              <p className="mt-1 text-sm text-[#78839A]">Check the package and total. You can go back to change it.</p>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#E5E9F2] bg-white">
              <div className="flex items-center justify-between bg-[#F5F7FB] px-6 py-4">
                <div>
                  <p className="text-xs font-bold tracking-wider text-[#78839A] uppercase">Package</p>
                  <p className="text-lg font-black text-[#091631]">{selected.name}</p>
                </div>
                <button type="button" onClick={() => setStep(1)} className="text-sm font-semibold text-[#091631] underline-offset-4 hover:underline">
                  Change
                </button>
              </div>
              <dl className="divide-y divide-[#E5E9F2] px-6 text-sm">
                <Row label="Credits" value={formatCoins(selected.coins)} />
                {selected.bonusCoins > 0 && <Row label="Bonus credits" value={`+${formatCoins(selected.bonusCoins)}`} accent />}
                <Row label="Base price" value={formatMoney(selected.totalCents, selected.currency)} />
                <Row label="Fees" value={formatMoney(0, selected.currency)} />
                <Row label="Taxes" value={formatMoney(0, selected.currency)} />
                <div className="flex items-center justify-between py-5">
                  <dt className="text-base font-bold text-[#091631]">Total payable</dt>
                  <dd className="text-2xl font-black text-[#091631] tabular-nums">{formatMoney(selected.totalCents, selected.currency)}</dd>
                </div>
              </dl>
            </div>

            <ul className="grid gap-3 sm:grid-cols-2">
              {[
                "Credits are added after your payment is confirmed.",
                "Your balance can never go below zero.",
                "Every change appears in your credit activity.",
                "Card details are entered only on the payment provider's page.",
              ].map((line) => (
                <li key={line} className="flex gap-3 rounded-xl bg-white p-4 text-sm text-[#091631] ring-1 ring-[#E5E9F2]">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-[#16A36A]" />
                  {line}
                </li>
              ))}
            </ul>

            <label
              htmlFor="accept-terms"
              className={`flex cursor-pointer gap-4 rounded-2xl border p-5 transition-colors ${
                termsAccepted ? "border-[#16A36A] bg-[#E8F7F0]" : "border-[#E5E9F2] bg-white hover:border-[#CBD3E1]"
              }`}
            >
              <input
                id="accept-terms"
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[#091631]"
              />
              <span className="text-sm leading-relaxed text-[#091631]">
                I have read and accept the{" "}
                <a href={`${DRAYCHAIN_SITE_URL}/terms`} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Terms and Conditions</a>, the{" "}
                <a href={`${DRAYCHAIN_SITE_URL}/refund-policy`} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Refund Policy</a> and the{" "}
                <a href={`${DRAYCHAIN_SITE_URL}/payment-policy`} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Payment Policy</a> for this purchase.
              </span>
            </label>
          </section>
        )}

        {step === 3 && (
          <section aria-labelledby="payment" className="space-y-5">
            <div>
              <h2 id="payment" className="text-xl font-black text-[#091631]">Choose how to pay</h2>
              <p className="mt-1 text-sm text-[#78839A]">Only methods that are switched on can be selected.</p>
            </div>

            <div role="radiogroup" aria-label="Payment methods" className="space-y-3">
              {methods.map((option) => {
                const on = method === option.id;
                return (
                  <label
                    key={option.id}
                    className={`flex items-start gap-4 rounded-2xl border p-5 transition-colors ${
                      option.available ? "cursor-pointer" : "cursor-not-allowed bg-[#F5F7FB] opacity-75"
                    } ${on ? "border-[#091631] bg-white ring-1 ring-[#091631]" : "border-[#E5E9F2] bg-white hover:border-[#CBD3E1]"}`}
                  >
                    <input
                      type="radio"
                      name="payment-method"
                      value={option.id}
                      checked={on}
                      disabled={!option.available}
                      onChange={() => setMethod(option.id)}
                      className="mt-1 h-4 w-4 accent-[#091631]"
                    />
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#091631] text-[#fc0b05]">
                      <Icon name="card" className="h-5 w-5" />
                    </span>
                    <span className="flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#091631]">{option.label}</span>
                        {option.available ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F7F0] px-2.5 py-0.5 text-xs font-semibold text-[#16A36A]">
                            <Icon name="checkCircle" className="h-3.5 w-3.5" /> Available
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7E0] px-2.5 py-0.5 text-xs font-semibold text-[#B7791F]">
                            <Icon name="clock" className="h-3.5 w-3.5" /> Connecting soon
                          </span>
                        )}
                      </span>
                      <span className="mt-1 block text-sm text-[#78839A]">{option.note}</span>
                    </span>
                  </label>
                );
              })}
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-blue-900">
              <Icon name="info" className="h-5 w-5 shrink-0 text-blue-600" />
              <div className="flex-1 text-xs sm:text-sm">
                <h4 className="mb-0.5 font-bold">Sign in to continue</h4>
                <div>
                  <a href={loginUrl} className="font-semibold underline">Sign in</a> or{" "}
                  <a href={`${DRAYCHAIN_SITE_URL}/register`} className="font-semibold underline">create your organization</a> to place this order. Your selection is kept.
                </div>
              </div>
            </div>
            <p className="flex items-center gap-2 text-xs text-[#78839A]">
              <Icon name="shield" className="h-4 w-4 text-[#16A36A]" />
              Card details are never entered on this site.
            </p>
          </section>
        )}

        <div className="flex items-center justify-between border-t border-[#E5E9F2] pt-6">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((step - 1) as Step)}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#091631] hover:bg-white disabled:opacity-50"
            >
              <Icon name="arrowLeft" className="h-4 w-4" /> Back
            </button>
          ) : (
            <span />
          )}
          <span className="hidden text-xs text-[#78839A] lg:inline">Step {step} of 3</span>
        </div>
      </div>

      <aside aria-label="Order summary" className="space-y-4 lg:sticky lg:top-24">
        <div className="overflow-hidden rounded-3xl border border-[#E5E9F2] bg-white shadow-md">
          <div className="bg-[#091631] px-6 py-5 text-white">
            <p className="text-xs font-bold tracking-wider text-white/60 uppercase">Order summary</p>
            {selected ? (
              <>
                <p className="mt-2 text-xl font-black">{selected.name}</p>
                <p className="mt-1 text-sm text-white/75">
                  {formatCoins(selected.coins + selected.bonusCoins)} credits
                  {selected.bonusCoins > 0 && <span className="text-[#fc0b05]"> · includes {formatCoins(selected.bonusCoins)} bonus</span>}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-white/75">Select a package to see your total.</p>
            )}
          </div>
          <div className="space-y-3 px-6 py-5 text-sm">
            {selected && (
              <>
                <SummaryRow label="Base price" value={formatMoney(selected.totalCents, selected.currency)} />
                <SummaryRow label="Fees" value={formatMoney(0, selected.currency)} />
                <SummaryRow label="Taxes" value={formatMoney(0, selected.currency)} />
              </>
            )}
            <div className="flex items-end justify-between border-t border-[#E5E9F2] pt-4">
              <span className="font-bold text-[#091631]">Total</span>
              <span className="text-3xl font-black text-[#091631] tabular-nums">{formatMoney(selected?.totalCents ?? 0, selected?.currency ?? "USD")}</span>
            </div>
            <button
              type="button"
              onClick={primary.onClick}
              disabled={primary.disabled}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#fc0b05] px-5 py-3.5 text-base font-extrabold text-white transition-colors hover:bg-[#d90a04] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {primary.label}
              <Icon name={primary.icon} className="h-4 w-4" />
            </button>
            <p className="text-center text-xs text-[#78839A]">You will see the final total again before you pay.</p>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E9F2] bg-white p-5 text-sm">
          <p className="font-bold text-[#091631]">What happens next</p>
          <ol className="mt-3 space-y-2 text-[#78839A]">
            <li>1. Your order is saved with a reference number.</li>
            <li>2. You complete payment on the provider&apos;s page.</li>
            <li>3. Credits are added once the payment is confirmed.</li>
          </ol>
        </div>
      </aside>
    </div>
  );
}

function Stepper({ current, onJump }: { current: Step; onJump: (step: Step) => void }) {
  return (
    <ol aria-label="Purchase steps" className="grid grid-cols-3 gap-2">
      {STEP_LABELS.map((label, index) => {
        const n = (index + 1) as Step;
        const active = current === n;
        const done = current > n;
        return (
          <li key={label} className="min-w-0">
            <button
              type="button"
              onClick={() => onJump(n)}
              disabled={!done}
              aria-current={active ? "step" : undefined}
              className="group flex w-full flex-col gap-2 text-left disabled:cursor-default"
            >
              <span className={`h-1.5 w-full rounded-full transition-colors ${active ? "bg-[#fc0b05]" : done ? "bg-[#091631]" : "bg-[#E5E9F2]"}`} />
              <span className="flex items-center gap-2 text-sm font-semibold">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    done ? "bg-[#16A36A] text-white" : active ? "bg-[#091631] text-white" : "bg-[#E5E9F2] text-[#78839A]"
                  }`}
                >
                  {done ? <Icon name="check" className="h-3.5 w-3.5" /> : n}
                </span>
                <span className={`truncate ${active || done ? "text-[#091631]" : "text-[#78839A]"}`}>{label}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function PackageCard({ plan, selected, onSelect }: { plan: Plan; selected: boolean; onSelect: () => void }) {
  const total = plan.credits + plan.bonusCredits;
  const perCoin = Math.round(plan.priceCents / total);
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`group relative flex h-full flex-col rounded-2xl border bg-white p-6 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fc0b05] focus-visible:ring-offset-2 ${
        selected ? "border-[#fc0b05] shadow-lg ring-2 ring-[#fc0b05]" : "border-[#E5E9F2] shadow-sm hover:-translate-y-0.5 hover:border-[#CBD3E1] hover:shadow-md"
      }`}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="text-lg font-black text-[#091631]">{plan.name}</span>
        <RadioDot selected={selected} />
      </span>

      <span className="mt-2 flex h-7 items-center">
        {plan.isRecommended ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#091631] px-2.5 py-1 text-xs font-bold text-[#fc0b05]">
            <Icon name="sparkles" className="h-3 w-3" /> Recommended
          </span>
        ) : (
          plan.promoLabel && <span className="rounded-full bg-[#E8F7F0] px-2.5 py-1 text-xs font-bold text-[#16A36A]">{plan.promoLabel}</span>
        )}
      </span>

      <span className="mt-3 block min-h-[40px] text-sm leading-relaxed text-[#78839A]">{plan.description}</span>

      <span className="mt-5 block">
        <span className="text-4xl font-black tracking-tight text-[#091631] tabular-nums">{formatCoins(total)}</span>
        <span className="ml-1.5 text-sm font-semibold text-[#78839A]">credits</span>
      </span>
      <span className="mt-1 mb-5 block h-5 text-sm font-semibold text-[#16A36A]">
        {plan.bonusCredits > 0 ? `${formatCoins(plan.credits)} + ${formatCoins(plan.bonusCredits)} bonus` : " "}
      </span>

      <span className="mt-auto flex items-end justify-between border-t border-[#E5E9F2] pt-4">
        <span className="text-xl font-extrabold text-[#091631] tabular-nums">{formatMoney(plan.priceCents, plan.currency)}</span>
        <span className="text-right text-xs text-[#78839A]">{formatMoney(perCoin, plan.currency)} per credit</span>
      </span>
    </button>
  );
}

function RadioDot({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
        selected ? "border-[#091631] bg-[#091631]" : "border-[#CBD3E1] bg-white"
      }`}
    >
      {selected && <Icon name="check" className="h-3.5 w-3.5 text-[#fc0b05]" />}
    </span>
  );
}

function Row({ label, value, accent = false }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="flex items-center justify-between py-3.5">
      <dt className="text-[#78839A]">{label}</dt>
      <dd className={`font-semibold tabular-nums ${accent ? "text-[#16A36A]" : "text-[#091631]"}`}>{value}</dd>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[#78839A]">{label}</span>
      <span className="font-semibold text-[#091631] tabular-nums">{value}</span>
    </div>
  );
}

function CustomAmountCard({
  options,
  value,
  error,
  selected,
  onSelect,
  onChange,
}: {
  options: CustomAmount;
  value: string;
  error: string | null;
  selected: boolean;
  onSelect: () => void;
  onChange: (value: string) => void;
}) {
  const { quote } = quoteCustomAmount(value, options);
  const note = quote?.rounded ? `Credits are whole numbers, so you pay ${formatMoney(quote.chargeCents)} for ${formatCoins(quote.credits)} credits.` : null;
  return (
    <div
      role="radio"
      aria-checked={selected}
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`relative flex h-full cursor-pointer flex-col rounded-2xl border bg-white p-6 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fc0b05] focus-visible:ring-offset-2 ${
        selected ? "border-[#fc0b05] shadow-lg ring-2 ring-[#fc0b05]" : "border-dashed border-[#CBD3E1] shadow-sm hover:border-[#091631]/40"
      }`}
    >
      <span className="flex items-start justify-between gap-3">
        <span className="text-lg font-black text-[#091631]">Custom</span>
        <RadioDot selected={selected} />
      </span>
      <span className="mt-2 block text-sm leading-relaxed text-[#78839A]">
        Enter the amount you want to pay and we calculate your credits. No bonus credits.
      </span>

      <label className="mt-5 block">
        <span className="mb-1 block text-xs font-semibold tracking-wide text-[#78839A] uppercase">Your price (USD)</span>
        <span className="flex items-center rounded-xl border border-[#CBD3E1] bg-white px-3 focus-within:border-[#091631]">
          <span className="text-2xl font-black text-[#78839A]">$</span>
          <input
            type="text"
            inputMode="decimal"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={onSelect}
            aria-invalid={error ? true : undefined}
            className="w-full min-w-0 bg-transparent px-1 py-2 text-3xl font-black text-[#091631] tabular-nums outline-none"
          />
        </span>
      </label>
      <span className={`mt-2 block min-h-5 text-xs ${error ? "font-semibold text-[#DC3545]" : "text-[#78839A]"}`}>
        {error ?? note ?? customRangeHint(options)}
      </span>

      <span className="mt-auto flex items-end justify-between border-t border-[#E5E9F2] pt-4">
        <span>
          <span className="block text-xs text-[#78839A]">You get</span>
          <span className="text-xl font-extrabold text-[#091631] tabular-nums">{formatCoins(quote?.credits ?? 0)} credits</span>
        </span>
        <span className="text-right text-xs text-[#78839A]">{formatMoney(quote?.chargeCents ?? 0)} total</span>
      </span>
    </div>
  );
}
