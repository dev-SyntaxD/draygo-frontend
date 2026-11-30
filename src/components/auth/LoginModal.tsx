"use client";
// The website's login popup. One instance lives in AuthProvider; open it with
// useAuth().openLogin("why the visitor should sign in").
// It cannot be dismissed (no close button, Escape or click outside): the pages that open it need a
// login. It goes away when the visitor signs in; "Back to home" leaves the page instead.
import { useEffect, useRef } from "react";
import Link from "next/link";
import { DASHBOARD_BASE_URL } from "@/lib/site";
import { LoginForm } from "./LoginForm";

export function LoginModal({ open, reason, onClose }: { open: boolean; reason: string | null; onClose: () => void }) {
  const dialog = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") e.preventDefault(); // not dismissible
      // Keep keyboard focus inside the popup.
      if (e.key === "Tab" && dialog.current) {
        const f = dialog.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input,select,textarea");
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setTimeout(() => dialog.current?.querySelector<HTMLInputElement>("input")?.focus(), 0);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      (opener.current as HTMLElement | null)?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4" style={{ background: "rgba(2,6,23,0.92)", backdropFilter: "blur(6px)" }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="login-modal-title"
        className="relative w-full max-w-md rounded-2xl border p-6 md:p-7 shadow-2xl" style={{ background: "#1a202c", borderColor: "#2d3748", color: "#f1f5f9" }}>
        <h2 id="login-modal-title" className="text-xl font-bold">Sign in to Draygo</h2>
        <p className="mt-1 mb-5 text-sm text-[#94a3b8]">{reason ?? "Use your Draygo account for live tracking and quotes."}</p>
        <LoginForm idPrefix="modal" onSuccess={onClose} />
        <p className="mt-5 border-t pt-4 text-xs text-[#94a3b8]" style={{ borderColor: "#2d3748" }}>
          <a href={`${DASHBOARD_BASE_URL}/login`} className="underline hover:text-white">Open the dashboard</a> · <Link href="/" className="underline hover:text-white">Back to home</Link>
        </p>
      </div>
    </div>
  );
}
