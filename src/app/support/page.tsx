"use client";
import Link from "next/link";
import { useState } from "react";
import { CONTACT_EMAIL, HELP_CENTER_URL, SUPPORT_CENTER_URL, WEB3FORMS_KEY } from "@/lib/site";
import Icon, { type IconName } from "@/components/marketing/Icon";
import { BG, Btn, Eyebrow, PageHero, PageShell, Section, SectionHeading } from "@/components/marketing/Sections";

// Support hub. Signed-in users get the dashboard Support Center (tickets with chat and
// attachments); everyone else can send a request here, which is emailed to the team.

const CHANNELS: { icon: IconName; title: string; desc: string; cta: string; href: string; tag?: string }[] = [
  { icon: "message", title: "Support Center", desc: "Signed in? Open a ticket, chat with our support team and attach screenshots or documents. Every reply stays on the ticket.", cta: "Open a ticket", href: SUPPORT_CENTER_URL, tag: "Fastest for customers" },
  { icon: "file", title: "Send a support request", desc: "Can't sign in, or don't have an account yet? Fill in the form on this page and we'll reply by email.", cta: "Go to the form", href: "#request" },
  { icon: "help", title: "Help Center & FAQ", desc: "Guides inside the dashboard, plus answers about pricing, quotes, tracking, verification and accounts.", cta: "Read the FAQ", href: "/faq" },
  { icon: "calendar", title: "Onboarding & demos", desc: "Setting up your team? Book a free 30-minute walkthrough with a drayage specialist.", cta: "Book a session", href: "/demo" },
];

const TOPICS: { icon: IconName; title: string; desc: string; href: string }[] = [
  { icon: "lock", title: "Account & sign-in", desc: "Phone verification, passwords, sessions and account deletion.", href: "/features/account-security" },
  { icon: "calculator", title: "Quotes & pricing", desc: "How instant quotes are calculated and exported.", href: "/features/instant-quotes" },
  { icon: "board", title: "Loads, bids & booking", desc: "Posting jobs, bulk upload, Driver Express and bids.", href: "/features/container-jobs" },
  { icon: "map", title: "Tracking & stop events", desc: "Live GPS, ETA, geofence events and detention.", href: "/features/live-tracking" },
  { icon: "wallet", title: "Credits & plans", desc: "DrayChain credits, what actions cost and subscription plans.", href: "/pricing" },
  { icon: "badge", title: "Verification", desc: "MC/DOT checks against FMCSA and KYB business verification.", href: "/features/mc-dot-verification" },
];

const CATEGORIES = ["Account & sign-in", "Quotes & pricing", "Loads, bids & booking", "Tracking", "Credits, plans & billing", "Verification (MC/DOT, KYB)", "Driver app", "Something else"];
const PRIORITIES = [
  { value: "Normal", hint: "General question or minor issue" },
  { value: "High", hint: "Something isn't working and it's affecting a job" },
  { value: "Urgent", hint: "A container is moving now and you're blocked" },
];
const ROLES = ["Shipper / BCO", "Freight broker", "Carrier / fleet", "Dispatcher", "Driver", "Not a customer yet"];

type Status = "idle" | "sending" | "sent" | "error";
const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

