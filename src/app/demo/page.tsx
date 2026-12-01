"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CONTACT_EMAIL, WEB3FORMS_KEY, asset } from "@/lib/site";
import { ROLES } from "@/content/platform";
import Icon from "@/components/marketing/Icon";
import { BG, Eyebrow, PageShell, Section } from "@/components/marketing/Sections";

// Demo booking, modelled on the Laravel scheduler (portboard-admin ScheduleMeeting):
// weekdays 09:00–18:00, 30-minute slots, visitor's timezone, optional guests.
// There is no meetings API in the new platform yet, so a request is emailed to the team
// through Web3Forms and confirmed by a person.

const SLOT_MINUTES = 30;
const DAY_START = 9 * 60;
const DAY_END = 18 * 60;
const DAYS_AHEAD = 10;

type Audience = { key: string; label: string; color: string; agenda: string[] };
const AUDIENCES: Audience[] = [
  { key: "shipper", label: "Shipper / BCO", color: ROLES.shipper.color, agenda: ["Instant itemised quotes and PDF export", "Posting jobs, bulk upload and Driver Express", "Live tracking, geofence events and detention", "Analytics and monthly reports"] },
  { key: "broker", label: "Freight broker", color: ROLES.broker.color, agenda: ["Quoting customers with branded PDFs", "Posting loads and managing bids", "MC/DOT verification of carriers", "Sharing live tracking with customers"] },
  { key: "carrier", label: "Carrier / fleet", color: ROLES.carrier.color, agenda: ["The load board and bidding", "Drivers, dispatchers, trucks and chassis", "Driver app and tracking", "Truck, IFTA and 1099 records"] },
  { key: "dispatch", label: "Dray dispatcher", color: ROLES.dispatch.color, agenda: ["Port jobs and your drivers team", "Load board and Driver Express", "Live tracking, stop events and detention", "PODs and documents on every job"] },
  { key: "other", label: "Something else", color: "#8b5cf6", agenda: ["A tour of the whole platform", "Pricing, credits and plans", "Your questions about your operation"] },
];

const VOLUMES = ["Just getting started", "1–25 containers / month", "26–100 containers / month", "101–500 containers / month", "500+ containers / month"];

function businessDays(n: number): Date[] {
  const out: Date[] = [];
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  while (out.length < n) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) out.push(new Date(d));
  }
  return out;
}

const fmtTime = (mins: number) => {
  const d = new Date(2000, 0, 1, Math.floor(mins / 60), mins % 60);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
};
const fmtDay = (d: Date, opts: Intl.DateTimeFormatOptions) => d.toLocaleDateString([], opts);
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

type Status = "idle" | "sending" | "sent" | "error";

