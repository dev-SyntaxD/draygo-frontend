"use client";
// Home page "Instant Quote" form (inside QuickActions). The visitor picks the move here; on submit
// the choices are saved as a quote draft and /instant-quote opens. That page asks for a Draygo
// login when needed, then its calculator (the dashboard's) fills itself from the draft and runs
// the quote. Lists that guests can't load from the API (terminal and container types) use the
// names in the Draygo database; the calculator matches them to the real records after sign-in.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import TerminalPicker from "@/components/TerminalPicker";
import { useAuth } from "@/components/auth";
import { apiRaw } from "@/lib/draygo-auth";
import { addressSuggestions, type AddressSuggestion } from "@/lib/draygo-api";
import { terminalCoords, type PublicTerminal } from "@/lib/terminals-api";
import { saveQuoteDraft, type DraftShipmentType } from "@/lib/quote-draft";
import { WEIGHT_OPTIONS } from "@/dashboard/features/quote-calculator/constants/weight.constants";
import { enableGooglePacContainers, loadGoogleMapsPlaces, type GooglePlaceResult } from "@/dashboard/lib/google-maps";

const SHIPMENT_TYPES: { value: DraftShipmentType; label: string }[] = [
  { value: "import", label: "Import" },
  { value: "export", label: "Export" },
  { value: "empty", label: "Empty" },
  { value: "street_turn", label: "St. turn" },
  { value: "port_to_port", label: "Port→Port" },
];

const TERMINAL_TYPES = ["Drayage", "Port to Port", "Intermodal"];

const CONTAINER_TYPES = [
  "20’ STANDARD", "20’ STANDARD REFRIGERATED", "20’ STANDARD OPEN TOP", "20’ HIGH CUBE", "20’ STANDARD FLAT RACK",
  "40’ STANDARD", "40’ STANDARD OPEN TOP", "40’ STANDARD FLAT RACK", "40’ HIGH CUBE", "40’ HIGH CUBE REFRIGERATED",
  "40’ HIGH CUBE OPEN TOP", "40’ HIGH CUBE FLAT RACK", "45’ HIGH CUBE",
];

// Shown first (the six most used); the rest sit behind "Show all".
const COMMON_CHARGES = ["additional stops", "driver layover", "container storage", "extra chassis", "after-hour deliveries", "diversion miles"];

interface Charge { id: string; name: string; amount: number; isDefault: boolean }

// GET /accessorial-charges is public: the same charges and IDs the calculator uses.
async function loadCharges(signal: AbortSignal): Promise<Charge[]> {
  const res = await apiRaw("/accessorial-charges", { signal });
  if (!res.ok) throw new Error(`Accessorial charges failed (${res.status})`);
  const body = await res.json();
  const list: { id: string; name: string; amount: string | number; isDefault?: boolean }[] = body?.data?.data ?? body?.data ?? [];
  const rank = (name: string) => {
    const i = COMMON_CHARGES.indexOf(name.trim().toLowerCase());
    return i < 0 ? COMMON_CHARGES.length : i;
  };
  return list
    .map((c) => ({ id: String(c.id), name: c.name, amount: Number(c.amount) || 0, isDefault: !!c.isDefault }))
    .sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
}

const money = (n: number) => `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

// Every control is 40px high with the same padding, border and text, so the rows line up.
const field = "h-10 w-full rounded-lg border border-white/15 bg-[#050b16] px-3 text-[14px] text-white placeholder-white/35 outline-none focus:border-white/40";
const labelCls = "mb-1 block text-[10.5px] font-semibold uppercase tracking-[0.16em] text-white/55";

/** Native select styled like the other fields, with the terminal picker's red chevron. */
function Select({ id, value, onChange, options }: {
  id: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[];
}) {
  return (
    <div className="relative">
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${field} cursor-pointer appearance-none truncate pr-9`}>
        {options.map((o) => <option key={o.value} value={o.value} className="bg-[#0b1322]">{o.label}</option>)}
      </select>
      <svg aria-hidden width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FF3B30" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"><path d="M6 9l6 6 6-6" /></svg>
    </div>
  );
}