function SupportForm() {
  const [form, setForm] = useState({ name: "", email: "", company: "", role: "", category: "", priority: "Normal", reference: "", subject: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>("idle");
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: "" }));
  };

  function validate() {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Please enter your name.";
    if (!isEmail(form.email)) e.email = "Please enter a valid email so we can reply.";
    if (!form.category) e.category = "Please choose what this is about.";
    if (!form.subject.trim()) e.subject = "Please add a short subject.";
    if (form.message.trim().length < 10) e.message = "Please describe the issue in a little more detail.";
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
          subject: `[Support · ${form.priority}] ${form.category}: ${form.subject}`,
          from_name: form.name,
          email: form.email,
          Company: form.company || "—",
          Role: form.role || "—",
          Category: form.category,
          Priority: form.priority,
          "Job / container / quote reference": form.reference || "—",
          Message: form.message,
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

  const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`[Support · ${form.priority}] ${form.category}: ${form.subject}`)}&body=${encodeURIComponent(
    `Name: ${form.name}\nEmail: ${form.email}\nCompany: ${form.company}\nRole: ${form.role}\nReference: ${form.reference}\n\n${form.message}`,
  )}`;

  const input = "w-full rounded-lg px-4 py-3 text-[14.5px] outline-none transition focus:ring-2 focus:ring-[#fc0b05]/50";
  const inputStyle = { background: "#ffffff", border: "1px solid rgba(11,18,32,0.14)", color: "#0b1220" };
  const label = "block text-[12px] font-bold uppercase tracking-[0.1em] mb-2";
  const err = (k: string) => errors[k] && <p className="mt-1.5 text-[12.5px] text-[#dc2626]" role="alert">{errors[k]}</p>;

  if (status === "sent") {
    return (
      <div className="py-10 text-center" role="status">
        <div className="on-color mx-auto h-16 w-16 rounded-full flex items-center justify-center bg-[#27b30a]"><Icon name="check" size={30} strokeWidth={3} /></div>
        <h3 className="mt-6 text-[26px] font-black tracking-tight">Request received</h3>
        <p className="mt-3 text-[15.5px] max-w-md mx-auto" style={{ color: "var(--mk-muted)" }}>Thanks, {form.name.split(" ")[0]}. Our support team will reply to <b style={{ color: "var(--mk-fg)" }}>{form.email}</b> within one business day{form.priority === "Urgent" ? ", and we look at urgent requests first" : ""}.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Btn href="/faq">Browse the FAQ</Btn>
          <Btn href={SUPPORT_CENTER_URL} variant="ghost">Open the Support Center</Btn>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="s-name" className={label}>Full name *</label>
          <input id="s-name" className={input} style={inputStyle} value={form.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} />
          {err("name")}
        </div>
        <div>
          <label htmlFor="s-email" className={label}>Email *</label>
          <input id="s-email" type="email" className={input} style={inputStyle} value={form.email} onChange={set("email")} autoComplete="email" placeholder="The email on your Draygo account" aria-invalid={!!errors.email} />
          {err("email")}
        </div>
        <div>
          <label htmlFor="s-company" className={label}>Company</label>
          <input id="s-company" className={input} style={inputStyle} value={form.company} onChange={set("company")} autoComplete="organization" />
        </div>
        <div>
          <label htmlFor="s-role" className={label}>I&apos;m a</label>
          <select id="s-role" className={input} style={inputStyle} value={form.role} onChange={set("role")}>
            <option value="">Select one</option>
            {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="s-cat" className={label}>What is this about? *</label>
          <select id="s-cat" className={input} style={inputStyle} value={form.category} onChange={set("category")} aria-invalid={!!errors.category}>
            <option value="">Select a topic</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          {err("category")}
        </div>
        <div>
          <label htmlFor="s-ref" className={label}>Job, container or quote number</label>
          <input id="s-ref" className={input} style={inputStyle} value={form.reference} onChange={set("reference")} placeholder="e.g. DR-10482 or MSCU 482916-3" />
        </div>
        <fieldset className="sm:col-span-2 min-w-0">
          <legend className={label}>How urgent is it?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {PRIORITIES.map((p) => {
              const active = form.priority === p.value;
              const color = p.value === "Urgent" ? "#dc2626" : p.value === "High" ? "#f59e0b" : "#27b30a";
              return (
                <button key={p.value} type="button" aria-pressed={active} onClick={() => setForm((f) => ({ ...f, priority: p.value }))}
                  className="rounded-lg px-4 py-3 text-left transition"
                  style={{ background: active ? `${color}14` : "#ffffff", border: `1.5px solid ${active ? color : "rgba(11,18,32,0.12)"}` }}>
                  <span className="flex items-center gap-2 text-[14px] font-bold" style={{ color: "#0b1220" }}><span className="h-2 w-2 rounded-full" style={{ background: color }} />{p.value}</span>
                  <span className="mt-0.5 block text-[12.5px]" style={{ color: "var(--mk-muted)" }}>{p.hint}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="sm:col-span-2">
          <label htmlFor="s-subject" className={label}>Subject *</label>
          <input id="s-subject" className={input} style={inputStyle} value={form.subject} onChange={set("subject")} placeholder="A short summary of the issue" aria-invalid={!!errors.subject} />
          {err("subject")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="s-msg" className={label}>Describe the issue *</label>
          <textarea id="s-msg" rows={5} className={input} style={inputStyle} value={form.message} onChange={set("message")} placeholder="What happened, what you expected, and any steps to reproduce it." aria-invalid={!!errors.message} />
          {err("message")}
        </div>
      </div>

      {status === "error" && (
        <div className="mt-5 rounded-lg px-4 py-3 text-[14px]" style={{ background: "rgba(220,38,38,0.06)", border: "1px solid rgba(220,38,38,0.35)" }} role="alert">
          We couldn&apos;t send your request. <a href={mailto} className="font-semibold underline underline-offset-2">Email it to us instead</a> and we&apos;ll get back to you.
        </div>
      )}

      <div className="mt-7 flex flex-col sm:flex-row sm:items-center gap-4">
        <button type="submit" disabled={status === "sending"}
          className="on-color shrink-0 whitespace-nowrap inline-flex items-center justify-center gap-2 rounded-lg px-7 py-4 text-[15px] font-bold bg-[#fc0b05] hover:brightness-110 transition disabled:opacity-60">
          {status === "sending" ? "Sending…" : <>Send to support <Icon name="arrow" size={16} strokeWidth={2.5} /></>}
        </button>
        <p className="text-[13px]" style={{ color: "var(--mk-muted)" }}>We reply within one business day. Urgent requests are looked at first.</p>
      </div>
    </form>
  );
}

export default function SupportPage() {
  return (
    <PageShell>
      <PageHero
        eyebrow="Support"
        title="Need help?"
        highlight="Our support team is here."
        sub="Something not working, a question about a job, or stuck signing in? Open a ticket from your dashboard or send us a request here, and a real person on our team will get back to you."
        media="/media/port-gate.jpg"
        primary={{ label: "Send a support request", href: "#request" }}
        secondary={{ label: "Open the Support Center", href: SUPPORT_CENTER_URL }}
        note="We reply within one business day"
      />

      <Section>
        <SectionHeading center eyebrow="Ways to get help" title="Pick the fastest way to reach us." sub="Customers who are signed in get the quickest answers through the Support Center, where every message stays on your ticket." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CHANNELS.map((c, i) => (
            <a key={c.title} href={c.href} className="mk-reveal group flex flex-col rounded-2xl p-6 transition hover:-translate-y-1"
              style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)", borderTop: i === 0 ? "3px solid #fc0b05" : undefined, "--d": `${i * 80}ms` } as React.CSSProperties}>
              <div className="flex items-start justify-between gap-2">
                <span className="h-11 w-11 rounded-xl flex items-center justify-center text-[#fc0b05]" style={{ background: "rgba(252,11,5,0.1)" }}><Icon name={c.icon} /></span>
                {c.tag && <span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#16a34a] bg-[#16a34a]/10 border border-[#16a34a]/30">{c.tag}</span>}
              </div>
              <h3 className="mt-5 text-[18px] font-bold">{c.title}</h3>
              <p className="mt-2 text-[14px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{c.desc}</p>
              <span className="mt-auto pt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#fc0b05]">{c.cta} <span className="transition group-hover:translate-x-1"><Icon name="arrow" size={14} strokeWidth={2.5} /></span></span>
            </a>
          ))}
        </div>
      </Section>

      <Section bg={BG.navy} id="request" className="scroll-mt-28">
        <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-10 lg:gap-14 items-start">
          <div className="mk-reveal lg:sticky lg:top-32">
            <Eyebrow>Support request</Eyebrow>
            <h2 className="font-black tracking-[-0.025em] leading-[1.06] text-[30px] sm:text-[38px] md:text-[44px]">Tell us what&apos;s going on.</h2>
            <p className="mt-4 text-[16px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>The more detail you share, the faster we can fix it. A job, container or quote number helps us find exactly what you&apos;re looking at.</p>
            <ul className="mt-7 space-y-4">
              {[
                ["clock", "Response within one business day", "Urgent requests about moving containers are looked at first."],
                ["lock", "Never share your password", "Our team will never ask for it. We only need your account email."],
                ["file", "Screenshots help", "Signed in? Open a ticket in the Support Center to attach files."],
              ].map(([icon, t, d]) => (
                <li key={t} className="flex gap-3">
                  <span className="mt-0.5 h-9 w-9 shrink-0 rounded-lg flex items-center justify-center text-[#fc0b05]" style={{ background: "rgba(252,11,5,0.1)" }}><Icon name={icon as IconName} size={18} /></span>
                  <div><div className="text-[15px] font-bold">{t}</div><div className="text-[13.5px]" style={{ color: "var(--mk-muted)" }}>{d}</div></div>
                </li>
              ))}
            </ul>
            <div className="mt-8 rounded-2xl p-5" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
              <div className="text-[12px] font-bold uppercase tracking-[0.12em]" style={{ color: "var(--mk-muted)" }}>Prefer email?</div>
              <a href={`mailto:${CONTACT_EMAIL}?subject=Draygo%20support`} className="mt-1 inline-flex items-center gap-2 text-[17px] font-bold text-[#fc0b05] hover:underline"><Icon name="message" size={18} />{CONTACT_EMAIL}</a>
            </div>
          </div>
          <div className="mk-reveal rounded-3xl p-6 sm:p-8" style={{ background: "#ffffff", border: "1px solid var(--mk-line-2)", "--d": "120ms" } as React.CSSProperties}>
            <SupportForm />
          </div>
        </div>
      </Section>

      <Section>
        <SectionHeading eyebrow="Common topics" title="Find an answer right away." sub="Most questions are answered in our feature guides and FAQ." action={<Btn href="/faq" variant="link">All FAQs</Btn>} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOPICS.map((t, i) => (
            <Link key={t.title} href={t.href} className="mk-reveal group flex gap-4 rounded-2xl p-6 transition hover:-translate-y-0.5"
              style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)", "--d": `${(i % 3) * 80}ms` } as React.CSSProperties}>
              <span className="h-11 w-11 shrink-0 rounded-xl flex items-center justify-center text-[#fc0b05]" style={{ background: "rgba(252,11,5,0.1)" }}><Icon name={t.icon} /></span>
              <div>
                <h3 className="text-[16.5px] font-bold">{t.title}</h3>
                <p className="mt-1 text-[14px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{t.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </Section>

      <Section bg={BG.navy}>
        <div className="mk-reveal grid md:grid-cols-[auto_1fr_auto] gap-6 items-center rounded-2xl p-7" style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
          <span className="h-12 w-12 rounded-xl flex items-center justify-center text-[#27b30a]" style={{ background: "rgba(39,179,10,0.12)" }}><Icon name="shield" /></span>
          <div>
            <h3 className="text-[18px] font-bold">Found a security issue?</h3>
            <p className="mt-1 text-[14.5px]" style={{ color: "var(--mk-muted)" }}>Email us with the subject &ldquo;Security report&rdquo; and include the steps to reproduce it. Please don&apos;t share details publicly until we&apos;ve fixed it.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Btn href={`mailto:${CONTACT_EMAIL}?subject=Security%20report`} color="#27b30a">Report an issue</Btn>
            <Btn href="/security" variant="ghost">Trust & Security</Btn>
          </div>
        </div>
        <p className="mt-8 text-center text-[14px]" style={{ color: "var(--mk-muted)" }}>
          Looking for guides? Signed-in users can browse the <a href={HELP_CENTER_URL} className="font-semibold text-[#fc0b05] underline underline-offset-4">Help Center</a> inside the dashboard.
        </p>
      </Section>
    </PageShell>
  );
}
