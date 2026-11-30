// Public Draygo load board: GET /jobs without a token returns the board view
// (open approved loads, redacted: no contacts, references or drop-off street address).
export const DRAYGO_API_URL = (process.env.NEXT_PUBLIC_DRAYGO_API_URL || "https://api.draygo.io/api/v1").replace(/\/+$/, "");

// Shape of one item in GET /jobs (board view), see JobBoardViewDto in the API.
export type BoardJob = {
  id: string;
  jobNumber?: string;
  statusPlace?: string;
  updatedAt?: string | null;
  status: { value: string; label: string; color: string };
  jobStatus: string;
  jobType: string;
  loadType: string;
  tripType: string;
  postType: string | null;
  pickupDate: string | null;
  pickupTime: string | null;
  pickupState: string | null;
  pickupAddress: string | null;
  dropoffDate: string | null;
  dropoffTime: string | null;
  dropoffCity: string | null;
  dropoffState: string | null;
  grossWeight: number | null;
  urgentStatus: string | null;
  hazmatUnNumber: string | null;
  isOverweight: boolean;
  distance: string;
  finalEstimatedPriceBoard: string;
  stimatedDriverPay: string;
  originCoords: { lat: number; lng: number } | null;
  destinationCoords: { lat: number; lng: number } | null;
  createdAt: string | null;
};

type BoardPage = { data: BoardJob[]; nextCursor: string | null; hasMore: boolean; total: number | null };

// API load-board tabs (jobTab query param).
export type BoardTab = "all" | "import" | "export" | "refrigerated" | "flat_rack" | "hot_load" | "urgent_load" | "hazmat";

export type BoardQuery = { jobTab?: BoardTab; pickupDate?: string; cursor?: string; limit?: number };

// Same page size as the dashboard load board (apps/dashboard DEFAULT_LOAD_BOARD_LIMIT).
export const BOARD_PAGE_SIZE = 20;

// Same query as the dashboard's loadBoardApi.getJobs: scope=board plus only the filters that are set
// (default order: newest first).
export async function fetchBoardJobs(query: BoardQuery, signal?: AbortSignal): Promise<BoardPage> {
  // Same key order as the dashboard, so both send an identical URL.
  const params = new URLSearchParams({ scope: "board" });
  if (query.pickupDate) params.set("pickupDate", query.pickupDate);
  if (query.jobTab && query.jobTab !== "all") params.set("jobTab", query.jobTab);
  if (query.cursor) params.set("cursor", query.cursor);
  params.set("limit", String(Math.min(query.limit ?? BOARD_PAGE_SIZE, 100)));

  const res = await fetch(`${DRAYGO_API_URL}/jobs?${params}`, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Load board request failed (${res.status})`);
  const json = (await res.json()) as { data?: BoardPage };
  const page = json.data ?? { data: [], nextCursor: null, hasMore: false, total: 0 };
  rememberBoardJobs(page.data);
  return page;
}

// Same query as the dashboard's container-jobs table (containerJobsApi.getAll): no scope, newest first.
// Without a token the API answers it with the public board view, so the shape is BoardJob.
export async function fetchContainerJobs(query: { cursor?: string; limit?: number } = {}, signal?: AbortSignal): Promise<BoardPage> {
  const params = new URLSearchParams();
  if (query.cursor) params.set("cursor", query.cursor);
  params.set("limit", String(Math.min(query.limit ?? 50, 100)));
  params.set("sortBy", "createdAt");
  params.set("sortOrder", "desc");

  const res = await fetch(`${DRAYGO_API_URL}/jobs?${params}`, { signal, headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Jobs request failed (${res.status})`);
  const json = (await res.json()) as { data?: BoardPage };
  return json.data ?? { data: [], nextCursor: null, hasMore: false, total: 0 };
}

// What a load card and the map need.
export type BoardLoad = {
  id: string;
  ref: string;
  mode: string;
  equipment: string;
  origin: string;
  terminal: string;
  dest: string;
  miles: number;
  weight: string;
  rate: number;
  type: string;
  status: "hot" | "available";
  statusLabel: string;
  pickupDate: string;
  pickupTime: string;
  dropoffDate: string;
  dropoffTime: string;
  posted: string;
  coords: [number, number] | null;
};

