// Every Draygo feature, explained: the problem, life before Draygo, how it works on Draygo,
// and the advantages. Powers /features and /features/[slug].
//
// "live" features map to working dashboard screens / API modules in draygo-mono-repo.
// "soon" features are built behind a flag, or demo screens without a backend yet, or carried
// over from the old platform (portboard-admin); their copy describes what's planned.

import type { IconName } from "@/components/marketing/Icon";
import type { FeatureStatus, RoleKey } from "@/content/platform";

export type FeatureCategory =
  | "Pricing & quoting"
  | "Loads & booking"
  | "Tracking & visibility"
  | "Port & terminal data"
  | "Fleet & compliance"
  | "Trust & verification"
  | "Insight & support"
  | "Free calculators"
  | "Coming soon";

export const FEATURE_CATEGORIES: { name: FeatureCategory; blurb: string }[] = [
  { name: "Pricing & quoting", blurb: "Know the cost before you commit." },
  { name: "Loads & booking", blurb: "Match containers with trucks, fast." },
  { name: "Tracking & visibility", blurb: "See every move as it happens." },
  { name: "Port & terminal data", blurb: "The reference data drayage runs on." },
  { name: "Fleet & compliance", blurb: "Keep your operation audit-ready." },
  { name: "Trust & verification", blurb: "Know who's on the other side of the load." },
  { name: "Insight & support", blurb: "Run the business, not the spreadsheet." },
  { name: "Free calculators", blurb: "Quick answers for anyone in drayage, free and with no account needed." },
  { name: "Coming soon", blurb: "Built or in development, and coming to the platform next." },
];

/** Hero photo per category for /features/[slug] (images in /public/media, see CREDITS.md). */
export const CATEGORY_IMAGES: Record<FeatureCategory, string> = {
  "Pricing & quoting": "/media/dashboard-laptop.jpg",
  "Loads & booking": "/media/container-truck-yard.jpg",
  "Tracking & visibility": "/media/truck-dusk.jpg",
  "Port & terminal data": "/media/port-cranes-ship.jpg",
  "Fleet & compliance": "/media/truck-highway.jpg",
  "Trust & verification": "/media/port-gate.jpg",
  "Insight & support": "/media/port-aerial.jpg",
  "Free calculators": "/media/container-stacks.jpg",
  "Coming soon": "/media/rail-containers.jpg",
};

export type FeatureDetail = {
  slug: string;
  title: string;
  icon: IconName;
  category: FeatureCategory;
  roles: RoleKey[];
  status: FeatureStatus;
  /** One line for cards. */
  summary: string;
  /** Detail page headline. */
  tagline: string;
  problem: string;
  before: string[];
  after: string[];
  how: { title: string; desc: string }[];
  benefits: { title: string; desc: string }[];
  related: string[];
  /** Embedded interactive calculator (components/calculators), shown on the detail page. */
  calculator?: CalculatorKey;
  /** Free to use without an account. */
  free?: boolean;
};

export type CalculatorKey = "fsc" | "demurrage" | "distance" | "ports" | "containers" | "accessorials" | "co2" | "converter";

