// Marketing copy for the DrayGo AI Solutions page (/ai).
// Pink accent matches the DrayGo "go" brand mark; keep in sync with marketplace DrayAI.

import type { Faq, Feature, Step } from "@/content/platform";

/** Logo pink from the DrayGo wordmark (go + stopwatch). */
export const AI_COLOR = "#e84898";
/** Pink “go” wordmark used on the AI Solutions page (nav + footer). */
export const AI_LOGO = "/logo-ai-pink.png";

export const AI_PAGE = {
  href: "/ai",
  color: AI_COLOR,
  logo: AI_LOGO,
  eyebrow: "DrayGo AI",
  headline: "AI that runs the",
  highlight: "busywork for you.",
  sub: "Match loads, plan empty returns, flag detention risk and answer status questions — so your team spends time on moves that need a human.",
  heroMedia: "/about-hero.jpg",
  pains: [
    { before: "Matching loads to trucks by gut feel and phone calls", after: "AI ranks the best carrier or driver for each load" },
    { before: "Empty returns to the same terminal every time", after: "Empty Return AI suggests shorter, lower-wait options" },
    { before: "Detention and demurrage spotted on the invoice", after: "Proactive alerts before free time and per-diem climb" },
    { before: "Dispatchers answering the same status questions all day", after: "AI support answers common job and platform questions" },
  ],
  features: [
    { icon: "sparkle", title: "Smart matching", desc: "Suggest the best carrier or driver for a load from history, location and availability." },
    { icon: "route", title: "Empty Return AI", desc: "Recommend where to return empties to cut miles and gate waits.", status: "soon" as const },
    { icon: "message", title: "AI support", desc: "Answers common questions about jobs, tracking and the platform." },
    { icon: "bell", title: "Proactive alerts", desc: "Flag containers at risk of detention, demurrage or per-diem before it hurts." },
    { icon: "chart", title: "Per-diem intelligence", desc: "See exposure across containers so you can prioritise returns.", status: "soon" as const },
    { icon: "clock", title: "Demurrage watch", desc: "Track free time and last free day so nothing slips past the cut-off.", status: "soon" as const },
  ] satisfies Feature[],
  useCases: [
    {
      situation: "Covering a hot import before last free day",
      story: "Free time is almost gone and you need a truck fast. Instead of blasting the board, AI ranks carriers and drivers who actually cover that lane.",
      outcome: "You cover the move sooner, with fewer cold calls.",
      features: ["empty-return-ai", "demurrage-management", "driver-express"],
    },
    {
      situation: "Planning empty returns for a busy week",
      story: "Your fleet has empties scattered across yards. Empty Return AI weighs distance, terminal wait and your next pickup to suggest the best drop.",
      outcome: "Fewer unpaid miles and more turns per day.",
      features: ["empty-return-ai", "live-tracking"],
    },
    {
      situation: "Catching per-diem before the bill lands",
      story: "Containers sit a day too long and finance only sees it on the invoice. AI watches out-time and flags risk while you can still act.",
      outcome: "Lower late fees and clearer priorities for dispatch.",
      features: ["per-diem-intelligence", "demurrage-management", "detention-tracking"],
    },
  ],
  steps: [
    { title: "Connect your jobs", desc: "DrayGo AI learns from the jobs, routes and tracking already on the platform." },
    { title: "Get suggestions where you work", desc: "Matching, return options and alerts show up on the load, job or dashboard — not in a separate tool." },
    { title: "You decide", desc: "Accept, adjust or ignore every recommendation. AI assists; it doesn't take over." },
    { title: "Improve over time", desc: "As your lanes and fleet patterns build up, recommendations get sharper." },
  ] satisfies Step[],
  faqs: [
    {
      q: "Is DrayGo AI available today?",
      a: "Core AI assistance is rolling out in stages. Smart matching and alerts are coming first; Empty Return AI and per-diem intelligence are marked coming soon. Book a demo for early access.",
    },
    {
      q: "Will AI assign loads without my approval?",
      a: "No. DrayGo AI suggests carriers, drivers and return locations. Your team accepts or changes every suggestion before anything is assigned.",
    },
    {
      q: "Who is DrayGo AI for?",
      a: "Shippers, brokers and carriers who already run jobs on DrayGo. Dispatchers and coordinators see the biggest time savings on matching, returns and status questions.",
    },
    {
      q: "How does it use my data?",
      a: "Recommendations are built from your organisation's jobs, routes and tracking on DrayGo. We don't sell your operational data. See Trust & Security for how we protect it.",
    },
    {
      q: "Do I need a separate subscription?",
      a: "DrayGo AI plugs into the same DrayGo account and Marketplace. Pricing details will be shared as each capability launches — start free and join the early-access waitlist via a demo.",
    },
  ] satisfies Faq[],
};