/** Segmented control: one row, equal-width options. */
function Pills<T extends string>({ name, options, value, onChange, cols }: {
  name: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
  /** Grid column classes (responsive). */
  cols: string;
}) {
  return (
    <div role="radiogroup" aria-label={name} className={`grid auto-rows-[30px] gap-1 rounded-lg border border-white/15 bg-[#050b16] p-[4px] ${cols}`}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
            className={`flex items-center justify-center whitespace-nowrap rounded-md px-1 text-[12px] font-semibold transition ${on ? "bg-[#fc0b05] text-white" : "text-white/70 hover:bg-white/10 hover:text-white"}`}>
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Google place → the address shape the quote draft uses (2-letter state, ZIP, coordinates). */
function fromGooglePlace(place: GooglePlaceResult): AddressSuggestion | null {
  const parts = place.address_components ?? [];
  const part = (type: string) => parts.find((c) => c.types.includes(type));
  const lat = place.geometry?.location?.lat();
  const lng = place.geometry?.location?.lng();
  if (!place.formatted_address || lat == null || lng == null) return null;
  return {
    label: place.formatted_address,
    address: place.formatted_address,
    city: part("locality")?.long_name ?? part("administrative_area_level_2")?.long_name ?? null,
    state: part("administrative_area_level_1")?.short_name ?? null,
    zip: part("postal_code")?.long_name ?? null,
    lat,
    lng,
  };
}

/**
 * Drop-off address. Google Places autocomplete (US addresses) when the Google script loads, the same
 * as the dashboard; otherwise signed-in visitors get suggestions from the Draygo API
 * (GET /geo/autocomplete), and anyone can still type an address for the calculator to look up.
 */
function AddressInput({ value, onType, onPick, invalid, live }: {
  value: string; onType: (v: string) => void; onPick: (s: AddressSuggestion) => void; invalid: boolean; live: boolean;
}) {
  const [items, setItems] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [google, setGoogle] = useState(false);
  const picked = useRef<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => {
    let cancelled = false;
    let remove: (() => void) | undefined;
    loadGoogleMapsPlaces()
      .then((maps) => {
        if (cancelled || !input.current) return;
        const ac = new maps.places.Autocomplete(input.current, {
          fields: ["address_components", "formatted_address", "geometry"],
          componentRestrictions: { country: "us" },
        });
        const l = ac.addListener("place_changed", () => {
          const s = fromGooglePlace(ac.getPlace());
          if (!s) return;
          picked.current = s.label;
          onPickRef.current(s);
        });
        remove = () => l.remove();
        setGoogle(true);
      })
      .catch(() => { /* no key or blocked: the fallback below */ });
    return () => { cancelled = true; remove?.(); };
  }, []);

  useEffect(() => {
    const q = value.trim();
    if (google || !live || q.length < 3 || picked.current === value) { setItems([]); return; }
    let off = false;
    const t = setTimeout(() => {
      addressSuggestions(q).then((r) => { if (!off) { setItems(r ?? []); setOpen(true); } }).catch(() => { if (!off) setItems([]); });
    }, 300);
    return () => { off = true; clearTimeout(t); };
  }, [value, live, google]);

  return (
    <div className="relative">
      <input ref={input} id="qq-address" value={value} placeholder="Street, city, state or ZIP" autoComplete="off" spellCheck={false}
        aria-invalid={invalid} onChange={(e) => { picked.current = null; onType(e.target.value); }}
        onInput={() => google && enableGooglePacContainers()}
        onKeyDown={(e) => { if (google && e.key === "Enter" && document.querySelector(".pac-container .pac-item-selected")) e.preventDefault(); }}
        onFocus={() => { if (google) enableGooglePacContainers(); else if (items.length) setOpen(true); }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        className={field} />
      {open && items.length > 0 && (
        <ul role="listbox" aria-label="Address suggestions"
          className="absolute z-30 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-white/15 py-1 shadow-2xl"
          style={{ background: "rgba(12,22,42,0.97)" }}>
          {items.map((s, i) => (
            <li key={`${s.label}-${i}`} role="option" aria-selected={false}>
              <button type="button" onMouseDown={(e) => e.preventDefault()}
                onClick={() => { picked.current = s.label; onPick(s); setOpen(false); }}
                className="block w-full truncate px-3 py-2 text-left text-[13px] text-white hover:bg-white/10">
                {s.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function QuickQuoteForm() {
  const router = useRouter();
  const { signedIn } = useAuth();
  const [shipmentType, setShipmentType] = useState<DraftShipmentType>("import");
  const [terminalType, setTerminalType] = useState("Drayage");
  const [tripType, setTripType] = useState<"one" | "round">("round");
  const [terminalText, setTerminalText] = useState("");
  const [terminal, setTerminal] = useState<PublicTerminal | null>(null);
  const [addressText, setAddressText] = useState("");
  const [address, setAddress] = useState<AddressSuggestion | null>(null);
  const [containerType, setContainerType] = useState("20’ HIGH CUBE");
  const [weightId, setWeightId] = useState("20");
  const [charges, setCharges] = useState<Charge[] | null>(null);
  const [chargesFailed, setChargesFailed] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [showAll, setShowAll] = useState(false);
  const [errors, setErrors] = useState<{ terminal?: string; address?: string }>({});

  useEffect(() => {
    const ctrl = new AbortController();
    loadCharges(ctrl.signal)
      .then((list) => {
        setCharges(list);
        setSelected(new Set(list.filter((c) => c.isDefault).map((c) => c.id)));
      })
      .catch(() => { if (!ctrl.signal.aborted) setChargesFailed(true); });
    return () => ctrl.abort();
  }, []);

  const toggle = (id: string) => setSelected((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });

  const chosen = (charges ?? []).filter((c) => selected.has(c.id));
  const chosenTotal = chosen.reduce((sum, c) => sum + c.amount, 0);
  const visible = charges ? (showAll ? charges : charges.slice(0, 6)) : [];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = terminalText.trim();
    const a = addressText.trim();
    const errs = {
      terminal: t.length < 2 ? "Choose or type the pickup terminal" : undefined,
      address: a.length < 3 ? "Enter the delivery or pickup address" : undefined,
    };
    setErrors(errs);
    if (errs.terminal || errs.address) return;

    const pickedTerminal = terminal && terminal.name === t ? terminal : null;
    const coords = pickedTerminal ? terminalCoords(pickedTerminal) : null;
    const pickedAddress = address && address.label === a ? address : null;
    saveQuoteDraft({
      shipmentType,
      tripType,
      terminalType: { name: terminalType },
      terminal: { id: pickedTerminal?.id, name: pickedTerminal?.code || t, ...(coords ?? {}) },
      address: pickedAddress
        ? { label: a, latitude: pickedAddress.lat, longitude: pickedAddress.lng, state: pickedAddress.state ?? undefined, zipcode: pickedAddress.zip ?? undefined }
        : { label: a },
      containerType: { name: containerType },
      weightId,
      accessorialIds: chosen.map((c) => c.id),
    });
    router.push("/instant-quote");
  };

  return (
    <form onSubmit={submit} noValidate className="mt-3 space-y-2.5 rounded-xl border border-white/10 bg-[#0b1322] p-3.5">

      <div>
        <span className={labelCls}>Shipment type</span>
        <Pills name="Shipment type" options={SHIPMENT_TYPES} value={shipmentType} onChange={setShipmentType} cols="grid-cols-3 sm:grid-cols-5" />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div>
          <label htmlFor="qq-terminal-type" className={labelCls}>Terminal type</label>
          <Select id="qq-terminal-type" value={terminalType} onChange={setTerminalType} options={TERMINAL_TYPES.map((n) => ({ value: n, label: n }))} />
        </div>
        <div>
          <span className={labelCls}>Trip</span>
          <Pills name="Trip" options={[{ value: "one", label: "One-way" }, { value: "round", label: "Round-trip" }]} value={tripType} onChange={setTripType} cols="grid-cols-2" />
        </div>
      </div>

      <div>
        <label htmlFor="qq-terminal" className={labelCls}>Pickup terminal</label>
        <TerminalPicker id="qq-terminal" value={terminalText} picked={terminal} placeholder="Search a terminal by name or code"
          failedText="Type the terminal name or code."
          inputClassName={`${field} pr-10`}
          invalid={!!errors.terminal} describedBy={errors.terminal ? "qq-terminal-error" : undefined}
          onType={(text) => { setTerminalText(text); setTerminal(null); }}
          onPick={(t) => { setTerminalText(t.name); setTerminal(t); setErrors((s) => ({ ...s, terminal: undefined })); }} />
        {errors.terminal && <p id="qq-terminal-error" className="mt-1 text-[12px] text-[#ff6b66]">{errors.terminal}</p>}
      </div>

      <div>
        <label htmlFor="qq-address" className={labelCls}>Delivery / pickup address</label>
        <AddressInput value={addressText} live={signedIn} invalid={!!errors.address}
          onType={(v) => { setAddressText(v); setAddress(null); }}
          onPick={(s) => { setAddressText(s.label); setAddress(s); setErrors((e) => ({ ...e, address: undefined })); }} />
        {errors.address && <p className="mt-1 text-[12px] text-[#ff6b66]">{errors.address}</p>}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="qq-container" className={labelCls}>Container type</label>
          <Select id="qq-container" value={containerType} onChange={setContainerType} options={CONTAINER_TYPES.map((n) => ({ value: n, label: n }))} />
        </div>
        <div>
          <label htmlFor="qq-weight" className={labelCls}>Gross weight</label>
          <Select id="qq-weight" value={weightId} onChange={setWeightId} options={WEIGHT_OPTIONS.map((w) => ({ value: w.id, label: `${w.name} lb` }))} />
        </div>
      </div>

      {!chargesFailed && (
        <fieldset>
          <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-2">
            <legend className={labelCls}>Accessorial charges</legend>
            {charges && <span className="text-[11.5px] text-white/55">{chosen.length} selected · {money(chosenTotal)}</span>}
          </div>
          {!charges ? (
            <p className="text-[12px] text-white/45">Loading charges…</p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {visible.map((c) => {
                  const on = selected.has(c.id);
                  return (
                    <label key={c.id}
                      className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-md border px-2 py-1 text-[11px] transition ${on ? "border-[#fc0b05] bg-[#fc0b05]/15 text-white" : "border-white/12 bg-[#050b16] text-white/70 hover:border-white/30"}`}>
                      <span className="flex min-w-0 items-center gap-1.5">
                        <input type="checkbox" checked={on} onChange={() => toggle(c.id)} className="h-3.5 w-3.5 shrink-0 accent-[#fc0b05]" />
                        <span className="truncate" title={c.name}>{c.name}</span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums">{money(c.amount)}</span>
                    </label>
                  );
                })}
              </div>
              {charges.length > 6 && (
                <button type="button" onClick={() => setShowAll((s) => !s)} className="mt-1.5 text-[12px] font-semibold text-white/60 underline hover:text-white">
                  {showAll ? "Show fewer" : `Show all ${charges.length}`}
                </button>
              )}
            </>
          )}
        </fieldset>
      )}

      <button type="submit" className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg text-[14px] font-bold text-white transition hover:brightness-110" style={{ background: "#fc0b05" }}>
        Calculate instant quote <span aria-hidden>→</span>
      </button>
      <p className="!mt-1.5 text-center text-[11px] text-white/45">
        Powered by{" "}
        <a href="https://drayagerate.net" target="_blank" rel="noopener noreferrer" className="font-semibold text-white/70 underline-offset-2 hover:text-white hover:underline">
          Drayagerate.net
        </a>
      </p>
    </form>
  );
}
