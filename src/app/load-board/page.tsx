"use client";
import React, { useState, useEffect, useMemo, useRef } from "react";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import LoadMapView from "./LoadMapView";
import { fetchBoardJobs, toBoardLoad, type BoardLoad, type BoardTab } from "@/lib/load-board-api";
import { ExplainerBand } from "@/components/marketing/Sections";
import { getLoginUrl, getRegisterUrl as registerUrl } from "@/lib/site";
import MarketingMotion from "@/components/marketing/MarketingMotion";

const POLL_MS = 30_000;


const DryIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 45.16 45.16" fill="#facc15" xmlns="http://www.w3.org/2000/svg" style={{ display: "block", flexShrink: 0 }}>
    <path d="M22.58,11.269c-6.237,0-11.311,5.075-11.311,11.312s5.074,11.312,11.311,11.312c6.236,0,11.311-5.074,11.311-11.312S28.816,11.269,22.58,11.269z M22.58,7.944c-1.219,0-2.207-0.988-2.207-2.206V2.207C20.373,0.988,21.361,0,22.58,0c1.219,0,2.207,0.988,2.207,2.207v3.531C24.787,6.956,23.798,7.944,22.58,7.944z M22.58,37.215c-1.219,0-2.207,0.988-2.207,2.207v3.53c0,1.22,0.988,2.208,2.207,2.208c1.219,0,2.207-0.988,2.207-2.208v-3.53C24.787,38.203,23.798,37.215,22.58,37.215z M32.928,12.231c-0.861-0.862-0.861-2.259,0-3.121l2.497-2.497c0.861-0.861,2.259-0.861,3.121,0c0.862,0.862,0.862,2.26,0,3.121l-2.497,2.497C35.188,13.093,33.791,13.093,32.928,12.231z M12.231,32.93c-0.862-0.863-2.259-0.863-3.121,0l-2.497,2.496c-0.861,0.861-0.862,2.26,0,3.121c0.862,0.861,2.26,0.861,3.121,0l2.497-2.498C13.093,35.188,13.093,33.79,12.231,32.93z M37.215,22.58c0-1.219,0.988-2.207,2.207-2.207h3.531c1.219,0,2.207,0.988,2.207,2.207c0,1.219-0.988,2.206-2.207,2.206h-3.531C38.203,24.786,37.215,23.799,37.215,22.58z M7.944,22.58c0-1.219-0.988-2.207-2.207-2.207h-3.53C0.988,20.373,0,21.361,0,22.58c0,1.219,0.988,2.206,2.207,2.206h3.531C6.956,24.786,7.944,23.799,7.944,22.58z M32.928,32.93c0.862-0.861,2.26-0.861,3.121,0l2.497,2.497c0.862,0.86,0.862,2.259,0,3.12s-2.259,0.861-3.121,0l-2.497-2.497C32.066,35.188,32.066,33.791,32.928,32.93z M12.231,12.231c0.862-0.862,0.862-2.259,0-3.121L9.734,6.614c-0.862-0.862-2.259-0.862-3.121,0c-0.862,0.861-0.862,2.259,0,3.12l2.497,2.497C9.972,13.094,11.369,13.094,12.231,12.231z"/>
  </svg>
);
const ImportIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3v14"/><path d="M5 10l7 7 7-7"/><path d="M5 21h14"/>
  </svg>
);
const ExportIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#f97316" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 21V7"/><path d="M5 14l7-7 7 7"/><path d="M5 3h14"/>
  </svg>
);
const ReeferIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="80 320 64 64" fill="#38bdf8" xmlns="http://www.w3.org/2000/svg" style={{ display: "block", flexShrink: 0 }}>
    <path d="m109.044 346.923-7.674-4.43s-1.898-8.897-1.898-8.897c-.338-1.582-1.896-2.593-3.478-2.255-1.583.337-2.593 1.896-2.255 3.478 0 0 .795 3.727.795 3.727s-3.67-2.119-3.67-2.119c-1.401-.809-3.195-.328-4.004 1.073s-.328 3.195 1.073 4.004c0 0 3.67 2.119 3.67 2.119s-3.626 1.175-3.626 1.175c-1.539.498-2.383 2.153-1.884 3.691.498 1.539 2.153 2.384 3.692 1.885 0 0 8.654-2.805 8.654-2.805s7.674 4.431 7.674 4.431-7.674 4.431-7.674 4.431-8.654-2.805-8.654-2.805c-1.539-.499-3.194.346-3.692 1.885-.499 1.538.345 3.193 1.884 3.691 0 0 3.626 1.175 3.626 1.175s-3.67 2.119-3.67 2.119c-1.401.809-1.882 2.603-1.073 4.004s2.603 1.882 4.004 1.073c0 0 3.67-2.119 3.67-2.119s-.795 3.727-.795 3.727c-.338 1.582.672 3.141 2.255 3.478 1.582.338 3.14-.673 3.478-2.255 0 0 1.898-8.897 1.898-8.897s7.674-4.43 7.674-4.43v8.861s-6.756 6.092-6.756 6.092c-1.202 1.084-1.297 2.938-.214 4.14 1.083 1.201 2.938 1.297 4.14.214 0 0 2.83-2.553 2.83-2.553v4.238c0 1.618 1.313 2.931 2.931 2.931 1.617 0 2.931-1.313 2.931-2.931v-4.238s2.83 2.553 2.83 2.553c1.201 1.083 3.056.987 4.14-.214 1.083-1.202.987-3.056-.214-4.14 0 0-6.756-6.092-6.756-6.092v-8.861s7.674 4.43 7.674 4.43 1.898 8.897 1.898 8.897c.337 1.582 1.896 2.593 3.478 2.255 1.582-.337 2.593-1.896 2.255-3.478 0 0-.795-3.727-.795-3.727s3.67 2.119 3.67 2.119c1.401.809 3.195.328 4.004-1.073.808-1.401.328-3.195-1.073-4.004 0 0-3.67-2.119-3.67-2.119s3.625-1.175 3.625-1.175c1.539-.498 2.384-2.153 1.885-3.691-.499-1.539-2.153-2.384-3.692-1.885 0 0-8.654 2.805-8.654 2.805s-7.674-4.431-7.674-4.431 7.674-4.431 7.674-4.431 8.654 2.805 8.654 2.805c1.539.499 3.193-.346 3.692-1.885.499-1.538-.346-3.193-1.885-3.691 0 0-3.625-1.175-3.625-1.175s3.67-2.119 3.67-2.119c1.401-.809 1.881-2.603 1.073-4.004-.809-1.401-2.603-1.882-4.004-1.073 0 0-3.67 2.119-3.67 2.119s.795-3.727.795-3.727c.338-1.582-.673-3.141-2.255-3.478-1.582-.338-3.141.673-3.478 2.255 0 0-1.898 8.897-1.898 8.897s-7.674 4.43-7.674 4.43v-8.861s6.756-6.092 6.756-6.092c1.201-1.084 1.297-2.938.214-4.14-1.084-1.201-2.939-1.297-4.14-.214 0 0-2.83 2.553-2.83 2.553v-4.238c0-1.618-1.314-2.931-2.931-2.931-1.618 0-2.931 1.313-2.931 2.931v4.238s-2.83-2.553-2.83-2.553c-1.202-1.083-3.057-.987-4.14.214-1.083 1.202-.988 3.056.214 4.14 0 0 6.756 6.092 6.756 6.092z"/>
  </svg>
);
const HotIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ display: "block", flexShrink: 0 }}>
    <path fill="#f97316" d="M12 23c-4.4 0-8-3.1-8-7 0-3 2.3-5.1 4-7l3.5 3.5c0-2-.5-4.5-1-6C13 8 16 12 16 14c1-1 1.5-2.5 1.5-4 0 3.5 1.5 5 1.5 7 0 3.3-3.1 6-7 6z"/>
  </svg>
);
const UrgentIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" style={{ display: "block", flexShrink: 0 }}>
    <path fill="#facc15" d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
  </svg>
);
const HazmatIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", flexShrink: 0 }}>
    <path d="M12 2L2 12l10 10 10-10L12 2z"/>
    <line x1="12" y1="8" x2="12" y2="13"/><circle cx="12" cy="16" r="0.5" fill="#ef4444"/>
  </svg>
);
const FlatRackIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", flexShrink: 0 }}>
    <rect x="1" y="14" width="22" height="3" rx="1"/>
    <rect x="1" y="7" width="4" height="7" rx="0.5"/>
    <rect x="19" y="7" width="4" height="7" rx="0.5"/>
  </svg>
);
const TankIcon = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#a78bfa" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", flexShrink: 0 }}>
    <ellipse cx="12" cy="12" rx="10" ry="6"/>
    <line x1="2" y1="12" x2="22" y2="12"/>
    <line x1="4" y1="9" x2="4" y2="15"/>
    <line x1="20" y1="9" x2="20" y2="15"/>
  </svg>
);



