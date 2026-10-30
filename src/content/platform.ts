// Marketing copy for the whole site, in one place.
//
// Every "live" feature below maps to a working screen in the DrayGo dashboard or a shipped API
// module (draygo-mono-repo: apps/dashboard/src/config/role-nav.ts, apps/api/src/modules).
// Anything still behind a feature flag or waiting on a provider (payments, chat, payouts) is
// marked status: "soon" so the site never promises what the product can't do yet.
// Update this file when the product changes; the pages render from it.

import type { IconName } from "@/components/marketing/Icon";

export type RoleKey = "shipper" | "broker" | "carrier" | "dispatch" | "driver";
export type FeatureStatus = "live" | "soon";
export type Feature = { icon: IconName; title: string; desc: string; status?: FeatureStatus; href?: string };
export type Step = { title: string; desc: string };
export type Faq = { q: string; a: string };

export type Role = {
  key: RoleKey;
  href: string;
  /** Slug passed to getRegisterUrl/getLoginUrl. Drivers have no role-specific flow. */
  registerRole?: string;
  /** Pricing tab to link to when the role has no plans of its own (dispatchers work under a carrier's plan). */
  planRole?: RoleKey;
  /** Closing CTA line for roles without their own sign-up flow. */
  joinNote?: string;
  label: string;
  plural: string;
  color: string;
  logo: string;
  heroMedia: string;
  eyebrow: string;
  headline: string;
  highlight: string;
  sub: string;
  pains: { before: string; after: string }[];
  features: Feature[];
  steps: Step[];
  faqs: Faq[];
  cta: string;
};