export const FEATURES: FeatureDetail[] = [
  // ── Pricing & quoting ─────────────────────────────────────────────────────
  {
    slug: "instant-quotes", title: "Instant quote calculator", icon: "calculator", category: "Pricing & quoting", roles: ["shipper", "broker"], status: "live",
    summary: "An all-in, itemised drayage price for any move in seconds.",
    tagline: "Know the real price of a move before you book it.",
    problem: "Drayage pricing usually means emailing several truckers, waiting hours or days, and getting back a single number that hides fuel, tolls and chassis, so you can't tell if it's fair or plan around it.",
    before: ["Emailing or calling carriers for every rate", "Waiting a day for a number you can't break down", "Fuel, tolls and chassis showing up later as surprises"],
    after: ["A price in seconds, any time of day", "Every cost on its own line: mileage, fuel, surcharge, terminal rate, tolls, chassis, layover", "The same engine prices every quote, so numbers are consistent"],
    how: [
      { title: "Enter the move", desc: "Pick the terminal, the delivery address, the container, and one-way or round trip. Choose drayage, intermodal or port-to-port." },
      { title: "Draygo prices the route", desc: "It measures each leg's real mileage and applies state fuel prices, the fuel surcharge, the terminal's drayage rate for the distance, county and region charges, congestion, tolls, chassis days and layover." },
      { title: "Use the quote", desc: "Save it, export it as a PDF, or turn it into a job in one click." },
    ],
    benefits: [
      { title: "Faster decisions", desc: "Quote a customer or plan a shipment on the spot instead of waiting on callbacks." },
      { title: "No hidden costs", desc: "Itemised lines show exactly what drives the price." },
      { title: "Better budgeting", desc: "Compare lanes, trip types and terminals before you commit." },
    ],
    related: ["pdf-quotes", "quote-history", "fuel-pricing", "container-jobs"],
  },
  {
    slug: "pdf-quotes", title: "Branded PDF quotes", icon: "file", category: "Pricing & quoting", roles: ["shipper", "broker"], status: "live",
    summary: "Export any quote as a clean, itemised PDF to share.",
    tagline: "Send customers a professional quote in one click.",
    problem: "Brokers and shippers retype rates into emails or spreadsheets to share them, which is slow, looks unprofessional and invites copy mistakes.",
    before: ["Copying numbers into an email or Word template", "Inconsistent formats for every customer", "Typos in the total"],
    after: ["One click turns a quote into a PDF", "Every line item included, exactly as calculated", "A consistent, professional document every time"],
    how: [
      { title: "Run a quote", desc: "Price the move with the instant quote calculator." },
      { title: "Export PDF", desc: "Generate an itemised PDF of the quote." },
      { title: "Share it", desc: "Send it to your customer or your team." },
    ],
    benefits: [
      { title: "Look professional", desc: "Customers get a clear, itemised document instead of a number in an email." },
      { title: "Save time", desc: "No retyping or formatting." },
      { title: "Fewer mistakes", desc: "The PDF matches the calculated quote exactly." },
    ],
    related: ["instant-quotes", "quote-history"],
  },
  {
    slug: "quote-history", title: "Quote history", icon: "list", category: "Pricing & quoting", roles: ["shipper", "broker"], status: "live",
    summary: "Every quote saved, searchable and ready to book.",
    tagline: "Every quote you've run, in one place.",
    problem: "Quotes get lost in inboxes and spreadsheets, so teams re-quote the same lane and can't see what they quoted last time.",
    before: ["Searching email for last month's rate", "Re-quoting the same lane again and again", "No record of what was quoted to whom"],
    after: ["Saved quotes with their totals and status", "Sort and find past quotes quickly", "Turn a saved quote into a job when the customer says yes"],
    how: [
      { title: "Save a quote", desc: "Any quote you calculate can be saved to your account." },
      { title: "Find it later", desc: "Browse and sort your quotes by amount and date." },
      { title: "Act on it", desc: "Update its status or book it as a job." },
    ],
    benefits: [
      { title: "No duplicate work", desc: "Reuse past quotes instead of starting over." },
      { title: "A clear record", desc: "See what you quoted and when." },
      { title: "Faster bookings", desc: "Go from saved quote to posted job in seconds." },
    ],
    related: ["instant-quotes", "pdf-quotes", "container-jobs"],
  },
  {
    slug: "fuel-pricing", title: "Fuel prices & surcharges", icon: "fuel", category: "Pricing & quoting", roles: ["shipper", "broker", "carrier"], status: "live",
    summary: "State fuel prices, price per mile and FSC tables feed every quote.",
    tagline: "Fuel costs built into every price, by state.",
    problem: "Fuel is one of the biggest and most volatile parts of a drayage rate. Static rate sheets go stale and surcharges get argued over.",
    before: ["Rate sheets that ignore this week's diesel price", "Arguments about the fuel surcharge", "Manual FSC math on every invoice"],
    after: ["Fuel prices and miles-per-gallon by state", "Price-per-mile and fuel surcharge tables kept current", "Applied automatically on every quote"],
    how: [
      { title: "Tables kept current", desc: "Fuel prices, price per mile and fuel surcharge rates are maintained in the platform." },
      { title: "Applied per leg", desc: "Quotes use the pickup and drop-off states' fuel data for each leg." },
      { title: "Shown on the quote", desc: "The fuel surcharge appears as its own line." },
    ],
    benefits: [
      { title: "Fair pricing", desc: "Fuel reflects where the truck actually drives." },
      { title: "Fewer disputes", desc: "Everyone sees the same surcharge." },
      { title: "No manual math", desc: "FSC is calculated for you." },
    ],
    related: ["instant-quotes", "toll-list"],
  },

  // ── Loads & booking ───────────────────────────────────────────────────────
  {
    slug: "container-jobs", title: "Container jobs & bulk upload", icon: "upload", category: "Loads & booking", roles: ["shipper", "broker"], status: "live",
    summary: "Post jobs one at a time or a whole booking at once.",
    tagline: "Turn containers into bookable jobs in a few clicks.",
    problem: "Booking drayage means re-sending the same container details by email to multiple carriers, and a large booking takes hours to set up.",
    before: ["Retyping container, terminal and address details for every carrier", "Hours setting up a large booking", "No single status for each container"],
    after: ["Create a job in a few fields, or from a quote", "Bulk-upload a whole booking in one step", "Each job moves through clear statuses from posted to delivered"],
    how: [
      { title: "Create the job", desc: "Enter pickup, delivery, container and dates, or convert a quote." },
      { title: "Or bulk upload", desc: "Upload many containers at once and review them before posting." },
      { title: "Post it", desc: "Publish to the load board, or as Driver Express for urgent moves." },
    ],
    benefits: [
      { title: "Hours saved", desc: "Big bookings go up in one upload." },
      { title: "One source of truth", desc: "Every container has a job with a status and a timeline." },
      { title: "Fewer errors", desc: "Details are entered once and shared with everyone on the job." },
    ],
    related: ["load-board", "carrier-bids", "driver-express", "job-documents"],
  },
  {
    slug: "load-board", title: "Load board", icon: "board", category: "Loads & booking", roles: ["broker", "carrier"], status: "live",
    summary: "Live drayage loads with distance, type, weight and size filters.",
    tagline: "Find drayage loads that fit your trucks, live.",
    problem: "Carriers find container loads through phone calls, texts and generic freight boards that aren't built for drayage, so trucks sit empty while loads go uncovered.",
    before: ["Calling around for loads", "Generic boards with no container details", "Empty trucks and missed loads"],
    after: ["A board made for drayage: drayage, intermodal and port-to-port", "Filter by distance, container type, weight and size", "Bid on a load in a tap"],
    how: [
      { title: "Loads are posted", desc: "Shippers and brokers publish container jobs to the board." },
      { title: "Filter to your lanes", desc: "Narrow by distance, type, weight and size to find loads that fit." },
      { title: "Bid", desc: "Send your rate and track the bid until it's accepted." },
    ],
    benefits: [
      { title: "Fuller trucks", desc: "See loads that match your lanes and equipment." },
      { title: "Less phone time", desc: "Find and bid on loads without calling around." },
      { title: "Faster coverage", desc: "Shippers and brokers get their loads in front of carriers immediately." },
    ],
    related: ["carrier-bids", "container-jobs", "fleet-management"],
  },
  {
    slug: "carrier-bids", title: "Bids & booking", icon: "gavel", category: "Loads & booking", roles: ["shipper", "broker", "carrier"], status: "live",
    summary: "Carriers bid; shippers and brokers accept and unlock contact details.",
    tagline: "Compare carrier offers and book in one click.",
    problem: "Negotiating rates by phone takes time, there's no side-by-side view of offers, and it's hard to know who you're booking.",
    before: ["Back-and-forth calls to agree a rate", "No way to compare offers side by side", "Contact details passed around by text"],
    after: ["Carrier bids collected on the job", "Compare offers and accept the one you want", "Carrier contact details unlocked when you're ready to book"],
    how: [
      { title: "Carriers bid", desc: "Verified carriers send their rate on your job." },
      { title: "Compare and accept", desc: "Review the bids and accept the best fit." },
      { title: "Unlock contact", desc: "See the carrier's contact details and move forward." },
    ],
    benefits: [
      { title: "Competitive rates", desc: "Several carriers can bid on the same job." },
      { title: "Speed", desc: "Book without a single phone call." },
      { title: "Control", desc: "You choose who hauls your container." },
    ],
    related: ["load-board", "mc-dot-verification", "container-jobs"],
  },
  {
    slug: "driver-express", title: "Driver Express", icon: "bolt", category: "Loads & booking", roles: ["shipper"], status: "live",
    summary: "Fixed-price priority posting for time-critical containers.",
    tagline: "When a container can't wait for bids.",
    problem: "Some containers are urgent, like a last free day or a hot shipment, and waiting for bids costs time you don't have.",
    before: ["Waiting on bids while free time runs out", "Scrambling for a truck by phone", "Paying demurrage because coverage was slow"],
    after: ["Post the job as Driver Express at a fixed express price", "Skip the bidding round for urgent moves", "Switch an existing job to Express when things change"],
    how: [
      { title: "Choose Driver Express", desc: "When posting, pick Express instead of the bid board, or switch a job to Express later." },
      { title: "Fixed express price", desc: "The job carries its own express price, calculated with the quote." },
      { title: "Priority for drivers", desc: "Express jobs are put in front of available drivers first." },
    ],
    benefits: [
      { title: "Faster coverage", desc: "Urgent containers don't sit waiting for bids." },
      { title: "Price certainty", desc: "The express price is known upfront." },
      { title: "Fewer late fees", desc: "Moving on time helps avoid demurrage and detention." },
    ],
    related: ["container-jobs", "carrier-bids", "detention-tracking"],
  },
  {
    slug: "container-search", title: "Container search", icon: "search", category: "Loads & booking", roles: ["shipper"], status: "live",
    summary: "Find any of your jobs by container number.",
    tagline: "Type a container number. Get the job.",
    problem: "When a customer asks about a container, you dig through lists, emails and spreadsheets to find the right job.",
    before: ["Scrolling job lists to find one container", "Asking colleagues which job it's on", "Slow answers to customers"],
    after: ["Search by full container number or its first few characters", "Spaces, dashes and case don't matter", "Jump straight to the job, its status and documents"],
    how: [
      { title: "Enter the number", desc: "Type the container number, or just the start of it." },
      { title: "See matches", desc: "Draygo finds your jobs with that container." },
      { title: "Open the job", desc: "See status, tracking and documents." },
    ],
    benefits: [
      { title: "Instant answers", desc: "Respond to customers in seconds." },
      { title: "Less digging", desc: "No more scrolling through job lists." },
      { title: "Forgiving search", desc: "Partial numbers and messy formatting still work." },
    ],
    related: ["live-tracking", "job-documents", "container-jobs"],
  },

  // ── Tracking & visibility ─────────────────────────────────────────────────
  {
    slug: "live-tracking", title: "Live GPS tracking & ETA", icon: "map", category: "Tracking & visibility", roles: ["shipper", "broker", "carrier", "driver"], status: "live",
    summary: "Live position, ETA to the next stop and full route history.",
    tagline: "Stop calling to ask where the container is.",
    problem: "Once a container leaves the terminal, finding it usually means calling dispatch, who calls the driver, who's busy driving.",
    before: ["Phone tag to find a truck", "No ETA to give the warehouse or customer", "No record of the route taken"],
    after: ["The truck's live position on a map", "An ETA to the next stop", "The full route history of the move"],
    how: [
      { title: "Driver shares location", desc: "The Draygo driver app shares GPS while the driver is on a job." },
      { title: "You see it live", desc: "The job page shows the latest position and ETA." },
      { title: "History is kept", desc: "The route is saved so you can replay the move." },
    ],
    benefits: [
      { title: "Fewer calls", desc: "Everyone checks the map instead of the phone." },
      { title: "Better planning", desc: "Warehouses and customers get real ETAs." },
      { title: "Proof of the move", desc: "Route history settles questions after delivery." },
    ],
    related: ["geofence-events", "detention-tracking", "driver-app"],
  },
  {
    slug: "geofence-events", title: "Geofence arrival & departure events", icon: "pin", category: "Tracking & visibility", roles: ["shipper", "broker", "carrier", "driver"], status: "live",
    summary: "Automatic arrived/departed events at pickup, delivery and empty return.",
    tagline: "Every stop logged automatically.",
    problem: "Knowing when a truck actually arrived or left a stop depends on drivers remembering to call in, and those times drive detention and billing.",
    before: ["Drivers calling in every stop", "Disputed arrival times", "Missing timestamps on the paperwork"],
    after: ["Arrived and departed events logged automatically", "At pickup, delivery and empty return", "Time-stamped on the job timeline"],
    how: [
      { title: "Stops have geofences", desc: "Each stop on the job has a zone around it." },
      { title: "Truck enters or leaves", desc: "The driver app's location triggers arrived and departed events." },
      { title: "Everyone is updated", desc: "Events appear on the job timeline in real time." },
    ],
    benefits: [
      { title: "Accurate times", desc: "Arrival and departure come from GPS, not memory." },
      { title: "Less driver hassle", desc: "No more calling in each stop." },
      { title: "Clean records", desc: "Timestamps back up detention and billing." },
    ],
    related: ["live-tracking", "detention-tracking", "job-documents"],
  },
  {
    slug: "detention-tracking", title: "Detention tracking", icon: "clock", category: "Tracking & visibility", roles: ["shipper", "broker", "driver"], status: "live",
    summary: "Detention time and charges tracked from the arrival event.",
    tagline: "No more detention surprises on the invoice.",
    problem: "Detention is often discovered only when the invoice arrives, with no shared record of when the truck arrived or how long it waited.",
    before: ["Detention you only learn about on the invoice", "Arguments about how long the truck waited", "No early warning while it's happening"],
    after: ["A detention clock that starts at the arrival event", "Wait time and charges visible on the job", "One record everyone agrees on"],
    how: [
      { title: "Truck arrives", desc: "The geofence arrival event starts the clock." },
      { title: "Time is tracked", desc: "Detention time and charges build up on the job." },
      { title: "Visible to all", desc: "Shipper, broker and driver see the same numbers." },
    ],
    benefits: [
      { title: "Act early", desc: "Spot long waits while you can still do something about them." },
      { title: "Fewer disputes", desc: "Charges are backed by GPS timestamps." },
      { title: "Fair pay for drivers", desc: "Waiting time is on record." },
    ],
    related: ["geofence-events", "live-tracking", "demurrage-management"],
  },
  {
    slug: "job-documents", title: "Job documents & timeline", icon: "folder", category: "Tracking & visibility", roles: ["shipper", "broker", "carrier", "driver"], status: "live",
    summary: "PODs, photos and a time-stamped status history on every job.",
    tagline: "Every document and every step, on the job.",
    problem: "PODs, gate tickets and seal photos end up scattered across texts, emails and glove boxes, and nobody has the full history of a move.",
    before: ["Hunting for the POD to send an invoice", "Photos stuck on a driver's phone", "No history of who changed what and when"],
    after: ["Upload and download documents and photos on the job", "Secure, signed downloads", "A time-stamped timeline of every status change"],
    how: [
      { title: "Upload", desc: "Drivers and teams attach PODs, photos and tickets to the job." },
      { title: "Timeline records it", desc: "Status changes and events are time-stamped automatically." },
      { title: "Download any time", desc: "Everyone on the job can pull documents securely." },
    ],
    benefits: [
      { title: "Faster billing", desc: "The POD is ready the moment the job is done." },
      { title: "Nothing lost", desc: "Every document lives with its job." },
      { title: "Full audit trail", desc: "Know exactly what happened and when." },
    ],
    related: ["driver-app", "geofence-events", "cargo-claims"],
  },
  {
    slug: "notifications", title: "Notifications", icon: "bell", category: "Tracking & visibility", roles: ["shipper", "broker", "carrier", "driver"], status: "live",
    summary: "Updates on bids, status changes and jobs.",
    tagline: "Know the moment something changes.",
    problem: "Important changes, like a new bid or a delivered container, get missed when you have to keep checking for them.",
    before: ["Refreshing pages to check for news", "Missing a bid or a status change", "Learning about problems late"],
    after: ["Notifications for bids, status changes and jobs", "One notification center in your dashboard", "Updates on mobile through the app"],
    how: [
      { title: "Something happens", desc: "A bid arrives, a job changes status, a stop is reached." },
      { title: "You're notified", desc: "A notification appears in your dashboard and app." },
      { title: "Jump in", desc: "Open the notification to go straight to the job." },
    ],
    benefits: [
      { title: "React faster", desc: "Respond to bids and changes right away." },
      { title: "Less checking", desc: "Updates come to you." },
      { title: "Nothing missed", desc: "A single place for every update." },
    ],
    related: ["carrier-bids", "live-tracking"],
  },
  {
    slug: "driver-app", title: "Driver app", icon: "phone", category: "Tracking & visibility", roles: ["carrier", "driver"], status: "live",
    summary: "Jobs, location sharing, stop events and POD uploads on the phone.",
    tagline: "Every job in the driver's pocket.",
    problem: "Drivers juggle paper job sheets, calls from dispatch and photos on their camera roll, and every piece of information has to be passed along by hand.",
    before: ["Paper job sheets and missed details", "Calling dispatch at every stop", "PODs sent by text, if at all"],
    after: ["Job details, containers and addresses in the app", "Location shared automatically while on a job", "POD and photos uploaded straight to the job"],
    how: [
      { title: "Driver joins", desc: "Carriers add drivers to their fleet; drivers sign in to the app." },
      { title: "Run the job", desc: "Follow the job details; stops are logged by geofence." },
      { title: "Close it out", desc: "Upload the POD and photos to complete the job." },
    ],
    benefits: [
      { title: "Less paperwork", desc: "Everything the driver needs is on the phone." },
      { title: "Fewer calls", desc: "Tracking and stop events replace check-in calls." },
      { title: "Faster close-out", desc: "PODs reach the office instantly." },
    ],
    related: ["live-tracking", "geofence-events", "job-documents"],
  },

  // ── Port & terminal data ──────────────────────────────────────────────────
  {
    slug: "terminal-directory", title: "Terminal directory", icon: "anchor", category: "Port & terminal data", roles: ["shipper", "broker", "carrier"], status: "live",
    summary: "Terminals with their drayage rates by distance band and congestion data.",
    tagline: "The terminals you move from, with the data behind the price.",
    problem: "Terminal details and rates live in PDFs and old spreadsheets, so pricing from a specific terminal is guesswork.",
    before: ["Rate sheets per terminal in old PDFs", "No view of congestion", "Inconsistent terminal names across teams"],
    after: ["One directory of container terminals", "Drayage rates by distance band for each terminal", "Congestion data that feeds quotes"],
    how: [
      { title: "Pick a terminal", desc: "Choose from the directory when you quote or post a job." },
      { title: "Its rates apply", desc: "The terminal's drayage rate for the distance band is used in the quote." },
      { title: "Congestion included", desc: "Terminal congestion fees are added where they apply." },
    ],
    benefits: [
      { title: "Accurate quotes", desc: "Prices reflect the actual terminal." },
      { title: "One shared list", desc: "Everyone uses the same terminal names and data." },
      { title: "Fewer surprises", desc: "Congestion is priced in upfront." },
    ],
    related: ["instant-quotes", "vessels", "terminal-appointments"],
  },
  {
    slug: "vessels", title: "Vessels & steamship lines", icon: "ship", category: "Port & terminal data", roles: ["shipper", "broker", "carrier"], status: "live",
    summary: "Vessels and the ocean carriers behind your containers.",
    tagline: "Know the ship and the line behind every box.",
    problem: "Vessel and steamship-line details are needed to plan a pickup, but they're spread across carrier websites and emails.",
    before: ["Looking up vessels on several carrier sites", "Inconsistent line names in job details", "Missing ocean-carrier info on jobs"],
    after: ["Vessels and steamship lines in one place", "Consistent names across jobs", "The info on hand when you plan a pickup"],
    how: [
      { title: "Look up", desc: "Browse vessels and steamship lines in the dashboard." },
      { title: "Use on jobs", desc: "Reference them when planning and booking." },
      { title: "Stay consistent", desc: "Everyone works from the same list." },
    ],
    benefits: [
      { title: "Better planning", desc: "Know the ocean side of the move." },
      { title: "Clean data", desc: "No more spelling variations." },
      { title: "Less tab-switching", desc: "One place instead of many websites." },
    ],
    related: ["terminal-directory", "container-jobs"],
  },
  {
    slug: "toll-list", title: "Toll list", icon: "route", category: "Port & terminal data", roles: ["shipper", "broker", "carrier"], status: "live",
    summary: "Tolls by route, added automatically to every quote.",
    tagline: "Tolls priced in, not forgotten.",
    problem: "Tolls are easy to forget when quoting by hand, and then someone eats the cost.",
    before: ["Tolls left out of quotes", "Carriers absorbing unexpected costs", "Manual toll lookups per route"],
    after: ["Tolls calculated for each leg of the route", "Shown as their own line on the quote", "A toll list available in the dashboard"],
    how: [
      { title: "Route is calculated", desc: "Draygo maps the route for each leg." },
      { title: "Tolls are added", desc: "Tolls on the route are added automatically." },
      { title: "Shown on the quote", desc: "Tolls appear as their own line." },
    ],
    benefits: [
      { title: "Complete pricing", desc: "No forgotten tolls." },
      { title: "Fair to carriers", desc: "Tolls are covered in the rate." },
      { title: "No manual lookups", desc: "It happens automatically." },
    ],
    related: ["instant-quotes", "fuel-pricing"],
  },

  // ── Fleet & compliance ────────────────────────────────────────────────────
  {
    slug: "fleet-management", title: "Drivers, dispatchers & sub-carriers", icon: "users", category: "Fleet & compliance", roles: ["carrier"], status: "live",
    summary: "Manage the people who move your freight, with the right access for each.",
    tagline: "Your whole team, organised.",
    problem: "Carriers manage drivers, dispatchers and sub-carriers across phone contacts, group chats and spreadsheets, with no control over who sees what.",
    before: ["Driver details in phone contacts", "Shared logins with too much access", "Sub-carriers managed by text"],
    after: ["Drivers, dispatchers and sub-carriers in one list", "Each role sees only what it needs", "Everyone works on the same jobs"],
    how: [
      { title: "Add your team", desc: "Create drivers, dispatchers and sub-carriers under your company." },
      { title: "Roles set access", desc: "Permissions are enforced by role." },
      { title: "Assign work", desc: "Put the right people on each job." },
    ],
    benefits: [
      { title: "Organised fleet", desc: "One place for everyone who works for you." },
      { title: "Safer access", desc: "No shared passwords or over-wide permissions." },
      { title: "Scale up", desc: "Add sub-carriers and drivers as you grow." },
    ],
    related: ["trucks-chassis", "driver-app", "ifta-records"],
  },
  {
    slug: "trucks-chassis", title: "Trucks & chassis records", icon: "truck", category: "Fleet & compliance", roles: ["carrier"], status: "live",
    summary: "Registration, insurance, emission inspections and chassis in one list.",
    tagline: "Equipment records that are always audit-ready.",
    problem: "Truck registrations, insurance certificates and inspection records expire quietly in filing cabinets until an audit or a terminal turns a truck away.",
    before: ["Paper records in a filing cabinet", "Expired insurance noticed too late", "Chassis tracked on a whiteboard"],
    after: ["Truck list with registration, insurance and emission inspections", "Chassis records by type, kind and status", "Everything on file when someone asks"],
    how: [
      { title: "Add equipment", desc: "Enter your trucks and chassis." },
      { title: "Attach records", desc: "Keep registration, insurance and inspection details with each truck." },
      { title: "Keep current", desc: "Update records as they renew." },
    ],
    benefits: [
      { title: "Audit-ready", desc: "Records in one place when you need them." },
      { title: "Fewer turn-aways", desc: "Stay on top of expiring documents." },
      { title: "Know your fleet", desc: "See every truck and chassis at a glance." },
    ],
    related: ["fleet-management", "ifta-records", "driver-compliance"],
  },
  {
    slug: "ifta-records", title: "IFTA sticker records", icon: "receipt", category: "Fleet & compliance", roles: ["carrier"], status: "live",
    summary: "Every truck's IFTA sticker on file, with its state and expiry date.",
    tagline: "IFTA decals tracked, not forgotten.",
    problem: "Each truck needs a valid IFTA decal, and the sticker details and expiry dates are usually kept on paper or in someone's head, until a truck is stopped with an expired one.",
    before: ["Sticker numbers on paper or photos in a phone", "Expiry dates nobody is watching", "Scrambling to find proof during a check"],
    after: ["Sticker number, state and expiry date stored per driver or truck", "A photo of the decal kept with the record", "Every record reviewed and visible in one list"],
    how: [
      { title: "Add the sticker", desc: "Record the IFTA sticker number, state and expiry, and upload a photo." },
      { title: "Records are reviewed", desc: "Each record carries a review status." },
      { title: "Stay current", desc: "See every truck's sticker and its expiry in one list." },
    ],
    benefits: [
      { title: "No expired decals", desc: "Expiry dates are visible before they lapse." },
      { title: "Proof on hand", desc: "The decal photo is one click away." },
      { title: "Organised fleet", desc: "One list across drivers, trucks and sub-carriers." },
    ],
    related: ["tax-1099", "trucks-chassis", "fleet-management"],
  },
  {
    slug: "tax-1099", title: "1099 tax records", icon: "file", category: "Fleet & compliance", roles: ["carrier"], status: "live",
    summary: "Each driver's 1099 forms on file: year, amount, EIN and a scan.",
    tagline: "Year-end 1099s, filed where you can find them.",
    problem: "Carriers that work with owner-operators collect and keep a 1099 for every driver every year, and those forms end up scattered across email and filing cabinets.",
    before: ["1099s spread across email and paper", "Hunting for last year's form for a driver", "No view of which forms are in"],
    after: ["1099 records per driver: year, amount, EIN, issue date and address", "A scan of the form attached", "Each record reviewed and tracked"],
    how: [
      { title: "Add the 1099", desc: "Enter the year, amount and EIN, and upload the form." },
      { title: "Review", desc: "Records carry a review status so you know what's complete." },
      { title: "Find it any time", desc: "Pull up any driver's 1099 by year." },
    ],
    benefits: [
      { title: "Organised year-end", desc: "Every form in one place." },
      { title: "Quick lookups", desc: "Find a driver's 1099 in seconds." },
      { title: "Complete records", desc: "See which forms are still missing." },
    ],
    related: ["ifta-records", "fleet-management"],
  },

  // ── Trust & verification ──────────────────────────────────────────────────
  {
    slug: "mc-dot-verification", title: "MC / DOT verification", icon: "badge", category: "Trust & verification", roles: ["broker", "carrier"], status: "live",
    summary: "Operating authority checked against FMCSA data.",
    tagline: "Book carriers whose authority you've checked.",
    problem: "Double-brokering and carriers with lapsed authority are real risks, and checking every MC number by hand on the FMCSA site is slow.",
    before: ["Manually looking up MC numbers", "Booking carriers without checking authority", "Exposure to fraud and lapsed insurance"],
    after: ["MC/DOT collected at sign-up for brokers and carriers", "Authority verified against FMCSA data from the dashboard", "Verified status visible before you book"],
    how: [
      { title: "Sign up with MC/DOT", desc: "Brokers and carriers enter their numbers when they register." },
      { title: "Verify with FMCSA", desc: "The dashboard checks the record against FMCSA data." },
      { title: "Book with confidence", desc: "Check a carrier's status before you accept a bid." },
    ],
    benefits: [
      { title: "Less fraud risk", desc: "Know the carrier's authority is real." },
      { title: "Faster vetting", desc: "No manual lookups on another website." },
      { title: "Trusted network", desc: "Everyone you work with has been checked." },
    ],
    related: ["kyb-verification", "carrier-bids", "uiia-validation"],
  },
  {
    slug: "kyb-verification", title: "KYB company verification", icon: "building", category: "Trust & verification", roles: ["shipper", "broker", "carrier"], status: "live",
    summary: "Business verification for companies on the network.",
    tagline: "Know the business behind every account.",
    problem: "Anyone can create an email address and claim to be a company. Without business verification, you can't be sure who you're dealing with.",
    before: ["No way to verify a new company", "Risk of fake shippers and brokers", "Trust built slowly by phone"],
    after: ["Companies verified through KYB", "Clear status: not started, pending, verified or rejected", "A network of real businesses"],
    how: [
      { title: "Submit details", desc: "Companies provide their business information." },
      { title: "Review", desc: "Our team reviews and verifies the business." },
      { title: "Verified badge", desc: "The company's verification status is recorded." },
    ],
    benefits: [
      { title: "Trust faster", desc: "Work with verified businesses from day one." },
      { title: "Less risk", desc: "Fake companies are filtered out." },
      { title: "Stronger network", desc: "Everyone benefits from verified members." },
    ],
    related: ["mc-dot-verification", "account-security"],
  },
  {
    slug: "account-security", title: "Account security & access control", icon: "lock", category: "Trust & verification", roles: ["shipper", "broker", "carrier", "driver"], status: "live",
    summary: "Phone-verified sign-up, session control, roles and account deletion.",
    tagline: "Your account, under your control.",
    problem: "Shared logins, devices nobody remembers signing into and no way to leave cleanly put your business data at risk.",
    before: ["Shared passwords across a team", "No idea which devices are signed in", "No clean way to delete an account"],
    after: ["Every account starts with a phone OTP", "See and sign out any device from My Account", "Role-based permissions, and self-service account deletion with a grace period"],
    how: [
      { title: "Verified sign-up", desc: "A one-time code confirms a real mobile number." },
      { title: "Manage sessions", desc: "Review signed-in devices and end any of them." },
      { title: "Control access", desc: "Roles decide what each person can see and do." },
    ],
    benefits: [
      { title: "Safer data", desc: "Only the right people get in." },
      { title: "Visibility", desc: "Know where your account is used." },
      { title: "Freedom", desc: "Leave any time, with time to change your mind." },
    ],
    related: ["kyb-verification", "fleet-management"],
  },
  {
    slug: "cargo-claims", title: "Cargo claims", icon: "shield", category: "Trust & verification", roles: ["shipper", "broker"], status: "live",
    summary: "File claims on a job, add evidence, and follow every status change.",
    tagline: "A clear path when something goes wrong.",
    problem: "When cargo is damaged or short, claims turn into long email threads with lost photos and no clear status.",
    before: ["Claims buried in email threads", "Evidence scattered across phones", "No idea where a claim stands"],
    after: ["File a claim directly on the job", "Add items and evidence to open claims", "A full history of every status change"],
    how: [
      { title: "File on the job", desc: "Open a claim on the affected job with the items involved." },
      { title: "Add evidence", desc: "Attach photos and documents while the claim is open." },
      { title: "Track it", desc: "Follow the claim's status and history to resolution." },
    ],
    benefits: [
      { title: "Faster resolution", desc: "Everything needed is in one place." },
      { title: "Nothing lost", desc: "Evidence stays attached to the claim." },
      { title: "Transparency", desc: "Always know where your claim stands." },
    ],
    related: ["job-documents", "geofence-events"],
  },

  // ── Insight & support ─────────────────────────────────────────────────────
  {
    slug: "analytics", title: "Analytics & reports", icon: "chart", category: "Insight & support", roles: ["shipper"], status: "live",
    summary: "Spend, costs, lanes, carrier performance and monthly reports with CSV export.",
    tagline: "See where your drayage money goes.",
    problem: "Most shippers can't easily answer how much they spend on drayage, on which lanes, or which carriers perform best.",
    before: ["Spend scattered across invoices", "No lane-level view", "Carrier performance judged on gut feel"],
    after: ["A summary of spend and activity", "Cost breakdown, top lanes and carrier performance", "Monthly reports you can export to CSV"],
    how: [
      { title: "Move containers", desc: "Your jobs build the data automatically." },
      { title: "Open analytics", desc: "See summary, costs, lanes, carriers and team activity." },
      { title: "Export", desc: "Download monthly reports as CSV for finance." },
    ],
    benefits: [
      { title: "Cut costs", desc: "Spot expensive lanes and fix them." },
      { title: "Pick better carriers", desc: "Choose based on performance data." },
      { title: "Easy reporting", desc: "Hand finance a CSV instead of a spreadsheet project." },
    ],
    related: ["instant-quotes", "per-diem-intelligence"],
  },
  {
    slug: "help-center", title: "Help & support center", icon: "help", category: "Insight & support", roles: ["shipper", "broker", "carrier", "driver"], status: "live",
    summary: "Guides and a support desk inside the dashboard.",
    tagline: "Help where you work.",
    problem: "When you're stuck, hunting for a support email or waiting on hold slows everything down.",
    before: ["Searching for a support email", "Waiting on hold", "No self-serve answers"],
    after: ["Help topics and articles in the dashboard", "A support center to raise a request", "Answers without leaving the platform"],
    how: [
      { title: "Browse help", desc: "Find topics and articles in the help center." },
      { title: "Ask support", desc: "Raise a request from the support center." },
      { title: "Get back to work", desc: "Answers come to you in the dashboard." },
    ],
    benefits: [
      { title: "Self-serve", desc: "Many answers are a click away." },
      { title: "Faster help", desc: "Requests go straight to the right team." },
      { title: "Less downtime", desc: "Stay in your workflow." },
    ],
    related: ["account-security"],
  },

  // ── Free calculators (interactive, no account needed) ────────────────────
  {
    slug: "fuel-surcharge-calculator", title: "Fuel surcharge calculator", icon: "fuel", category: "Free calculators", roles: ["shipper", "broker", "carrier"], status: "live", free: true, calculator: "fsc",
    summary: "Work out the per-mile fuel surcharge and total FSC for any move.",
    tagline: "The fuel surcharge, worked out in seconds.",
    problem: "Fuel surcharges change with the diesel price, and working them out by hand for every move invites mistakes and arguments over the invoice.",
    before: ["FSC math done by hand on every invoice", "Different numbers from different people", "Disputes over how the surcharge was calculated"],
    after: ["Enter diesel price, base peg, MPG and miles", "See FSC per mile, total surcharge and % of linehaul", "An all-in total including the surcharge"],
    how: [
      { title: "Enter the inputs", desc: "Current diesel price, your base peg, truck MPG, distance and linehaul." },
      { title: "See the surcharge", desc: "FSC per mile = (diesel − peg) ÷ MPG, multiplied by the miles." },
      { title: "Use the total", desc: "Check an invoice or price a move with the all-in figure." },
    ],
    benefits: [
      { title: "Consistent math", desc: "Everyone uses the same formula." },
      { title: "Fewer disputes", desc: "Show exactly how the surcharge was reached." },
      { title: "Automatic in Draygo", desc: "On real jobs, the FSC is applied to every quote for you." },
    ],
    related: ["fuel-pricing", "instant-quotes", "accessorial-guide"],
  },
  {
    slug: "demurrage-detention-calculator", title: "Demurrage & detention calculator", icon: "clock", category: "Free calculators", roles: ["shipper", "broker", "carrier"], status: "live", free: true, calculator: "demurrage",
    summary: "Estimate per-diem exposure on containers past their free time.",
    tagline: "See what late containers will cost before the bill arrives.",
    problem: "Demurrage at the terminal and detention on equipment add up daily once free time runs out, and most teams only see the cost on the invoice.",
    before: ["Free time tracked loosely, if at all", "Daily charges noticed weeks later", "No quick way to size the exposure"],
    after: ["Enter containers, days held, free days and daily rates", "See chargeable days, demurrage and detention separately", "A total exposure you can act on today"],
    how: [
      { title: "Enter the containers", desc: "How many containers, total days held and the free days." },
      { title: "Add the daily rates", desc: "Demurrage per day and detention per day." },
      { title: "See the exposure", desc: "Chargeable days, demurrage, detention and the total." },
    ],
    benefits: [
      { title: "Act early", desc: "Prioritise the containers costing the most." },
      { title: "Budget accurately", desc: "Know the cost of a delay before you agree to it." },
      { title: "Tracked in Draygo", desc: "On real jobs, the detention clock starts automatically at arrival." },
    ],
    related: ["detention-tracking", "demurrage-management", "per-diem-intelligence"],
  },
  {
    slug: "distance-transit-calculator", title: "Distance & transit time", icon: "route", category: "Free calculators", roles: ["shipper", "broker", "carrier", "driver"], status: "live", free: true, calculator: "distance",
    summary: "Estimate road distance, drive time and an indicative rate for a port-to-inland lane.",
    tagline: "How far, how long, roughly how much.",
    problem: "Planning a move starts with simple questions: how far is it, how long will the truck take, and what ballpark should we expect to pay.",
    before: ["Looking up distances on a map one by one", "Guessing drive times", "No ballpark rate to sanity-check a quote"],
    after: ["Pick an origin port and an inland destination", "See road distance and drive time", "An indicative rate for a quick sanity check"],
    how: [
      { title: "Pick the lane", desc: "Choose the origin port and inland destination." },
      { title: "See the estimate", desc: "Road distance and drive time, using a road factor and average speed." },
      { title: "Get the real price", desc: "Use Draygo's instant quote for a firm, itemised rate." },
    ],
    benefits: [
      { title: "Quick planning", desc: "Answer lane questions in seconds." },
      { title: "Sanity checks", desc: "Spot a quote that looks off." },
      { title: "Real routes in Draygo", desc: "Quotes on Draygo use actual route mileage for every leg." },
    ],
    related: ["instant-quotes", "live-tracking", "port-directory"],
  },
  {
    slug: "port-directory", title: "Port directory", icon: "anchor", category: "Free calculators", roles: ["shipper", "broker", "carrier"], status: "live", free: true, calculator: "ports",
    summary: "U.S. sea, rail and inland ports in one searchable list.",
    tagline: "Every port you move from, in one place.",
    problem: "Port and ramp information is spread across dozens of websites, which makes it slow to check where a move starts or whether a location is covered.",
    before: ["Searching several sites for port details", "Unsure whether a ramp is sea, rail or inland", "No single list to share with the team"],
    after: ["One searchable list of sea, rail and inland ports", "Search by name or state", "Filter by coast and type"],
    how: [
      { title: "Search", desc: "Type a port name or state." },
      { title: "Filter", desc: "Narrow by coast and port type." },
      { title: "Plan the move", desc: "Use the port as the origin for a quote in Draygo." },
    ],
    benefits: [
      { title: "One reference", desc: "No more hopping between websites." },
      { title: "Shared language", desc: "Everyone uses the same port names." },
      { title: "Terminal data in Draygo", desc: "Terminals on Draygo carry their drayage rates and congestion data." },
    ],
    related: ["terminal-directory", "distance-transit-calculator", "instant-quotes"],
  },
  {
    slug: "container-specs", title: "Container specs", icon: "container", category: "Free calculators", roles: ["shipper", "broker", "carrier", "driver"], status: "live", free: true, calculator: "containers",
    summary: "Interior dimensions, capacity and max payload for every common box.",
    tagline: "Know the box before you book it.",
    problem: "Booking the wrong container size or overloading a box causes rebooking, refused loads and overweight problems.",
    before: ["Looking up dimensions for each box type", "Guessing whether cargo will fit", "Overweight surprises at the scale"],
    after: ["Dimensions, capacity and payload side by side", "Standard, high-cube, reefer, open-top and flat-rack boxes", "A quick check before you book"],
    how: [
      { title: "Pick a container", desc: "Choose the box type you're considering." },
      { title: "Check the specs", desc: "Interior dimensions, cubic capacity and max payload." },
      { title: "Book with confidence", desc: "Post the job on Draygo with the right container." },
    ],
    benefits: [
      { title: "Right box first time", desc: "Avoid rebooking." },
      { title: "Stay legal", desc: "Check payload before the truck is loaded." },
      { title: "Fits every job", desc: "Draygo jobs and quotes use the same container types." },
    ],
    related: ["container-jobs", "instant-quotes", "unit-converter"],
  },
  {
    slug: "accessorial-guide", title: "Accessorial guide", icon: "receipt", category: "Free calculators", roles: ["shipper", "broker", "carrier"], status: "live", free: true, calculator: "accessorials",
    summary: "Every drayage fee explained in plain English, with typical ranges.",
    tagline: "Understand every line on a drayage invoice.",
    problem: "Drayage invoices are full of accessorial charges like chassis, pre-pull, storage and hazmat, and it's hard to know what's normal.",
    before: ["Unfamiliar fees on the invoice", "No idea what's a fair range", "Charges questioned after the fact"],
    after: ["Every common accessorial in plain English", "When it applies and a typical U.S. range", "Searchable in one place"],
    how: [
      { title: "Find the fee", desc: "Search or browse the list of accessorials." },
      { title: "Read what it means", desc: "What it is, when it hits, and a typical range." },
      { title: "Plan for it", desc: "Price likely accessorials into your quote." },
    ],
    benefits: [
      { title: "No surprises", desc: "Know which fees to expect." },
      { title: "Fair pricing", desc: "Spot charges outside the normal range." },
      { title: "Itemised in Draygo", desc: "Draygo quotes show every cost on its own line." },
    ],
    related: ["instant-quotes", "fuel-surcharge-calculator", "detention-tracking"],
  },
  {
    slug: "co2-calculator", title: "CO₂ emissions estimator", icon: "sparkle", category: "Free calculators", roles: ["shipper", "broker"], status: "live", free: true, calculator: "co2",
    summary: "Estimate the carbon footprint of a container move.",
    tagline: "Measure the footprint of every move.",
    problem: "Customers and sustainability teams increasingly ask for the emissions of each shipment, and most teams have no quick way to estimate them.",
    before: ["No emissions figure to share", "Unclear how rail or electric trucks compare", "Sustainability reporting done by guesswork"],
    after: ["Kilograms of CO₂ for a move, from distance and cargo weight", "Compare diesel truck, rail + dray and electric truck", "The cut vs. diesel and trees per year to offset"],
    how: [
      { title: "Enter the move", desc: "Distance in miles and cargo weight in tons." },
      { title: "Pick a mode", desc: "Diesel truck, rail + dray, or electric truck." },
      { title: "See the impact", desc: "kg of CO₂, the cut vs. diesel and trees per year to offset." },
    ],
    benefits: [
      { title: "Report with confidence", desc: "Give customers a figure, not a guess." },
      { title: "Choose greener options", desc: "See the impact of mode choices." },
      { title: "Plan better routes", desc: "Fewer empty miles means lower emissions." },
    ],
    related: ["empty-return-ai", "distance-transit-calculator", "analytics"],
  },
  {
    slug: "unit-converter", title: "Unit converter", icon: "calculator", category: "Free calculators", roles: ["shipper", "broker", "carrier", "driver"], status: "live", free: true, calculator: "converter",
    summary: "Convert weight, volume, distance, speed and more, instantly.",
    tagline: "Pounds to kilos, miles to kilometres, in a click.",
    problem: "International freight mixes metric and imperial units, and quick conversions interrupt work all day.",
    before: ["Searching the web for every conversion", "Mixing up pounds and kilograms", "Errors in weights and dimensions"],
    after: ["Pick a category and units", "Instant conversion as you type", "Weight, volume, length, speed and more"],
    how: [
      { title: "Pick a category", desc: "Weight, length, volume, speed and others." },
      { title: "Choose units", desc: "Select the from and to units." },
      { title: "Convert", desc: "The result updates as you type." },
    ],
    benefits: [
      { title: "Fewer errors", desc: "No mental math on weights." },
      { title: "Faster work", desc: "No more searching the web." },
      { title: "Always free", desc: "No account needed." },
    ],
    related: ["container-specs", "fuel-surcharge-calculator"],
  },

  // ── Coming soon ───────────────────────────────────────────────────────────
  {
    slug: "payments", title: "Invoicing & card payments", icon: "wallet", category: "Coming soon", roles: ["shipper", "broker", "carrier"], status: "soon",
    summary: "Invoices on delivery and secure card payments by Stripe.",
    tagline: "Get billed and pay in the same place you book.",
    problem: "Invoices are created by hand after delivery, chased by email and paid through separate systems, which slows down cash for everyone.",
    before: ["Invoices typed up after the POD arrives", "Chasing payment by email", "Reconciling payments across systems"],
    after: ["An invoice created automatically when you accept a bid", "Card payments processed securely by Stripe", "Invoices, payments and refunds in one ledger"],
    how: [
      { title: "Book a job", desc: "Accepting a bid creates the invoice." },
      { title: "Pay securely", desc: "Pay by card through Stripe, with saved payment methods." },
      { title: "Track it", desc: "Invoices, PDFs and transactions are kept on your account." },
    ],
    benefits: [
      { title: "Faster cash", desc: "No waiting for paperwork to create an invoice." },
      { title: "Less admin", desc: "Billing happens automatically." },
      { title: "Secure", desc: "Card data is handled by Stripe." },
    ],
    related: ["draypay-payouts", "job-documents"],
  },
  {
    slug: "draypay-payouts", title: "DrayPay carrier payouts", icon: "card", category: "Coming soon", roles: ["carrier"], status: "soon",
    summary: "Payouts for completed loads straight to the carrier's bank account.",
    tagline: "Get paid for the load without the long wait.",
    problem: "Carriers often wait weeks to be paid for a load, or give up a cut to factoring companies to get cash sooner.",
    before: ["Waiting weeks for payment", "Factoring fees eating into margins", "Chasing invoices"],
    after: ["Payouts for paid invoices sent to your bank account", "No factoring needed", "Payout status visible in the dashboard"],
    how: [
      { title: "Connect your bank", desc: "Set up payouts once through a secure Stripe account." },
      { title: "Deliver the load", desc: "The shipper's invoice is paid on the platform." },
      { title: "Get paid", desc: "Your share is transferred to your bank account." },
    ],
    benefits: [
      { title: "Better cash flow", desc: "Money arrives without long payment terms." },
      { title: "Keep your margin", desc: "No factoring fees." },
      { title: "Less chasing", desc: "Payouts happen automatically." },
    ],
    related: ["payments", "fleet-management"],
  },
  {
    slug: "in-app-chat", title: "In-app chat & masked calling", icon: "message", category: "Coming soon", roles: ["shipper", "broker", "carrier", "driver"], status: "soon",
    summary: "Message or call about a job without sharing personal numbers.",
    tagline: "Talk about the job, on the job.",
    problem: "Job conversations happen across personal phones and texts, so details get lost and personal numbers get shared widely.",
    before: ["Texts on personal phones", "Photos lost in chat apps", "Personal numbers passed around"],
    after: ["Chat tied to each job, with photos", "Read receipts and history", "Calls without revealing personal numbers"],
    how: [
      { title: "Open the job", desc: "Start a conversation with the driver or dispatch." },
      { title: "Share details", desc: "Send messages and photos such as seal or dock pictures." },
      { title: "Call if needed", desc: "Place a masked call that keeps numbers private." },
    ],
    benefits: [
      { title: "Context kept", desc: "Conversations live with the job." },
      { title: "Privacy", desc: "No personal numbers shared." },
      { title: "Faster fixes", desc: "Solve problems in real time." },
    ],
    related: ["live-tracking", "notifications"],
  },
  {
    slug: "empty-return-ai", title: "Empty Return AI", icon: "sparkle", category: "Coming soon", roles: ["carrier", "shipper"], status: "soon",
    summary: "Suggests where to return empties to cut miles and dwell time.",
    tagline: "Smarter empty returns.",
    problem: "Returning empty containers is wasted miles and waiting time, and the best return location isn't always obvious.",
    before: ["Defaulting to the same return location", "Long waits at busy terminals", "Unpaid empty miles"],
    after: ["Recommendations for where to return empties", "Fewer empty miles", "Less waiting at the gate"],
    how: [
      { title: "Container is empty", desc: "The job reaches the empty-return stage." },
      { title: "AI suggests", desc: "Draygo recommends return options based on location and conditions." },
      { title: "Choose and go", desc: "Pick the best option for the driver." },
    ],
    benefits: [
      { title: "Lower costs", desc: "Fewer wasted miles." },
      { title: "More turns", desc: "Less time waiting means more loads per day." },
      { title: "Lower emissions", desc: "Shorter empty trips." },
    ],
    related: ["terminal-appointments", "live-tracking"],
  },
  {
    slug: "per-diem-intelligence", title: "Per-diem intelligence", icon: "chart", category: "Coming soon", roles: ["shipper", "broker"], status: "soon",
    summary: "See per-diem exposure across your containers before it adds up.",
    tagline: "Catch per-diem before it becomes a bill.",
    problem: "Per-diem charges build up quietly on every container that's out too long, and you usually find out when the invoice arrives.",
    before: ["Per-diem discovered on the invoice", "No view across all containers", "Reactive, not proactive"],
    after: ["Per-diem exposure across your containers", "Early warning on containers at risk", "Data to act before charges grow"],
    how: [
      { title: "Containers tracked", desc: "Each container's out-time is followed." },
      { title: "Exposure calculated", desc: "Draygo estimates per-diem building up." },
      { title: "Act early", desc: "Prioritise returns that save the most." },
    ],
    benefits: [
      { title: "Lower charges", desc: "Return containers before costs climb." },
      { title: "Visibility", desc: "See risk across your whole operation." },
      { title: "Better planning", desc: "Prioritise the moves that matter." },
    ],
    related: ["demurrage-management", "analytics", "detention-tracking"],
  },
  {
    slug: "demurrage-management", title: "Demurrage management", icon: "clock", category: "Coming soon", roles: ["shipper", "broker"], status: "soon",
    summary: "Track free time and demurrage across every container.",
    tagline: "Never miss a last free day.",
    problem: "Missing a container's last free day at the terminal leads to demurrage charges that pile up daily.",
    before: ["Free-time dates tracked in spreadsheets", "Missed last free days", "Demurrage bills after the fact"],
    after: ["Free time and last free day tracked per container", "Alerts before demurrage starts", "Demurrage costs visible across containers"],
    how: [
      { title: "Container arrives", desc: "Free time starts at the terminal." },
      { title: "Draygo tracks it", desc: "Remaining free time is tracked for each container." },
      { title: "Move in time", desc: "Get alerted and book pickup before charges start." },
    ],
    benefits: [
      { title: "Avoid charges", desc: "Pick up before free time runs out." },
      { title: "Less tracking", desc: "No more spreadsheets of dates." },
      { title: "Clear costs", desc: "See demurrage exposure at a glance." },
    ],
    related: ["per-diem-intelligence", "driver-express", "terminal-appointments"],
  },
  {
    slug: "terminal-appointments", title: "Terminal appointments", icon: "calendar", category: "Coming soon", roles: ["carrier"], status: "soon",
    summary: "Book and manage terminal appointments for your trucks.",
    tagline: "Appointments managed alongside the job.",
    problem: "Terminal appointments are booked on separate portals, and a missed or mismatched appointment wastes a whole trip.",
    before: ["Logging into multiple terminal portals", "Appointments not linked to jobs", "Wasted trips from missed slots"],
    after: ["Appointments managed in Draygo", "Linked to the job and the driver", "Fewer missed slots"],
    how: [
      { title: "Plan the job", desc: "See the job's terminal and timing." },
      { title: "Book a slot", desc: "Manage the appointment alongside the job." },
      { title: "Driver informed", desc: "The appointment is visible to the assigned driver." },
    ],
    benefits: [
      { title: "Fewer wasted trips", desc: "Right truck, right slot." },
      { title: "One place", desc: "Less portal-hopping." },
      { title: "Better turns", desc: "Plan the day around confirmed slots." },
    ],
    related: ["terminal-directory", "empty-return-ai"],
  },
  {
    slug: "uiia-validation", title: "UIIA validation", icon: "badge", category: "Coming soon", roles: ["broker", "carrier"], status: "soon",
    summary: "Check a carrier's UIIA interchange status.",
    tagline: "Confirm interchange eligibility before you book.",
    problem: "A carrier without the right UIIA interchange agreement can be refused equipment at the terminal, which wastes a trip and delays the container.",
    before: ["Checking UIIA status manually", "Trucks refused equipment at the gate", "Delays discovered on the day"],
    after: ["UIIA status checked in Draygo", "Visible when vetting carriers", "Fewer surprises at the terminal"],
    how: [
      { title: "Carrier onboarded", desc: "Carrier details are on file." },
      { title: "UIIA checked", desc: "Interchange status is validated." },
      { title: "Book safely", desc: "See status before accepting a bid." },
    ],
    benefits: [
      { title: "No gate refusals", desc: "Know eligibility ahead of time." },
      { title: "Faster vetting", desc: "One more check in one place." },
      { title: "Reliable coverage", desc: "Book carriers who can pull the box." },
    ],
    related: ["mc-dot-verification", "carrier-packets"],
  },
  {
    slug: "carrier-packets", title: "Digital carrier packets", icon: "folder", category: "Coming soon", roles: ["broker", "carrier"], status: "soon",
    summary: "Collect and verify carrier onboarding documents online.",
    tagline: "Onboard carriers without the paperwork chase.",
    problem: "Onboarding a carrier means emailing W-9s, insurance certificates and agreements back and forth, which slows down the first load.",
    before: ["Emailing PDFs back and forth", "Missing documents discovered late", "Slow first loads with new carriers"],
    after: ["A digital packet carriers fill in once", "Authority checked as part of onboarding", "Documents stored with the carrier profile"],
    how: [
      { title: "Send the packet", desc: "Invite a carrier to complete onboarding." },
      { title: "Carrier submits", desc: "Documents and details are submitted online." },
      { title: "Verified", desc: "Authority is checked and the packet is stored." },
    ],
    benefits: [
      { title: "Faster onboarding", desc: "Get to the first load sooner." },
      { title: "Complete files", desc: "No missing documents." },
      { title: "Reusable", desc: "Carriers onboard once." },
    ],
    related: ["uiia-validation", "mc-dot-verification"],
  },
  {
    slug: "dray-eld", title: "Dray ELD", icon: "truck", category: "Coming soon", roles: ["carrier", "driver"], status: "soon",
    summary: "Hours-of-service logging built for drayage.",
    tagline: "HOS logging that understands port work.",
    problem: "Generic ELDs aren't built around drayage realities like terminal waits and short, frequent moves, and they sit apart from job data.",
    before: ["A separate ELD app from job tools", "Terminal waits that complicate logs", "Duplicate data entry"],
    after: ["Hours-of-service logging in the Draygo ecosystem", "Logs alongside job and stop data", "Built for short, frequent port moves"],
    how: [
      { title: "Driver logs in", desc: "HOS status is recorded through the day." },
      { title: "Jobs connect", desc: "Logs sit alongside job and stop events." },
      { title: "Review", desc: "Carriers review logs for compliance." },
    ],
    benefits: [
      { title: "One system", desc: "Fewer apps for drivers." },
      { title: "Compliance", desc: "HOS records in order." },
      { title: "Context", desc: "Logs tied to real jobs." },
    ],
    related: ["driver-compliance", "driver-app"],
  },
  {
    slug: "driver-compliance", title: "Driver compliance & training", icon: "shield", category: "Coming soon", roles: ["carrier", "driver"], status: "soon",
    summary: "Inspection reports, overtime tracking and CDL English training.",
    tagline: "Keep drivers compliant and road-ready.",
    problem: "Inspection reports, driver hours and English proficiency requirements are tracked on paper, if at all, and gaps show up during roadside checks.",
    before: ["Paper inspection reports", "Overtime tracked by hand", "No support for English proficiency requirements"],
    after: ["Digital inspection reports", "Overtime tracking", "CDL English training for drivers"],
    how: [
      { title: "Inspect", desc: "Drivers complete inspection reports digitally." },
      { title: "Track hours", desc: "Overtime is tracked automatically." },
      { title: "Train", desc: "Drivers build CDL English skills in-app." },
    ],
    benefits: [
      { title: "Fewer violations", desc: "Gaps found before roadside checks." },
      { title: "Better drivers", desc: "Training that supports your team." },
      { title: "Less paperwork", desc: "Records kept digitally." },
    ],
    related: ["dray-eld", "trucks-chassis"],
  },
  {
    slug: "expert-network", title: "Expert network", icon: "users", category: "Coming soon", roles: ["shipper", "broker", "carrier"], status: "soon",
    summary: "Book time with drayage, customs and compliance experts.",
    tagline: "Expert advice when you need it.",
    problem: "Customs questions, compliance changes or a complex move can stall a business that doesn't have an expert on staff.",
    before: ["Searching for the right consultant", "Expensive retainers", "Decisions made without advice"],
    after: ["Experts listed by specialty and region", "Book a session directly", "Advice tied to your operation"],
    how: [
      { title: "Find an expert", desc: "Browse experts by specialty and country." },
      { title: "Book a session", desc: "Pick a time that works." },
      { title: "Get advice", desc: "Meet and get answers for your situation." },
    ],
    benefits: [
      { title: "On-demand expertise", desc: "No retainer needed." },
      { title: "Better decisions", desc: "Talk to someone who knows." },
      { title: "Fast", desc: "Book in minutes." },
    ],
    related: ["help-center"],
  },
  {
    slug: "draychain-records", title: "DrayChain-verified records", icon: "lock", category: "Coming soon", roles: ["shipper", "broker", "carrier"], status: "soon",
    summary: "Tamper-evident job milestones and documents.",
    tagline: "Records nobody can quietly change.",
    problem: "When there's a dispute about a delivery time or a document, it's one party's records against another's.",
    before: ["Disputes over who changed what", "Documents that can be edited after the fact", "Slow, costly dispute resolution"],
    after: ["Job milestones and documents recorded as tamper-evident entries", "A verifiable history any party can check", "Disputes settled by the record"],
    how: [
      { title: "Milestone happens", desc: "A key event or document is created on the job." },
      { title: "Recorded on DrayChain", desc: "A tamper-evident entry is written." },
      { title: "Verify any time", desc: "Anyone on the job can verify the record." },
    ],
    benefits: [
      { title: "Fewer disputes", desc: "One record everyone trusts." },
      { title: "Integrity", desc: "Changes are evident." },
      { title: "Faster resolution", desc: "Evidence is already in place." },
    ],
    related: ["job-documents", "cargo-claims"],
  },
];