const TYPE_CHIP_LB: Record<string, { icon: React.ReactNode; label: string; color: string }> = {
  dry:      { label: "Dry",       color: "#facc15", icon: <DryIcon size={11} /> },
  reefer:   { label: "Reefer",    color: "#38bdf8", icon: <ReeferIcon size={11} /> },
  hot_load: { label: "Hot Load",  color: "#f97316", icon: <HotIcon size={11} /> },
  urgent:   { label: "Urgent",    color: "#facc15", icon: <UrgentIcon size={11} /> },
  hazmat:   { label: "Hazmat",    color: "#ef4444", icon: <HazmatIcon size={11} /> },
  flat:     { label: "Flatrack",  color: "#94a3b8", icon: <FlatRackIcon size={11} /> },
  tank:     { label: "Tank",      color: "#a78bfa", icon: <TankIcon size={11} /> },
};

const TYPE_ICON: Record<string, React.ReactNode> = {
  dry:      <DryIcon size={22} />,
  import:   <ImportIcon size={22} />,
  export:   <ExportIcon size={22} />,
  reefer:   <ReeferIcon size={22} />,
  hot_load: <HotIcon size={22} />,
  urgent:   <UrgentIcon size={22} />,
  hazmat:   <HazmatIcon size={22} />,
  flat:     <FlatRackIcon size={22} />,
  tank:     <TankIcon size={22} />,
};

