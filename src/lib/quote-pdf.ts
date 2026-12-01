/**
 * Draygo copy of the DrayageRate quote PDF (drayagerate-service apps/web/src/lib/estimate-pdf.ts),
 * same layout, rebranded (Draygo logo, red accent, draygo.net). Built from the live Draygo quote:
 *   Page 1 — quote summary (lane, total, cost summary)
 *   Page 2 — cost details (fuel, tolls, drayage & fees, accessorials, diesel sensitivity, terms)
 * Rendered as fixed A4 frames off-screen and rasterised with html2pdf.js.
 */
import { CONTACT_EMAIL, asset } from "@/lib/site";

const siteConfig = { domain: "draygo.net", contact: { email: CONTACT_EMAIL } };

/** Same shapes as DrayageRate's EstimatePayload / QuoteResponse (filled from the calculator). */
export type EstimatePayload = {
  refId: string;
  labels: {
    shipmentType: string;
    terminalType: string;
    terminal: string;
    destination: string;
    containerType: string;
    weight: string;
    tripType: string;
  };
};

export type QuoteResponse = {
  pricing: {
    distanceMiles: number;
    gallons: number;
    durationSeconds: number;
    milesPerGallon: number;
    gasPrice: number;
    fuelCost: number;
    surchargePercent: number;
    fuelSurcharge: number;
    drayagePrice: number;
    drayageTerminal: number;
    drayageCounty: number;
    drayageRegion: number;
    portCongestion: number;
    overweight: number;
    chassis: number;
    layover: number;
    prePull: number;
    smartContractFee: number;
    forwardTolls: number;
    returnTolls: number;
    tollsCash: number;
    tollsTransponder: number;
    subtotal: number;
    accessorialTotal: number;
    accessorials: { id: string; name: string; amount: number }[];
    loadBoardTotal: number;
    driverExpressTotal: number;
  };
  route: {
    tollStops: { id: string; name: string; lat: number; lng: number; cash: number; transponder: number }[];
  };
  weather: { current?: { temp: number; condition: string } } | null;
};

export type Offer = "board" | "express";

const NAVY = "#0b1020";
const NAVY_2 = "#14213d";
const BLUE = "#fc0b05"; // Draygo red (DrayageRate blue in the original)
const BLUE_SOFT = "#60a5fa";
const BAR_BLUE = "#2563eb";
const RED = "#dc2626";
const AMBER = "#d97706";
const GREEN = "#059669";
const SLATE = "#94a3b8";

/** A4 at 96dpi, full bleed (0 margins). */
const PAGE_W = 794;
const PAGE_H = 1122;
const MAX_SUMMARY_ACCESSORIALS = 4;
const MAX_PLAZAS = 8;

