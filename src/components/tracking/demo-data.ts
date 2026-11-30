// Demo data for the public tracking pages. The website is a static export with no Draygo login,
// so these pages show realistic sample results (always labelled "Demo data"); live tracking runs
// in the Draygo app and dashboard. A given input always gives the same result.

export type LatLng = [number, number]; // [lon, lat] (d3-geo order)

/** Small stable hash, so the same input picks the same scenario. */
function hash(text: string): number {
  let h = 2166136261;
  for (const ch of text.trim().toUpperCase()) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return Math.abs(h);
}
const pick = <T,>(list: T[], key: string): T => list[hash(key) % list.length];

// ------------------------------------------------------------------ container

/** ISO 6346: 4 letters (owner + category) and 7 digits, e.g. MSCU1182734. */
export const CONTAINER_RE = /^[A-Z]{4}\d{7}$/;
export const normalizeContainer = (v: string) => v.replace(/[\s-]/g, "").toUpperCase();

/** ISO 6346 letter values: A=10, B=12 … Z=38 (counting up from 10, skipping multiples of 11). */
const ISO_LETTER: Record<string, number> = (() => {
  const map: Record<string, number> = {};
  let v = 10;
  for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    if (v % 11 === 0) v++;
    map[ch] = v++;
  }
  return map;
})();

/**
 * Checks a container number (ISO 6346): format and check digit, the same check the Draygo
 * API does. Returns null when valid, else a message for the visitor.
 */
export function containerNumberProblem(raw: string): string | null {
  const n = normalizeContainer(raw);
  if (!CONTAINER_RE.test(n)) return "Enter a container number: 4 letters and 7 digits, e.g. MSCU1182734.";
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = n[i];
    const v = i < 4 ? ISO_LETTER[ch] : Number(ch);
    sum += v * 2 ** i;
  }
  const check = (sum % 11) % 10;
  return check === Number(n[10]) ? null : `The check digit does not match: this number should end in ${check}.`;
}

export interface ContainerDemo {
  number: string;
  status: "On the road" | "At terminal" | "Delivered";
  phase: string;
  etaLabel: string;
  etaSub: string;
  from: { label: string; short: string; at: LatLng };
  to: { label: string; short: string; at: LatLng };
  progress: number; // 0..1
  driver: string;
  truck: string;
  position: string;
  gpsAgo: string;
  speedMph: number;
  coveredMi: number;
  outGate: string;
  sizeType: string;
  carrier: string;
  vessel: string;
  weightLbs: number;
  route: LatLng[];
}

const CONTAINER_LANES = [
  {
    from: { label: "LA Pier 400 · USLAX", short: "LA PIER 400 · USLAX", at: [-118.26, 33.74] as LatLng },
    to: { label: "Tolleson DC · AZ", short: "TOLLESON DC · AZ", at: [-112.26, 33.45] as LatLng },
    route: [[-118.26, 33.74], [-117.9, 34.0], [-117.3, 34.05], [-116.55, 33.85], [-115.6, 33.72], [-114.6, 33.6], [-113.4, 33.5], [-112.26, 33.45]] as LatLng[],
    miles: 369, position: "I-10 E near Palm Springs, CA", highway: "I-10 E",
  },
  {
    from: { label: "APM Elizabeth · USEWR", short: "APM ELIZABETH · USEWR", at: [-74.15, 40.67] as LatLng },
    to: { label: "Allentown DC · PA", short: "ALLENTOWN DC · PA", at: [-75.49, 40.6] as LatLng },
    route: [[-74.15, 40.67], [-74.4, 40.62], [-74.75, 40.6], [-75.1, 40.62], [-75.49, 40.6]] as LatLng[],
    miles: 82, position: "I-78 W near Clinton, NJ", highway: "I-78 W",
  },
  {
    from: { label: "Bayport · USHOU", short: "BAYPORT · USHOU", at: [-95.02, 29.61] as LatLng },
    to: { label: "Dallas DC · TX", short: "DALLAS DC · TX", at: [-96.8, 32.78] as LatLng },
    route: [[-95.02, 29.61], [-95.37, 29.76], [-95.6, 30.4], [-96.1, 31.3], [-96.5, 32.1], [-96.8, 32.78]] as LatLng[],
    miles: 268, position: "I-45 N near Huntsville, TX", highway: "I-45 N",
  },
];
const DRIVERS = ["Miguel R.", "Daniel K.", "Ana P.", "Marcus T.", "Priya S."];
const SIZES = ["40' High Cube", "40' Dry", "20' Dry", "45' High Cube"];
const CARRIERS = ["MSC", "Maersk", "CMA CGM", "Hapag-Lloyd", "ONE"];