export default function DemoPage() {
  const days = useMemo(() => businessDays(DAYS_AHEAD), []);
  const slots = useMemo(() => Array.from({ length: (DAY_END - DAY_START) / SLOT_MINUTES }, (_, i) => DAY_START + i * SLOT_MINUTES), []);
  const [tz, setTz] = useState("your local time");
  useEffect(() => { try { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { /* keep default */ } }, []);

  const [step, setStep] = useState<1 | 2>(1);
  const [audience, setAudience] = useState<Audience>(AUDIENCES[0]);
  const [day, setDay] = useState<Date | null>(null);
  const [slot, setSlot] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", email: "", countryCode: "1", phone: "", company: "", website: "", volume: "", message: "", guests: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>("idle");

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: "" }));
  };

  const when = day && slot !== null ? `${fmtDay(day, { weekday: "long", month: "long", day: "numeric" })} at ${fmtTime(slot)} (${tz})` : "";
  const guestList = form.guests.split(/[,\s]+/).filter(Boolean);

  function validate() {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Please enter your name.";
    if (!isEmail(form.email)) e.email = "Please enter a valid work email.";
    if (!/^\d{10}$/.test(form.phone.replace(/\D/g, ""))) e.phone = "Please enter a 10-digit phone number.";
    if (!form.company.trim()) e.company = "Please enter your company name.";
    if (guestList.length > 5) e.guests = "You can invite up to 5 guests.";
    else if (guestList.some((g) => !isEmail(g))) e.guests = "One of the guest emails doesn't look right.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (!validate()) return;
    setStatus("sending");
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: `Draygo demo request: ${form.company} (${audience.label})`,
          from_name: form.name,
          email: form.email,
          "Requested time": when,
          "Visitor timezone": tz,
          Role: audience.label,
          Company: form.company,
          Phone: `+${form.countryCode} ${form.phone}`,
          Website: form.website || "—",
          Volume: form.volume || "—",
          Guests: guestList.join(", ") || "—",
          Message: form.message || "—",
          botcheck: "",
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Draygo demo request: ${form.company}`)}&body=${encodeURIComponent(
    `Requested time: ${when}\nRole: ${audience.label}\nName: ${form.name}\nEmail: ${form.email}\nPhone: +${form.countryCode} ${form.phone}\nCompany: ${form.company}\nWebsite: ${form.website}\nVolume: ${form.volume}\nGuests: ${guestList.join(", ")}\n\n${form.message}`,
  )}`;

  const input = "w-full rounded-lg px-4 py-3 text-[14.5px] text-white placeholder-white/35 outline-none transition focus:ring-2 focus:ring-[#fc0b05]/60";
  const inputStyle = { background: "var(--mk-card-2)", border: "1px solid var(--mk-line-2)" };
  const label = "block text-[12px] font-bold uppercase tracking-[0.1em] text-white/55 mb-2";
  const err = (k: string) => errors[k] && <p className="mt-1.5 text-[12.5px] text-[#ff6b62]" role="alert">{errors[k]}</p>;

  return (
    <PageShell>
      <section className="mk-light relative overflow-hidden px-4 sm:px-6" style={{ background: "#f5f7fb" }}>
        <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(800px 460px at 10% 10%, rgba(252,11,5,0.16), transparent 65%)" }} />
        <div className="relative max-w-[1200px] mx-auto py-16 md:py-24 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-10 lg:gap-14 items-start">
          {/* Left: what you get */}
          <div className="lg:sticky lg:top-32">
            <Eyebrow>Book a demo</Eyebrow>
            <h1 className="font-black tracking-[-0.03em] leading-[1.04] text-[38px] sm:text-[46px] md:text-[52px]">See Draygo on <span className="text-[#fc0b05]">your lanes</span> in 30 minutes.</h1>
            <p className="mt-5 text-[16.5px] md:text-[18px] text-white/70 leading-relaxed">A live walkthrough with a drayage specialist, built around your role and your operation. No slides, no pressure.</p>
            <div className="mt-8 rounded-2xl p-6" style={{ background: "var(--mk-card)", border: `1px solid ${audience.color}55` }}>
              <div className="text-[12px] font-bold uppercase tracking-[0.14em]" style={{ color: audience.color }}>What we&apos;ll cover · {audience.label}</div>
              <ul className="mt-4 space-y-3">
                {audience.agenda.map((a) => (
                  <li key={a} className="flex gap-2.5 text-[15px] text-white/85"><span style={{ color: audience.color }} className="mt-0.5 shrink-0"><Icon name="check" size={17} strokeWidth={2.6} /></span>{a}</li>
                ))}
              </ul>
            </div>
            <ul className="mt-6 grid grid-cols-3 gap-3 text-center">
              {[["video", "30-min video call"], ["users", "Bring your team"], ["sparkle", "Free, no obligation"]].map(([i, t]) => (
                <li key={t} className="rounded-xl py-4 px-2" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
                  <span className="text-[#fc0b05] inline-flex"><Icon name={i as "video"} /></span>
                  <div className="mt-2 text-[12.5px] font-semibold text-white/80">{t}</div>
                </li>
              ))}
            </ul>
            <figure className="mk-zoom relative mt-6 hidden lg:block rounded-2xl" style={{ border: "1px solid var(--mk-line)" }}>
              <img src={asset("/media/dashboard-laptop.jpg")} alt="A logistics dashboard on a laptop" className="h-[220px] w-full object-cover" />
              <figcaption className="absolute left-4 bottom-4 rounded-full px-3 py-1 text-[12px] font-semibold text-white" style={{ background: "rgba(8,25,43,0.7)" }}>See your lanes, live</figcaption>
            </figure>
          </div>

          {/* Right: scheduler */}
          <div className="rounded-3xl p-6 sm:p-8" style={{ background: "#ffffff", border: "1px solid var(--mk-line-2)" }}>
            {status === "sent" ? (
              <div className="py-8 text-center" role="status">
                <div className="on-color mx-auto h-16 w-16 rounded-full flex items-center justify-center bg-[#27b30a]"><Icon name="check" size={30} strokeWidth={3} /></div>
                <h2 className="mt-6 text-[28px] font-black tracking-tight">Request received</h2>
                <p className="mt-3 text-[15.5px] text-white/70 max-w-md mx-auto">We&apos;ll confirm your demo for <b className="text-white">{when}</b> by email to <b className="text-white">{form.email}</b> within one business day{guestList.length ? `, and include your ${guestList.length} guest${guestList.length > 1 ? "s" : ""}` : ""}.</p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <Link href="/features" className="rounded-lg px-5 py-3 text-[14px] font-bold on-color bg-[#fc0b05] hover:brightness-110 transition">Explore features meanwhile</Link>
                  <Link href="/pricing" className="rounded-lg px-5 py-3 text-[14px] font-bold border border-white/20 hover:bg-white/10 transition">See pricing</Link>
                </div>
              </div>
            ) : (
              <>
                <ol className="flex items-center gap-3 text-[12.5px] font-semibold mb-7" aria-label="Steps">
                  {["Pick a time", "Your details"].map((t, i) => (
                    <li key={t} className="flex items-center gap-2" aria-current={step === i + 1 ? "step" : undefined}>
                      <span className="h-6 w-6 rounded-full flex items-center justify-center text-[12px]" style={{ background: step >= i + 1 ? "#fc0b05" : "var(--mk-card-2)", color: step >= i + 1 ? "#fff" : undefined }}>{step > i + 1 ? <Icon name="check" size={13} strokeWidth={3} /> : i + 1}</span>
                      <span className={step === i + 1 ? "text-white" : "text-white/45"}>{t}</span>
                      {i === 0 && <span className="w-8 h-px bg-white/15" />}
                    </li>
                  ))}
                </ol>

                {step === 1 && (
                  <div>
                    <fieldset className="min-w-0">
                      <legend className={label}>I&apos;m a</legend>
                      <div className="grid grid-cols-2 gap-2">
                        {AUDIENCES.map((a) => {
                          const active = a.key === audience.key;
                          return (
                            <button key={a.key} type="button" aria-pressed={active} onClick={() => setAudience(a)}
                              className="rounded-lg px-4 py-3 text-[14px] font-semibold text-left transition"
                              style={active ? { background: `${a.color}22`, border: `1.5px solid ${a.color}` } : { background: "var(--mk-card)", border: "1.5px solid var(--mk-line)" }}>
                              {a.label}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    <fieldset className="mt-7 min-w-0">
                      <legend className={label}>Choose a day</legend>
                      <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1 -mx-1 px-1">
                        {days.map((d) => {
                          const active = day?.toDateString() === d.toDateString();
                          return (
                            <button key={d.toISOString()} type="button" aria-pressed={active} onClick={() => { setDay(d); setSlot(null); }}
                              className="shrink-0 w-[68px] rounded-xl py-3 text-center transition"
                              style={active ? { background: "#fc0b05", color: "#fff" } : { background: "var(--mk-card-2)", border: "1px solid var(--mk-line)" }}>
                              <div className="text-[11px] uppercase tracking-[0.1em] opacity-75">{fmtDay(d, { weekday: "short" })}</div>
                              <div className="text-[20px] font-black leading-tight">{d.getDate()}</div>
                              <div className="text-[11px] opacity-75">{fmtDay(d, { month: "short" })}</div>
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    <fieldset className="mt-7 min-w-0" disabled={!day}>
                      <legend className={label}>Choose a time <span className="normal-case tracking-normal font-medium text-white/40">· {tz}</span></legend>
                      {day ? (
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[220px] overflow-y-auto pr-1">
                          {slots.map((m) => {
                            const active = slot === m;
                            return (
                              <button key={m} type="button" aria-pressed={active} onClick={() => setSlot(m)}
                                className="rounded-lg py-2.5 text-[13.5px] font-semibold tabular-nums transition"
                                style={active ? { background: "#fc0b05", color: "#fff" } : { background: "var(--mk-card-2)", border: "1px solid var(--mk-line)" }}>
                                {fmtTime(m)}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-[14px] text-white/45 rounded-lg px-4 py-6 text-center" style={{ background: "var(--mk-card)" }}>Pick a day to see available times.</p>
                      )}
                    </fieldset>

                    <button type="button" disabled={!day || slot === null} onClick={() => setStep(2)}
                      className="mt-8 w-full rounded-lg py-4 text-[15px] font-bold on-color bg-[#fc0b05] hover:brightness-110 transition disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2">
                      Continue <Icon name="arrow" size={16} strokeWidth={2.5} />
                    </button>
                  </div>
                )}

                {step === 2 && (
                  <form onSubmit={submit} noValidate>
                    <div className="mb-6 flex items-center justify-between gap-3 rounded-xl px-4 py-3" style={{ background: "rgba(252,11,5,0.1)", border: "1px solid rgba(252,11,5,0.35)" }}>
                      <div className="flex items-center gap-3 text-[14px]"><span className="text-[#fc0b05]"><Icon name="calendar" size={18} /></span><span><b>{when}</b> · {audience.label}</span></div>
                      <button type="button" onClick={() => setStep(1)} className="text-[13px] font-semibold text-white/70 hover:text-white underline underline-offset-2 shrink-0">Change</button>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="d-name" className={label}>Full name *</label>
                        <input id="d-name" className={input} style={inputStyle} value={form.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} />
                        {err("name")}
                      </div>
                      <div>
                        <label htmlFor="d-email" className={label}>Work email *</label>
                        <input id="d-email" type="email" className={input} style={inputStyle} value={form.email} onChange={set("email")} autoComplete="email" aria-invalid={!!errors.email} />
                        {err("email")}
                      </div>
                      <div>
                        <label htmlFor="d-phone" className={label}>Phone *</label>
                        <div className="flex gap-2">
                          <select aria-label="Country code" className={`${input} !w-[92px]`} style={inputStyle} value={form.countryCode} onChange={set("countryCode")}>
                            <option value="1">+1</option><option value="52">+52</option><option value="44">+44</option><option value="91">+91</option>
                          </select>
                          <input id="d-phone" type="tel" inputMode="numeric" className={input} style={inputStyle} value={form.phone} onChange={set("phone")} autoComplete="tel-national" placeholder="5551234567" aria-invalid={!!errors.phone} />
                        </div>
                        {err("phone")}
                      </div>
                      <div>
                        <label htmlFor="d-company" className={label}>Company *</label>
                        <input id="d-company" className={input} style={inputStyle} value={form.company} onChange={set("company")} autoComplete="organization" aria-invalid={!!errors.company} />
                        {err("company")}
                      </div>
                      <div>
                        <label htmlFor="d-web" className={label}>Website</label>
                        <input id="d-web" className={input} style={inputStyle} value={form.website} onChange={set("website")} autoComplete="url" placeholder="yourcompany.com" />
                      </div>
                      <div>
                        <label htmlFor="d-vol" className={label}>Monthly volume</label>
                        <select id="d-vol" className={input} style={inputStyle} value={form.volume} onChange={set("volume")}>
                          <option value="">Select one</option>
                          {VOLUMES.map((v) => <option key={v} value={v}>{v}</option>)}
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="d-guests" className={label}>Invite teammates <span className="normal-case tracking-normal font-medium text-white/40">· up to 5 emails, comma separated</span></label>
                        <input id="d-guests" className={input} style={inputStyle} value={form.guests} onChange={set("guests")} placeholder="ops@yourcompany.com, dispatch@yourcompany.com" aria-invalid={!!errors.guests} />
                        {err("guests")}
                      </div>
                      <div className="sm:col-span-2">
                        <label htmlFor="d-msg" className={label}>What would you like to see?</label>
                        <textarea id="d-msg" rows={3} className={input} style={inputStyle} value={form.message} onChange={set("message")} placeholder="Your main lanes, ports, or the problem you want to solve" />
                      </div>
                    </div>

                    {status === "error" && (
                      <div className="mt-5 rounded-lg px-4 py-3 text-[14px]" style={{ background: "rgba(255,107,98,0.1)", border: "1px solid rgba(255,107,98,0.4)" }} role="alert">
                        We couldn&apos;t send your request. <a href={mailto} className="font-semibold underline underline-offset-2">Email it to us instead</a> and we&apos;ll get back to you.
                      </div>
                    )}

                    <button type="submit" disabled={status === "sending"}
                      className="mt-7 w-full rounded-md py-4 text-[15px] font-bold on-color bg-[#fc0b05] hover:brightness-110 transition disabled:opacity-60 inline-flex items-center justify-center gap-2">
                      {status === "sending" ? "Sending…" : <>Request my demo <Icon name="arrow" size={16} strokeWidth={2.5} /></>}
                    </button>
                    <p className="mt-3 text-center text-[12.5px] text-white/45">We&apos;ll confirm the time by email. By booking you agree to our <Link href="/privacy" className="underline">Privacy Policy</Link>.</p>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      <Section bg={BG.deep} className="!py-16">
        <div className="grid md:grid-cols-3 gap-4">
          {[
            ["Prefer to try it yourself?", "Create a free account and explore the dashboard at your own pace.", "/pricing", "See plans & pricing"],
            ["Want the full picture first?", "Every feature for shippers, brokers, carriers and drivers in one place.", "/features", "Browse all features"],
            ["Have a quick question?", "Send us a message and we'll reply by email.", "/contact", "Contact us"],
          ].map(([t, d, href, cta]) => (
            <Link key={t} href={href} className="group rounded-2xl p-6 transition hover:bg-white/[0.06]" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
              <h2 className="text-[17px] font-bold">{t}</h2>
              <p className="mt-2 text-[14px] text-white/55">{d}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-white/85 group-hover:text-white">{cta} <Icon name="arrow" size={14} strokeWidth={2.5} /></span>
            </Link>
          ))}
        </div>
      </Section>
    </PageShell>
  );
}
