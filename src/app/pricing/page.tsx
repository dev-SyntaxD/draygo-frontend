"use client";
import { useEffect, useState } from "react";
import DraychainPurchaseFlow from "@/components/DraychainPurchaseFlow";
import { asset, getRegisterUrl } from "@/lib/site";
import { ApiPlan, PLAN_ROLE_IDS, cycleLabel, fetchPlans } from "@/lib/plans-api";
import { ALL_ROLES, CREDIT_ACTIONS, CREDIT_PRICE_USD, GENERAL_FAQS, inSentence, type RoleKey } from "@/content/platform";
import Icon from "@/components/marketing/Icon";
import { BG, Btn, Eyebrow, FaqList, PageShell, Section, SectionHeading } from "@/components/marketing/Sections";

const PRICING_FAQS = GENERAL_FAQS.filter((f) => /cost|credits|pay/i.test(f.q));

function usePlans() {
  const [state, setState] = useState<{ plans: ApiPlan[]; status: "loading" | "ready" | "error" }>({ plans: [], status: "loading" });
  useEffect(() => {
    const ctrl = new AbortController();
    fetchPlans(ctrl.signal)
      .then((plans) => setState({ plans, status: "ready" }))
      .catch((e) => { if (e?.name !== "AbortError") setState({ plans: [], status: "error" }); });
    return () => ctrl.abort();
  }, []);
  return state;
}

const COVERAGE_ROW = "Paid actions included, no credits needed";
const planItems = (p: ApiPlan) => (p.features?.length ? p.features : p.serviceItems.map((x) => x.name));
const planIncludes = (p: ApiPlan, row: string) => (row === COVERAGE_ROW ? p.creditCoverage?.length > 0 : planItems(p).includes(row));

/** Every feature offered across a role's plans, cheapest plan's features first, so all cards list the same rows. */
function featureRows(plans: ApiPlan[]): string[] {
  const rows: string[] = [];
  if (plans.some((p) => p.creditCoverage?.length)) rows.push(COVERAGE_ROW);
  plans.forEach((p) => planItems(p).forEach((f) => { if (!rows.includes(f)) rows.push(f); }));
  return rows;
}

// Plans are priced in DrayChain credits (1 credit = $1).
const fmtCredits = (n: number) => (n % 1 ? n.toFixed(2) : n.toLocaleString());