export const FEATURE_BY_SLUG: Record<string, FeatureDetail> = Object.fromEntries(FEATURES.map((f) => [f.slug, f]));
export const featureHref = (slug: string) => `/features/${slug}`;

/** Role-page feature titles (content/platform.ts) → detail page slugs. */
const TITLE_TO_SLUG: Record<string, string> = {
  "Instant quote calculator": "instant-quotes", "Branded PDF quotes": "pdf-quotes", "Post jobs one by one or in bulk": "container-jobs",
  "Bulk job upload": "container-jobs", "Driver Express": "driver-express", "Carrier bids": "carrier-bids", "Bids from verified carriers": "carrier-bids",
  "Bid on loads": "carrier-bids", "Container search": "container-search", "Live tracking & ETA": "live-tracking", "Live tracking to share": "live-tracking",
  "Tracking from the driver app": "live-tracking", "Location sharing": "live-tracking", "Geofence events": "geofence-events",
  "Automatic stop events": "geofence-events", "Detention clock": "detention-tracking", "Detention on record": "detention-tracking",
  "Job documents & timeline": "job-documents", "Documents & timeline": "job-documents", "POD & photos": "job-documents",
  "Shipping analytics": "analytics", "Cargo claims": "cargo-claims", "Load board": "load-board", "Live load board": "load-board",
  "MC / DOT verification": "mc-dot-verification", "KYB company verification": "kyb-verification",
  "Drivers, dispatchers & sub-carriers": "fleet-management", "Truck & chassis records": "trucks-chassis",
  "IFTA sticker records": "ifta-records", "1099 tax records": "tax-1099", "Fuel prices & tolls": "fuel-pricing",
  "Invoicing & payouts": "draypay-payouts", "Invoicing & card payments": "payments", "Driver app": "driver-app",
  "Job notifications": "notifications", "Terminal & vessel data": "terminal-directory", "Per-diem intelligence": "per-diem-intelligence",
  "Demurrage management": "demurrage-management", "UIIA validation": "uiia-validation", "Digital carrier packets": "carrier-packets",
  "In-app chat": "in-app-chat", "Chat with dispatch": "in-app-chat", "Terminal appointments": "terminal-appointments",
  "Empty Return AI": "empty-return-ai", "Dray ELD": "dray-eld", "Compliance & training": "driver-compliance",
};
export const hrefForTitle = (title: string) => (TITLE_TO_SLUG[title] ? featureHref(TITLE_TO_SLUG[title]) : undefined);