export const ROLES: Record<RoleKey, Role> = {
  shipper: {
    key: "shipper",
    href: "/shipper",
    registerRole: "shipper",
    label: "Shipper",
    plural: "Shippers & BCOs",
    color: "#fc0b05",
    logo: "/logo-draygo.png",
    heroMedia: "/shipper-hero.mp4",
    eyebrow: "For shippers, BCOs & importers",
    headline: "Book drayage in minutes.",
    highlight: "Track every container to the door.",
    sub: "Price any port or rail-ramp move instantly, post the job, choose from carrier bids, and follow the container live from terminal to warehouse, with every document in one place.",
    pains: [
      { before: "Emailing five truckers for a rate and waiting a day", after: "An itemised instant quote: mileage, fuel, tolls, terminal rate and chassis" },
      { before: "Calling dispatch to ask where the container is", after: "Live GPS, ETA and automatic arrival/departure events at every stop" },
      { before: "Detention you only find out about on the invoice", after: "A detention clock that starts the moment the truck arrives" },
      { before: "PODs and gate tickets scattered across inboxes", after: "Every job's documents and timeline in one place" },
    ],
    features: [
      { icon: "calculator", title: "Instant quote calculator", desc: "One-way or round trip, drayage, intermodal or port-to-port. Priced from real route mileage, state fuel prices, fuel surcharge, terminal drayage rates, tolls, chassis days and layover." },
      { icon: "file", title: "Branded PDF quotes", desc: "Export any quote as a clean, itemised PDF and keep a searchable history of every quote you've run." },
      { icon: "upload", title: "Post jobs one by one or in bulk", desc: "Create a container job in a few fields, or upload a batch of containers at once." },
      { icon: "bolt", title: "Driver Express", desc: "Flag a time-critical container as Driver Express to put it in front of available drivers first." },
      { icon: "gavel", title: "Carrier bids", desc: "Verified carriers bid on your job. Compare offers, accept the best one and unlock the carrier's contact details." },
      { icon: "search", title: "Container search", desc: "Type a container number to jump straight to its job and see where it stands." },
      { icon: "map", title: "Live tracking & ETA", desc: "Watch the truck on the map, see the ETA to the next stop and replay the full route history." },
      { icon: "pin", title: "Geofence events", desc: "Automatic arrived/departed events at pickup, delivery and empty return, with no phone calls needed." },
      { icon: "clock", title: "Detention clock", desc: "Detention time and charges tracked from arrival, so there are no surprises at billing." },
      { icon: "folder", title: "Job documents & timeline", desc: "Upload and download PODs, gate tickets and photos. Every status change is time-stamped on the job timeline." },
      { icon: "chart", title: "Shipping analytics", desc: "Spend, cost breakdown, top lanes, carrier performance and monthly reports with CSV export." },
      { icon: "shield", title: "Cargo claims", desc: "File and follow a cargo claim against a job from the same dashboard." },
      { icon: "anchor", title: "Terminal & vessel data", desc: "Terminals, vessels and steamship lines at your fingertips when you book." },
      { icon: "chart", title: "Per-diem intelligence", desc: "See per-diem exposure across your containers before it adds up.", status: "soon" },
      { icon: "clock", title: "Demurrage management", desc: "Track free time and demurrage across every container.", status: "soon" },
      { icon: "wallet", title: "Invoicing & card payments", desc: "Invoices on delivery and secure card payments by Stripe.", status: "soon" },
    ],
    steps: [
      { title: "Get an instant quote", desc: "Pick the terminal and delivery address. See the all-in price broken down line by line." },
      { title: "Post the container job", desc: "Turn the quote into a job, or upload many at once. Mark urgent moves as Driver Express." },
      { title: "Accept a carrier bid", desc: "Compare bids from verified carriers and book the one you want." },
      { title: "Track to delivery", desc: "Follow the truck live, get geofence events at each stop and collect the POD on the job." },
    ],
    faqs: [
      { q: "What goes into a DrayGo quote?", a: "Route mileage for each leg, fuel cost from the pickup and drop-off states' fuel prices and miles per gallon, the fuel surcharge, the terminal's drayage rate for the distance band, county and region charges for the delivery zip code, terminal congestion, tolls, chassis days and layover where they apply. You see each line." },
      { q: "Can I quote intermodal and port-to-port moves?", a: "Yes. The calculator supports drayage, intermodal and port-to-port jobs, one-way or round trip." },
      { q: "How do I track my container?", a: "Once a driver is on the job, the job page shows the truck's live position, ETA, route history, geofence arrival and departure events, and the detention clock." },
      { q: "Can I find a job by its container number?", a: "Yes. Container search finds any of your jobs by its container number, even from the first few characters." },
      { q: "Can I post many containers at once?", a: "Yes. Bulk upload lets you create a batch of container jobs in one step." },
    ],
    cta: "Start shipping",
  },
  broker: {
    key: "broker",
    href: "/broker",
    registerRole: "broker",
    label: "Broker",
    plural: "Freight Brokers",
    color: "#00a5e7",
    logo: "/logo-broker-blue.png",
    heroMedia: "/broker-hero.mp4",
    eyebrow: "For freight brokers & 3PLs",
    headline: "Quote faster. Cover every container.",
    highlight: "Keep your customers in the loop.",
    sub: "Price drayage for your customers in seconds, post loads to a live board of verified carriers, vet every MC number with FMCSA data, and share live tracking from pickup to empty return.",
    pains: [
      { before: "Building drayage quotes from stale rate sheets", after: "Instant itemised quotes and branded PDFs for your customers" },
      { before: "Not knowing if a carrier's authority is active", after: "MC/DOT verification against FMCSA data before you book" },
      { before: "Covering loads by phone and text", after: "A live load board and bids from verified carriers" },
      { before: "Customers asking 'where's my box?' all day", after: "Live tracking, geofence events and a full job timeline" },
    ],
    features: [
      { icon: "calculator", title: "Instant quote calculator", desc: "The same pricing engine shippers use: route miles, state fuel, surcharge, terminal rates, tolls, chassis and layover." },
      { icon: "file", title: "Branded PDF quotes", desc: "Send customers a professional, itemised PDF in one click and keep every quote on file." },
      { icon: "board", title: "Load board", desc: "Post drayage loads and manage them from one board, with filters for distance, container type, weight and size." },
      { icon: "gavel", title: "Bids from verified carriers", desc: "Collect carrier bids on each load, accept the best offer and unlock contact details." },
      { icon: "badge", title: "MC / DOT verification", desc: "Check a carrier's authority against FMCSA data before you hand them a container." },
      { icon: "building", title: "KYB company verification", desc: "Verified business profiles across the network, so you know who you're dealing with." },
      { icon: "map", title: "Live tracking to share", desc: "GPS position, ETA, route history and geofence events for every load you've covered." },
      { icon: "folder", title: "Documents & timeline", desc: "PODs, photos and gate tickets attached to the job, with a time-stamped status history." },
      { icon: "upload", title: "Bulk job upload", desc: "Move a customer's whole booking onto the platform in one upload." },
      { icon: "badge", title: "UIIA validation", desc: "Check a carrier's UIIA interchange status before you book.", status: "soon" },
      { icon: "folder", title: "Digital carrier packets", desc: "Collect and verify carrier onboarding documents online.", status: "soon" },
      { icon: "message", title: "In-app chat", desc: "Message the driver or dispatch about a load, with photos.", status: "soon" },
    ],
    steps: [
      { title: "Quote your customer", desc: "Run an instant quote and send a branded PDF." },
      { title: "Post the load", desc: "Publish it to the load board, one container or a whole booking." },
      { title: "Book a verified carrier", desc: "Review bids, check MC/DOT status, accept and unlock contact details." },
      { title: "Keep everyone updated", desc: "Track the move live and keep the POD and documents on the job." },
    ],
    faqs: [
      { q: "Do brokers need MC/DOT details to sign up?", a: "Yes. Broker and carrier sign-up asks for your MC/DOT number, and you can verify it against FMCSA data from the dashboard once you're in." },
      { q: "Can I check a carrier before booking?", a: "Yes. MC verification looks up a carrier's FMCSA record so you can confirm their authority before you accept a bid." },
      { q: "Can I give customers a quote in my name?", a: "Yes. Export any quote as an itemised PDF to send to your customer." },
    ],
    cta: "Start brokering",
  },
  carrier: {
    key: "carrier",
    href: "/carriers",
    registerRole: "carrier",
    label: "Carrier",
    plural: "Carriers & Fleets",
    color: "#27b30a",
    logo: "/logo-carrier-green.png",
    heroMedia: "/carrier-hero.mp4",
    eyebrow: "For drayage carriers & fleet owners",
    headline: "Find container loads near you.",
    highlight: "Run your whole fleet in one place.",
    sub: "Bid on live drayage loads, dispatch your drivers and sub-carriers, and keep truck, IFTA and 1099 records in order without filing cabinets.",
    pains: [
      { before: "Hunting for loads across texts, calls and boards", after: "A live drayage load board with bids in one tap" },
      { before: "Driver and truck paperwork in filing cabinets", after: "Drivers, trucks, insurance, registration and inspections on file" },
      { before: "IFTA decals and expiry dates tracked on paper", after: "Every truck's IFTA sticker, state and expiry on file" },
      { before: "Owner-operator 1099s scattered across email", after: "Each driver's 1099 forms stored by year" },
    ],
    features: [
      { icon: "board", title: "Live load board", desc: "Drayage, intermodal and port-to-port loads from shippers and brokers, filterable by distance, type, weight and size." },
      { icon: "gavel", title: "Bid on loads", desc: "Send your rate on any load and track your bids until they're accepted." },
      { icon: "users", title: "Drivers, dispatchers & sub-carriers", desc: "Add your drivers and dispatchers, and manage the sub-carriers who haul for you." },
      { icon: "truck", title: "Truck & chassis records", desc: "Keep truck registration, insurance and emission inspections, plus your chassis, in one list." },
      { icon: "badge", title: "MC / DOT verification", desc: "Verify your authority with FMCSA data so shippers and brokers can book you with confidence." },
      { icon: "map", title: "Tracking from the driver app", desc: "Drivers share GPS from the app; arrival and departure at each stop are logged automatically." },
      { icon: "receipt", title: "IFTA sticker records", desc: "Each truck's IFTA sticker number, state, expiry date and photo on file." },
      { icon: "file", title: "1099 tax records", desc: "Each driver's 1099 forms by year, with amount, EIN and a scan." },
      { icon: "fuel", title: "Fuel prices & tolls", desc: "Reference fuel prices and surcharges by state, and the toll list, inside the dashboard." },
      { icon: "wallet", title: "Invoicing & payouts", desc: "Invoices generated on delivery and payouts straight to your bank account.", status: "soon" },
      { icon: "calendar", title: "Terminal appointments", desc: "Book and manage terminal appointments for your trucks.", status: "soon" },
      { icon: "sparkle", title: "Empty Return AI", desc: "Suggests where to return empties to cut miles and dwell time.", status: "soon" },
      { icon: "truck", title: "Dray ELD", desc: "Hours-of-service logging built for drayage.", status: "soon" },
    ],
    steps: [
      { title: "Verify your authority", desc: "Sign up with your MC/DOT number and verify it with FMCSA data." },
      { title: "Add your fleet", desc: "Set up drivers, dispatchers, sub-carriers, trucks and chassis." },
      { title: "Bid on loads", desc: "Pick loads from the live board that fit your lanes and equipment." },
      { title: "Haul and stay compliant", desc: "Drivers run the job from the app. Truck, IFTA and 1099 records stay on file." },
    ],
    faqs: [
      { q: "What do I need to sign up as a carrier?", a: "A mobile number for verification, your company details and location, and your MC/DOT number." },
      { q: "Can my drivers use the platform?", a: "Yes. Add drivers to your fleet in the dashboard; they run their jobs and share their location from the DrayGo driver app." },
      { q: "Does DrayGo handle IFTA and 1099s?", a: "DrayGo keeps your compliance records: each truck's IFTA sticker number, state, expiry and photo, and each driver's 1099 forms by year. Filing is still done the usual way." },
    ],
    cta: "Start hauling",
  },
  dispatch: {
    key: "dispatch",
    href: "/dispatch",
    planRole: "carrier",
    joinNote: "Ask your carrier to add you as a dispatcher, or sign up your fleet as a carrier.",
    label: "Dispatcher",
    plural: "Dray Dispatchers",
    color: "#f5b800",
    logo: "/logo-dispatch-yellow.png",
    heroMedia: "/carrier-hero.mp4",
    eyebrow: "For dray dispatchers & dispatch desks",
    headline: "Every container, every driver.",
    highlight: "One dispatch board.",
    sub: "See your port jobs, put the right driver on each container, and follow every truck live from terminal to empty return, without a whiteboard or a hundred check-in calls.",
    pains: [
      { before: "A whiteboard and a spreadsheet to know who's on what", after: "Port jobs and your drivers team side by side in one dashboard" },
      { before: "Calling drivers every hour for a status", after: "Live GPS, ETA and automatic arrival/departure events at every stop" },
      { before: "Finding open loads by phone and text", after: "The live load board and Driver Express jobs in the same screen" },
      { before: "Chasing PODs and gate tickets after the move", after: "Photos and PODs land on the job straight from the driver app" },
    ],
    features: [
      { icon: "board", title: "Live load board", desc: "Drayage, intermodal and port-to-port loads, filterable by distance, container type, weight and size." },
      { icon: "bolt", title: "Driver Express", desc: "Time-critical containers flagged by shippers, ready to put a driver on first." },
      { icon: "gavel", title: "Bid on loads", desc: "Send your carrier's rate on a load and follow each bid until it's accepted." },
      { icon: "users", title: "Drivers team", desc: "Your carrier's drivers in one list, so you know who's free before you assign a container." },
      { icon: "map", title: "Live tracking & ETA", desc: "Every truck on the map, with ETA to the next stop and full route history." },
      { icon: "pin", title: "Geofence events", desc: "Arrived and departed at pickup, delivery and empty return, logged automatically." },
      { icon: "clock", title: "Detention clock", desc: "Wait time at the dock is clocked from the driver's arrival event." },
      { icon: "folder", title: "Job documents & timeline", desc: "PODs, seal photos and gate tickets on the job, with a time-stamped status history." },
      { icon: "bell", title: "Job notifications", desc: "Get notified about new jobs and status changes as they happen." },
      { icon: "message", title: "Chat with drivers", desc: "Message a driver about a job, with photos.", status: "soon" },
      { icon: "calendar", title: "Terminal appointments", desc: "Book and manage terminal appointments for your trucks.", status: "soon" },
      { icon: "sparkle", title: "Empty Return AI", desc: "Suggests where to return empties to cut miles and dwell time.", status: "soon" },
    ],
    steps: [
      { title: "Get added to your fleet", desc: "Your carrier adds you as a dispatcher from their DrayGo dashboard." },
      { title: "Pick up the work", desc: "See your port jobs, the load board and Driver Express containers." },
      { title: "Assign your drivers", desc: "Put a driver from your team on each container; they get it in the app." },
      { title: "Watch it run", desc: "Follow each truck live, with stop events, detention and the POD on the job." },
    ],
    faqs: [
      { q: "How do I get a dispatcher account?", a: "Dispatchers work inside a carrier's account. Your carrier adds you as a dispatcher from the dashboard. If you run your own fleet, sign up as a carrier and add your dispatchers there." },
      { q: "What can a dispatcher see?", a: "Your carrier's port jobs, its drivers team, the load board and Driver Express jobs, plus live tracking and documents on each job. Billing and company settings stay with the carrier account." },
      { q: "Do I need to call drivers for updates?", a: "No. Drivers share their location from the DrayGo app while on a job, and arrivals and departures at each stop are logged automatically." },
      { q: "What does it cost?", a: "Dispatchers are covered by their carrier's DrayGo plan. See the carrier plans on the Pricing page." },
    ],
    cta: "Start dispatching",
  },
  driver: {
    key: "driver",
    href: "/drivers",
    label: "Driver",
    plural: "Drivers & Owner-Operators",
    color: "#65a30d",
    logo: "/logo-carrier-green.png",
    heroMedia: "/hero-cargo.mp4",
    eyebrow: "For drivers & owner-operators",
    headline: "Every job in your pocket.",
    highlight: "No more calls to dispatch.",
    sub: "Get job details, share your location, log arrivals automatically and snap PODs from the DrayGo driver app, whether you drive for a fleet or run your own truck.",
    pains: [
      { before: "Paper job sheets and missed details", after: "Pickup, delivery and container details on your phone" },
      { before: "Calling in every stop to dispatch", after: "Arrivals and departures logged automatically by geofence" },
      { before: "Waiting on paperwork to get paid", after: "POD photos uploaded straight to the job" },
    ],
    features: [
      { icon: "phone", title: "Driver app", desc: "Your assigned jobs, container numbers, terminals and addresses in one app." },
      { icon: "map", title: "Location sharing", desc: "Share your position while you haul so shippers and dispatch stop calling." },
      { icon: "pin", title: "Automatic stop events", desc: "Arrived and departed at pickup, delivery and empty return are logged for you." },
      { icon: "camera", title: "POD & photos", desc: "Upload proof of delivery, seal photos and gate tickets to the job." },
      { icon: "clock", title: "Detention on record", desc: "Wait time at the dock is clocked from your arrival event." },
      { icon: "bell", title: "Job notifications", desc: "Get notified about new jobs and status changes." },
      { icon: "truck", title: "Dray ELD", desc: "Hours-of-service logging built for drayage.", status: "soon" },
      { icon: "shield", title: "Compliance & training", desc: "Inspection reports, overtime tracking and CDL English training.", status: "soon" },
      { icon: "message", title: "Chat with dispatch", desc: "Message dispatch or the shipper about a job, with photos.", status: "soon" },
    ],
    steps: [
      { title: "Get the app", desc: "Download the DrayGo app and create your driver account." },
      { title: "Join your fleet", desc: "Your carrier adds you, or you sign up as an owner-operator." },
      { title: "Run the job", desc: "Follow the job details; stops are logged as you arrive and leave." },
      { title: "Close it out", desc: "Upload the POD photo and the job is complete." },
    ],
    faqs: [
      { q: "Do I need my own authority?", a: "No. Drivers can join a carrier's fleet. Owner-operators with their own MC/DOT can also sign up as a carrier." },
      { q: "Does the app drain my battery?", a: "The app only shares your location while you're on a job, and sends it in small batches instead of a constant stream." },
    ],
    cta: "Get the app",
  },
};