export function containerDemo(raw: string): ContainerDemo {
  const number = normalizeContainer(raw);
  const lane = pick(CONTAINER_LANES, number);
  const progress = 0.35 + (hash(number + "p") % 40) / 100; // 35-75 %
  const covered = Math.round(lane.miles * progress);
  const minutesLeft = Math.round(((lane.miles - covered) / 58) * 60);
  const eta = new Date(Date.now() + minutesLeft * 60_000);
  return {
    number,
    status: "On the road",
    phase: `Delivering · ${lane.to.label.split(" · ")[0]}`,
    etaLabel: eta.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
    etaSub: `Today · ${Math.floor(minutesLeft / 60)} h ${minutesLeft % 60} min · ${lane.miles - covered} mi to go`,
    from: lane.from,
    to: lane.to,
    progress,
    driver: pick(DRIVERS, number + "d"),
    truck: `DG-${1000 + (hash(number + "t") % 9000)}`,
    position: lane.position,
    gpsAgo: `${1 + (hash(number + "g") % 4)} min ago`,
    speedMph: 54 + (hash(number + "s") % 12),
    coveredMi: covered,
    outGate: new Date(Date.now() - (covered / 58) * 3_600_000 - 25 * 60_000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
    sizeType: pick(SIZES, number + "z"),
    carrier: pick(CARRIERS, number.slice(0, 4)),
    vessel: pick(["MSC AURORA", "MAERSK KENTUCKY", "CMA CGM TIGRIS", "ONE HARMONY"], number + "v"),
    weightLbs: 18000 + (hash(number + "w") % 24) * 1000,
    route: lane.route,
  };
}

// ------------------------------------------------------------------ vessel

export const IMO_RE = /^(IMO\s*)?\d{7}$/i;

export interface VesselDemo {
  name: string;
  imo: string;
  type: string;
  flag: string;
  voyage: string;
  status: "Under way" | "At anchor" | "Moored";
  nextPort: string;
  eta: string;
  etaSub: string;
  from: { label: string; at: LatLng };
  to: { label: string; at: LatLng };
  progress: number;
  speedKn: number;
  course: number;
  draughtM: number;
  lastAisMin: number;
  route: LatLng[];
  containers: { number: string; detail: string }[];
}

const VESSEL_LANES = [
  {
    from: { label: "Shanghai · CNSHA", at: [121.8, 31.2] as LatLng },
    to: { label: "Los Angeles · USLAX", at: [-118.26, 33.74] as LatLng },
    nextPort: "Los Angeles", totalNm: 5700, terminal: "APM Terminals Pier 400",
  },
  {
    from: { label: "Rotterdam · NLRTM", at: [4.05, 51.95] as LatLng },
    to: { label: "New York / New Jersey · USNYC", at: [-74.1, 40.65] as LatLng },
    nextPort: "New York / New Jersey", totalNm: 3450, terminal: "APM Terminals Elizabeth",
  },
  {
    from: { label: "Busan · KRPUS", at: [129.05, 35.1] as LatLng },
    to: { label: "Seattle · USSEA", at: [-122.36, 47.58] as LatLng },
    nextPort: "Seattle", totalNm: 4600, terminal: "Terminal 18",
  },
];
const VESSEL_NAMES = ["MSC AURORA", "MAERSK KENTUCKY", "CMA CGM TIGRIS", "ONE HARMONY", "EVER GIVEN", "HMM ALGECIRAS"];

export function vesselDemo(raw: string): VesselDemo {
  const input = raw.trim().toUpperCase();
  const isImo = IMO_RE.test(input);
  const imo = isImo ? input.replace(/\D/g, "") : String(9_000_000 + (hash(input) % 999_999));
  const name = isImo ? pick(VESSEL_NAMES, imo) : input;
  const lane = pick(VESSEL_LANES, name);
  const progress = 0.45 + (hash(name + "p") % 35) / 100;
  const speed = 15 + (hash(name + "s") % 60) / 10;
  const nmLeft = Math.round(lane.totalNm * (1 - progress));
  const hoursLeft = nmLeft / speed;
  const eta = new Date(Date.now() + hoursLeft * 3_600_000);
  const owner = name.startsWith("MAERSK") ? "MAEU" : name.startsWith("CMA") ? "CMAU" : name.startsWith("ONE") ? "ONEU" : "MSCU";
  return {
    name,
    imo,
    type: "Container ship",
    flag: pick(["Panama", "Liberia", "Marshall Islands", "Malta"], name + "f"),
    voyage: `${100 + (hash(name + "v") % 899)}${lane.from.at[0] > 0 ? "E" : "W"}`,
    status: "Under way",
    nextPort: lane.nextPort,
    eta: eta.toLocaleDateString([], { month: "short", day: "numeric" }),
    etaSub: `${Math.floor(hoursLeft / 24)} d ${Math.round(hoursLeft % 24)} h · ${nmLeft.toLocaleString()} nm to go`,
    from: lane.from,
    to: lane.to,
    progress,
    speedKn: Math.round(speed * 10) / 10,
    course: 60 + (hash(name + "c") % 80),
    draughtM: 12 + (hash(name + "d") % 30) / 10,
    lastAisMin: 2 + (hash(name + "a") % 14),
    route: [lane.from.at, lane.to.at],
    containers: [
      { number: `${owner}${String(7_000_000 + (hash(name + "1") % 999_999)).padStart(7, "0")}`, detail: `40' High Cube · on board · discharge ${lane.terminal}` },
      { number: `${owner}${String(3_000_000 + (hash(name + "2") % 999_999)).padStart(7, "0")}`, detail: `20' Dry · on board · discharge ${lane.terminal}` },
    ],
  };
}

// ------------------------------------------------------------------ terminal

export interface TerminalDemo {
  name: string;
  port: string;
  state: string;
  trucksInside: number;
  gateMoves: number;
  truckTurnMin: number;
  yardFullPct: number;
}

export const TERMINAL_SUGGESTIONS = [
  "APM Terminals", "Maher Terminals", "Port Newark Container Terminal", "GCT Bayonne",
  "APM Terminals Pier 400", "Long Beach Container Terminal", "Bayport Container Terminal",
  "Garden City Terminal", "Norfolk International Terminals",
];

export function terminalDemo(raw: string): TerminalDemo {
  const name = raw.trim() || "APM Terminals";
  return {
    name,
    port: "Port Elizabeth",
    state: "NJ",
    trucksInside: 8 + (hash(name) % 10),
    gateMoves: 280 + (hash(name + "g") % 140),
    truckTurnMin: 35 + (hash(name + "t") % 30),
    yardFullPct: 45 + (hash(name + "y") % 35),
  };
}

// ------------------------------------------------------------------ dashboard-style extras

const ADDRESSES: Record<string, { pickup: string; dropoff: string }> = {
  "TOLLESON DC · AZ": { pickup: "APM Terminals Pier 400, 2500 Navy Way, Terminal Island, CA 90731", dropoff: "9601 W Buckeye Rd, Tolleson, AZ 85353" },
  "ALLENTOWN DC · PA": { pickup: "APM Terminals Elizabeth, 5080 McLester St, Elizabeth, NJ 07201", dropoff: "7355 William Ave, Allentown, PA 18106" },
  "DALLAS DC · TX": { pickup: "Bayport Container Terminal, 12619 Port Rd, Seabrook, TX 77586", dropoff: "4545 Mountain Creek Pkwy, Dallas, TX 75236" },
};

/** Job-level data the dashboard's container job tracking page shows. */
export function containerJobDemo(c: ContainerDemo) {
  const h = (k: string) => hash(c.number + k);
  const at = (minutesAgo: number) => {
    const d = new Date(Date.now() - minutesAgo * 60_000);
    return d.toLocaleString("en-US", { month: "short", day: "2-digit" }).toUpperCase() + " · " +
      d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
  };
  const drivenMin = Math.round((c.coveredMi / 58) * 60);
  const addr = ADDRESSES[c.to.short] ?? { pickup: c.from.label, dropoff: c.to.label };
  // Truck position along the route (same point the map shows).
  const seg = c.route.length - 1;
  const f = c.progress * seg;
  const i = Math.min(seg - 1, Math.floor(f));
  const k = f - i;
  const lon = c.route[i][0] + (c.route[i + 1][0] - c.route[i][0]) * k;
  const lat = c.route[i][1] + (c.route[i + 1][1] - c.route[i][1]) * k;
  const today = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return {
    jobNumber: `DRA-${5000 + (h("j") % 900)}`,
    times: {
      booked: at(drivenMin + 60 * 26),
      assigned: at(drivenMin + 60 * 20),
      enRoute: at(drivenMin + 95),
      arrivedPickup: at(drivenMin + 70),
      pickedUp: at(drivenMin + 25),
    },
    bookedBy: pick(["Nelson Builder", "Sarah Lee", "Omar Haddad", "Grace Kim"], c.number + "b"),
    carrierCompany: pick(["Coastline Drayage LLC", "Gateway Haulers", "Pier Runner Logistics", "Blue Lane Transport"], c.number + "c"),
    device: `Draygo driver app · ${c.driver.split(" ")[0]}`,
    lat,
    lon,
    pickupAddress: addr.pickup,
    dropoffAddress: addr.dropoff,
    pickupDate: `${today} 06:00`,
    dropoffDate: `${today} ${c.etaLabel}`,
    distanceMi: Math.round(c.coveredMi / Math.max(0.01, c.progress)),
    loadType: "Import · Loaded",
    remainingMi: Math.round(c.coveredMi / Math.max(0.01, c.progress)) - c.coveredMi,
  };
}

/** Vessel-level data the dashboard's vessel tracking page shows. */
export function vesselDetailDemo(v: VesselDemo) {
  const h = (k: string) => hash(v.name + k);
  const stamp = (hoursAgo: number) => {
    const d = new Date(Date.now() - hoursAgo * 3_600_000);
    return d.toLocaleString("en-US", { month: "short", day: "2-digit" }).toUpperCase() + " · " +
      d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false });
  };
  const sailedH = Math.round(((v.progress * 5000) / v.speedKn));
  return {
    mmsi: String(3_50_000_000 + (h("m") % 9_999_999)),
    events: [
      { title: "Tracking started", detail: `First AIS position from ${v.from.label}`, at: stamp(sailedH + 30), color: "#94a3b8" },
      { title: "Moored at berth", detail: v.from.label, at: stamp(sailedH + 26), color: "#0ea5e9" },
      { title: "Underway", detail: `Left ${v.from.label.split(" · ")[0]} at ${v.speedKn} kn`, at: stamp(sailedH), color: "#22c55e" },
      { title: "Destination set", detail: v.to.label, at: stamp(sailedH - 1), color: "#a855f7" },
      { title: "ETA updated", detail: `ETA ${v.eta}`, at: stamp(3), color: "#a855f7" },
    ],
    trackPoints: 180 + (h("t") % 120),
    jobs: v.containers.map((c, i) => ({ jobNumber: `DRA-${5100 + (h("j" + i) % 800)}`, container: c.number, status: "On vessel" })),
  };
}

