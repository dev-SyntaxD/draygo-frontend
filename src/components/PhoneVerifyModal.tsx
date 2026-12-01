"use client";
// Phone verification before an instant quote for visitors who are not signed in, as on DrayageRate
// (drayagerate-service apps/web InstantEstimateModal): enter a US mobile number, agree to the terms
// and SMS, get a 6-digit code (Twilio Verify via the site API), enter it, then the quote runs.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { verificationApi } from "@/lib/phone-verification";

const RED = "#fc0b05";
const RESEND_SECONDS = 30;

/** "(555) 123-4567" while typing (US). */
function formatUs(digits: string): string {
  const d = digits.slice(0, 10);
  if (d.length < 4) return d;
  if (d.length < 7) return `(${d.slice(0, 3)}) ${d.slice(3)}`;
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
}
const validUs = (d: string) => /^[2-9]\d{2}[2-9]\d{6}$/.test(d);

export default function PhoneVerifyModal({ onVerified, onClose }: { onVerified: () => void; onClose: () => void }) {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [agree, setAgree] = useState(false);
  const [smsAgree, setSmsAgree] = useState(false);
  const [otp, setOtp] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setTimeout(() => dialog.current?.querySelector<HTMLInputElement>("input")?.focus(), 0);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  useEffect(() => {
    if (step === "otp") setTimeout(() => dialog.current?.querySelector<HTMLInputElement>("input")?.focus(), 0);
  }, [step]);

  const phoneValid = validUs(phone);

  const sendCode = async () => {
    if (!phoneValid) return setError("Enter a valid US mobile number.");
    if (!agree || !smsAgree) return setError("Please agree to the Terms & Privacy Policy and to SMS verification.");
    setError("");
    setSending(true);
    try {
      const { to } = await verificationApi.send(phone);
      setSentTo(to);
      setOtp("");
      setStep("otp");
      setResendIn(RESEND_SECONDS);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send the code.");
    } finally {
      setSending(false);
    }
  };

  const verifyCode = async () => {
    if (otp.length !== 6) return setError("Enter the 6-digit code we texted you.");
    setError("");
    setVerifying(true);
    try {
      await verificationApi.check(phone, otp);
      onVerified();
    } catch (e) {
      setError(e instanceof Error ? e.message : "That code is not right.");
    } finally {
      setVerifying(false);
    }
  };

  const primary = "flex-1 rounded-md px-4 py-3 text-sm font-black text-white transition hover:brightness-110 disabled:opacity-60";
  const secondary = "rounded-md border border-white/15 px-4 py-3 text-sm font-bold text-white/80 hover:bg-white/10";

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4" style={{ background: "rgba(2,6,23,0.88)", backdropFilter: "blur(6px)" }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="pv-title"
        className="relative w-full max-w-md rounded-2xl border p-6 shadow-2xl sm:p-7" style={{ background: "#0b1322", borderColor: "#2d3748", color: "#f1f5f9" }}>
        <button type="button" onClick={onClose} aria-label="Close" className="absolute top-3 right-3 h-8 w-8 rounded-md text-xl text-white/60 hover:bg-white/10 hover:text-white">×</button>

        {step === "phone" ? (
          <>
            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: RED }}>Almost there</p>
            <h2 id="pv-title" className="mt-2 text-2xl font-black tracking-tight">Verify your number to see the price</h2>
            <p className="mt-2 text-sm leading-relaxed text-white/70">
              We&apos;ll text a 6-digit code to confirm you&apos;re real, then unlock your instant quote. No password, no spam.
            </p>

            <label className="mt-6 block">
              <span className="text-[11px] font-bold uppercase tracking-wider text-white/50">Phone</span>
              <div className={`mt-1.5 flex h-12 items-center gap-2.5 rounded-lg border bg-[#121833] px-3.5 transition ${phoneValid ? "border-emerald-400/60" : "border-white/10 focus-within:border-[#fc0b05]"}`}>
                <span className="shrink-0 text-sm font-semibold text-white/60">🇺🇸 +1</span>
                <input type="tel" inputMode="tel" autoComplete="tel-national" value={formatUs(phone)}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").replace(/^1(?=\d{10})/, "").slice(0, 10))}
                  onKeyDown={(e) => e.key === "Enter" && void sendCode()}
                  placeholder="(555) 123-4567" className="h-full w-full border-0 bg-transparent text-sm font-semibold text-white outline-none placeholder:text-white/35" />
                {phoneValid ? <span aria-hidden className="text-emerald-400">✓</span> : null}
              </div>
            </label>

            <label className="mt-4 flex items-start gap-2.5 text-xs text-white/65">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 accent-[#fc0b05]" />
              <span>
                I have read and agree to the{" "}
                <Link href="/terms" className="font-semibold text-white underline">Terms</Link> &amp;{" "}
                <Link href="/privacy" className="font-semibold text-white underline">Privacy Policy</Link>.
              </span>
            </label>
            <label className="mt-2 flex items-start gap-2.5 text-xs text-white/65">
              <input type="checkbox" checked={smsAgree} onChange={(e) => setSmsAgree(e.target.checked)} className="mt-0.5 accent-[#fc0b05]" />
              <span>
                I agree to receive SMS messages from Draygo for instant quote verification. Message/data rates may apply. Reply STOP to opt out.
              </span>
            </label>

            {error ? <p className="mt-3 text-xs font-semibold text-rose-400">{error}</p> : null}

            <div className="mt-6 flex gap-3">
              <button type="button" onClick={onClose} className={secondary}>Back</button>
              <button type="button" onClick={() => void sendCode()} disabled={sending} className={primary} style={{ background: RED }}>
                {sending ? "Sending…" : "Send verification code →"}
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: RED }}>Verify phone</p>
            <h2 id="pv-title" className="mt-2 text-2xl font-black tracking-tight">Enter 6-digit code</h2>
            <p className="mt-2 text-sm text-white/70">
              Texted to {sentTo}.{" "}
              <button type="button" className="font-semibold text-white underline" onClick={() => { setStep("phone"); setError(""); }}>Change</button>
            </p>

            <label className="mt-6 block">
              <span className="sr-only">One-time code</span>
              <input type="text" inputMode="numeric" autoComplete="one-time-code" value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                onKeyDown={(e) => e.key === "Enter" && void verifyCode()}
                placeholder="••••••"
                className="w-full rounded-lg border border-[#fc0b05]/40 bg-[#121833] px-4 py-4 text-center text-2xl font-black tracking-[0.4em] text-white outline-none placeholder:text-white/30 focus:border-[#fc0b05]" />
            </label>

            <div className="mt-3 flex items-center justify-between text-xs text-white/50">
              <span>Didn&apos;t get the code?</span>
              {resendIn > 0 ? <span>Resend in {resendIn}s</span> : (
                <button type="button" className="font-semibold text-white" onClick={() => void sendCode()}>Resend code</button>
              )}
            </div>

            {error ? <p className="mt-3 text-xs font-semibold text-rose-400">{error}</p> : null}

            <div className="mt-6 flex gap-3">
              <button type="button" onClick={() => { setStep("phone"); setError(""); }} className={secondary}>Back</button>
              <button type="button" onClick={() => void verifyCode()} disabled={verifying} className={primary} style={{ background: RED }}>
                {verifying ? "Verifying…" : "Verify & get quote →"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