export const MAIN_ROLES = [ROLES.shipper, ROLES.broker, ROLES.carrier];
export const ALL_ROLES = [ROLES.shipper, ROLES.broker, ROLES.carrier, ROLES.driver];

/** What a credit buys. Source: docs/architecture/credits.md (every paid action costs 3 credits). */
export const CREDIT_PRICE_USD = 1;
export const CREDIT_ACTIONS: { action: string; credits: number; desc: string }[] = [
  { action: "Detailed instant quote", credits: 3, desc: "Full itemised price for a move" },
  { action: "Branded PDF quote", credits: 3, desc: "Export a quote to send to a customer" },
  { action: "Post a load", credits: 3, desc: "Each container job you post, single or bulk" },
  { action: "Book a driver", credits: 3, desc: "Accept a carrier's bid on your job" },
  { action: "Unlock contact", credits: 3, desc: "See the carrier's contact details on a bid" },
  { action: "Container search", credits: 3, desc: "Find one of your jobs by container number" },
];

export const TRUST_POINTS: Feature[] = [
  { icon: "phone", title: "Verified phone at sign-up", desc: "Every account starts with a one-time code to a real mobile number." },
  { icon: "badge", title: "MC / DOT checks", desc: "Brokers and carriers provide MC/DOT details, verified against FMCSA data." },
  { icon: "building", title: "KYB for businesses", desc: "Company verification so you know who's on the other side of the load." },
  { icon: "lock", title: "Session & device control", desc: "See every signed-in device and sign any of them out from your account." },
  { icon: "users", title: "Role-based access", desc: "Shippers, brokers, carriers, dispatchers and drivers each see only what their role allows." },
  { icon: "shield", title: "Cargo claims", desc: "A clear process to file and follow a claim when something goes wrong." },
  { icon: "file", title: "Audit-logged admin actions", desc: "Security and admin events are written to an append-only audit log." },
  { icon: "trash", title: "You own your account", desc: "Delete your account from the dashboard at any time, with a grace period to change your mind." },
];

