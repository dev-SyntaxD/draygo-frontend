// Demo quote model for the public quote calculator page. The real quote (live diesel, routed
// mileage, tolls, county and region rates) is calculated by the Draygo API for signed-in users;
// this gives a realistic estimate with the same line items as the dashboard's quote breakdown.
import type { LatLng } from "./demo-data";

export interface QuoteTerminal {
  id: string;
  name: string;
  place: string;
  type: "port" | "rail";
  at: LatLng;
  region: "east" | "west" | "gulf" | "south";
}

export const QUOTE_TERMINALS: QuoteTerminal[] = [
  { id: "apm-elizabeth", name: "APM Terminals Elizabeth", place: "Elizabeth, NJ", type: "port", at: [-74.15, 40.67], region: "east" },
  { id: "maher", name: "Maher Terminals", place: "Elizabeth, NJ", type: "port", at: [-74.16, 40.68], region: "east" },
  { id: "pnct", name: "Port Newark Container Terminal", place: "Newark, NJ", type: "port", at: [-74.14, 40.69], region: "east" },
  { id: "gct-bayonne", name: "GCT Bayonne", place: "Bayonne, NJ", type: "port", at: [-74.08, 40.66], region: "east" },
  { id: "apm-pier-400", name: "APM Terminals Pier 400", place: "Los Angeles, CA", type: "port", at: [-118.26, 33.74], region: "west" },
  { id: "lbct", name: "Long Beach Container Terminal", place: "Long Beach, CA", type: "port", at: [-118.21, 33.76], region: "west" },
  { id: "bayport", name: "Bayport Container Terminal", place: "Houston, TX", type: "port", at: [-95.02, 29.61], region: "gulf" },
  { id: "garden-city", name: "Garden City Terminal", place: "Savannah, GA", type: "port", at: [-81.14, 32.13], region: "south" },
  { id: "nit", name: "Norfolk International Terminals", place: "Norfolk, VA", type: "port", at: [-76.32, 36.89], region: "east" },
  { id: "bnsf-chicago", name: "BNSF Logistics Park Chicago", place: "Elwood, IL", type: "rail", at: [-88.14, 41.42], region: "east" },
];

/** Cities we can place an address in (demo geocoder: matches the city name in the address). */
export const CITIES: [string, LatLng, string][] = [
  ["edison", [-74.41, 40.52], "NJ"], ["secaucus", [-74.06, 40.79], "NJ"], ["carteret", [-74.23, 40.58], "NJ"],
  ["cranbury", [-74.51, 40.31], "NJ"], ["newark", [-74.17, 40.74], "NJ"], ["jersey city", [-74.08, 40.73], "NJ"],
  ["allentown", [-75.49, 40.6], "PA"], ["philadelphia", [-75.17, 39.95], "PA"], ["harrisburg", [-76.88, 40.27], "PA"],
  ["new york", [-74.0, 40.71], "NY"], ["brooklyn", [-73.95, 40.68], "NY"], ["bronx", [-73.87, 40.84], "NY"],
  ["baltimore", [-76.61, 39.29], "MD"], ["richmond", [-77.44, 37.54], "VA"], ["norfolk", [-76.29, 36.85], "VA"],
  ["ontario", [-117.65, 34.06], "CA"], ["riverside", [-117.4, 33.95], "CA"], ["fontana", [-117.44, 34.09], "CA"],
  ["rancho cucamonga", [-117.59, 34.11], "CA"], ["los angeles", [-118.24, 34.05], "CA"], ["long beach", [-118.19, 33.77], "CA"],
  ["san bernardino", [-117.29, 34.11], "CA"], ["tolleson", [-112.26, 33.45], "AZ"], ["phoenix", [-112.07, 33.45], "AZ"],
  ["las vegas", [-115.14, 36.17], "NV"], ["houston", [-95.37, 29.76], "TX"], ["dallas", [-96.8, 32.78], "TX"],
  ["san antonio", [-98.49, 29.42], "TX"], ["austin", [-97.74, 30.27], "TX"], ["savannah", [-81.1, 32.08], "GA"],
  ["atlanta", [-84.39, 33.75], "GA"], ["charlotte", [-80.84, 35.23], "NC"], ["chicago", [-87.63, 41.88], "IL"],
  ["joliet", [-88.08, 41.53], "IL"], ["indianapolis", [-86.16, 39.77], "IN"], ["columbus", [-82.99, 39.96], "OH"],
];

export function geocodeAddress(address: string): { at: LatLng; city: string; state: string } | null {
  const a = address.toLowerCase();
  const hit = [...CITIES].sort((x, y) => y[0].length - x[0].length).find(([name]) => a.includes(name));
  return hit ? { at: hit[1], city: hit[0].replace(/\b\w/g, (c) => c.toUpperCase()), state: hit[2] } : null;
}

export const CITY_EXAMPLES = ["240 Industrial Ave, Edison NJ 08817", "4500 E Airport Dr, Ontario CA 91761", "9601 W Buckeye Rd, Tolleson AZ 85353"];

