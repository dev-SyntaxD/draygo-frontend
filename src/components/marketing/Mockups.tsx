import Link from "next/link";
import Icon, { type IconName } from "@/components/marketing/Icon";

// Illustrative product cards (light) for heroes and content sections. Figures are samples, labelled as such;
// the line items mirror the real quote formula (apps/api quote-calculator).

const card = "mk-light rounded-2xl p-6 w-full max-w-[400px] ml-auto";
const cardStyle = { background: "#ffffff", border: "1px solid rgba(11,18,32,0.1)" } as const;

function SampleTag() {
  return <span className="rounded-full px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-white/50 border border-white/15">Sample</span>;
}

export function QuoteMock({ color = "#fc0b05" }: { color?: string }) {
  const lines: [string, string][] = [
    ["Linehaul · 58 mi round trip", "$412.00"],
    ["Fuel surcharge", "$74.16"],
    ["Terminal drayage rate", "$185.00"],
    ["Tolls", "$18.40"],
    ["Chassis · 2 days × $50", "$100.00"],
  ];
  return (
    <div className={card} style={cardStyle}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-[0.14em] text-white/45">Instant quote · 40&apos; dry · Round trip</div>
          <div className="mt-1 text-[15px] font-bold">Port of Long Beach → Ontario, CA</div>
        </div>
        <SampleTag />
      </div>
      <div className="mt-5">
        {lines.map(([k, v]) => (
          <div key={k} className="flex justify-between py-2.5 border-b border-white/[0.07] text-[13px]">
            <span className="text-white/60">{k}</span><span className="font-semibold text-white/90 tabular-nums">{v}</span>
          </div>
        ))}
      </div>
      <div className="flex items-end justify-between pt-4">
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/45">All-in total</span>
        <span className="text-[30px] font-black tracking-tight tabular-nums">$789.56</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 text-[12.5px] font-bold">
        <div className="on-color rounded-lg py-2.5 text-center" style={{ background: color }}>Post this job</div>
        <div className="rounded-lg py-2.5 text-center border border-white/20 text-white/85">Export PDF</div>
      </div>
    </div>
  );
}