function PlanCard({ plan, rows, color, signup }: { plan: ApiPlan; rows: string[]; color: string; signup: string }) {
  const featured = plan.isFeatured || /popular/i.test(plan.badge ?? "");
  const free = plan.isFree || plan.price <= 0;
  const included = rows.filter((r) => planIncludes(plan, r)).length;
  return (
    <div className="mk-reveal relative flex flex-col rounded-2xl p-7 transition hover:-translate-y-1" style={featured
      ? { background: `linear-gradient(180deg, ${color}1c, rgba(255,255,255,0.03))`, border: `1.5px solid ${color}` }
      : { background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
      {plan.badgeStatus && plan.badge && (
        <span className="absolute -top-3 left-6 rounded-full px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em]" style={{ background: featured ? color : "#eef2f7", color: featured ? (color === "#65a30d" ? "#08192b" : "#fff") : "#0b1220", border: featured ? "none" : "1px solid rgba(11,18,32,0.1)" }}>{plan.badge}</span>
      )}
      <h3 className="text-[18px] font-bold min-h-[54px]">{plan.name}</h3>
      {plan.description && <p className="mt-1.5 text-[13.5px] text-white/55">{plan.description}</p>}
      <div className="mt-4 flex items-end gap-1.5">
        {free ? (
          <span className="text-[40px] font-black tracking-tight leading-none">Free</span>
        ) : (
          <>
            <span className="text-[40px] font-black tracking-tight leading-none tabular-nums">{fmtCredits(plan.price)}</span>
            <span className="mb-1 text-[14px] font-semibold text-white/60">credits{cycleLabel(plan.billingCycle)}</span>
          </>
        )}
      </div>
      <p className="mt-2 text-[12.5px] text-white/50 min-h-[18px]">{free ? "No credits needed" : `= $${fmtCredits(plan.price * CREDIT_PRICE_USD)} ${cycleLabel(plan.billingCycle) === "/mo" ? "per month" : cycleLabel(plan.billingCycle)} · 1 credit = $${CREDIT_PRICE_USD}`}</p>
      {plan.trialDays > 0 && <p className="mt-1 text-[12.5px] font-semibold" style={{ color }}>{plan.trialDays}-day free trial</p>}
      <div className="mt-5 pt-5 border-t border-white/[0.08] text-[11.5px] font-bold uppercase tracking-[0.12em] text-white/45">{included} of {rows.length} features</div>
      <ul className="mt-3 mb-8 space-y-2.5">
        {rows.map((r) => {
          const yes = planIncludes(plan, r);
          return (
            <li key={r} className={`flex gap-2.5 text-[13.5px] ${yes ? (r === COVERAGE_ROW ? "font-semibold" : "text-white/85") : "text-white/35 line-through decoration-1"}`}>
              <span className="mt-0.5 shrink-0" style={{ color: yes ? color : "rgba(11,18,32,0.3)" }} aria-label={yes ? "Included" : "Not included"}>
                <Icon name={yes ? "check" : "x"} size={15} strokeWidth={yes ? 2.6 : 2.2} />
              </span>
              {r}
            </li>
          );
        })}
      </ul>
      <div className="mt-auto">
        <Btn href={signup} color={color} variant={featured ? "solid" : "ghost"} className="w-full">{plan.ctaLabel || (free ? "Get started" : "Choose plan")}</Btn>
        {plan.ctaSubtitle && <p className="mt-2 text-center text-[12px] text-white/45">{plan.ctaSubtitle}</p>}
      </div>
    </div>
  );
}

export default function PricingPage() {
  const [roleKey, setRoleKey] = useState<RoleKey>("shipper");
  const { plans, status } = usePlans();

  // Static export: read ?role= on the client instead of useSearchParams (no Suspense boundary needed).
  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get("role");
    if (r && r in PLAN_ROLE_IDS) setRoleKey(r as RoleKey);
  }, []);

  const role = ALL_ROLES.find((r) => r.key === roleKey)!;
  const rolePlans = plans
    .filter((p) => p.userRoleIds?.includes(PLAN_ROLE_IDS[roleKey as keyof typeof PLAN_ROLE_IDS]))
    .sort((a, b) => a.price - b.price);
  const signup = getRegisterUrl(role.registerRole);

  const selectRole = (k: RoleKey) => {
    setRoleKey(k);
    const url = new URL(window.location.href);
    url.searchParams.set("role", k);
    window.history.replaceState(null, "", url);
  };

  return (
    <PageShell>
      <section className="relative isolate overflow-hidden px-4 sm:px-6" style={{ background: BG.navy }}>
        <img src={asset("/draychain-hero.jpg")} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#08192b]/70 via-[#08192b]/85 to-[#08192b]" aria-hidden />
        <div className="max-w-[1200px] mx-auto pt-20 pb-12 md:pt-28 text-center">
          <Eyebrow>Pricing</Eyebrow>
          <h1 className="font-black tracking-[-0.03em] leading-[1.04] text-[38px] sm:text-[52px] md:text-[62px]">Free to join.<br className="sm:hidden" /> <span className="text-[#fc0b05]">Pay only when you act.</span></h1>
          <p className="mt-5 text-[17px] md:text-[19px] text-white/70 max-w-[680px] mx-auto leading-relaxed">Create an account at no cost. Use credits for paid actions at ${CREDIT_PRICE_USD} each, or choose a plan that covers them.</p>
          <div className="mt-10 inline-flex flex-wrap justify-center gap-2 rounded-full p-1.5 bg-white/[0.06] border border-white/10" role="tablist" aria-label="Plans for">
            {ALL_ROLES.map((r) => {
              const active = r.key === roleKey;
              return (
                <button key={r.key} type="button" role="tab" aria-selected={active} onClick={() => selectRole(r.key)}
                  className="rounded-full px-5 py-2 text-[14px] font-semibold transition"
                  style={active ? { background: r.color, color: r.key === "driver" ? "#08192b" : "#fff" } : { color: "var(--mk-muted)" }}>
                  {r.label}s
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <Section bg={BG.navy} className="!pt-4">
        {status === "loading" && (
          <div className="grid gap-5 md:grid-cols-3" aria-busy="true">
            {[0, 1, 2].map((i) => <div key={i} className="h-[420px] rounded-2xl animate-pulse bg-white/[0.04] border border-white/10" />)}
          </div>
        )}
        {status !== "loading" && rolePlans.length > 0 && (
          <div className={`grid gap-5 pt-3 sm:grid-cols-2 ${rolePlans.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            {rolePlans.map((p) => <PlanCard key={p.id} plan={p} rows={featureRows(rolePlans)} color={role.color} signup={signup} />)}
          </div>
        )}
        {status !== "loading" && rolePlans.length === 0 && (
          <div className="rounded-2xl p-10 text-center" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
            <h2 className="text-[22px] font-bold">{status === "error" ? "Plans couldn't load right now." : `Plans for ${inSentence(role.plural)} are on their way.`}</h2>
            <p className="mt-2 text-[15px] text-white/60">Sign up free and see every available plan in your dashboard under My Account → Subscription.</p>
            <div className="mt-6 flex justify-center"><Btn href={signup} color={role.color}>Create free account</Btn></div>
          </div>
        )}
        <p className="mt-6 text-center text-[13px] text-white/45">Prices in DrayChain credits (1 credit = $1). ✓ included · ✗ not included. Subscriptions are managed from My Account → Subscription in your dashboard.</p>
      </Section>

      <Section>
        <div className="grid lg:grid-cols-[0.9fr_1.1fr] gap-10 items-start">
          <div>
            <SectionHeading eyebrow="Credits" title="Pay as you go, action by action." sub={`No plan? No problem. Every paid action costs 3 credits, and 1 credit is $${CREDIT_PRICE_USD}. A paid plan covers these actions instead, so you don't spend credits.`} />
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