const usd = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(n);
const pct = (part: number, whole: number) => (whole ? `${((part / whole) * 100).toFixed(1)}%` : "0.0%");
const fmtDate = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Letter/number badge as SVG: html2canvas mis-centres text inside small HTML boxes. */
const badge = (label: string, color: string, size: number, round: boolean) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="flex-shrink:0;display:block"><rect width="${size}" height="${size}" rx="${round ? size / 2 : 5}" fill="${color}"/><text x="50%" y="50%" dy=".35em" text-anchor="middle" font-size="${Math.round(size * 0.48)}" font-weight="800" fill="#fff" font-family="Inter,system-ui,sans-serif">${label}</text></svg>`;

const bar = (fraction: number, color: string) =>
  `<div class="bar"><div style="width:${Math.max(0, Math.min(100, fraction * 100)).toFixed(1)}%;background:${color}"></div></div>`;

type Plaza = { name: string; lat: number; lng: number; cash: number; count: number };

/* ------------------------------------------------------------------ report */

export function buildEstimateReportHtml(
  payload: EstimatePayload,
  quote: QuoteResponse,
  offer: Offer,
  origin: string,
  /** Put the diesel table + terms on their own page (decided by measuring, see downloadEstimatePdf). */
  splitDetails = false,
) {
  const p = quote.pricing;
  const L = payload.labels;
  const issued = new Date();
  const validUntil = new Date(issued.getTime() + 30 * 86_400_000);

  const total = offer === "board" ? p.loadBoardTotal : p.driverExpressTotal;
  const offerName = offer === "board" ? "Load Board" : "Driver Express";
  const addOn = Math.max(0, total - p.subtotal - p.accessorialTotal);
  const miles = p.distanceMiles;
  const perMile = miles ? total / miles : 0;
  const mpg = p.milesPerGallon || 6;
  const minutes = Math.round(p.durationSeconds / 60);
  const driveTime = minutes ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : "—";

  const tolls = p.forwardTolls + p.returnTolls;
  const fuelBlock = p.fuelCost + p.fuelSurcharge;
  const otherFees = p.overweight + p.prePull + p.layover + p.smartContractFee;
  const residual = p.subtotal - (p.drayagePrice + fuelBlock + tolls + p.chassis + p.portCongestion + otherFees);
  const costSubtotal = p.subtotal + p.accessorialTotal;
  const transponderSave = Math.max(0, p.tollsCash - p.tollsTransponder);

  const plazas: Plaza[] = (() => {
    const seen = new Map<string, Plaza>();
    for (const t of quote.route.tollStops) {
      const key = `${t.name}|${t.lat.toFixed(4)}|${t.lng.toFixed(4)}`;
      const hit = seen.get(key);
      if (hit) hit.count += 1;
      else seen.set(key, { name: t.name, lat: t.lat, lng: t.lng, cash: t.cash, count: 1 });
    }
    return [...seen.values()];
  })();

  const weather = quote.weather?.current;

  /* ---- cost summary rows (page 1) */
  type SumRow = { n?: number; label: string; detail?: string; amount: number; color: string; child?: boolean; strong?: boolean };
  const accShown = p.accessorials.slice(0, MAX_SUMMARY_ACCESSORIALS);
  const accHidden = p.accessorials.slice(MAX_SUMMARY_ACCESSORIALS);
  const rows: SumRow[] = [
    { label: "Drayage", detail: "Terminal + county + region", amount: p.drayagePrice, color: BAR_BLUE },
    { label: "Base fuel", detail: `${p.gallons.toFixed(2)} gal × $${p.gasPrice.toFixed(3)}`, amount: p.fuelCost, color: RED },
    { label: `Fuel surcharge · ${p.surchargePercent.toFixed(1)}%`, amount: p.fuelSurcharge, color: "#f87171", child: true },
    { label: "Tolls", detail: p.returnTolls ? "Forward + return" : "Forward", amount: tolls, color: AMBER },
    { label: "Chassis fee", amount: p.chassis, color: BLUE_SOFT },
    { label: "Port / terminal fees", detail: "Port congestion", amount: p.portCongestion, color: BLUE_SOFT },
    ...(otherFees >= 0.01 ? [{ label: "Other fees", detail: "Overweight, pre-pull, layover, contract", amount: otherFees, color: BLUE_SOFT }] : []),
    ...(Math.abs(residual) >= 0.01 ? [{ label: "Other charges", amount: residual, color: SLATE }] : []),
    ...accShown.map((a) => ({ label: a.name, detail: "Accessorial", amount: a.amount, color: SLATE })),
    ...(accHidden.length
      ? [{ label: `+${accHidden.length} more accessorials`, amount: accHidden.reduce((s, a) => s + a.amount, 0), color: SLATE }]
      : []),
  ];
  let n = 0;
  for (const r of rows) if (!r.child) r.n = ++n;
  const maxRow = Math.max(...rows.map((r) => r.amount), addOn, 1);
  // Page 1 is a fixed A4 frame: 7 rows fit with the Next steps panel; longer quotes tighten the
  // table, and very long ones drop the panel (its contact details are also in the footer).
  const extraRows = Math.max(0, rows.length - 7);
  const compactTable = extraRows >= 2;
  const showNextSteps = extraRows <= 2;

  const sumRow = (r: SumRow) => `
    <tr${r.child ? ' class="child"' : ""}>
      <td class="num">${r.n ?? ""}</td>
      <td><div class="rl">${esc(r.label)}</div>${r.detail ? `<div class="rd">${esc(r.detail)}</div>` : ""}</td>
      <td class="share">${bar(r.amount / maxRow, r.color)}</td>
      <td class="r pc">${pct(r.amount, total)}</td>
      <td class="r amt">${usd(r.amount)}</td>
    </tr>`;

  /* ---- diesel sensitivity (page 2): scale Draygo's own fuel figures, FSC % held */
  const steps = [-0.5, 0, 0.5].map((dlt) => +(p.gasPrice + dlt).toFixed(3)).filter((x) => x > 0.5);
  const sens = steps.map((price) => {
    const ratio = p.gasPrice ? price / p.gasPrice : 1;
    const block = fuelBlock * ratio;
    const t = total - fuelBlock + block;
    return { price, block, total: t, diff: t - total, current: Math.abs(price - p.gasPrice) < 0.0005 };
  });

  const needsPage3 = splitDetails;
  const pageCount = needsPage3 ? 3 : 2;
  const footer = (page: number) => `
    <div class="pfoot">
      <div><b>Draygo</b> · ${esc(siteConfig.domain)} · ${esc(siteConfig.contact.email)}</div>
      <div>Quote ${esc(payload.refId)} · Page ${page} of ${pageCount}</div>
    </div>`;

  const kv = (k: string, v: string) => `<div class="kv"><div class="k">${esc(k)}</div><div class="v">${v}</div></div>`;

  /* ================================================================ PAGE 1 */
  const page1 = `
  <section class="page">
    <header class="band">
      <img src="${origin}${asset("/logo-draygo.png")}" alt="Draygo" class="logo" />
      <div class="band-right">
        <div class="doc">Drayage Rate Quote</div>
        <div class="band-meta">
          <span><i>Quote</i>${esc(payload.refId)}</span>
          <span><i>Issued</i>${fmtDate(issued)}</span>
          <span><i>Valid until</i>${fmtDate(validUntil)}</span>
        </div>
      </div>
    </header>

    <div class="body">
      <div class="card lane">
        <div class="lane-row">
          <div class="stop">${badge("A", BLUE, 24, true)}<div><div class="k">Pickup · ${esc(L.terminalType || "Drayage")}</div><div class="stop-v">${esc(L.terminal)}</div></div></div>
          <div class="leg">
            <div class="leg-line"></div>
            <div class="leg-txt">${miles.toFixed(1)} mi · ${driveTime}<br/>${esc(L.tripType)}</div>
          </div>
          <div class="stop">${badge("B", BAR_BLUE, 24, true)}<div><div class="k">Delivery</div><div class="stop-v">${esc(L.destination)}</div></div></div>
        </div>
        <div class="chips">
          ${[L.shipmentType, L.containerType, L.weight].map((c) => `<span>${esc(c)}</span>`).join("")}
          ${weather ? `<span>${Math.round(weather.temp)}° ${esc(weather.condition)}</span>` : ""}
          ${plazas.length ? `<span>${plazas.length} toll plaza${plazas.length === 1 ? "" : "s"}</span>` : ""}
        </div>
      </div>

      <div class="hero">
        <div class="hero-main">
          <div class="eyebrow light">All-in drayage rate · ${offerName}</div>
          <div class="hero-total">${usd(total)}</div>
          <div class="hero-sub">Includes drayage, fuel &amp; surcharge, tolls, chassis, fees and selected accessorials</div>
        </div>
        <div class="hero-side">
          <div class="permile"><b>$${perMile.toFixed(2)}</b><span>per mile</span></div>
        </div>
        <div class="offers">
          ${(
            [
              ["board", "Load Board", p.loadBoardTotal, "Posted to carriers"],
              ["express", "Driver Express", p.driverExpressTotal, "Priority driver match"],
            ] as const
          )
            .map(
              ([key, name, value, note]) => `
            <div class="offer${key === offer ? " on" : ""}">
              <div class="offer-top"><span>${name}</span>${key === offer ? "<em>Selected</em>" : ""}</div>
              <div class="offer-v">${usd(value)}</div>
              <div class="offer-n">${note}${miles ? ` · $${(value / miles).toFixed(2)}/mi` : ""}</div>
            </div>`,
            )
            .join("")}
        </div>
      </div>

      <div class="metrics">
        ${kv("Distance", `${miles.toFixed(1)} mi`)}
        ${kv("Drive time", driveTime)}
        ${kv("Fuel", `${p.gallons.toFixed(2)} gal`)}
        ${kv("Diesel", `$${p.gasPrice.toFixed(3)}/gal`)}
        ${kv("FSC", `${p.surchargePercent.toFixed(1)}%`)}
        ${kv("Tolls", usd(tolls))}
      </div>

      <div class="card table-card">
        <div class="table-head"><div class="eyebrow">Full cost summary</div><div class="tag">${offerName}</div></div>
        <table class="sum${compactTable ? " compact" : ""}">
          <thead><tr><th class="num">#</th><th>Component</th><th>Share</th><th class="r">% of rate</th><th class="r">Amount</th></tr></thead>
          <tbody>
            ${rows.map(sumRow).join("")}
            <tr class="sub"><td></td><td colspan="2">Cost subtotal <span>(before matching fee)</span></td><td class="r pc">${pct(costSubtotal, total)}</td><td class="r amt">${usd(costSubtotal)}</td></tr>
            ${addOn >= 0.01 ? sumRow({ n: n + 1, label: `${offerName} fee`, detail: offer === "board" ? "Load board matching" : "Draygo assigns the driver", amount: addOn, color: GREEN }) : ""}
            <tr class="tot"><td></td><td colspan="2">Total all-in drayage rate</td><td class="r pc">100%</td><td class="r amt">${usd(total)}</td></tr>
          </tbody>
        </table>
      </div>

      ${showNextSteps ? `<div class="next">
        <div>
          <div class="eyebrow">Next steps</div>
          <div class="next-t">Ready to move this load?</div>
          <div class="next-d">Book the ${offerName} rate or run a live quote with your exact appointment times in the Draygo calculator. This quote is valid until ${fmtDate(validUntil)}.</div>
        </div>
        <div class="next-c">
          <div><span>Quote</span><b>${esc(payload.refId)}</b></div>
          <div><span>Web</span><b>${esc(siteConfig.domain)}</b></div>
          <div><span>Email</span><b>${esc(siteConfig.contact.email)}</b></div>
        </div>
      </div>` : ""}
    </div>
    ${footer(1)}
  </section>`;

  /* ================================================================ PAGE 2 (+3) */
  const plazaRows = plazas.slice(0, MAX_PLAZAS);
  const plazaMore = plazas.length - plazaRows.length;
  const line = (k: string, v: string, cls = "") => `<div class="ln ${cls}"><span>${k}</span><b>${v}</b></div>`;
  const feesTotal = p.chassis + p.portCongestion + otherFees;
  const secHead = (num: number, color: string, title: string, amount?: number) =>
    `<div class="sec-h">${badge(String(num), color, 18, false)}${title}${amount !== undefined ? `<b>${usd(amount)}</b>` : ""}</div>`;
  const detailsBand = (title: string) => `
    <header class="band slim">
      <img src="${origin}${asset("/logo-draygo.png")}" alt="Draygo" class="logo sm" />
      <div class="band-right"><div class="doc sm">${title}</div><div class="band-meta"><span>${esc(L.terminal)} → ${esc(L.destination.split(",")[0])}</span></div></div>
    </header>`;

  const fuelSection = `
      ${secHead(1, RED, "Fuel calculation", fuelBlock)}
      <div class="card fuel">
        <div class="fuel-f">
          <div class="eyebrow">Formula</div>
          <div class="eq">Gallons = Miles ÷ MPG<br/>Base fuel = Gallons × Diesel<br/>FSC = Base fuel × FSC %</div>
        </div>
        <div class="fuel-c">
          ${line("Gallons", `${miles.toFixed(2)} ÷ ${mpg} = ${p.gallons.toFixed(3)} gal`)}
          ${line("Base fuel", `${p.gallons.toFixed(3)} × $${p.gasPrice.toFixed(3)} = ${usd(p.fuelCost)}`)}
          ${line(`Fuel surcharge (${p.surchargePercent.toFixed(1)}%)`, usd(p.fuelSurcharge))}
          ${line("Total fuel", usd(fuelBlock), "strong")}
        </div>
      </div>`;

  const tollSection = `
      ${secHead(2, AMBER, "Tolls", tolls)}
      <div class="card">
        ${
          plazas.length
            ? `<table class="mini"><thead><tr><th>Toll plaza</th><th class="r">Crossings</th><th class="r">Cash / plate</th><th class="r">Subtotal</th></tr></thead><tbody>
                ${plazaRows.map((t) => `<tr><td>${esc(t.name)}</td><td class="r">${t.count}</td><td class="r">${usd(t.cash)}</td><td class="r">${usd(t.cash * t.count)}</td></tr>`).join("")}
                ${plazaMore > 0 ? `<tr><td colspan="4" class="muted">+${plazaMore} more plazas included in the total</td></tr>` : ""}
              </tbody></table>`
            : `<div class="muted">No tolls on the routed path for this lane.</div>`
        }
        <div class="toll-sum">
          <div><span>Forward leg</span><b>${usd(p.forwardTolls)}</b></div>
          <div><span>Return leg</span><b>${usd(p.returnTolls)}</b></div>
          <div class="hl"><span>Total · cash / plate</span><b>${usd(tolls)}</b></div>
        </div>
        ${transponderSave > 0 ? `<div class="note green">With a transponder (E-ZPass / ETC) tolls are <b>${usd(p.tollsTransponder)}</b> — you save <b>${usd(transponderSave)}</b>.</div>` : ""}
      </div>`;

  const chargesSection = `
      <div class="pair">
        <div class="col">
          ${secHead(3, BAR_BLUE, "Drayage", p.drayagePrice)}
          <div class="card fill">
            ${line("Terminal rate", usd(p.drayageTerminal))}
            ${line("County drayage", usd(p.drayageCounty))}
            ${line("Region add-on", usd(p.drayageRegion))}
            ${line("Drayage total", usd(p.drayagePrice), "strong")}
          </div>
        </div>
        <div class="col">
          ${secHead(4, BLUE_SOFT, "Chassis &amp; fees", feesTotal)}
          <div class="card fill">
            ${line("Chassis", usd(p.chassis))}
            ${line("Port congestion", usd(p.portCongestion))}
            ${line(
              `Other fees${otherFees ? ` <i>(${[p.overweight ? "overweight" : "", p.prePull ? "pre-pull" : "", p.layover ? "layover" : "", p.smartContractFee ? "contract" : ""].filter(Boolean).join(", ")})</i>` : ""}`,
              usd(otherFees),
            )}
            ${line("Fees total", usd(feesTotal), "strong")}
          </div>
        </div>
      </div>`;

  const accessorialSection = `
      ${secHead(5, SLATE, `Accessorial charges${p.accessorials.length ? ` · ${p.accessorials.length}` : ""}`, p.accessorialTotal)}
      <div class="card">
        ${
          p.accessorials.length
            ? `<div class="acc-grid${p.accessorials.length <= 3 ? " one" : ""}">${p.accessorials
                .map((a) => `<div class="acc"><span class="acc-n">${esc(a.name)}</span><b>${usd(a.amount)}</b></div>`)
                .join("")}</div>`
            : `<div class="muted">No accessorial charges selected.</div>`
        }
        ${p.accessorials.length ? line("Accessorials total", usd(p.accessorialTotal), "strong") : ""}
      </div>`;

  const dieselSection = `
      ${secHead(6, GREEN, "How diesel price moves this rate")}
      <div class="card">
        <table class="mini">
          <thead><tr><th>Diesel $/gal</th><th class="r">Fuel + FSC</th><th class="r">Total rate</th><th class="r">Change</th></tr></thead>
          <tbody>
            ${sens
              .map(
                (x) => `<tr${x.current ? ' class="cur"' : ""}><td>$${x.price.toFixed(3)}${x.current ? " <em>this quote</em>" : ""}</td><td class="r">${usd(x.block)}</td><td class="r">${usd(x.total)}</td><td class="r" style="color:${x.current ? "#0f172a" : x.diff < 0 ? GREEN : RED}">${x.current ? "—" : `${x.diff < 0 ? "−" : "+"}${usd(Math.abs(x.diff))}`}</td></tr>`,
              )
              .join("")}
          </tbody>
        </table>
        <div class="muted small">Illustrative: fuel scales with diesel price; the FSC percentage is held at this quote's ${p.surchargePercent.toFixed(1)}%.</div>
      </div>`;

  const termsSection = `
      <div class="terms">
        <div class="eyebrow">Terms &amp; notes</div>
        <ul>
          <li>Quote valid for 30 days from ${fmtDate(issued)}. Rates are priced live by Draygo and may change at booking.</li>
          <li>Excludes detention, storage/per-diem, fuel adjustments after booking, and port authority fees unless listed above.</li>
          <li>${offerName} pricing selected. ${offer === "board" ? "Driver Express" : "Load Board"} option: ${usd(offer === "board" ? p.driverExpressTotal : p.loadBoardTotal)}.</li>
        </ul>
      </div>`;

  const page2 = `
  <section class="page">
    ${detailsBand("Cost Details")}
    <div class="body">
      ${fuelSection}
      ${tollSection}
      ${chargesSection}
      ${accessorialSection}
      ${needsPage3 ? "" : dieselSection + termsSection}
    </div>
    ${footer(2)}
  </section>`;

  const page3 = needsPage3
    ? `
  <section class="page">
    ${detailsBand("Rate Sensitivity &amp; Terms")}
    <div class="body">
      ${dieselSection}
      ${termsSection}
    </div>
    ${footer(3)}
  </section>`
    : "";

  return page1 + page2 + page3;
}

export const ESTIMATE_REPORT_STYLES = `
#est-pdf-root,#est-pdf-root *{box-sizing:border-box;margin:0;padding:0}
#est-pdf-root{font-family:Inter,system-ui,-apple-system,sans-serif;color:#0f172a;background:#fff;font-size:11.5px;line-height:1.45}
#est-pdf-root .page{position:relative;width:${PAGE_W}px;height:${PAGE_H}px;overflow:hidden;background:#fff}
#est-pdf-root .body{padding:18px 32px 0}
#est-pdf-root .band{display:flex;align-items:center;justify-content:space-between;background:${NAVY};color:#fff;padding:18px 32px;border-bottom:4px solid ${BLUE}}
#est-pdf-root .band.slim{padding:14px 32px}
#est-pdf-root .logo{height:46px;width:auto}
#est-pdf-root .logo.sm{height:34px}
#est-pdf-root .band-right{text-align:right}
#est-pdf-root .doc{font-size:20px;font-weight:800;letter-spacing:-.01em}
#est-pdf-root .doc.sm{font-size:15px}
#est-pdf-root .band-meta{display:flex;gap:16px;justify-content:flex-end;margin-top:6px;font-size:11px;color:rgba(255,255,255,.85);font-weight:600}
#est-pdf-root .band-meta i{font-style:normal;display:block;font-size:8.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.45)}
#est-pdf-root .eyebrow{font-size:9px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#64748b}
#est-pdf-root .eyebrow.light{color:rgba(255,255,255,.6)}
#est-pdf-root .card{border:1px solid #e2e8f0;border-radius:12px;padding:10px 14px;background:#fff}
#est-pdf-root .dot{width:22px;height:22px;border-radius:50%;color:#fff;font-weight:800;font-size:10.5px;line-height:22px;text-align:center;flex-shrink:0}
#est-pdf-root .dot.a{background:${BLUE}}#est-pdf-root .dot.b{background:${RED}}
#est-pdf-root .k{font-size:8.5px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:#64748b}
#est-pdf-root .lane{margin-bottom:12px;padding:14px 16px}
#est-pdf-root .lane-row{display:grid;grid-template-columns:1fr 150px 1fr;align-items:center;gap:12px}
#est-pdf-root .stop{display:flex;gap:10px;align-items:flex-start;min-width:0}
#est-pdf-root .leg{position:relative;text-align:center}
#est-pdf-root .leg-line{position:absolute;left:0;right:0;top:50%;border-top:2px dashed #cbd5e1}
#est-pdf-root .leg-txt{position:relative;display:inline-block;background:#fff;padding:0 8px 3px;font-size:10px;font-weight:700;color:#475569;line-height:1.35}
#est-pdf-root .stop-v{font-size:13.5px;font-weight:700;line-height:1.3}
#est-pdf-root .chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:12px;padding-top:10px;border-top:1px solid #f1f5f9}
/* html2canvas draws text ~3px lower than browsers; uneven padding re-centres it. */
#est-pdf-root .chips span{background:#f1f5f9;border-radius:5px;padding:1px 8px 5px;font-size:10px;font-weight:600;color:#334155}
#est-pdf-root .hero{display:grid;grid-template-columns:1fr auto;gap:10px 16px;background:${NAVY_2};border-radius:14px;padding:15px 20px;color:#fff;margin-bottom:10px}
#est-pdf-root .hero-total{font-size:36px;font-weight:800;letter-spacing:-.02em;line-height:44px;height:44px;margin-top:2px}
#est-pdf-root .hero-sub{font-size:10.5px;color:rgba(255,255,255,.6);margin-top:10px}
#est-pdf-root .hero-side{display:flex;align-items:flex-start}
#est-pdf-root .permile{background:${BLUE};border-radius:10px;padding:10px 14px;text-align:center}
#est-pdf-root .permile b{display:block;font-size:20px;font-weight:800}
#est-pdf-root .permile span{font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:rgba(255,255,255,.75)}
#est-pdf-root .offers{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:8px}
#est-pdf-root .offer{border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:9px 12px;background:rgba(255,255,255,.04)}
#est-pdf-root .offer.on{border-color:${BLUE};background:rgba(252,11,5,.16)}
#est-pdf-root .offer-top{display:flex;justify-content:space-between;align-items:center;font-size:9.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.65)}
#est-pdf-root .offer-top em{font-style:normal;background:${BLUE};color:#fff;border-radius:4px;padding:0 6px 3px;font-size:8.5px}
#est-pdf-root .offer-v{font-size:17px;font-weight:800;margin-top:2px}
#est-pdf-root .offer-n{font-size:9.5px;color:rgba(255,255,255,.55)}
#est-pdf-root .metrics{display:grid;grid-template-columns:repeat(6,1fr);border:1px solid #e2e8f0;border-radius:12px;margin-bottom:10px;overflow:hidden}
#est-pdf-root .kv{padding:7px 12px;border-right:1px solid #e2e8f0}
#est-pdf-root .kv:last-child{border-right:none}
#est-pdf-root .kv .v{font-size:13px;font-weight:800;margin-top:1px}
#est-pdf-root .table-card{padding:0;overflow:hidden}
#est-pdf-root .table-head{display:flex;justify-content:space-between;align-items:center;padding:8px 14px;border-bottom:1px solid #e2e8f0}
#est-pdf-root .tag{font-size:9px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:${BLUE};background:#fff1f0;border-radius:4px;padding:0 7px 4px}
#est-pdf-root table{width:100%;border-collapse:collapse}
#est-pdf-root .sum th{font-size:8.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#94a3b8;text-align:left;padding:5px 10px;border-bottom:1px solid #f1f5f9;white-space:nowrap}
#est-pdf-root .sum td{padding:6px 10px;border-bottom:1px solid #f1f5f9;vertical-align:middle}
#est-pdf-root .sum.compact td{padding:3px 10px}
#est-pdf-root .sum .num{width:26px;color:#94a3b8;font-weight:700;font-size:10px}
#est-pdf-root .sum .rl{font-weight:700;font-size:11.5px}
#est-pdf-root .sum .rd{font-size:9px;color:#94a3b8;line-height:1.2}
#est-pdf-root .sum tr.child .rl{font-weight:600;color:#475569;padding-left:10px}
#est-pdf-root .sum .share{width:150px}
#est-pdf-root .sum .pc{width:80px;font-size:10px;color:#64748b}
#est-pdf-root .sum .amt{width:96px;font-weight:700}
#est-pdf-root .sum tr.sub td{background:#f8fafc;font-weight:700;color:#334155}
#est-pdf-root .sum tr.sub span{font-weight:500;color:#94a3b8}
#est-pdf-root .sum tr.tot td{background:${NAVY_2};color:#fff;font-weight:800;font-size:12.5px;border-bottom:none;padding:9px 10px}
#est-pdf-root .sum tr.tot .pc{color:rgba(255,255,255,.6)}
#est-pdf-root .sum tr.tot .amt{font-size:15px}
#est-pdf-root .r,#est-pdf-root .mini th.r,#est-pdf-root .sum th.r{text-align:right}
#est-pdf-root .bar{height:6px;background:#eef2f7;border-radius:4px;overflow:hidden}
#est-pdf-root .bar div{height:100%;border-radius:4px}
#est-pdf-root .sec-h{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:800;margin:11px 0 6px}
#est-pdf-root .sec-h .ic{width:18px;height:18px;border-radius:5px;color:#fff;font-size:10px;line-height:18px;text-align:center;flex-shrink:0}
#est-pdf-root .sec-h b{margin-left:auto;font-size:12px}
#est-pdf-root .sec-h svg{transform:translateY(3px)}
#est-pdf-root .fuel{display:grid;grid-template-columns:210px 1fr;gap:0;padding:0}
#est-pdf-root .fuel-f{background:#f8fafc;padding:10px 14px;border-right:1px solid #e2e8f0;border-radius:12px 0 0 12px}
#est-pdf-root .fuel-c{padding:8px 14px}
#est-pdf-root .pair{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:stretch}
#est-pdf-root .col{display:flex;flex-direction:column}
#est-pdf-root .card.fill{flex:1;display:flex;flex-direction:column}
#est-pdf-root .acc-grid{display:grid;grid-template-columns:1fr 1fr;column-gap:22px}
#est-pdf-root .acc-grid.one{grid-template-columns:1fr}
#est-pdf-root .acc{display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid #f1f5f9;font-size:11px;color:#475569}
#est-pdf-root .acc-n{flex:1;min-width:0}
#est-pdf-root .acc b{color:#0f172a;font-weight:700}
#est-pdf-root .toll-sum{display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:8px;margin-top:8px}
#est-pdf-root .toll-sum div{border:1px solid #e2e8f0;border-radius:8px;padding:6px 10px 8px}
#est-pdf-root .toll-sum span{display:block;font-size:8.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#94a3b8}
#est-pdf-root .toll-sum b{font-size:13px;font-weight:800}
#est-pdf-root .toll-sum .hl{background:#fff7ed;border-color:#fed7aa}
#est-pdf-root .toll-sum .hl b{color:${AMBER}}
#est-pdf-root .eq{margin-top:4px;font-size:11px;font-weight:600;color:${BLUE};line-height:1.7}
#est-pdf-root .ln{display:flex;justify-content:space-between;gap:10px;padding:4px 0;border-bottom:1px solid #f1f5f9;font-size:11px;color:#475569}
#est-pdf-root .ln i{font-style:normal;font-size:9.5px;color:#94a3b8}
#est-pdf-root .ln b{color:#0f172a;font-weight:700;white-space:nowrap}
#est-pdf-root .ln.strong{border-bottom:none;border-top:1.5px solid #0f172a;margin-top:3px;padding-top:6px;color:#0f172a;font-weight:800}
#est-pdf-root .mini th{font-size:8.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#94a3b8;text-align:left;padding:5px 6px;border-bottom:1px solid #e2e8f0}
#est-pdf-root .mini td{padding:5px 6px;border-bottom:1px solid #f1f5f9;font-size:11px}
#est-pdf-root .mini tr.cur td{background:#fff1f0;font-weight:800}
#est-pdf-root .mini em{font-style:normal;font-size:8.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:${BLUE};margin-left:4px}
#est-pdf-root .muted{color:#94a3b8;font-size:10.5px;padding:4px 0}
#est-pdf-root .small{font-size:9.5px;margin-top:4px}
#est-pdf-root .note{margin-top:8px;border-radius:8px;padding:7px 10px;font-size:10.5px}
#est-pdf-root .note.green{background:#e7f8f1;color:#065f46}
#est-pdf-root .terms{margin-top:11px;border-left:3px solid ${BLUE};background:#f8fafc;border-radius:0 10px 10px 0;padding:10px 14px}
#est-pdf-root .terms ul{margin-top:5px;padding-left:0;list-style:none}
#est-pdf-root .terms li{font-size:10px;color:#475569;margin-bottom:2px;list-style:none;padding-left:12px;text-indent:-12px}
/* Inline bullet: list markers render off-baseline in html2canvas. */
#est-pdf-root .terms li::before{content:"•";display:inline-block;width:12px;text-indent:0;color:${BLUE};font-weight:800}
#est-pdf-root .next{display:grid;grid-template-columns:1fr 230px;gap:16px;align-items:center;margin-top:12px;border:1px solid #fecaca;background:#fff5f5;border-radius:12px;padding:14px 16px}
#est-pdf-root .next-t{font-size:14px;font-weight:800;margin-top:2px}
#est-pdf-root .next-d{font-size:10.5px;color:#475569;margin-top:3px;line-height:1.5}
#est-pdf-root .next-c{border-left:1px solid #fecaca;padding-left:14px}
#est-pdf-root .next-c div{display:flex;justify-content:space-between;gap:8px;font-size:10.5px;padding:2px 0}
#est-pdf-root .next-c span{color:#64748b}
#est-pdf-root .pfoot{position:absolute;left:32px;right:32px;bottom:18px;display:flex;justify-content:space-between;border-top:1px solid #e2e8f0;padding-top:8px;font-size:9.5px;color:#94a3b8}
#est-pdf-root .pfoot b{color:${NAVY_2}}
`;

/** Space reserved at the bottom of each page for the footer. */
const FOOTER_RESERVE = 50;

/** True when the content of the page at `index` reaches into the footer area. */
function pageOverflows(root: HTMLElement, index: number): boolean {
  const page = root.querySelectorAll<HTMLElement>(".page")[index];
  const body = page?.querySelector<HTMLElement>(".body");
  if (!page || !body) return false;
  const bottom = body.getBoundingClientRect().top - page.getBoundingClientRect().top + body.scrollHeight;
  return bottom > PAGE_H - FOOTER_RESERVE;
}

/** Renders the report off-screen and downloads it as an A4 PDF. */
export async function downloadEstimatePdf(payload: EstimatePayload, quote: QuoteResponse, offer: Offer): Promise<void> {
  const style = document.createElement("style");
  style.textContent = ESTIMATE_REPORT_STYLES;
  // html2pdf clones `root`, so `root` itself must carry no positioning; the holder keeps it
  // laid out at A4 width but off-screen.
  const holder = document.createElement("div");
  holder.setAttribute("aria-hidden", "true");
  Object.assign(holder.style, { position: "fixed", left: "-10000px", top: "0", pointerEvents: "none" });
  const root = document.createElement("div");
  root.id = "est-pdf-root";
  Object.assign(root.style, { width: `${PAGE_W}px` });
  holder.appendChild(root);
  document.head.appendChild(style);
  document.body.appendChild(holder);

  // Render on two pages first; if page 2's content runs into the footer, split the details.
  const build = (split: boolean) => {
    root.innerHTML = buildEstimateReportHtml(payload, quote, offer, window.location.origin, split);
  };
  build(false);
  if (pageOverflows(root, 1)) build(true);

  try {
    await Promise.all(
      [...root.querySelectorAll("img")].map((img) =>
        img.complete ? Promise.resolve() : new Promise((r) => img.addEventListener("load", r, { once: true })),
      ),
    );
    const html2pdf = (await import("html2pdf.js")).default;
    // Pages are exact A4 frames, so no automatic page-break handling is wanted.
    const options = {
      margin: 0,
      filename: `Draygo-quote-${payload.refId}.pdf`,
      image: { type: "jpeg" as const, quality: 0.97 },
      html2canvas: { scale: 2, useCORS: true, logging: false, scrollY: 0, windowWidth: PAGE_W },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" as const },
      pagebreak: { mode: [] as string[] },
    };
    await html2pdf().set(options).from(root).save();
  } finally {
    holder.remove();
    style.remove();
  }
}
