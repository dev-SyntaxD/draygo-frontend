// The Draygo Marketplace: connected services that plug into the platform.
// Powers /marketplace and /marketplace/[slug].
//
// status "available" = usable today through Draygo (backed by a live API module or the DrayChain
// purchase flow). "soon" = planned or carried over from the old platform (portboard-admin) and not
// yet live in the new one. Flip a status when a service launches.

import type { IconName } from "@/components/marketing/Icon";
import type { RoleKey } from "@/content/platform";

export type ServiceStatus = "available" | "soon";

export type MarketplaceService = {
  slug: string;
  name: string;
  /** Short label under the name, e.g. "Toll calculation". */
  label: string;
  icon: IconName;
  color: string;
  /** Optional brand logo in /public. */
  logo?: string;
  /** Hero / card photo in /public. */
  image: string;
  status: ServiceStatus;
  summary: string;
  tagline: string;
  problem: string;
  capabilities: { title: string; desc: string }[];
  how: { title: string; desc: string }[];
  benefits: { title: string; desc: string }[];
  roles: RoleKey[];
  /** Other marketplace services it works with. */
  connects: string[];
  /** Related /features slugs. */
  features: string[];
  cta?: { label: string; href: string };
};

export const SERVICES: MarketplaceService[] = [
  {
    slug: "drayrate", image: "/media/dashboard-laptop.jpg", name: "DrayRate", label: "Drayage rate calculation", icon: "calculator", color: "#fc0b05", status: "available",
    summary: "Instant, itemised drayage rates for any port, rail or port-to-port move.",
    tagline: "The price of a move, worked out properly, in seconds.",
    problem: "Drayage rates usually come back by email hours later as a single number, with fuel, tolls and chassis hidden inside. You can't compare lanes, plan a budget or explain the price to a customer.",
    capabilities: [
      { title: "Every move type", desc: "Drayage, intermodal and port-to-port, one-way or round trip." },
      { title: "Real route mileage", desc: "Each leg is measured on the actual route, with DrayRoute." },
      { title: "Fuel by state", desc: "Pickup and drop-off state fuel prices, miles per gallon and the fuel surcharge." },
      { title: "Terminal and location pricing", desc: "The terminal's drayage rate by distance band, county and region charges, and congestion." },
      { title: "Tolls, chassis and layover", desc: "Tolls from DrayToll, chassis days and layover added where they apply." },
      { title: "Branded PDF export", desc: "Send an itemised quote to a customer in one click, and keep every quote on file." },
    ],
    how: [
      { title: "Enter the move", desc: "Terminal, delivery address, container and trip type." },
      { title: "DrayRate prices it", desc: "Mileage, fuel, surcharge, terminal rate, tolls, chassis and layover are calculated line by line." },
      { title: "Use the rate", desc: "Save it, export a PDF, or turn it into a job." },
    ],
    benefits: [
      { title: "Quote in seconds", desc: "No waiting on callbacks." },
      { title: "Nothing hidden", desc: "Every cost on its own line." },
      { title: "Consistent pricing", desc: "One engine prices every quote the same way." },
    ],
    roles: ["shipper", "broker"], connects: ["drayroute", "draytoll", "draychain"], features: ["instant-quotes", "pdf-quotes", "quote-history", "fuel-pricing"],
  },
  {
    slug: "drayroute", image: "/media/truck-highway.jpg", name: "DrayRoute", label: "Routes on the map", icon: "route", color: "#00a5e7", status: "available",
    summary: "Real routes, mileage and drive time for every drayage leg, shown on the map.",
    tagline: "See the route before the truck rolls.",
    problem: "Straight-line distances and guesses don't price or plan a move correctly. Real drayage routes depend on roads, truck routes and the return leg.",
    capabilities: [
      { title: "Route per leg", desc: "Terminal to delivery, and the return leg on round trips." },
      { title: "Mileage and drive time", desc: "Distance and duration for each leg, used in quotes." },
      { title: "On the map", desc: "See the route drawn on the map for quotes and jobs." },
      { title: "Feeds pricing", desc: "Route mileage drives fuel, linehaul and layover in DrayRate." },
      { title: "Feeds tolls", desc: "The route is what DrayToll uses to find tolls." },
      { title: "Route history", desc: "With DrayGPS, the actual route driven is kept on the job." },
    ],
    how: [
      { title: "Pick the stops", desc: "Pickup terminal, delivery and return." },
      { title: "DrayRoute maps it", desc: "The route, miles and drive time are calculated for each leg." },
      { title: "Everything uses it", desc: "Quotes, tolls and tracking all work from the same route." },
    ],
    benefits: [
      { title: "Accurate miles", desc: "Pricing based on real roads." },
      { title: "Better planning", desc: "Know drive times before you commit." },
      { title: "One source of truth", desc: "Quote, tolls and tracking agree." },
    ],
    roles: ["shipper", "broker", "carrier", "driver"], connects: ["drayrate", "draytoll", "draygps"], features: ["instant-quotes", "live-tracking"],
  },
  {
    slug: "draytoll", image: "/media/truck-night-road.jpg", name: "DrayToll", label: "Toll calculation", icon: "receipt", color: "#f59e0b", status: "available",
    summary: "Tolls calculated on the actual route and added to every quote.",
    tagline: "Tolls priced in, not forgotten.",
    problem: "Tolls are easy to leave out of a drayage rate, and then someone absorbs the cost. Looking them up by hand for every route takes time.",
    capabilities: [
      { title: "Tolls per leg", desc: "Calculated on each leg of the DrayRoute route." },
      { title: "On the quote", desc: "Shown as their own line in DrayRate." },
      { title: "Toll list", desc: "A reference list of tolls in the dashboard." },
      { title: "Automatic", desc: "No manual lookups, on every quote." },
    ],
    how: [
      { title: "Route is mapped", desc: "DrayRoute works out the route for each leg." },
      { title: "Tolls are found", desc: "DrayToll adds the tolls on that route." },
      { title: "Priced in", desc: "Tolls appear as a line on the quote." },
    ],
    benefits: [
      { title: "Complete prices", desc: "No forgotten costs." },
      { title: "Fair to carriers", desc: "Tolls are covered in the rate." },
      { title: "Time saved", desc: "No more toll lookups." },
    ],
    roles: ["shipper", "broker", "carrier"], connects: ["drayroute", "drayrate", "draychain"], features: ["toll-list", "instant-quotes"],
  },
  {
    slug: "draygps", image: "/media/truck-dusk.jpg", name: "DrayGPS", label: "Real-time truck GPS", icon: "map", color: "#27b30a", status: "available",
    summary: "Live truck location, ETA, geofence events and detention, from the driver app.",
    tagline: "Know where every container is, right now.",
    problem: "Finding a container on the road means phone calls to dispatch, who calls the driver. Arrival times are disputed and detention is discovered on the invoice.",
    capabilities: [
      { title: "Live position", desc: "The truck's latest location on the map while it's on a job." },
      { title: "ETA", desc: "Estimated arrival at the next stop." },
      { title: "Geofence events", desc: "Automatic arrived and departed events at pickup, delivery and empty return." },
      { title: "Detention clock", desc: "Detention time and charges from the arrival event." },
      { title: "Route history", desc: "The full route driven, saved on the job." },
      { title: "From the driver app", desc: "Drivers share location from the Draygo app, in small batches while on a job." },
    ],
    how: [
      { title: "Driver starts the job", desc: "The Draygo app shares location while the job is active." },
      { title: "Everyone sees it", desc: "Shippers, brokers and dispatch see position, ETA and stop events." },
      { title: "It's on record", desc: "Route history, timestamps and detention stay on the job." },
    ],
    benefits: [
      { title: "Fewer calls", desc: "The map answers the question." },
      { title: "Accurate times", desc: "GPS timestamps back up detention and billing." },
      { title: "Happier customers", desc: "Real ETAs to share." },
    ],
    roles: ["shipper", "broker", "carrier", "driver"], connects: ["drayroute", "drayblockchain", "drayai"], features: ["live-tracking", "geofence-events", "detention-tracking", "driver-app"],
  },
  {
    slug: "draychain", image: "/draychain-hero.jpg", name: "DrayChain", label: "Credits for every service", icon: "wallet", color: "#fc0b05", logo: "/logo-draychain.png", status: "available",
    summary: "Buy credits once and use them across Draygo services.",
    tagline: "One balance for every Draygo service.",
    problem: "Paying separately for every tool, permit and add-on means more invoices, more cards on file and more admin.",
    capabilities: [
      { title: "Simple pricing", desc: "1 credit = $1. Credits are a one-time purchase with no subscription." },
      { title: "Packages or custom", desc: "Choose a package or enter your own amount." },
      { title: "Use across services", desc: "Credits pay for paid Draygo actions such as quotes, PDF exports, posting loads, booking drivers, unlocking contacts and container searches." },
      { title: "Organization balance", desc: "Credits are added to your organization's balance once payment is confirmed." },
      { title: "Works with plans", desc: "A paid Draygo plan covers paid actions, so you only spend credits when you need to." },
    ],
    how: [
      { title: "Pick a package", desc: "Choose a credit package or a custom amount on the Pricing page." },
      { title: "Pay securely", desc: "Review the order and pay on DrayChain." },
      { title: "Spend credits", desc: "Use your balance on Draygo services as you need them." },
    ],
    benefits: [
      { title: "Pay as you go", desc: "No subscription required." },
      { title: "One balance", desc: "Fewer invoices and payments." },
      { title: "Full control", desc: "Top up only when you need to." },
    ],
    roles: ["shipper", "broker", "carrier"], connects: ["drayrate", "draytoll", "drayoverweight", "draypay"], features: ["instant-quotes", "container-jobs", "carrier-bids"],
    cta: { label: "Buy credits", href: "/pricing#buy-credits" },
  },
  {
    slug: "drayoverweight", image: "/media/container-truck-yard.jpg", name: "DrayOverweight", label: "Overweight calculation & permits", icon: "truck", color: "#8b5cf6", status: "soon",
    summary: "Check overweight loads and handle state permits before the truck moves.",
    tagline: "Heavy loads, handled before they hit the scale.",
    problem: "Overweight containers need the right state permits, and the rules change from state to state. Getting it wrong means fines, delays and trucks held at the scale.",
    capabilities: [
      { title: "Overweight check", desc: "Work out whether a container is over the legal limit for the route." },
      { title: "State by state", desc: "Rules applied for each state the route passes through." },
      { title: "Permit requests", desc: "Request and track overweight permits alongside the job." },
      { title: "Pay with credits", desc: "Permit costs paid from your DrayChain balance." },
    ],
    how: [
      { title: "Enter the load", desc: "Container weight and the route from DrayRoute." },
      { title: "Check the limits", desc: "DrayOverweight checks the route against state limits." },
      { title: "Get permitted", desc: "Request the permits you need and keep them on the job." },
    ],
    benefits: [
      { title: "Avoid fines", desc: "Know before the truck leaves." },
      { title: "Save time", desc: "No state-by-state research." },
      { title: "One place", desc: "Permits stored with the job." },
    ],
    roles: ["shipper", "broker", "carrier"], connects: ["drayroute", "draychain", "drayrate"], features: ["container-jobs", "job-documents"],
  },
  {
    slug: "draypay", image: "/step-draypay.jpg", name: "DrayPay", label: "Payments & driver debit card", icon: "card", color: "#00a5e7", logo: "/logo-draypay.png", status: "soon",
    summary: "Payments for completed loads, and a debit card that gives drivers access to what they've earned.",
    tagline: "Get paid for the load, without the long wait.",
    problem: "Carriers and drivers often wait weeks to be paid, or give up a cut to factoring to get cash sooner. Fuel and expenses on the road need money now.",
    capabilities: [
      { title: "Invoices on booking", desc: "An invoice is created when a bid is accepted, and card payments are processed securely." },
      { title: "Carrier payouts", desc: "Payouts for paid invoices straight to the carrier's bank account." },
      { title: "Driver debit card", desc: "A DrayPay card for fuel, per diem and expenses on the road." },
      { title: "No factoring", desc: "Keep your margin instead of paying factoring fees." },
      { title: "Payment history", desc: "Invoices, transactions and payouts in one ledger." },
    ],
    how: [
      { title: "Haul the load", desc: "The job is booked and delivered on Draygo." },
      { title: "Invoice is paid", desc: "The shipper pays on the platform." },
      { title: "Money moves", desc: "The carrier is paid out, and drivers can spend with the DrayPay card." },
    ],
    benefits: [
      { title: "Better cash flow", desc: "No long payment terms." },
      { title: "Keep your margin", desc: "No factoring fees." },
      { title: "Money on the road", desc: "Drivers can pay for fuel and expenses." },
    ],
    roles: ["carrier", "driver", "shipper"], connects: ["draychain", "drayblockchain", "draygps"], features: ["payments", "draypay-payouts"],
  },
  {
    slug: "drayblockchain", image: "/step-blockchain.jpg", name: "DrayBlockchain", label: "Smart contracts & secure records", icon: "lock", color: "#6366f1", status: "soon",
    summary: "Smart contracts and tamper-evident records that secure every job.",
    tagline: "Records nobody can quietly change.",
    problem: "When there's a dispute over a delivery time, a document or a payment, it comes down to one party's records against another's, and that's slow and costly to resolve.",
    capabilities: [
      { title: "Tamper-evident milestones", desc: "Key job events, like arrival and delivery, recorded so changes are evident." },
      { title: "Secured documents", desc: "PODs and job documents fingerprinted so they can be verified later." },
      { title: "Smart contracts", desc: "Agreed terms that check milestones before payment is released." },
      { title: "Verifiable history", desc: "Any party on the job can verify the record." },
    ],
    how: [
      { title: "A milestone happens", desc: "DrayGPS logs an arrival, or a POD is uploaded." },
      { title: "It's recorded", desc: "A tamper-evident entry is written for the job." },
      { title: "Contracts check it", desc: "Smart contract terms confirm milestones before release." },
    ],
    benefits: [
      { title: "Fewer disputes", desc: "One record everyone trusts." },
      { title: "Security", desc: "Changes are evident." },
      { title: "Faster settlement", desc: "Proof is already in place." },
    ],
    roles: ["shipper", "broker", "carrier"], connects: ["draygps", "draypay", "draychain"], features: ["draychain-records", "job-documents", "cargo-claims"],
  },
  {
    slug: "drayai", image: "/about-hero.jpg", name: "DrayAI", label: "AI automation", icon: "sparkle", color: "#e84898", status: "soon",
    summary: "AI that automates the repetitive work in drayage operations.",
    tagline: "Let AI handle the busywork.",
    problem: "Dispatchers and coordinators spend hours on repetitive work: matching loads to trucks, answering status questions and planning empty returns.",
    capabilities: [
      { title: "Smart matching", desc: "Suggest the best carrier or driver for a load." },
      { title: "Empty Return AI", desc: "Recommend where to return empties to cut miles and waiting." },
      { title: "AI support", desc: "Answers common questions about jobs and the platform." },
      { title: "Proactive alerts", desc: "Flag containers at risk of detention, demurrage or per-diem." },
    ],
    how: [
      { title: "Learns from your jobs", desc: "DrayAI uses job, route and tracking data." },
      { title: "Suggests the next step", desc: "Recommendations appear where you work." },
      { title: "You stay in control", desc: "Accept, adjust or ignore every suggestion." },
    ],
    benefits: [
      { title: "Hours saved", desc: "Less repetitive work." },
      { title: "Better decisions", desc: "Recommendations backed by data." },
      { title: "Lower costs", desc: "Fewer empty miles and late fees." },
    ],
    roles: ["shipper", "broker", "carrier"], connects: ["draygps", "drayroute", "drayrate"], features: ["empty-return-ai", "per-diem-intelligence", "demurrage-management"],
  },
];

export const SERVICE_BY_SLUG: Record<string, MarketplaceService> = Object.fromEntries(SERVICES.map((s) => [s.slug, s]));
export const serviceHref = (slug: string) => `/marketplace/${slug}`;