// Colours from the DrayGo driver app's Load Board.
const C = {
  bg:      "#0b0f19",
  card:    "#141a28",
  border:  "#262d3d",
  inset:   "#0a0d15",
  green:   "#34d33a",
  yellow:  "#ffb300",
  red:     "#ef4444",
  blue:    "#1e9be8",
  orange:  "#ff8a3d",
  lime:    "#a3c93a",
  text:    "#ffffff",
  dim:     "rgba(255,255,255,0.55)",
  faint:   "rgba(255,255,255,0.38)",
};
const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const localKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function BookingDialog({ count, onClose }: { count: number; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(4,7,14,0.78)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
      onClick={onClose}>
      <div className="w-full max-w-sm rounded-md overflow-hidden shadow-2xl"
        style={{ background: C.card, border: `1px solid ${C.border}` }}
        onClick={e => e.stopPropagation()}>
        <div className="px-6 pt-6 pb-5 flex items-start justify-between" style={{ borderBottom: `1px solid ${C.border}` }}>
          <div>
            <h2 className="text-white text-[22px] font-bold leading-tight">Booking Info</h2>
            <div className="flex items-center gap-1.5 mt-1.5">
              <span className="w-2 h-2 rounded-full animate-pulse inline-block" style={{ background: C.green }} />
              <span className="text-[12px]" style={{ color: C.dim }}>{count} {count === 1 ? "load" : "loads"} available now</span>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-md flex items-center justify-center transition hover:bg-white/10" style={{ border: `1px solid ${C.border}` }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div className="px-6 py-7 text-center">
          <div className="w-14 h-14 rounded-md flex items-center justify-center mx-auto mb-5" style={{ background: "rgba(52,211,58,0.12)", border: "1px solid rgba(52,211,58,0.35)" }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={C.green} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
              <polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
            </svg>
          </div>
          <p className="text-white font-semibold text-[16px]">Want to book this load?</p>
          <p className="text-[13px] mt-2 leading-relaxed" style={{ color: C.dim }}>Sign in or create a free account to bid on loads and see full job details.</p>
        </div>
        <div className="px-6 pb-6 flex gap-3">
          <a href={getLoginUrl()} className="flex-1 flex items-center justify-center py-3 rounded-md text-[14px] font-bold text-white transition hover:bg-white/5" style={{ background: C.inset, border: `1px solid ${C.border}` }}>Sign In</a>
          <a href={registerUrl()} className="flex-1 flex items-center justify-center py-3 rounded-md text-[14px] font-bold transition hover:opacity-90" style={{ background: C.green, color: "#06200a" }}>Sign Up Free</a>
        </div>
      </div>
    </div>
  );
}

function LoadCard({ load, idx, onClick, refreshing = false, isNew = false }: { load?: BoardLoad; idx: number; onClick: () => void; refreshing?: boolean; isNew?: boolean }) {
  const [hovered, setHovered] = useState(false);
  const cardStyle: React.CSSProperties = { background: C.card, border: `1px solid ${C.border}`, borderRadius: 6 };

  if (refreshing || !load) {
    return (
      <div className="relative overflow-hidden flex flex-col" style={{ ...cardStyle, minHeight: 360 }}>
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "linear-gradient(90deg, transparent 20%, rgba(255,255,255,0.05) 50%, transparent 80%)", backgroundSize: "200% 100%", animation: "shimmerSweep 1.1s ease-in-out infinite" }} />
        <div className="p-5 flex items-start gap-4">
          <div style={{ width: 60, height: 66, borderRadius: 6, background: "rgba(255,255,255,0.06)" }} />
          <div style={{ flex: 1, paddingTop: 4 }}>
            <div style={{ height: 14, width: "50%", borderRadius: 4, background: "rgba(255,255,255,0.07)", marginBottom: 10 }} />
            <div style={{ height: 10, width: "70%", borderRadius: 4, background: "rgba(255,255,255,0.05)" }} />
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <div style={{ width: 26, height: 26, borderRadius: "50%", border: "2.5px solid rgba(255,255,255,0.10)", borderTopColor: C.green, animation: "spin 0.75s linear infinite" }} />
          <span style={{ color: C.faint, fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", fontFamily: MONO }}>New job loading</span>
        </div>
        <div className="p-5"><div style={{ height: 60, borderRadius: 6, background: C.inset }} /></div>
      </div>
    );
  }

  const isHot   = load.status === "hot";
  const num     = String(idx + 1).padStart(2, "0");
  const chip    = TYPE_CHIP_LB[load.type];
  const icon    = isHot ? <HotIcon size={22} /> : (TYPE_ICON[load.type] ?? TYPE_ICON.import);

  return (
    <div className="relative flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        ...cardStyle,
        border: `1px solid ${hovered ? "rgba(52,211,58,0.45)" : C.border}`,
        boxShadow: hovered ? "0 10px 30px rgba(0,0,0,0.45), 0 0 0 1px rgba(52,211,58,0.10)" : "0 2px 10px rgba(0,0,0,0.25)",
        animation: isNew ? "slideInNew 0.4s ease" : undefined,
      }}>

      {/* Hover: sign-in panel slides in from the left */}
      <div aria-hidden={!hovered}
        className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 px-6"
        style={{
          background: "linear-gradient(160deg, #182235 0%, #121a29 100%)",
          transform: hovered ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 0.32s cubic-bezier(0.23,1,0.32,1)",
        }}>
        <div className="flex items-center justify-center rounded-md" style={{ width: 52, height: 52, background: "rgba(52,211,58,0.14)", border: "1px solid rgba(52,211,58,0.40)" }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={C.green} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
        </div>
        <div className="text-center">
          <p className="text-[17px] font-bold text-white">Sign in to see details</p>
          <p className="text-[13px] mt-1" style={{ color: C.dim }}>Bid on loads and see the full route</p>
        </div>
        <div className="flex gap-3 w-full mt-2" style={{ maxWidth: 340 }}>
          <a href={getLoginUrl()} tabIndex={hovered ? 0 : -1} className="flex-1 flex items-center justify-center py-3 rounded-md text-[14px] font-bold text-white transition hover:bg-white/5" style={{ border: "1px solid rgba(255,255,255,0.22)" }}>Sign In</a>
          <a href={registerUrl()} tabIndex={hovered ? 0 : -1} className="flex-1 flex items-center justify-center py-3 rounded-md text-[14px] font-bold transition hover:brightness-110" style={{ background: C.green, color: "#06200a" }}>Sign Up</a>
        </div>
      </div>

      {/* Card content, faded out while the sign-in panel is showing */}
      <div className="flex flex-col flex-1" style={{ opacity: hovered ? 0 : 1, transition: "opacity 0.2s ease" }}>

      {/* Header: badge · id · price */}
      <div className="p-5 pb-4 flex items-start gap-4">
        <div className="shrink-0 flex flex-col items-center justify-center gap-1"
          style={{ width: 60, height: 66, borderRadius: 6, background: isHot ? "rgba(239,68,68,0.16)" : "rgba(52,211,58,0.10)" }}>
          {icon}
          <span className="text-[20px] font-extrabold leading-none" style={{ color: isHot ? C.red : C.text }}>{num}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[18px] font-bold text-white truncate">{load.ref}</span>
            {isNew && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ background: "rgba(52,211,58,0.16)", color: C.green, letterSpacing: "0.08em", fontFamily: MONO }}>NEW</span>}
          </div>
          <div className="text-[13px] mt-1 truncate" style={{ color: C.dim }}>{[load.mode, load.equipment].filter(Boolean).join(" · ")}</div>
          {load.posted && (
            <div className="text-[11px] mt-1.5" style={{ color: C.faint, fontFamily: MONO, letterSpacing: "0.16em" }}>
              POST · <span style={{ color: C.dim }}>{load.posted.toUpperCase()}</span>
            </div>
          )}
        </div>
        <div className="shrink-0 flex flex-col items-end gap-2.5">
          <span className="text-[22px] font-extrabold text-white leading-none">{load.rate > 0 ? `$${load.rate.toLocaleString()}` : "—"}</span>
          {chip && (
            <span className="text-[10px] font-bold px-2.5 py-1 rounded" style={{ background: `${chip.color}1f`, color: chip.color, letterSpacing: "0.12em", fontFamily: MONO }}>
              {chip.label.toUpperCase()}
            </span>
          )}
        </div>
      </div>

      {/* Route */}
      <div className="px-5 pb-4">
        <div className="flex gap-3">
          <div className="flex flex-col items-center pt-1" style={{ width: 14 }}>
            <span style={{ width: 14, height: 14, borderRadius: "50%", background: C.blue, flexShrink: 0 }} />
            <span style={{ width: 2, flex: 1, background: "rgba(255,255,255,0.18)", margin: "4px 0" }} />
            <span style={{ width: 14, height: 14, borderRadius: "50%", border: `3px solid ${C.green}`, flexShrink: 0 }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[14px] font-bold text-white truncate">{[load.terminal, load.origin].filter(Boolean).join(", ")}</div>
            <div className="text-[12px] mt-0.5" style={{ color: C.dim }}>Pickup · {[load.pickupDate, load.pickupTime].filter(Boolean).join(" · ")}</div>
            <div className="text-[12px] mt-4" style={{ color: C.dim }}>Dropoff · {[load.dropoffDate, load.dropoffTime].filter(Boolean).join(" · ")}</div>
            <div className="text-[14px] font-bold text-white mt-0.5 truncate">{load.dest}</div>
          </div>
        </div>
      </div>

      {/* Stats panel */}
      <div className="px-5 pb-4">
        <div className="grid grid-cols-3 rounded-md py-3" style={{ background: C.inset }}>
          {[
            { label: "DISTANCE", value: load.miles ? `${load.miles}Mi` : "—", color: C.blue },
            { label: "WEIGHT",   value: load.weight.toLowerCase(), color: C.orange },
            { label: "TYPE",     value: (chip?.label ?? load.type).toUpperCase(), color: C.lime },
          ].map((d, i) => (
            <div key={d.label} className="text-center px-1" style={{ borderLeft: i ? "1.5px solid rgba(255,255,255,0.22)" : "none" }}>
              <div className="text-[10px]" style={{ color: C.faint, fontFamily: MONO, letterSpacing: "0.18em" }}>{d.label}</div>
              <div className="text-[17px] font-bold mt-1" style={{ color: d.color, fontFamily: MONO }}>{d.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer: status · actions */}
      <div className="px-5 pb-5 mt-auto flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <div className="text-[14px] font-bold text-white truncate">{load.statusLabel || "Available"}</div>
          <div className="text-[11px] mt-1 truncate" style={{ color: C.faint }}>
            {isHot ? "Driver Express" : "Port board"}
          </div>
        </div>
        <button onClick={onClick} className="shrink-0 text-[13px] font-bold text-white rounded-md transition hover:bg-white/5"
          style={{ background: C.inset, padding: "10px 13px", letterSpacing: "0.04em" }}>
          Details
        </button>
        <button onClick={onClick} className="shrink-0 text-[13px] font-bold rounded-md transition hover:brightness-110"
          style={{ background: C.green, color: "#06200a", padding: "10px 15px", letterSpacing: "0.1em" }}>
          ACCEPT
        </button>
      </div>
      </div>{/* end card content */}
    </div>
  );
}

function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className="inline-flex items-center gap-2 shrink-0 text-[14px] font-semibold rounded-md transition-all"
      style={{
        padding: "10px 18px",
        background: active ? C.yellow : C.card,
        color: active ? "#111" : C.dim,
        border: `1px solid ${active ? C.yellow : C.border}`,
      }}>
      {children}
    </button>
  );
}

