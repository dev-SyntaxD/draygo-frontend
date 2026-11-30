"use client";
// Terminal dropdown for the home page "Track terminal" quick action. The options come from the
// Draygo API (public GET /terminal): the full list when empty, a search as the visitor types.
import { useEffect, useId, useRef, useState } from "react";
import { fetchTerminals, terminalCity, type PublicTerminal } from "@/lib/terminals-api";

export default function TerminalPicker({ id, value, picked, onType, onPick, invalid, describedBy, placeholder, failedText, inputClassName }: {
  id: string;
  value: string;
  /** The terminal chosen from the list; null while the text is typed by hand. */
  picked: PublicTerminal | null;
  onType: (text: string) => void;
  onPick: (t: PublicTerminal) => void;
  invalid?: boolean;
  describedBy?: string;
  placeholder?: string;
  /** Shown when the list can't be loaded (e.g. signed out where GET /terminal needs a login). */
  failedText?: string;
  /** Replaces the input's default classes (to match another form's fields). */
  inputClassName?: string;
}) {
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<PublicTerminal[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(-1);

  // After a pick the field shows the terminal's name; reopening then lists everything again.
  const query = picked && picked.name === value ? "" : value.trim();

  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(() => {
      fetchTerminals(query, ctrl.signal)
        .then((r) => { setItems(r); setFailed(false); setActive(-1); })
        .catch((e: unknown) => { if (!ctrl.signal.aborted && !(e instanceof DOMException && e.name === "AbortError")) setFailed(true); })
        .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });
    }, query ? 250 : 0);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [open, query]);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const choose = (t: PublicTerminal) => { onPick(t); setOpen(false); };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setOpen(true);
      if (!items.length) return;
      setActive((a) => (e.key === "ArrowDown" ? (a + 1) % items.length : (a <= 0 ? items.length : a) - 1));
    } else if (e.key === "Enter" && open && active >= 0 && items[active]) {
      e.preventDefault(); // pick the highlighted terminal instead of submitting the form
      choose(items[active]);
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    }
  };

  const status = loading && !items.length ? "Loading terminals…"
    : failed ? (failedText ?? "Couldn't load the terminal list. Type a name and press Track.")
    : !items.length && !loading ? "No terminals match." : null;

  return (
    <div ref={box} className="relative">
      <input id={id} value={value} placeholder={placeholder} autoComplete="off" spellCheck={false}
        role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={invalid} aria-describedby={describedBy}
        onChange={(e) => { onType(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className={inputClassName ?? "w-full rounded-lg border border-white/15 bg-[#050b16] py-3 pl-4 pr-10 text-[15px] text-white placeholder-white/35 outline-none focus:border-white/40"} />
      <button type="button" tabIndex={-1} aria-label={open ? "Close terminal list" : "Show terminal list"}
        onClick={() => setOpen((o) => !o)}
        className="absolute inset-y-0 right-0 grid w-10 place-items-center text-white/60 hover:text-white">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FF3B30" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
          className={`transition-transform ${open ? "rotate-180" : ""}`}><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && (
        <ul id={listId} role="listbox" aria-label="Terminals"
          className="absolute z-30 mt-1.5 max-h-60 w-full overflow-auto rounded-lg border border-white/15 py-1 shadow-2xl"
          style={{ background: "rgba(12,22,42,0.97)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)" }}>
          {items.map((t, i) => (
            <li key={t.id} id={`${listId}-${i}`} role="option" aria-selected={picked?.id === t.id}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(t)} onMouseEnter={() => setActive(i)}
                className={`block w-full px-3 py-2 text-left transition ${i === active ? "bg-white/10" : "hover:bg-white/10"} ${picked?.id === t.id ? "bg-white/[0.06]" : ""}`}>
                <span className="block truncate text-[13.5px] font-semibold text-white">{t.name}</span>
                <span className="block truncate text-[11.5px] text-white/50">{[t.code, terminalCity(t)].filter(Boolean).join(" · ")}</span>
              </button>
            </li>
          ))}
          {status && <li role="presentation" className="px-3 py-3 text-[13px] text-white/50">{status}</li>}
        </ul>
      )}
    </div>
  );
}