// ------------------------------------------------------------------ terminal list

export interface TerminalRow {
  id: string;
  name: string;
  code: string;
  port: string;
  operator: string;
  city: string;
  state: string;
  status: boolean;
  timeZone: string;
  has3d: boolean;
}

/** Major US container terminals (public information); demo list for the website. */
export const TERMINALS: TerminalRow[] = [
  { id: "apm-elizabeth", name: "APM Terminals Elizabeth", code: "APM", port: "Port Elizabeth", operator: "APM Terminals", city: "Elizabeth", state: "NJ", status: true, timeZone: "America/New_York", has3d: true },
  { id: "maher", name: "Maher Terminals", code: "MAHER", port: "Port Elizabeth", operator: "Maher Terminals", city: "Elizabeth", state: "NJ", status: true, timeZone: "America/New_York", has3d: false },
  { id: "pnct", name: "Port Newark Container Terminal", code: "PNCT", port: "Port Newark", operator: "PNCT", city: "Newark", state: "NJ", status: true, timeZone: "America/New_York", has3d: false },
  { id: "gct-bayonne", name: "GCT Bayonne", code: "GCTB", port: "Port of NY/NJ", operator: "GCT USA", city: "Bayonne", state: "NJ", status: true, timeZone: "America/New_York", has3d: false },
  { id: "apm-pier-400", name: "APM Terminals Pier 400", code: "PIER400", port: "Port of Los Angeles", operator: "APM Terminals", city: "Los Angeles", state: "CA", status: true, timeZone: "America/Los_Angeles", has3d: false },
  { id: "lbct", name: "Long Beach Container Terminal", code: "LBCT", port: "Port of Long Beach", operator: "LBCT", city: "Long Beach", state: "CA", status: true, timeZone: "America/Los_Angeles", has3d: false },
  { id: "bayport", name: "Bayport Container Terminal", code: "BCT", port: "Port Houston", operator: "Port Houston", city: "Seabrook", state: "TX", status: true, timeZone: "America/Chicago", has3d: false },
  { id: "garden-city", name: "Garden City Terminal", code: "GCT", port: "Port of Savannah", operator: "Georgia Ports Authority", city: "Savannah", state: "GA", status: true, timeZone: "America/New_York", has3d: false },
  { id: "nit", name: "Norfolk International Terminals", code: "NIT", port: "Port of Virginia", operator: "Virginia International Terminals", city: "Norfolk", state: "VA", status: true, timeZone: "America/New_York", has3d: false },
  { id: "seagirt", name: "Seagirt Marine Terminal", code: "SMT", port: "Port of Baltimore", operator: "Ports America Chesapeake", city: "Baltimore", state: "MD", status: true, timeZone: "America/New_York", has3d: false },
];

/** Finds a terminal by id or (part of) its name / code / port. */
export function findTerminal(query: string): TerminalRow | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  return TERMINALS.find((t) => t.id === q)
    ?? TERMINALS.find((t) => t.name.toLowerCase() === q)
    ?? TERMINALS.find((t) => [t.name, t.code, t.port, t.operator, t.city].some((f) => f.toLowerCase().includes(q)))
    ?? null;
}
