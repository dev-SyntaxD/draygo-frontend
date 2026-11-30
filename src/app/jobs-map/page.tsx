"use client";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import LoadMapView from "@/app/load-board/LoadMapView";
import { fetchContainerJobs, toBoardLoad, type BoardLoad } from "@/lib/load-board-api";
import { getLoginUrl, getRegisterUrl } from "@/lib/site";
import { ExplainerBand } from "@/components/marketing/Sections";
import { getRegisterUrl as registerUrl } from "@/lib/site";
import MarketingMotion from "@/components/marketing/MarketingMotion";

/* ─── Load data: GET /jobs, same query as the dashboard's Container Jobs (public board view) ── */
const PAGE_SIZE = 50;
const POLL_MS = 30_000;

/* ─── Type / mode filter definitions ────────────────────────────────── */
const TYPE_FILTERS = [
  { key: "all",  label: "All Types",  icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg> },
  { key: "dry",  label: "Dry",        icon: <svg width="13" height="13" viewBox="0 0 45.16 45.16" fill="#facc15" xmlns="http://www.w3.org/2000/svg"><path d="M22.58,11.269c-6.237,0-11.311,5.075-11.311,11.312s5.074,11.312,11.311,11.312c6.236,0,11.311-5.074,11.311-11.312S28.816,11.269,22.58,11.269z M22.58,7.944c-1.219,0-2.207-0.988-2.207-2.206V2.207C20.373,0.988,21.361,0,22.58,0c1.219,0,2.207,0.988,2.207,2.207v3.531C24.787,6.956,23.798,7.944,22.58,7.944z M22.58,37.215c-1.219,0-2.207,0.988-2.207,2.207v3.53c0,1.22,0.988,2.208,2.207,2.208c1.219,0,2.207-0.988,2.207-2.208v-3.53C24.787,38.203,23.798,37.215,22.58,37.215z M32.928,12.231c-0.861-0.862-0.861-2.259,0-3.121l2.497-2.497c0.861-0.861,2.259-0.861,3.121,0c0.862,0.862,0.862,2.26,0,3.121l-2.497,2.497C35.188,13.093,33.791,13.093,32.928,12.231z M12.231,32.93c-0.862-0.863-2.259-0.863-3.121,0l-2.497,2.496c-0.861,0.861-0.862,2.26,0,3.121c0.862,0.861,2.26,0.861,3.121,0l2.497-2.498C13.093,35.188,13.093,33.79,12.231,32.93z M37.215,22.58c0-1.219,0.988-2.207,2.207-2.207h3.531c1.219,0,2.207,0.988,2.207,2.207c0,1.219-0.988,2.206-2.207,2.206h-3.531C38.203,24.786,37.215,23.799,37.215,22.58z M7.944,22.58c0-1.219-0.988-2.207-2.207-2.207h-3.53C0.988,20.373,0,21.361,0,22.58c0,1.219,0.988,2.206,2.207,2.206h3.531C6.956,24.786,7.944,23.799,7.944,22.58z M32.928,32.93c0.862-0.861,2.26-0.861,3.121,0l2.497,2.497c0.862,0.86,0.862,2.259,0,3.12s-2.259,0.861-3.121,0l-2.497-2.497C32.066,35.188,32.066,33.791,32.928,32.93z M12.231,12.231c0.862-0.862,0.862-2.259,0-3.121L9.734,6.614c-0.862-0.862-2.259-0.862-3.121,0c-0.862,0.861-0.862,2.259,0,3.12l2.497,2.497C9.972,13.094,11.369,13.094,12.231,12.231z"/></svg> },
  { key: "reefer", label: "Reefer",     icon: <svg width="13" height="13" viewBox="80 320 64 64" fill="#38bdf8" xmlns="http://www.w3.org/2000/svg"><path d="m109.044 346.923-7.674-4.43s-1.898-8.897-1.898-8.897c-.338-1.582-1.896-2.593-3.478-2.255-1.583.337-2.593 1.896-2.255 3.478 0 0 .795 3.727.795 3.727s-3.67-2.119-3.67-2.119c-1.401-.809-3.195-.328-4.004 1.073s-.328 3.195 1.073 4.004c0 0 3.67 2.119 3.67 2.119s-3.626 1.175-3.626 1.175c-1.539.498-2.383 2.153-1.884 3.691.498 1.539 2.153 2.384 3.692 1.885 0 0 8.654-2.805 8.654-2.805s7.674 4.431 7.674 4.431-7.674 4.431-7.674 4.431-8.654-2.805-8.654-2.805c-1.539-.499-3.194.346-3.692 1.885-.499 1.538.345 3.193 1.884 3.691 0 0 3.626 1.175 3.626 1.175s-3.67 2.119-3.67 2.119c-1.401.809-1.882 2.603-1.073 4.004s2.603 1.882 4.004 1.073c0 0 3.67-2.119 3.67-2.119s-.795 3.727-.795 3.727c-.338 1.582.672 3.141 2.255 3.478 1.582.338 3.14-.673 3.478-2.255 0 0 1.898-8.897 1.898-8.897s7.674-4.43 7.674-4.43v8.861s-6.756 6.092-6.756 6.092c-1.202 1.084-1.297 2.938-.214 4.14 1.083 1.201 2.938 1.297 4.14.214 0 0 2.83-2.553 2.83-2.553v4.238c0 1.618 1.313 2.931 2.931 2.931 1.617 0 2.931-1.313 2.931-2.931v-4.238s2.83 2.553 2.83 2.553c1.201 1.083 3.056.987 4.14-.214 1.083-1.202.987-3.056-.214-4.14 0 0-6.756-6.092-6.756-6.092v-8.861s7.674 4.43 7.674 4.43 1.898 8.897 1.898 8.897c.337 1.582 1.896 2.593 3.478 2.255 1.582-.337 2.593-1.896 2.255-3.478 0 0-.795-3.727-.795-3.727s3.67 2.119 3.67 2.119c1.401.809 3.195.328 4.004-1.073.808-1.401.328-3.195-1.073-4.004 0 0-3.67-2.119-3.67-2.119s3.625-1.175 3.625-1.175c1.539-.498 2.384-2.153 1.885-3.691-.499-1.539-2.153-2.384-3.692-1.885 0 0-8.654 2.805-8.654 2.805s-7.674-4.431-7.674-4.431 7.674-4.431 7.674-4.431 8.654 2.805 8.654 2.805c1.539.499 3.193-.346 3.692-1.885.499-1.538-.346-3.193-1.885-3.691 0 0-3.625-1.175-3.625-1.175s3.67-2.119 3.67-2.119c1.401-.809 1.881-2.603 1.073-4.004-.809-1.401-2.603-1.882-4.004-1.073 0 0-3.67 2.119-3.67 2.119s.795-3.727.795-3.727c.338-1.582-.673-3.141-2.255-3.478-1.582-.338-3.141.673-3.478 2.255 0 0-1.898 8.897-1.898 8.897s-7.674 4.43-7.674 4.43v-8.861s6.756-6.092 6.756-6.092c1.201-1.084 1.297-2.938.214-4.14-1.084-1.201-2.939-1.297-4.14-.214 0 0-2.83 2.553-2.83 2.553v-4.238c0-1.618-1.314-2.931-2.931-2.931-1.618 0-2.931 1.313-2.931 2.931v4.238s-2.83-2.553-2.83-2.553c-1.202-1.083-3.057-.987-4.14.214-1.083 1.202-.988 3.056.214 4.14 0 0 6.756 6.092 6.756 6.092z"/></svg> },
  { key: "flat", label: "Flatrack",   icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="14" width="22" height="3" rx="1"/><rect x="1" y="7" width="4" height="7" rx="0.5"/><rect x="19" y="7" width="4" height="7" rx="0.5"/></svg> },
  { key: "hazmat", label: "Hazmat", icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 12l10 10 10-10L12 2z"/><line x1="12" y1="8" x2="12" y2="13"/><circle cx="12" cy="16" r="0.5" fill="#ef4444"/></svg> },
];

const MODE_FILTERS = [
  { key: "all",    label: "All Loads", icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg> },
  { key: "Import", label: "Import",    icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v14"/><path d="M5 10l7 7 7-7"/><path d="M5 21h14"/></svg> },
  { key: "Export", label: "Export",    icon: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21V7"/><path d="M5 14l7-7 7 7"/><path d="M5 3h14"/></svg> },
];

/* inline icon for each type (shown inside card chip) */
const TYPE_CHIP: Record<string, { icon: React.ReactNode; label: string; color: string }> = {
  dry:  { label: "Dry",        color: "#facc15", icon: <svg width="11" height="11" viewBox="0 0 45.16 45.16" fill="#facc15" xmlns="http://www.w3.org/2000/svg"><path d="M22.58,11.269c-6.237,0-11.311,5.075-11.311,11.312s5.074,11.312,11.311,11.312c6.236,0,11.311-5.074,11.311-11.312S28.816,11.269,22.58,11.269z M22.58,7.944c-1.219,0-2.207-0.988-2.207-2.206V2.207C20.373,0.988,21.361,0,22.58,0c1.219,0,2.207,0.988,2.207,2.207v3.531C24.787,6.956,23.798,7.944,22.58,7.944z M22.58,37.215c-1.219,0-2.207,0.988-2.207,2.207v3.53c0,1.22,0.988,2.208,2.207,2.208c1.219,0,2.207-0.988,2.207-2.208v-3.53C24.787,38.203,23.798,37.215,22.58,37.215z M32.928,12.231c-0.861-0.862-0.861-2.259,0-3.121l2.497-2.497c0.861-0.861,2.259-0.861,3.121,0c0.862,0.862,0.862,2.26,0,3.121l-2.497,2.497C35.188,13.093,33.791,13.093,32.928,12.231z M12.231,32.93c-0.862-0.863-2.259-0.863-3.121,0l-2.497,2.496c-0.861,0.861-0.862,2.26,0,3.121c0.862,0.861,2.26,0.861,3.121,0l2.497-2.498C13.093,35.188,13.093,33.79,12.231,32.93z M37.215,22.58c0-1.219,0.988-2.207,2.207-2.207h3.531c1.219,0,2.207,0.988,2.207,2.207c0,1.219-0.988,2.206-2.207,2.206h-3.531C38.203,24.786,37.215,23.799,37.215,22.58z M7.944,22.58c0-1.219-0.988-2.207-2.207-2.207h-3.53C0.988,20.373,0,21.361,0,22.58c0,1.219,0.988,2.206,2.207,2.206h3.531C6.956,24.786,7.944,23.799,7.944,22.58z M32.928,32.93c0.862-0.861,2.26-0.861,3.121,0l2.497,2.497c0.862,0.86,0.862,2.259,0,3.12s-2.259,0.861-3.121,0l-2.497-2.497C32.066,35.188,32.066,33.791,32.928,32.93z M12.231,12.231c0.862-0.862,0.862-2.259,0-3.121L9.734,6.614c-0.862-0.862-2.259-0.862-3.121,0c-0.862,0.861-0.862,2.259,0,3.12l2.497,2.497C9.972,13.094,11.369,13.094,12.231,12.231z"/></svg> },
  reefer: { label: "Reefer",     color: "#38bdf8", icon: <svg width="11" height="11" viewBox="80 320 64 64" fill="#38bdf8" xmlns="http://www.w3.org/2000/svg"><path d="m109.044 346.923-7.674-4.43s-1.898-8.897-1.898-8.897c-.338-1.582-1.896-2.593-3.478-2.255-1.583.337-2.593 1.896-2.255 3.478 0 0 .795 3.727.795 3.727s-3.67-2.119-3.67-2.119c-1.401-.809-3.195-.328-4.004 1.073s-.328 3.195 1.073 4.004c0 0 3.67 2.119 3.67 2.119s-3.626 1.175-3.626 1.175c-1.539.498-2.383 2.153-1.884 3.691.498 1.539 2.153 2.384 3.692 1.885 0 0 8.654-2.805 8.654-2.805s7.674 4.431 7.674 4.431-7.674 4.431-7.674 4.431-8.654-2.805-8.654-2.805c-1.539-.499-3.194.346-3.692 1.885-.499 1.538.345 3.193 1.884 3.691 0 0 3.626 1.175 3.626 1.175s-3.67 2.119-3.67 2.119c-1.401.809-1.882 2.603-1.073 4.004s2.603 1.882 4.004 1.073c0 0 3.67-2.119 3.67-2.119s-.795 3.727-.795 3.727c-.338 1.582.672 3.141 2.255 3.478 1.582.338 3.14-.673 3.478-2.255 0 0 1.898-8.897 1.898-8.897s7.674-4.43 7.674-4.43v8.861s-6.756 6.092-6.756 6.092c-1.202 1.084-1.297 2.938-.214 4.14 1.083 1.201 2.938 1.297 4.14.214 0 0 2.83-2.553 2.83-2.553v4.238c0 1.618 1.313 2.931 2.931 2.931 1.617 0 2.931-1.313 2.931-2.931v-4.238s2.83 2.553 2.83 2.553c1.201 1.083 3.056.987 4.14-.214 1.083-1.202.987-3.056-.214-4.14 0 0-6.756-6.092-6.756-6.092v-8.861s7.674 4.43 7.674 4.43 1.898 8.897 1.898 8.897c.337 1.582 1.896 2.593 3.478 2.255 1.582-.337 2.593-1.896 2.255-3.478 0 0-.795-3.727-.795-3.727s3.67 2.119 3.67 2.119c1.401.809 3.195.328 4.004-1.073.808-1.401.328-3.195-1.073-4.004 0 0-3.67-2.119-3.67-2.119s3.625-1.175 3.625-1.175c1.539-.498 2.384-2.153 1.885-3.691-.499-1.539-2.153-2.384-3.692-1.885 0 0-8.654 2.805-8.654 2.805s-7.674-4.431-7.674-4.431 7.674-4.431 7.674-4.431 8.654 2.805 8.654 2.805c1.539.499 3.193-.346 3.692-1.885.499-1.538-.346-3.193-1.885-3.691 0 0-3.625-1.175-3.625-1.175s3.67-2.119 3.67-2.119c1.401-.809 1.881-2.603 1.073-4.004-.809-1.401-2.603-1.882-4.004-1.073 0 0-3.67 2.119-3.67 2.119s.795-3.727.795-3.727c.338-1.582-.673-3.141-2.255-3.478-1.582-.338-3.141.673-3.478 2.255 0 0-1.898 8.897-1.898 8.897s-7.674 4.43-7.674 4.43v-8.861s6.756-6.092 6.756-6.092c1.201-1.084 1.297-2.938.214-4.14-1.084-1.201-2.939-1.297-4.14-.214 0 0-2.83 2.553-2.83 2.553v-4.238c0-1.618-1.314-2.931-2.931-2.931-1.618 0-2.931 1.313-2.931 2.931v4.238s-2.83-2.553-2.83-2.553c-1.202-1.083-3.057-.987-4.14.214-1.083 1.202-.988 3.056.214 4.14 0 0 6.756 6.092 6.756 6.092z"/></svg> },
  flat: { label: "Flatrack",   color: "#f97316", icon: <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="14" width="22" height="3" rx="1"/><rect x="1" y="7" width="4" height="7" rx="0.5"/><rect x="19" y="7" width="4" height="7" rx="0.5"/></svg> },
  hazmat: { label: "Hazmat", color: "#ef4444", icon: <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 12l10 10 10-10L12 2z"/><line x1="12" y1="8" x2="12" y2="13"/><circle cx="12" cy="16" r="0.5" fill="#ef4444"/></svg> },
};

const STATUS_COLOR: Record<string, string> = {
  hot: "#fc0b05",
  available: "#4ade80",
};

type LoadItem = BoardLoad;

const originLabel = (l: LoadItem) => [l.terminal, l.origin].filter(Boolean).join(", ");
const perMileOf = (l: LoadItem) => (l.rate > 0 && l.miles > 0 ? (l.rate / l.miles).toFixed(2) : "—");

/* ─── QR Code SVG (deterministic from load id) ───────────────────────── */
function hashStr(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

function QRCodeSVG({ value }: { value: string }) {
  const N = 21, CELL = 10, PAD = 12;
  const W = N * CELL + PAD * 2;
  const seed = hashStr(value);

  function finderPixel(r: number, c: number): boolean | null {
    const tl = r < 7 && c < 7;
    const tr = r < 7 && c > N - 8;
    const bl = r > N - 8 && c < 7;
    if (!tl && !tr && !bl) return null;
    const lr = tl ? r : r > N - 8 ? r - (N - 7) : r;
    const lc = tr ? c - (N - 7) : c;
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr === 1 || lr === 5 || lc === 1 || lc === 5) return false;
    return true;
  }
  function timingPixel(r: number, c: number): boolean | null {
    if (r === 6 && c >= 8 && c <= N - 9) return c % 2 === 0;
    if (c === 6 && r >= 8 && r <= N - 9) return r % 2 === 0;
    return null;
  }
  function isSep(r: number, c: number) {
    return (r === 7 && c <= 7) || (c === 7 && r <= 7) ||
           (r === 7 && c >= N - 8) || (c === N - 8 && r <= 7) ||
           (r === N - 8 && c <= 7) || (c === 7 && r >= N - 8);
  }

  const rects: React.ReactNode[] = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const fp = finderPixel(r, c);
      const tp = timingPixel(r, c);
      const sep = isSep(r, c);
      let dark: boolean;
      if (fp !== null) dark = fp;
      else if (tp !== null) dark = tp;
      else if (sep) dark = false;
      else {
        const h = (seed ^ (r * 0x9e3779b9 + c * 0x6b43a9b5)) >>> 0;
        dark = (h >>> 16) > 24000;
      }
      if (dark) rects.push(
        <rect key={`${r}-${c}`} x={PAD + c * CELL + 1} y={PAD + r * CELL + 1} width={CELL - 2} height={CELL - 2} rx={1.5} fill="#0a0a14"/>
      );
    }
  }
  return (
    <svg width={W} height={W} viewBox={`0 0 ${W} ${W}`} style={{ display: "block" }}>
      <rect width={W} height={W} fill="white" rx={8}/>
      {rects}
    </svg>
  );
}

/* ─── Booking dialog ─────────────────────────────────────────────────── */
function BookingDialog({ load, onClose }: { load: LoadItem | null; onClose: () => void }) {
  const [view, setView] = useState<"details" | "qr">("details");
  useEffect(() => { setView("details"); }, [load?.id]);
  if (!load) return null;
  const perMile = perMileOf(load);
  const chip = TYPE_CHIP[load.type];
  const lockColor = load.status === "hot" ? "#ffffff" : "#4ade80";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(3,8,24,0.55)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl overflow-hidden"
        style={{
          background: "rgba(255,255,255,0.07)",
          border: "1px solid rgba(255,255,255,0.18)",
          borderTop: "1px solid rgba(255,255,255,0.28)",
          backdropFilter: "blur(48px) saturate(1.8)",
          WebkitBackdropFilter: "blur(48px) saturate(1.8)",
          boxShadow: "0 32px 80px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.18)",
          animation: "dialogIn 0.25s ease",
        }}
        onClick={e => e.stopPropagation()}
      >
        {view === "details" ? (
          <>
            {/* ── Details view ── */}
            <div className="px-6 pt-5 pb-4 flex items-start justify-between" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[11px] font-bold tracking-widest text-white/40 uppercase">Load</span>
                  <span className="text-[12px] font-bold text-white/60">{load.ref}</span>
                  {chip && (
                    <span className="flex items-center gap-1 text-[11px] font-semibold px-1.5 py-0.5"
                      style={{ borderRadius: 2, background: `${chip.color}22`, color: chip.color }}>
                      {chip.icon} {chip.label}
                    </span>
                  )}
                </div>
                <h2 className="text-white text-[20px] font-bold leading-tight">{originLabel(load)}</h2>
                <div className="text-white/45 text-[13px] mt-0.5">→ {load.dest}</div>
              </div>
              <button onClick={onClose} className="w-9 h-9 rounded-xl flex items-center justify-center transition hover:bg-white/10 shrink-0 mt-1" style={{ border: "1px solid rgba(255,255,255,0.18)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            {/* Stats grid — transparent cells, dividers only */}
            <div className="grid grid-cols-2" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
              {[{ label: "Rate", value: load.rate > 0 ? `$${load.rate.toLocaleString()}` : "—", locked: true }, { label: "$/Mile", value: `$${perMile}`, locked: true }, { label: "Miles", value: load.miles ? `${load.miles} mi` : "—", locked: false }, { label: "Pickup", value: load.pickupDate, locked: false }].map((s, i) => (
                <div key={s.label} className="px-5 py-4"
                  style={{
                    borderRight: i % 2 === 0 ? "1px solid rgba(255,255,255,0.08)" : "none",
                    borderBottom: i < 2 ? "1px solid rgba(255,255,255,0.08)" : "none",
                  }}>
                  <div className="text-[11px] text-white/35 uppercase tracking-widest mb-1">{s.label}</div>
                  {s.locked ? (
                    <div style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <div className="text-white font-bold text-[18px]" style={{ filter: "blur(7px)", userSelect: "none" }}>{s.value}</div>
                      <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 3 }}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><rect x="5" y="11" width="14" height="10" rx="2" fill={lockColor}/><path d="M8 11V7a4 4 0 018 0v4" stroke={lockColor} strokeWidth="2" strokeLinecap="round"/></svg>
                        <span style={{ fontSize: 11, color: lockColor, fontWeight: 800 }}>Price</span>
                      </span>
                    </div>
                  ) : (
                    <div className="text-white font-bold text-[18px]">{s.value}</div>
                  )}
                </div>
              ))}
            </div>

            <div className="px-5 py-4 space-y-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
              {([
                { label: "Job #",      value: load.ref },
                { label: "Terminal",   value: originLabel(load) || "—" },
                { label: "Load type",  value: load.equipment || "—" },
                { label: "Weight",     value: load.weight === "—" ? "—" : `${load.weight} lbs` },
                { label: "Mode",       value: load.mode },
                { label: "Pickup",     value: [load.pickupDate, load.pickupTime].filter(Boolean).join(" · ") },
                { label: "Dropoff",    value: [load.dropoffDate, load.dropoffTime].filter(Boolean).join(" · ") },
                { label: "Status",     value: null },
              ] as { label: string; value: string | null }[]).map((d, i) => (
                <div key={d.label} className="flex items-center justify-between text-[13px] py-2"
                  style={{ borderBottom: i < 7 ? "1px solid rgba(255,255,255,0.05)" : "none" }}>
                  <span className="text-white/38">{d.label}</span>
                  {d.value !== null ? (
                    <span className="text-white/82 font-medium text-right max-w-[58%] truncate">{d.value}</span>
                  ) : (
                    <span className="font-bold text-[12px]" style={{ color: STATUS_COLOR[load.status] ?? "#fff" }}>
                      {load.status === "hot" ? "🔥 HOT" : `✓ ${load.statusLabel || "Available"}`}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div style={{ height: 1, background: "rgba(255,255,255,0.07)" }} />
            <div className="px-6 py-5 flex gap-3">
              <a href={getLoginUrl()} className="flex-1 flex items-center justify-center py-3 rounded-xl text-[14px] font-semibold text-white transition hover:bg-white/10" style={{ border: "1px solid rgba(255,255,255,0.22)" }}>
                Sign In
              </a>
              <button
                onClick={() => setView("qr")}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[14px] font-bold text-white transition hover:opacity-90"
                style={{ background: "#fc0b05" }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>
                  <rect x="5" y="5" width="3" height="3" fill="white" stroke="none"/><rect x="16" y="5" width="3" height="3" fill="white" stroke="none"/><rect x="5" y="16" width="3" height="3" fill="white" stroke="none"/>
                  <path d="M14 14h2v2h-2zM18 14h3v2h-3zM14 18h3v3h-3zM19 18h2v3h-2z"/>
                </svg>
                Book Load
              </button>
            </div>
          </>
        ) : (
          <>
            {/* ── QR view ── */}
            <div className="px-6 pt-5 pb-4 flex items-center justify-between" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
              <button onClick={() => setView("details")} className="flex items-center gap-2 text-[13px] font-semibold text-white/60 hover:text-white transition">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>
                Back
              </button>
              <div className="text-white/40 text-[11px] font-mono">{load.ref}</div>
              <button onClick={onClose} className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-white/10 transition" style={{ border: "1px solid rgba(255,255,255,0.14)" }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <div className="px-6 pt-6 pb-4 flex flex-col items-center">
              {/* Title */}
              <div className="text-white font-bold text-[18px] mb-1">Scan to open Draygo</div>
              <div className="text-white/40 text-[12px] mb-5">Sign up free to bid on this job</div>

              {/* QR scanner frame */}
              <div style={{ position: "relative", padding: 6, background: "rgba(255,255,255,0.06)", borderRadius: 16, border: "1px solid rgba(255,255,255,0.10)" }}>

                {/* QR code */}
                <QRCodeSVG value={getRegisterUrl("carrier")} />

                {/* corner brackets */}
                {([["top","left"],["top","right"],["bottom","left"],["bottom","right"]] as const).map(([v, h]) => (
                  <div key={`${v}-${h}`} style={{
                    position: "absolute",
                    [v]: 6, [h]: 6,
                    width: 24, height: 24,
                    borderTop: v === "top" ? "3px solid #fc0b05" : "none",
                    borderBottom: v === "bottom" ? "3px solid #fc0b05" : "none",
                    borderLeft: h === "left" ? "3px solid #fc0b05" : "none",
                    borderRight: h === "right" ? "3px solid #fc0b05" : "none",
                    borderRadius: h === "left" && v === "top" ? "6px 0 0 0" : h === "right" && v === "top" ? "0 6px 0 0" : h === "left" ? "0 0 0 6px" : "0 0 6px 0",
                  }} />
                ))}

                {/* scan laser line */}
                <div style={{
                  position: "absolute", left: 6, right: 6, height: 2, borderRadius: 2,
                  background: "linear-gradient(90deg, transparent 0%, rgba(252,11,5,0.0) 10%, #fc0b05 40%, #ff4444 50%, #fc0b05 60%, rgba(252,11,5,0.0) 90%, transparent 100%)",
                  boxShadow: "0 0 8px 2px rgba(252,11,5,0.55)",
                  animation: "scanLine 1.8s ease-in-out infinite",
                  top: 6,
                }} />
              </div>

              {/* Load summary pills */}
              <div className="flex items-center gap-2 mt-5 flex-wrap justify-center">
                <span className="text-[12px] px-3 py-1 rounded-full font-semibold text-white" style={{ background: "rgba(252,11,5,0.18)", border: "1px solid rgba(252,11,5,0.30)" }}>
                  {load.rate > 0 ? `$${load.rate.toLocaleString()}` : "—"}
                </span>
                <span className="text-[12px] px-3 py-1 rounded-full font-medium text-white/60" style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.10)" }}>
                  {originLabel(load)} → {load.dest}
                </span>
                <span className="text-[12px] px-3 py-1 rounded-full font-medium text-white/60" style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.10)" }}>
                  {load.pickupDate}
                </span>
              </div>

              <div className="text-white/25 text-[11px] mt-4 mb-2 text-center">
                Don&apos;t have the app? <a href={getRegisterUrl()} className="text-white/50 underline hover:text-white transition">Sign up at draygo.io</a>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}



/* ─── Load row (sidebar card) ────────────────────────────────────────── */
function LoadRow({ load, onClick, isNew }: { load: LoadItem; onClick: () => void; isNew?: boolean }) {
  const [hovered, setHovered] = useState(false);
  const perMile = perMileOf(load);
  const chip = TYPE_CHIP[load.type];
  const lockColor = load.status === "hot" ? "#ffffff" : "#4ade80";

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="w-full text-left px-4 py-3"
      style={{
        background: hovered ? "rgba(255,255,255,0.13)" : "rgba(255,255,255,0.07)",
        border: hovered ? "1px solid rgba(255,255,255,0.22)" : "1px solid rgba(255,255,255,0.10)",
        boxShadow: hovered ? "0 6px 20px rgba(0,0,0,0.35)" : "0 2px 8px rgba(0,0,0,0.2)",
        transform: hovered ? "translateY(-1px)" : "translateY(0)",
        transition: "all 0.18s ease",
        cursor: "pointer",
        borderRadius: 6,
        animation: isNew ? "slideInNew 0.4s ease" : undefined,
        marginBottom: 7,
        flexShrink: 0,
      }}
    >
      {/* Top row: route + rate */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-[10px] text-white/30 font-mono">{load.ref}</span>
            {chip && (
              <span className="flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 font-semibold shrink-0"
                style={{ borderRadius: 2, background: `${chip.color}18`, color: chip.color }}>
                {chip.icon} {chip.label}
              </span>
            )}
            {isNew && (
              <span className="text-[9px] font-bold px-1.5 py-0.5"
                style={{ borderRadius: 2, background: "rgba(74,222,128,0.20)", color: "#4ade80", letterSpacing: "0.08em" }}>
                NEW
              </span>
            )}
          </div>
          <div className="text-white font-semibold text-[13px] leading-tight truncate">{originLabel(load)}</div>
          <div className="text-white/45 text-[11px] mt-0.5 truncate">→ {load.dest}</div>
        </div>
        <div className="text-right shrink-0" style={{ position: "relative" }}>
          <div style={{ filter: "blur(6px)", userSelect: "none", pointerEvents: "none" }}>
            <div className="text-white font-bold text-[15px]">{load.rate > 0 ? `$${load.rate.toLocaleString()}` : "—"}</div>
            <div className="text-white/30 text-[10px]">${perMile}/mi</div>
          </div>
          <div style={{
            position: "absolute", inset: 0, display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center", gap: 1,
          }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <rect x="5" y="11" width="14" height="10" rx="2" fill={lockColor}/>
              <path d="M8 11V7a4 4 0 018 0v4" stroke={lockColor} strokeWidth="2" strokeLinecap="round"/>
            </svg>
            <span style={{ fontSize: 9, color: lockColor, fontWeight: 800, letterSpacing: "0.02em", whiteSpace: "nowrap" }}>Price</span>
          </div>
        </div>
      </div>

      {/* Bottom row: chips — single row, no wrap */}
      <div className="flex items-center gap-1.5 overflow-hidden">
        <span className="text-[10px] px-1.5 py-0.5 font-medium shrink-0"
          style={{ borderRadius: 2, background: "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.45)" }}>
          {load.mode}
        </span>
        <span className="text-[10px] px-1.5 py-0.5 font-medium shrink-0"
          style={{ borderRadius: 2, background: "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.45)" }}>
          {load.miles ? `${load.miles} mi` : "— mi"}
        </span>
        <span className="text-[10px] px-1.5 py-0.5 font-medium shrink-0"
          style={{ borderRadius: 2, background: "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.45)" }}>
          {load.weight}
        </span>
        {load.status === "hot" && (
          <span className="text-[10px] px-1.5 py-0.5 font-bold shrink-0 ml-auto"
            style={{ borderRadius: 2, background: "rgba(252,11,5,0.18)", color: "#fc0b05" }}>
            🔥 HOT
          </span>
        )}
      </div>
    </button>
  );
}

/* ─── Page ───────────────────────────────────────────────────────────── */
const SIDEBAR_MAX = 8;

export default function JobsMapPage() {
  const [typeFilter, setTypeFilter] = useState("all");
  const [modeFilter, setModeFilter] = useState("all");
  const [selectedLoad, setSelectedLoad] = useState<LoadItem | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  /* jobs from GET /jobs, refreshed every POLL_MS; loads not seen before get a NEW badge */
  const [loads, setLoads] = useState<LoadItem[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const knownIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    const load = () => {
      setShowSkeleton(true);
      fetchContainerJobs({ limit: PAGE_SIZE }, ctrl.signal)
        .then(page => {
          const next = page.data.map(toBoardLoad);
          const known = knownIdsRef.current;
          if (known) {
            const fresh = next.filter(l => !known.has(l.id)).map(l => l.id);
            if (fresh.length) {
              setNewIds(prev => new Set([...prev, ...fresh]));
              setTimeout(() => setNewIds(prev => { const s = new Set(prev); fresh.forEach(id => s.delete(id)); return s; }), 4000);
            }
          }
          knownIdsRef.current = new Set([...(known ?? []), ...next.map(l => l.id)]);
          setLoads(next);
          if (page.total != null) setTotal(page.total);
          setError(null);
        })
        .catch(err => {
          if (!ctrl.signal.aborted) setError(err instanceof Error ? err.message : "Could not load jobs");
        })
        .finally(() => {
          if (!ctrl.signal.aborted) { setLoading(false); setShowSkeleton(false); }
        });
    };
    load();
    const timer = setInterval(load, POLL_MS);
    return () => { ctrl.abort(); clearInterval(timer); };
  }, []);

  const filtered = loads.filter(l =>
    (typeFilter === "all" || l.type === typeFilter) &&
    (modeFilter === "all" || l.equipment === modeFilter)
  );
  const mapLoads = filtered;

  /* first SIDEBAR_MAX shown with no overflow */
  const visibleLoads = filtered.slice(0, SIDEBAR_MAX);

  return (
    <div style={{ position: "relative", background: "#05101c", overflow: "clip" }}>
      <div style={{ position: "relative" }}>
      <Nav />
      <MarketingMotion />

      {/* Page header */}
      <div style={{ background: "#08192b", borderBottom: "1px solid rgba(255,255,255,0.08)", padding: "18px 24px" }}>
        <div className="max-w-[1400px] mx-auto">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h1 className="text-white font-bold text-[22px] leading-tight">Jobs on Map</h1>
              <p className="text-white/40 text-[13px] mt-0.5">Open container jobs on the Draygo load board{total != null ? ` · ${total} total` : ""}</p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Mode filter */}
              <div className="flex items-center gap-1 rounded-lg p-1" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
                {MODE_FILTERS.map(f => (
                  <button
                    key={f.key}
                    onClick={() => setModeFilter(f.key)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-semibold transition"
                    style={{
                      background: modeFilter === f.key ? "rgba(59,130,246,0.85)" : "transparent",
                      color: modeFilter === f.key ? "#fff" : "rgba(255,255,255,0.45)",
                    }}
                  >
                    {f.icon}{f.label}
                  </button>
                ))}
              </div>

              {/* Type filter */}
              <div className="flex items-center gap-1 rounded-lg p-1" style={{ background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
                {TYPE_FILTERS.map(f => (
                  <button
                    key={f.key}
                    onClick={() => setTypeFilter(f.key)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-semibold transition"
                    style={{
                      background: typeFilter === f.key ? "rgba(252,11,5,0.85)" : "transparent",
                      color: typeFilter === f.key ? "#fff" : "rgba(255,255,255,0.45)",
                    }}
                  >
                    {f.icon}{f.label}
                  </button>
                ))}
              </div>

              {/* Sidebar toggle */}
              <button
                onClick={() => setSidebarOpen(o => !o)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-[12px] font-semibold transition hover:bg-white/10"
                style={{ border: "1px solid rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.6)" }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/>
                </svg>
                {sidebarOpen ? "Hide List" : "Show List"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Animations */}
      <style>{`
        @keyframes slideInNew {
          0%   { opacity: 0; transform: translateX(22px) scale(0.97); }
          60%  { opacity: 1; transform: translateX(-3px) scale(1.01); }
          100% { opacity: 1; transform: translateX(0) scale(1); }
        }
        @keyframes shimmerSweep {
          0%   { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        @keyframes newCardGlow {
          0%,100% { box-shadow: 0 0 0 0 rgba(74,222,128,0); }
          50%     { box-shadow: 0 0 0 3px rgba(74,222,128,0.30); }
        }
        @keyframes scanLine {
          0%   { top: 6px;  opacity: 0.6; }
          10%  { opacity: 1; }
          90%  { opacity: 1; }
          100% { top: calc(100% - 8px); opacity: 0.6; }
        }
        @keyframes dialogIn {
          from { opacity: 0; transform: scale(0.96) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>

      {/* Map + sidebar layout */}
      <div style={{ background: "transparent" }}>
        <div className="max-w-[1400px] mx-auto px-6 py-6">
          <div className="flex gap-5" style={{ height: "calc(100vh - 220px)", minHeight: 520 }}>

            {/* Map */}
            <div className="flex-1 min-w-0 overflow-hidden" style={{
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(252,11,5,0.30)",
              borderRadius: 16,
              backdropFilter: "blur(24px)",
              WebkitBackdropFilter: "blur(24px)",
              boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
            }}>
              <LoadMapView
                loads={mapLoads}
                live
                fillHeight
                onMarkerClick={(ids) => {
                  const load = mapLoads.find(l => l.id === ids[0]) ?? mapLoads.find(l => l.status === "hot") ?? mapLoads[0];
                  if (load) setSelectedLoad(load);
                }}
              />
            </div>

            {/* Sidebar load list — no scroll, fixed window */}
            {sidebarOpen && (
              <div
                className="shrink-0 flex flex-col"
                style={{
                  width: 320,
                  height: "100%",
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(252,11,5,0.30)",
                  borderRadius: 16,
                  backdropFilter: "blur(24px)",
                  WebkitBackdropFilter: "blur(24px)",
                  boxShadow: "0 25px 50px rgba(0,0,0,0.5)",
                  overflow: "hidden",
                }}
              >
                {/* Sidebar header */}
                <div className="px-4 pt-4 pb-3 shrink-0" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-white font-bold text-[14px]">Available Loads</div>
                      {showSkeleton ? (
                        <div className="text-[11px] mt-0.5 flex items-center gap-1.5" style={{ color: "#4ade80" }}>
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: "spin 0.8s linear infinite", flexShrink: 0 }}>
                            <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
                          </svg>
                          Loading New Jobs...
                        </div>
                      ) : (
                        <div className="text-white/35 text-[11px] mt-0.5 flex items-center gap-1.5">
                          <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#4ade80", display: "inline-block", animation: "pulse 2s infinite" }} />
                          Live feed · {filtered.length} {filtered.length === 1 ? "job" : "jobs"}
                        </div>
                      )}
                    </div>
                    <Link
                      href="/load-board"
                      className="text-[11px] font-semibold transition hover:opacity-80 flex items-center gap-1"
                      style={{ color: "#fc0b05" }}
                    >
                      Full Board
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12h14M13 6l6 6-6 6"/>
                      </svg>
                    </Link>
                  </div>
                </div>

                {/* Cards — flex-fill, no overflow */}
                <div className="flex-1 flex flex-col px-3 py-3 overflow-hidden">
                  {error ? (
                    <div className="flex-1 flex items-center justify-center text-center px-4 text-[13px]" style={{ color: "#fca5a5" }}>
                      Couldn&apos;t reach the jobs API ({error}). Retrying automatically.
                    </div>
                  ) : loading ? (
                    <div className="flex-1 flex items-center justify-center text-white/30 text-[13px]">
                      Loading jobs…
                    </div>
                  ) : visibleLoads.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-white/30 text-[13px]">
                      {loads.length === 0 ? "No open container jobs right now" : "No jobs match current filters"}
                    </div>
                  ) : (
                    visibleLoads.map(load => (
                      <LoadRow
                        key={load.id}
                        load={load}
                        onClick={() => setSelectedLoad(load)}
                        isNew={newIds.has(load.id)}
                      />
                    ))
                  )}
                </div>

                {/* Footer count */}
                <div className="shrink-0 px-4 py-2.5 flex items-center justify-between"
                  style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
                  <span className="text-white/25 text-[10px]">Showing {visibleLoads.length} of {filtered.length}</span>
                  <span className="text-white/25 text-[10px]">Updates every 30s</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ExplainerBand
        image="/media/port-aerial.jpg"
        eyebrow="About the jobs map"
        title="Open container jobs, on the map."
        sub="See where drayage work is right now. Every pin is an open job posted on Draygo. Sign up as a carrier to see full details and bid."
        points={[
          { icon: "pin", title: "See where the work is", desc: "Spot clusters of jobs around the ports and ramps you serve." },
          { icon: "board", title: "Prefer a list?", desc: "The load board shows the same jobs with filters for distance, type, weight and size.", href: "/load-board" },
          { icon: "gavel", title: "Bid in a tap", desc: "Send your rate on any job and track your bids until they're accepted.", href: "/features/carrier-bids" },
          { icon: "phone", title: "Run it from the app", desc: "Drivers get job details, stop events and POD upload in the Draygo app.", href: "/features/driver-app" },
        ]}
        primary={{ label: "Start hauling, free", href: registerUrl("carrier") }}
        secondary={{ label: "Book a demo", href: "/demo" }}
        color="#27b30a"
      />
      <Footer />
      </div>

      {/* Booking dialog */}
      {selectedLoad && (
        <BookingDialog load={selectedLoad} onClose={() => setSelectedLoad(null)} />
      )}
    </div>
  );
}