const titleCase = (s: string) => s.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

function loadCategory(job: BoardJob): string {
  if (job.hazmatUnNumber || job.urgentStatus?.startsWith("danger")) return "hazmat";
  if (job.jobStatus === "reef" || job.urgentStatus === "snow") return "reefer";
  if (job.jobStatus === "flat_rack") return "flat";
  if (job.jobStatus === "tank") return "tank";
  return "dry";
}

function shortDate(iso: string | null): string {
  if (!iso) return "TBD";
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime()) ? "TBD" : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function postedAgo(iso: string | null): string {
  if (!iso) return "";
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)}h ago`;
  return `${Math.round(mins / (60 * 24))}d ago`;
}

export function toBoardLoad(job: BoardJob): BoardLoad {
  const driverPay = Number.parseFloat(job.stimatedDriverPay);
  const boardPrice = Number.parseFloat(job.finalEstimatedPriceBoard);
  const rate = driverPay > 0 ? driverPay : boardPrice > 0 ? boardPrice : 0;
  const miles = Math.round(Number.parseFloat(job.distance) || 0);
  const weight = job.grossWeight ? `${Math.round(job.grossWeight / 1000)}K` : "—";
  const dest = [job.dropoffCity, job.dropoffState].filter(Boolean).join(", ") || "—";
  const terminal = job.pickupAddress?.split(",")[0]?.trim() || "Pickup";

  return {
    id: job.id,
    ref: `#${job.id}`,
    mode: titleCase(job.jobType || "drayage"),
    equipment: titleCase(job.loadType || ""),
    origin: job.pickupState || "",
    terminal,
    dest,
    miles,
    weight,
    rate,
    type: loadCategory(job),
    status: job.postType === "post_express" ? "hot" : "available",
    statusLabel: job.status?.label ?? "",
    pickupDate: shortDate(job.pickupDate),
    pickupTime: job.pickupTime || "",
    dropoffDate: shortDate(job.dropoffDate ?? job.pickupDate),
    dropoffTime: job.dropoffTime || "",
    posted: postedAgo(job.createdAt),
    coords: job.originCoords ? [job.originCoords.lat, job.originCoords.lng] : null,
  };
}

// ------------------------------------------------------------------ one job (job tracking page)

// The board jobs seen in this tab, so /load-board/job can show a job the visitor clicked without
// another request (GET /jobs/:id needs a login; the board list is public).
const SEEN_KEY = "draygo.boardJobs.v1";
const SEEN_MAX = 300;

function readSeen(): Record<string, BoardJob> {
  try {
    return JSON.parse(sessionStorage.getItem(SEEN_KEY) || "{}") as Record<string, BoardJob>;
  } catch {
    return {};
  }
}

function rememberBoardJobs(jobs: BoardJob[]) {
  if (typeof window === "undefined" || !jobs.length) return;
  try {
    const seen = readSeen();
    for (const j of jobs) seen[String(j.id)] = j;
    const ids = Object.keys(seen);
    for (const id of ids.slice(0, Math.max(0, ids.length - SEEN_MAX))) delete seen[id];
    sessionStorage.setItem(SEEN_KEY, JSON.stringify(seen));
  } catch {
    // storage full or blocked: the job page looks the job up instead
  }
}

/**
 * The public board data for one job: from this tab's board pages, else by paging the public board
 * (newest first, a few pages at most). null when it is not on the board.
 */
export async function findBoardJob(id: string, signal?: AbortSignal): Promise<BoardJob | null> {
  const hit = typeof window === "undefined" ? undefined : readSeen()[id];
  if (hit) return hit;
  let cursor: string | undefined;
  for (let i = 0; i < 5; i++) {
    const page = await fetchBoardJobs({ cursor, limit: 100 }, signal);
    const found = page.data.find((j) => String(j.id) === id);
    if (found) return found;
    if (!page.hasMore || !page.nextCursor) break;
    cursor = page.nextCursor;
  }
  return null;
}