export default function LoadBoardPage() {
  const [showDialog, setShowDialog] = useState(false);
  const [activeTab, setActiveTab]   = useState<BoardTab>("all");
  const [viewMode, setViewMode]     = useState<"list" | "map">("list");
  // null = every date; clicking the active date clears it. Starts on today, set after mount so the
  // statically exported HTML (built on another day) doesn't decide it; undefined until then.
  const [selectedDate, setSelectedDate] = useState<string | null | undefined>(undefined);
  useEffect(() => { setSelectedDate(localKey(new Date())); }, []);
  const [loads, setLoads]           = useState<BoardLoad[]>([]);
  const [total, setTotal]           = useState<number | null>(null);
  const [cursor, setCursor]         = useState<string | null>(null);
  const [loading, setLoading]       = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError]           = useState<string | null>(null);
  const [newIds, setNewIds]         = useState<Set<string>>(new Set());
  const knownIdsRef = useRef<Set<string>>(new Set());

  const dates = useMemo(() => {
    const today = new Date();
    // Today plus the next 29 days.
    return Array.from({ length: 30 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const key = localKey(d);
      return { key, day: d.toLocaleDateString("en-US", { weekday: "short" }), date: d.getDate() };
    });
  }, []);

  // First page on load / filter change, then refresh it every POLL_MS; loads not seen before get a NEW badge.
  useEffect(() => {
    if (selectedDate === undefined) return;
    const ctrl = new AbortController();
    let first = true;
    knownIdsRef.current = new Set();
    setLoading(true);
    setLoads([]);
    setNewIds(new Set());

    const load = () =>
      fetchBoardJobs({ jobTab: activeTab, pickupDate: selectedDate ?? undefined }, ctrl.signal)
        .then(page => {
          const next = page.data.map(toBoardLoad);
          if (!first) {
            const fresh = next.filter(l => !knownIdsRef.current.has(l.id)).map(l => l.id);
            if (fresh.length) {
              setNewIds(prev => new Set([...prev, ...fresh]));
              setTimeout(() => setNewIds(prev => { const s = new Set(prev); fresh.forEach(id => s.delete(id)); return s; }), 4000);
            }
          }
          next.forEach(l => knownIdsRef.current.add(l.id));
          first = false;
          setLoads(next);
          setCursor(page.hasMore ? page.nextCursor : null);
          if (page.total != null) setTotal(page.total);
          setError(null);
        })
        .catch(err => {
          if (!ctrl.signal.aborted) setError(err instanceof Error ? err.message : "Could not load the board");
        })
        .finally(() => { if (!ctrl.signal.aborted) setLoading(false); });

    load();
    const timer = setInterval(load, POLL_MS);
    return () => { ctrl.abort(); clearInterval(timer); };
  }, [activeTab, selectedDate]);

  const loadMore = () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    fetchBoardJobs({ jobTab: activeTab, pickupDate: selectedDate ?? undefined, cursor })
      .then(page => {
        const more = page.data.map(toBoardLoad);
        more.forEach(l => knownIdsRef.current.add(l.id));
        setLoads(prev => [...prev, ...more.filter(l => !prev.some(p => p.id === l.id))]);
        setCursor(page.hasMore ? page.nextCursor : null);
      })
      .catch(err => setError(err instanceof Error ? err.message : "Could not load more loads"))
      .finally(() => setLoadingMore(false));
  };

  const count = total ?? loads.length;

  return (
    <div style={{ background: C.bg, minHeight: "100vh", color: C.text }}>
      <style>{`
        @keyframes shimmerSweep { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes slideInNew {
          0%   { opacity: 0; transform: translateY(-14px) scale(0.97); }
          60%  { opacity: 1; transform: translateY(3px) scale(1.01); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
      <Nav />
      <MarketingMotion />
      {showDialog && <BookingDialog count={count} onClose={() => setShowDialog(false)} />}

      <section className="py-10">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6">

          {/* Title + view toggle */}
          <div className="flex items-center justify-between gap-4 flex-wrap mb-6">
            <div className="flex items-baseline gap-3 flex-wrap">
              <h1 className="text-[32px] font-bold text-white leading-tight">Load Board</h1>
              <p className="text-[16px]" style={{ color: C.dim }}>{loading ? "Loading loads…" : `${count} ${count === 1 ? "load" : "loads"} available`}</p>
            </div>
            <div className="flex rounded-md overflow-hidden" style={{ border: `1px solid ${C.border}`, background: C.card }}>
              {(["list", "map"] as const).map(mode => (
                <button key={mode} onClick={() => setViewMode(mode)}
                  className="flex items-center gap-2 text-[13px] font-bold transition"
                  style={{ padding: "9px 18px", background: viewMode === mode ? C.green : "transparent", color: viewMode === mode ? "#06200a" : C.dim }}>
                  {mode === "map"
                    ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4z"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>
                    : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>}
                  {mode === "map" ? "Map" : "List"}
                </button>
              ))}
            </div>
          </div>

          {/* Date strip */}
          <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1 mb-5">
            {dates.map(d => {
              const active = selectedDate === d.key;
              return (
                <button key={d.key} onClick={() => setSelectedDate(active ? null : d.key)}
                  className="shrink-0 flex flex-col items-center justify-center rounded-md transition-all"
                  style={{ width: 58, height: 68, background: active ? C.green : C.card, border: `1px solid ${active ? C.green : C.border}` }}>
                  <span className="text-[12px]" style={{ color: active ? "#0b3d10" : C.dim }}>{d.day}</span>
                  <span className="text-[17px] font-bold leading-tight" style={{ color: active ? "#06200a" : C.text }}>{d.date}</span>
                  <span className="mt-1 rounded-full" style={{ width: 6, height: 6, background: active ? "#06200a" : C.green }} />
                </button>
              );
            })}
          </div>

          {/* Filters */}
          {/* Filters (the API's load-board tabs) */}
          <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-1 mb-6">
            {([
              { key: "all",          label: "All Loads",  icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/></svg> },
              { key: "import",       label: "Import",     icon: <ImportIcon size={16} /> },
              { key: "export",       label: "Export",     icon: <ExportIcon size={16} /> },
              { key: "refrigerated", label: "Reefer",     icon: <ReeferIcon size={16} /> },
              { key: "hot_load",     label: "Hot Load",   icon: <HotIcon size={16} /> },
              { key: "urgent_load",  label: "Urgent",     icon: <UrgentIcon size={16} /> },
              { key: "hazmat",       label: "Hazmat",     icon: <HazmatIcon size={16} /> },
              { key: "flat_rack",    label: "Flat Rack",  icon: <FlatRackIcon size={16} /> },
            ] as { key: BoardTab; label: string; icon: React.ReactNode }[]).map(t => (
              <Pill key={t.key} active={activeTab === t.key} onClick={() => setActiveTab(t.key)}>{t.icon}{t.label}</Pill>
            ))}
          </div>

          {error && (
            <div className="rounded-md px-4 py-3 mb-5 text-[13px]" style={{ background: "rgba(239,68,68,0.10)", border: "1px solid rgba(239,68,68,0.35)", color: "#fca5a5" }}>
              Couldn&apos;t reach the load board ({error}). Retrying automatically.
            </div>
          )}

          {/* Map or cards */}
          {viewMode === "map" ? (
            <div className="rounded-md overflow-hidden" style={{ border: `1px solid ${C.border}`, background: C.card }}>
              <LoadMapView loads={loads} live onMarkerClick={() => setShowDialog(true)} />
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 8 }, (_, i) => <LoadCard key={`skeleton-${i}`} idx={i} onClick={() => {}} refreshing />)}
            </div>
          ) : loads.length === 0 ? (
            <div className="rounded-md py-16 text-center" style={{ background: C.card, border: `1px solid ${C.border}`, color: C.dim }}>
              No loads match these filters right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {loads.map((load, idx) => (
                <LoadCard key={load.id} load={load} idx={idx} onClick={() => setShowDialog(true)} isNew={newIds.has(load.id)} />
              ))}
            </div>
          )}

          {viewMode === "list" && cursor && !loading && (
            <div className="flex justify-center mt-6">
              <button onClick={loadMore} disabled={loadingMore}
                className="text-[13px] font-bold rounded-md transition hover:bg-white/5 disabled:opacity-60"
                style={{ padding: "11px 22px", border: `1px solid ${C.border}`, background: C.card, color: C.text }}>
                {loadingMore ? "Loading…" : "Load more"}
              </button>
            </div>
          )}

          <div className="flex items-center justify-between mt-6 text-[13px]">
            <span style={{ color: C.faint }}>Showing {loads.length} of {count} loads · live feed</span>
            <button onClick={() => setShowDialog(true)} className="font-bold transition hover:opacity-80" style={{ color: C.green }}>+ Post a Load</button>
          </div>
        </div>
      </section>

      <ExplainerBand
        image="/media/container-truck-yard.jpg"
        color="#27b30a"
        eyebrow="About the load board"
        title="Live drayage loads, posted on DrayGo."
        sub="Every load here is a real container job posted by a shipper or broker on DrayGo. Carriers bid with their rate; shippers and brokers compare bids and book."
        points={[
          { icon: "board", title: "For carriers", desc: "Filter by distance, container type, weight and size, then bid with your rate.", href: "/features/load-board" },
          { icon: "gavel", title: "For shippers & brokers", desc: "Post a container job and collect bids from verified carriers.", href: "/features/carrier-bids" },
          { icon: "badge", title: "Verified carriers", desc: "Carriers sign up with their MC/DOT number, checked against FMCSA data.", href: "/features/mc-dot-verification" },
          { icon: "map", title: "Tracked to delivery", desc: "Booked loads are tracked live, with arrival and departure events at every stop.", href: "/features/live-tracking" },
        ]}
        primary={{ label: "Start hauling, free", href: registerUrl("carrier") }}
        secondary={{ label: "Post a load", href: registerUrl("shipper") }}
      />
      <Footer />
    </div>
  );
}