export const GENERAL_FAQS: Faq[] = [
  { q: "Who is DrayGo for?", a: "Shippers and BCOs who need containers moved, freight brokers who arrange drayage for customers, carriers and fleets who haul containers, and the drivers who run the jobs." },
  { q: "How much does DrayGo cost?", a: "You can sign up for free. Paid actions such as posting a load, booking a driver or exporting a PDF quote cost 3 credits each, and 1 credit costs $1. Subscription plans cover those actions instead; you'll find them in your dashboard under My Account → Subscription." },
  { q: "What are credits and where do I buy them?", a: "Credits are DrayGo's pay-as-you-go balance. You buy them through DrayChain on the Pricing page at $1 per credit, as a one-time purchase with no subscription." },
  { q: "What kinds of moves can I quote and post?", a: "Port and rail drayage, intermodal and port-to-port moves, one-way or round trip, for dry and reefer containers." },
  { q: "How does tracking work?", a: "Drivers share their location from the DrayGo app while on a job. You see the live position, ETA, route history, automatic arrival and departure events at each stop, and the detention clock." },
  { q: "Is there a mobile app?", a: "Yes. DrayGo has apps for shippers and drivers, alongside the web dashboard." },
  { q: "How do you vet carriers?", a: "Carriers and brokers sign up with their MC/DOT number, which is verified against FMCSA data. Companies can also complete KYB business verification." },
  { q: "Can I pay or get paid through DrayGo?", a: "Card payments, invoicing and carrier payouts are built and in final testing, and will switch on soon. Until then, the rate a carrier charges for a load is settled directly between shipper and carrier." },
  { q: "Can I see DrayGo before I sign up?", a: "Yes. Book a free 30-minute demo and a drayage specialist will walk you through the platform for your role, or create a free account and explore on your own." },
  { q: "Where does DrayGo operate?", a: "DrayGo prices and books drayage, intermodal and port-to-port moves around major U.S. container ports and rail ramps. If you have a specific lane in mind, ask us in a demo." },
  { q: "Are there free calculators I can use without an account?", a: "Yes. On the Features page you'll find free calculators for fuel surcharge, demurrage and detention, distance and transit time, plus a port directory, container specs, an accessorial guide, a CO₂ estimator and a unit converter. No account needed." },
  { q: "How do I delete my account?", a: "From My Account in the dashboard. Deletion has a grace period, and you can cancel it from the sign-in page if you change your mind." },
];

