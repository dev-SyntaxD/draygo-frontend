"use client";
// Home page hero card: the Draygo app's quick actions. Instant Quote shows the quote form here
// (it then opens /instant-quote); the trackers open /track/container, /track/vessel, /track/terminal.
import { useState } from "react";
import { useRouter } from "next/navigation";
import QuickQuoteForm from "@/components/QuickQuoteForm";
import Icon from "@/components/marketing/Icon";
import TerminalPicker from "@/components/TerminalPicker";
import type { PublicTerminal } from "@/lib/terminals-api";
import { QUICK_ACTIONS } from "@/components/tracking/quick-actions";
import { IMO_RE, containerNumberProblem, normalizeContainer } from "@/components/tracking/demo-data";

type SheetKey = "container" | "vessel" | "terminal";

const SHEETS: Record<SheetKey, {
  title: string;
  sub: string;
  label: string;
  placeholder: string;
  example: string;
  button: string;
  normalize: (v: string) => string;
  validate: (v: string) => string | null;
}> = {
  container: {
    title: "Track container", sub: "Track a container by its number", label: "Container number",
    placeholder: "e.g. MSCU1182734", example: "MSCU1182734", button: "Track container",
    normalize: normalizeContainer,
    validate: (v) => containerNumberProblem(v),
  },
  vessel: {
    title: "Track vessel", sub: "Track a ship by name or IMO number", label: "Vessel name or IMO",
    placeholder: "e.g. MSC AURORA", example: "MSC AURORA", button: "Track vessel",
    normalize: (v) => v.trim().replace(/\s+/g, " ").toUpperCase(),
    validate: (v) => (IMO_RE.test(v) || /^[A-Z0-9 .'-]{3,40}$/.test(v) ? null : "A vessel name or a 7-digit IMO number"),
  },
  terminal: {
    title: "Track terminal", sub: "Open a live 3D view of the terminal yard", label: "Terminal name or port",
    placeholder: "Select or search a terminal", example: "", button: "Track terminal",
    normalize: (v) => v.trim(),
    validate: (v) => (v.length >= 2 ? null : "Choose a terminal from the list"),
  },
};

export default function QuickActions() {
  const router = useRouter();
  const [open, setOpen] = useState<SheetKey | "quote">("quote");
  const [values, setValues] = useState<Record<SheetKey, string>>({
    container: SHEETS.container.example,
    vessel: SHEETS.vessel.example,
    terminal: SHEETS.terminal.example,
  });
  const [error, setError] = useState<string | null>(null);
  // The terminal chosen from the API list (null while the text was typed by hand).
  const [pickedTerminal, setPickedTerminal] = useState<PublicTerminal | null>(null);
  const sheetKey: SheetKey = open === "quote" ? "container" : open;
  const sheet = SHEETS[sheetKey];
  const action = QUICK_ACTIONS.find((a) => a.key === sheetKey)!;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (open === "quote") return;
    const v = sheet.normalize(values[sheetKey]);
    const problem = sheet.validate(v);
    setError(problem);
    if (problem) return;
    // A picked terminal is opened by its unique code; typed text is looked up by the track page.
    const q = open === "terminal" && pickedTerminal && pickedTerminal.name === v ? pickedTerminal.code : v;
    router.push(`${action.href}?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="reveal rounded-2xl border border-[var(--red)]/30 bg-[#08192b]/90 p-4 md:p-5 shadow-2xl backdrop-blur-md w-full max-w-[460px] mx-auto lg:mx-0">
      <h2 className="display text-[20px] md:text-[22px] leading-tight text-white">Quick actions</h2>
      <p className="mt-0.5 text-[12.5px] text-white/55">Quote a move or track a container, vessel or terminal</p>

      <div className="mt-3 grid grid-cols-4 gap-2">
        {QUICK_ACTIONS.map((a) => {
          const selected = a.key === open;
          const tile = "flex flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-center text-[12px] font-semibold leading-tight text-white transition hover:brightness-110";
          const style = selected
            ? { background: a.color, borderColor: a.color }
            : { background: "#0b1322", borderColor: `${a.color}88` };
          return (
            <button key={a.key} type="button" className={tile} style={style} aria-pressed={selected}
              onClick={() => { setOpen(a.key as SheetKey | "quote"); setError(null); }}>
              <Icon name={a.icon} size={18} /><span>{a.label}</span>
            </button>
          );
        })}
      </div>

      {open === "quote" ? <QuickQuoteForm /> : (
      <form onSubmit={submit} noValidate className="mt-4 rounded-xl border border-white/10 bg-[#0b1322] p-4">
        <div className="text-[17px] font-bold text-white">{sheet.title}</div>
        <div className="text-[12.5px] text-white/55">{sheet.sub}</div>
        <label htmlFor="qa-input" className="mt-3 mb-1.5 block text-[10.5px] font-semibold uppercase tracking-[0.16em] text-white/55">{sheet.label}</label>
        {open === "terminal" ? (
          <TerminalPicker id="qa-input" value={values.terminal} picked={pickedTerminal} placeholder={sheet.placeholder}
            invalid={!!error} describedBy={error ? "qa-error" : undefined}
            onType={(text) => { setValues((s) => ({ ...s, terminal: text })); setPickedTerminal(null); }}
            onPick={(t) => { setValues((s) => ({ ...s, terminal: t.name })); setPickedTerminal(t); setError(null); }} />
        ) : (
          <input id="qa-input" value={values[sheetKey]} placeholder={sheet.placeholder} autoComplete="off" spellCheck={false}
            onChange={(e) => setValues((s) => ({ ...s, [sheetKey]: e.target.value }))}
            aria-invalid={!!error} aria-describedby={error ? "qa-error" : undefined}
            className="w-full rounded-lg border border-white/15 bg-[#050b16] px-4 py-3 text-[15px] text-white placeholder-white/35 outline-none focus:border-white/40" />
        )}
        {error && <p id="qa-error" className="mt-1.5 text-[12px] text-[#ff6b66]">{error}</p>}
        <button type="submit" className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg py-3 text-[14px] font-bold text-white transition hover:brightness-110" style={{ background: "#fc0b05" }}>
          <Icon name={action.icon} size={16} /> {sheet.button}
        </button>
        <p className="mt-2 text-center text-[11.5px] text-white/45">Preview with sample data · live in the Draygo app</p>
      </form>
      )}

      {open === "quote" && (
        <div className="mt-3 flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: "#fc0b05" }}>
            <Icon name="bolt" size={17} />
          </span>
          <p className="text-[12.5px] leading-relaxed text-white/65">
            Rates include linehaul, fuel surcharge, and chassis — benchmarked daily against{" "}
            <strong className="font-bold text-white">12K+ priced lanes</strong> so you quote with real market data, not guesses.
          </p>
        </div>
      )}
    </div>
  );
}
