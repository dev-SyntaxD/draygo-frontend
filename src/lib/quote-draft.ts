// Hands a quote from the home page form to the quote calculator on /instant-quote.
// The home form saves what the visitor chose; the calculator takes it once (after sign-in),
// fills its own fields and runs the quote. Names travel with IDs so the calculator can find
// the real record when the visitor was not signed in on the home page (no IDs available then).
export type DraftShipmentType = "import" | "export" | "empty" | "street_turn" | "port_to_port";

export interface QuoteDraft {
  shipmentType: DraftShipmentType;
  tripType: "one" | "round";
  terminalType: { id?: string; name: string } | null;
  terminal: { id?: string; name: string; latitude?: number; longitude?: number } | null;
  address: { label: string; latitude?: number; longitude?: number; state?: string; zipcode?: string } | null;
  containerType: { id?: string; name: string } | null;
  /** Weight option id of the calculator (WEIGHT_OPTIONS: "20" = 20K lb). */
  weightId: string | null;
  accessorialIds: string[];
  createdAt: number;
}

const KEY = "draygo.quoteDraft.v1";
const MAX_AGE_MS = 30 * 60_000;

export function saveQuoteDraft(draft: Omit<QuoteDraft, "createdAt">) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...draft, createdAt: Date.now() }));
  } catch {
    // storage blocked: the calculator simply starts empty
  }
}

/** Returns the draft once (it is removed), or null when there is none or it is stale. */
export function takeQuoteDraft(): QuoteDraft | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    sessionStorage.removeItem(KEY);
    const d = JSON.parse(raw) as QuoteDraft;
    return Date.now() - d.createdAt < MAX_AGE_MS ? d : null;
  } catch {
    return null;
  }
}

/** Reads the draft without removing it (e.g. to show that one is waiting). */
export function peekQuoteDraft(): QuoteDraft | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    const d = raw ? (JSON.parse(raw) as QuoteDraft) : null;
    return d && Date.now() - d.createdAt < MAX_AGE_MS ? d : null;
  } catch {
    return null;
  }
}