/** "Shippers & BCOs" → "shippers & BCOs": lowercase for mid-sentence use, keeping acronyms. */
export const inSentence = (s: string) => s.split(" ").map((w) => (/[A-Z]{2,}/.test(w) ? w : w.toLowerCase())).join(" ");

/** Everyday situations per role, and how DrayGo handles them. `features` are /features slugs. */
export type UseCase = { situation: string; story: string; outcome: string; features: string[] };
export const USE_CASES: Record<RoleKey, UseCase[]> = {
  shipper: [
    { situation: "The last free day is tomorrow", story: "A container's free time at the terminal is about to run out. You post it as Driver Express at a fixed express price instead of waiting for bids, then watch the truck on the map.", outcome: "The box moves on time and you avoid demurrage.", features: ["driver-express", "live-tracking", "detention-tracking"] },
    { situation: "A 40-container booking just landed", story: "Instead of emailing forty sets of details, you bulk-upload the booking, collect bids, and book carriers. Each container gets its own job, status and timeline.", outcome: "Hours of setup become one upload, and container search finds any box later.", features: ["container-jobs", "carrier-bids", "container-search"] },
    { situation: "Finance asks what drayage really costs", story: "Analytics shows spend, cost breakdown, top lanes and carrier performance, and the monthly report exports to CSV.", outcome: "You answer with data, and spot the expensive lanes to fix.", features: ["analytics", "instant-quotes"] },
  ],
  broker: [
    { situation: "A customer needs a rate in ten minutes", story: "You run an instant quote with real route mileage, fuel, terminal rate, tolls and chassis, and send a clean itemised PDF.", outcome: "You quote first and look professional doing it.", features: ["instant-quotes", "pdf-quotes", "quote-history"] },
    { situation: "A carrier you've never used bids on your load", story: "Before accepting, you check their MC/DOT against FMCSA data, then accept the bid and unlock their contact details.", outcome: "You cover the load fast without taking a blind risk.", features: ["mc-dot-verification", "carrier-bids", "kyb-verification"] },
    { situation: "\"Where's my container?\" for the fifth time today", story: "Live GPS, ETA and automatic arrival and departure events answer the question before your customer asks, with PODs on the job when it's done.", outcome: "Fewer calls, happier customers, faster billing.", features: ["live-tracking", "geofence-events", "job-documents"] },
  ],
  carrier: [
    { situation: "Two trucks free tomorrow near the port", story: "You filter the load board by distance, container type, weight and size, and bid on the loads that fit your lanes.", outcome: "Trucks stay busy without a morning of phone calls.", features: ["load-board", "carrier-bids"] },
    { situation: "Onboarding a new owner-operator", story: "You add the driver to your fleet, keep their truck's registration, insurance and inspection records on file, and store their 1099 by year.", outcome: "Paperwork lives in one place instead of a filing cabinet.", features: ["fleet-management", "trucks-chassis", "tax-1099"] },
    { situation: "An IFTA decal is about to expire", story: "Every truck's IFTA sticker number, state, expiry date and photo is on file, so you see what's expiring before it's a problem.", outcome: "No trucks stopped with an expired decal.", features: ["ifta-records", "trucks-chassis"] },
  ],
  dispatch: [
    { situation: "Six containers, four drivers, one morning", story: "Port jobs and your drivers team sit side by side, so you see who's free and put a driver on each container. They get the job in the app.", outcome: "The board is set before the first truck leaves the yard.", features: ["container-jobs", "fleet-management", "driver-app"] },
    { situation: "A shipper flags a box as Driver Express", story: "The urgent container shows up in Driver Express alongside the load board, so you can put your nearest driver on it right away.", outcome: "You win the hot load instead of hearing about it later.", features: ["driver-express", "load-board"] },
    { situation: "\"Is my truck at the terminal yet?\"", story: "Every truck is on the map with its ETA, and arrival and departure at each stop are logged automatically, with the detention clock running from arrival.", outcome: "You answer from the screen instead of calling the driver.", features: ["live-tracking", "geofence-events", "detention-tracking"] },
  ],
  driver: [
    { situation: "Waiting at a busy warehouse", story: "Your arrival was logged automatically when you pulled in, so the detention clock is already running and everyone can see it.", outcome: "Your wait time is on record without a single phone call.", features: ["geofence-events", "detention-tracking"] },
    { situation: "Delivered and ready to close out", story: "You snap the POD and seal photos in the app and they land on the job straight away.", outcome: "The office has the paperwork before you leave the dock.", features: ["job-documents", "driver-app"] },
    { situation: "Dispatch keeps calling for updates", story: "The app shares your location while you're on the job, so shippers and dispatch see your position and ETA themselves.", outcome: "You drive; the map answers the questions.", features: ["live-tracking", "driver-app"] },
  ],
};