/** What goes into every quote: the real price lines of the quote calculator, no sample figures. */
export function QuoteLinesCard({ color = "#fc0b05" }: { color?: string }) {
  const lines: { icon: IconName; title: string; sub: string }[] = [
    { icon: "route", title: "Mileage on every leg", sub: "Routed truck miles, one-way or round trip" },
    { icon: "fuel", title: "Fuel and fuel surcharge", sub: "Diesel at the state's current price" },
    { icon: "building", title: "Terminal drayage rate", sub: "The pickup terminal's own rate" },
    { icon: "receipt", title: "Tolls", sub: "Every toll plaza on the route" },
    { icon: "truck", title: "Chassis, layover and overweight", sub: "Added when the move needs them" },
    { icon: "list", title: "Accessorial charges", sub: "Extra stops, storage, diversions and more" },
  ];
  return (
    <div className={card} style={cardStyle}>
      <div className="text-[10px] uppercase tracking-[0.14em] text-white/45">On every Draygo quote</div>
      <div className="mt-1 text-[17px] font-bold">An itemised price, line by line</div>
      <ul className="mt-4">
        {lines.map((l) => (
          <li key={l.title} className="flex items-center gap-3 border-b border-white/[0.07] py-2.5 last:border-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ background: `${color}14`, color }}>
              <Icon name={l.icon} size={17} />
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-semibold text-white/90">{l.title}</span>
              <span className="block text-[12px] text-white/55">{l.sub}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-4 grid grid-cols-2 gap-2 text-[12px]">
        <div className="rounded-lg border border-white/15 px-3 py-2">
          <div className="font-bold text-white/90">Load Board price</div>
          <div className="text-white/55">Post it to carriers</div>
        </div>
        <div className="rounded-lg border border-white/15 px-3 py-2">
          <div className="font-bold text-white/90">Driver Express price</div>
          <div className="text-white/55">Book a driver directly</div>
        </div>
      </div>
      <Link href="/instant-quote" className="on-color mt-4 flex items-center justify-center gap-2 rounded-lg py-2.5 text-[13px] font-bold transition hover:brightness-110" style={{ background: color }}>
        Get an instant quote <Icon name="arrow" size={14} strokeWidth={2.5} />
      </Link>
    </div>
  );
}

export function TrackingMock({ color = "#00a5e7" }: { color?: string }) {
  const events = [
    { t: "08:12", label: "Arrived at pickup", sub: "LBCT, Long Beach", done: true },
    { t: "08:47", label: "Departed pickup", sub: "Container MSCU 482916-3 loaded", done: true },
    { t: "09:58", label: "Arrived at delivery", sub: "Detention clock started", done: true, live: true },
    { t: "ETA", label: "Empty return", sub: "LBCT, Long Beach", done: false },
  ];
  return (
    <div className={card} style={cardStyle}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-[0.14em] text-white/45">Job DR-10482 · Live tracking</div>
          <div className="mt-1 text-[15px] font-bold">At delivery · 34 min on site</div>
        </div>
        <SampleTag />
      </div>
      <div className="mt-5 rounded-xl h-24 relative overflow-hidden" style={{ background: "linear-gradient(135deg, #eef3fa, #f7f9fc)", border: "1px solid rgba(11,18,32,0.08)" }}>
        <svg viewBox="0 0 300 90" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <path d="M20 70 C 80 60, 110 20, 170 30 S 250 60, 280 22" fill="none" stroke={color} strokeWidth="3" strokeDasharray="0" opacity="0.9" />
          <circle cx="20" cy="70" r="5" fill="#0b1220" /><circle cx="280" cy="22" r="6" fill={color} /><circle cx="280" cy="22" r="12" fill={color} opacity="0.25" />
        </svg>
      </div>
      <ol className="mt-5 space-y-3.5">
        {events.map((e) => (
          <li key={e.label} className="flex gap-3">
            <span className="mt-1 h-2.5 w-2.5 rounded-full shrink-0" style={{ background: e.done ? color : "rgba(11,18,32,0.15)", boxShadow: e.live ? `0 0 0 4px ${color}33` : undefined }} />
            <div className="flex-1 min-w-0">
              <div className="flex justify-between gap-2 text-[13px]"><span className={e.done ? "font-semibold" : "text-white/50"}>{e.label}</span><span className="text-white/40 tabular-nums">{e.t}</span></div>
              <div className="text-[12px] text-white/45 truncate">{e.sub}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function LoadBoardMock({ color = "#27b30a" }: { color?: string }) {
  const loads = [
    { lane: "Port of Savannah → Atlanta, GA", meta: "40' HC · 42,000 lb · 248 mi", type: "Drayage" },
    { lane: "Port Houston → Dallas, TX", meta: "20' Reefer · 38,500 lb · 240 mi", type: "Express" },
    { lane: "Port Newark → Edison, NJ", meta: "40' Dry · 31,200 lb · 22 mi", type: "Drayage" },
  ];
  return (
    <div className={card} style={cardStyle}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-[0.14em] text-white/45">Load board</div>
          <div className="mt-1 text-[15px] font-bold">Loads matching your lanes</div>
        </div>
        <SampleTag />
      </div>
      <div className="mt-5 space-y-3">
        {loads.map((l) => (
          <div key={l.lane} className="rounded-xl p-4" style={{ background: "#f7f9fc", border: "1px solid rgba(11,18,32,0.08)" }}>
            <div className="flex justify-between gap-2">
              <div className="text-[13.5px] font-semibold">{l.lane}</div>
              <span className="text-[10px] font-bold uppercase rounded px-1.5 py-0.5 h-fit" style={l.type === "Express" ? { background: "rgba(245,158,11,0.15)", color: "#f59e0b" } : { background: `${color}22`, color }}>{l.type}</span>
            </div>
            <div className="mt-1 text-[12px] text-white/50">{l.meta}</div>
            <div className="mt-3 flex justify-end"><span className="on-color text-[12px] font-bold rounded-md px-3 py-1.5" style={{ background: color }}>Place bid</span></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DispatchBoardMock({ color = "#f5b800" }: { color?: string }) {
  const jobs = [
    { box: "MSCU 418226-1", lane: "APM Elizabeth → Secaucus, NJ", driver: "R. Alvarez", status: "At pickup", live: true },
    { box: "TGHU 771204-5", lane: "Maher Terminal → Edison, NJ", driver: "K. Patel", status: "En route · ETA 14 min", live: true },
    { box: "CMAU 552019-8", lane: "Port Newark → Carteret, NJ", driver: null, status: "Driver Express", live: false },
  ];
  return (
    <div className={card} style={cardStyle}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-[0.14em] text-white/45">Dispatch board</div>
          <div className="mt-1 text-[15px] font-bold">Today&apos;s port jobs</div>
        </div>
        <SampleTag />
      </div>
      <div className="mt-5 space-y-3">
        {jobs.map((j) => (
          <div key={j.box} className="rounded-xl p-4" style={{ background: "#f7f9fc", border: "1px solid rgba(11,18,32,0.08)" }}>
            <div className="flex justify-between gap-2">
              <div className="text-[13.5px] font-semibold">{j.box}</div>
              <span className="text-[10px] font-bold uppercase rounded px-1.5 py-0.5 h-fit flex items-center gap-1" style={j.live ? { background: "rgba(39,179,10,0.12)", color: "#1f8f08" } : { background: `${color}26`, color: "#8a6700" }}>
                {j.live && <span className="h-1.5 w-1.5 rounded-full" style={{ background: "#27b30a" }} />}{j.status}
              </span>
            </div>
            <div className="mt-1 text-[12px] text-white/50">{j.lane}</div>
            <div className="mt-3 flex items-center justify-between">
              {j.driver
                ? <span className="flex items-center gap-1.5 text-[12px] font-medium text-white/70"><Icon name="truck" size={14} />{j.driver}</span>
                : <span className="text-[12px] text-white/45">No driver yet</span>}
              {!j.driver && <span className="text-[12px] font-bold rounded-md px-3 py-1.5" style={{ background: color, color: "#08192b" }}>Assign driver</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DriverJobMock({ color = "#65a30d" }: { color?: string }) {
  return (
    <div className="mk-light ml-auto w-[290px] rounded-[36px] p-3" style={{ background: "#e8edf4", border: "1px solid rgba(11,18,32,0.1)" }}>
      <div className="rounded-[28px] overflow-hidden" style={{ background: "#ffffff" }}>
        <div className="px-5 pt-5 pb-4">
          <div className="flex justify-between items-center"><span className="text-[10px] uppercase tracking-[0.14em] text-white/45">Current job</span><SampleTag /></div>
          <div className="mt-2 text-[17px] font-bold">TGHU 771204-5</div>
          <div className="text-[12px] text-white/50">40&apos; Dry · Round trip</div>
        </div>
        <div className="px-5 space-y-3">
          {[["Pickup", "APM Terminals, Elizabeth NJ", true], ["Delivery", "Warehouse 14, Secaucus NJ", false], ["Empty return", "APM Terminals", false]].map(([k, v, done]) => (
            <div key={k as string} className="flex gap-3 items-start">
              <span className="mt-1 h-6 w-6 rounded-full flex items-center justify-center shrink-0" style={{ background: done ? color : "rgba(11,18,32,0.08)", color: "#08192b" }}>{done && <Icon name="check" size={14} strokeWidth={3} />}</span>
              <div><div className="text-[11px] uppercase tracking-[0.1em] text-white/45">{k as string}</div><div className="text-[13px] font-medium">{v as string}</div></div>
            </div>
          ))}
        </div>
        <div className="p-5 mt-2 grid grid-cols-2 gap-2 text-[12px] font-bold">
          <div className="rounded-xl py-3 text-center flex items-center justify-center gap-1.5" style={{ background: color, color: "#08192b" }}><Icon name="camera" size={15} />Upload POD</div>
          <div className="rounded-xl py-3 text-center border border-white/15 text-white/80 flex items-center justify-center gap-1.5"><Icon name="file" size={15} />Job details</div>
        </div>
      </div>
    </div>
  );
}

export function AiMock({ color = "#e84898" }: { color?: string }) {
  const suggestions = [
    { title: "Match · MSCU 482916-3", detail: "Apex Dray · 94% lane fit · 12 mi away", action: "Assign" },
    { title: "Empty return", detail: "YTI Terminal · ~18 min wait vs 55 at LBCT", action: "Use" },
    { title: "Alert · free time", detail: "TGHU 771204-5 · last free day tomorrow 17:00", action: "View" },
  ];
  return (
    <div className={card} style={cardStyle}>
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-[0.14em] text-white/45">Draygo AI · Suggestions</div>
          <div className="mt-1 text-[15px] font-bold">Today&apos;s recommendations</div>
        </div>
        <SampleTag />
      </div>
      <ul className="mt-5 space-y-3">
        {suggestions.map((s) => (
          <li key={s.title} className="rounded-xl px-3.5 py-3" style={{ background: `${color}0f`, border: `1px solid ${color}28` }}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[13px] font-bold">
                  <span style={{ color }}><Icon name="sparkle" size={14} /></span>
                  {s.title}
                </div>
                <div className="mt-1 text-[12.5px] text-white/55 leading-snug">{s.detail}</div>
              </div>
              <span className="shrink-0 rounded-md px-2.5 py-1 text-[11px] font-bold" style={{ background: color, color: "#fff" }}>{s.action}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