/** Road miles from straight-line distance (typical detour factor for drayage lanes). */
export function roadMiles(a: LatLng, b: LatLng): number {
  const R = 3958.8, rad = (v: number) => (v * Math.PI) / 180;
  const dLat = rad(b[1] - a[1]), dLon = rad(b[0] - a[0]);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2;
  return Math.max(5, Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(x))) * 1.22));
}

/** A gentle curve between two points, so the map route does not look like a ruler line. */
export function routeBetween(a: LatLng, b: LatLng): LatLng[] {
  const mid = (t: number, bend: number): LatLng => [
    a[0] + (b[0] - a[0]) * t + (b[1] - a[1]) * bend,
    a[1] + (b[1] - a[1]) * t - (b[0] - a[0]) * bend,
  ];
  return [a, mid(0.3, 0.04), mid(0.6, 0.05), mid(0.85, 0.025), b];
}

export type ShipmentType = "import" | "export" | "empty" | "street_turn" | "port_to_port";
export type TripType = "oneway" | "round";
export type SurchargeMode = "percent" | "per_mile";

export const SHIPMENT_TYPES: [ShipmentType, string][] = [
  ["import", "Import"], ["export", "Export"], ["empty", "Empty"], ["street_turn", "Street turn"], ["port_to_port", "Port to port"],
];
export const CONTAINER_TYPES: [string, string, number][] = [
  ["20dry", "20' Dry", 0.92], ["40dry", "40' Dry", 1], ["40hc", "40' High Cube", 1.04], ["45hc", "45' High Cube", 1.1],
  ["40rf", "40' Reefer", 1.18], ["40ot", "40' Open Top", 1.1], ["40fr", "40' Flat Rack", 1.12],
];
export const WEIGHTS: [string, string, number][] = [
  ["light", "Up to 20,000 lb", 0], ["mid", "20,000 - 36,000 lb", 0], ["heavy", "36,000 - 44,000 lb", 175], ["over", "Over 44,000 lb (overweight)", 350],
];
export const ACCESSORIALS: [string, string, number][] = [
  ["prepull", "Pre-pull", 150], ["storage", "Yard storage (1 day)", 60], ["hazmat", "Hazmat", 250], ["layover", "Layover", 200], ["drop", "Drop and pick", 120],
];

export const DEMO_DIESEL = 3.89; // $/gal, demo value
const FSC_PERCENT = 0.32;

export interface QuoteInput {
  shipmentType: ShipmentType;
  terminal: QuoteTerminal;
  destination: { at: LatLng; city: string; state: string };
  containerType: string;
  weight: string;
  tripType: TripType;
  surcharge: SurchargeMode;
  accessorials: string[];
}

export interface QuoteLine { label: string; amount: number; note?: string }

export function calculateQuote(q: QuoteInput) {
  const oneWay = roadMiles(q.terminal.at, q.destination.at);
  const miles = q.tripType === "round" ? oneWay * 2 : oneWay;
  const cont = CONTAINER_TYPES.find(([k]) => k === q.containerType)?.[2] ?? 1;
  const typeFactor = q.shipmentType === "empty" ? 0.8 : q.shipmentType === "street_turn" ? 0.9 : 1;
  const drayage = Math.max(325, Math.round((185 + miles * 3.05) * cont * typeFactor));
  const fuel = q.surcharge === "percent" ? Math.round(drayage * FSC_PERCENT) : Math.round(miles * 0.68);
  const terminalRate = q.terminal.type === "rail" ? 75 : 95;
  const chassisDays = oneWay > 180 ? 3 : oneWay > 60 ? 2 : 1;
  const chassis = chassisDays * 45;
  const forwardTolls = Math.round(oneWay * (q.terminal.region === "east" ? 0.24 : 0.12));
  const returnTolls = q.tripType === "round" ? forwardTolls : 0;
  const overweight = WEIGHTS.find(([k]) => k === q.weight)?.[2] ?? 0;
  const region = q.terminal.region === "west" || q.terminal.region === "east" ? 75 : 40;
  const extras = ACCESSORIALS.filter(([k]) => q.accessorials.includes(k));

  const lines: QuoteLine[] = [
    { label: "Drayage Fee", amount: drayage, note: `${miles} mi ${q.tripType === "round" ? "round trip" : "one way"}` },
    { label: "Fuel Surcharge", amount: fuel, note: q.surcharge === "percent" ? `${Math.round(FSC_PERCENT * 100)}% of drayage` : "$0.68 per mile" },
    { label: "Terminal Rate", amount: terminalRate, note: q.terminal.name },
    { label: "Chassis Charges", amount: chassis, note: `${chassisDays} day${chassisDays > 1 ? "s" : ""} × $45` },
    { label: "Forward Tolls", amount: forwardTolls },
    ...(returnTolls ? [{ label: "Return Tolls", amount: returnTolls }] : []),
    ...(overweight ? [{ label: "Overweight", amount: overweight }] : []),
    { label: "Region Surcharge", amount: region, note: q.terminal.place },
    ...extras.map(([, label, amount]) => ({ label, amount })),
  ];
  const subtotal = lines.reduce((s, l) => s + l.amount, 0);
  return { oneWay, miles, lines, subtotal, total: subtotal, diesel: DEMO_DIESEL, route: routeBetween(q.terminal.at, q.destination.at) };
}