/** Photo band on each role page. Images are in /public/media (see CREDITS.md). */
export const ROLE_PHOTOS: Record<RoleKey, { image: string; alt: string; caption: string; eyebrow: string; title: string; text: string; points: string[] }> = {
  shipper: {
    image: "/media/truck-container-sunset.jpg", alt: "A truck hauling a blue container through a port at sunset", caption: "Terminal to warehouse, tracked",
    eyebrow: "From terminal to door", title: "Every container, accounted for.",
    text: "From the moment a box clears the terminal gate to the moment the POD lands on the job, DrayGo keeps the price, the carrier, the location and the paperwork in one place, for every container you move.",
    points: ["One job per container, with its own status and timeline", "Arrival and departure logged automatically at every stop", "PODs and photos on the job the moment it's delivered"],
  },
  broker: {
    image: "/media/dashboard-laptop.jpg", alt: "A laptop showing a logistics dashboard", caption: "Quotes, loads and tracking in one view",
    eyebrow: "Your desk, simplified", title: "Run your drayage desk from one screen.",
    text: "Stop juggling rate sheets, carrier spreadsheets and tracking calls. Quote the customer, post the load, vet the carrier and share live tracking without leaving DrayGo.",
    points: ["Quotes, loads and bids side by side", "Carrier authority checked against FMCSA before you book", "Live tracking and documents your customers can rely on"],
  },
  carrier: {
    image: "/media/truck-highway.jpg", alt: "Two trucks on a highway", caption: "Loaded miles, not empty ones",
    eyebrow: "Keep trucks moving", title: "More loaded miles. Less paperwork.",
    text: "Find container loads that fit your lanes and equipment, put the right driver on each one, and keep every truck's records in order, all from the same dashboard.",
    points: ["Loads filtered to your lanes, equipment and capacity", "Drivers, dispatchers, trucks and chassis in one fleet view", "Registration, insurance, IFTA and 1099 records on file"],
  },
  dispatch: {
    image: "/media/dashboard-laptop.jpg", alt: "A laptop showing a logistics dashboard", caption: "The whole board, live",
    eyebrow: "Run the board", title: "Know where every truck is, without picking up the phone.",
    text: "DrayGo puts your port jobs, your drivers and their live positions on one screen. Assign the container, watch the stops log themselves, and find the POD on the job when it's done.",
    points: ["Port jobs and your drivers team in one view", "Live GPS, ETA and automatic stop events", "Load board and Driver Express jobs a click away"],
  },
  driver: {
    image: "/media/truck-dusk.jpg", alt: "A truck on the road at dusk seen from a side mirror", caption: "Less phone time, more drive time",
    eyebrow: "Built for the cab", title: "You drive. The app does the check-ins.",
    text: "The DrayGo app knows when you arrive and leave each stop, keeps every job detail on your phone, and gets your POD to the office before you pull away from the dock.",
    points: ["Stops logged automatically by geofence", "Pickup, delivery and container details always on hand", "POD and photos uploaded straight to the job"],
  },
};
