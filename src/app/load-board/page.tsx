"use client";
import React, { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import LoadMapView from "./LoadMapView";

const LOADS = [
  { id: "DG-4821", mode: "Drayage",    origin: "LA/Long Beach",  terminal: "APM Terminal",   dest: "Ontario, CA",      container: "40' HC",  miles: 58,  weight: "42K", rate: 1850, avail: "Today",    status: "hot",       type: "dry",      pickupTime: "07:00 AM", dropoffTime: "10:30 AM", fsc: "19.5%" },
  { id: "DG-4822", mode: "Drayage",    origin: "NY/NJ Port",     terminal: "Maher Terminal", dest: "Newark, NJ",       container: "20' Std", miles: 12,  weight: "28K", rate: 650,  avail: "Today",    status: "available", type: "dry",      pickupTime: "09:00 AM", dropoffTime: "11:00 AM", fsc: "17.2%" },
  { id: "DG-4823", mode: "Intermodal", origin: "Savannah, GA",   terminal: "GPA Garden City",dest: "Atlanta, GA",      container: "40' Std", miles: 246, weight: "35K", rate: 2200, avail: "Tomorrow", status: "available", type: "dry",      pickupTime: "06:30 AM", dropoffTime: "02:00 PM", fsc: "21.0%" },
  { id: "DG-4824", mode: "Drayage",    origin: "Houston, TX",    terminal: "Bayport Term.",  dest: "Pasadena, TX",     container: "45' HC",  miles: 34,  weight: "44K", rate: 1100, avail: "Today",    status: "available", type: "hazmat",   pickupTime: "10:00 AM", dropoffTime: "12:30 PM", fsc: "18.8%" },
  { id: "DG-4825", mode: "Port→Port",  origin: "Seattle, WA",    terminal: "SSA T-18",       dest: "Tacoma, WA",       container: "20' Rfr", miles: 28,  weight: "18K", rate: 980,  avail: "Today",    status: "hot",       type: "reefer",   pickupTime: "08:00 AM", dropoffTime: "10:00 AM", fsc: "22.3%" },
  { id: "DG-4826", mode: "Drayage",    origin: "Miami, FL",      terminal: "PortMiami D",    dest: "Medley, FL",       container: "40' HC",  miles: 22,  weight: "38K", rate: 875,  avail: "Tomorrow", status: "available", type: "dry",      pickupTime: "07:30 AM", dropoffTime: "09:30 AM", fsc: "16.5%" },
  { id: "DG-4827", mode: "Intermodal", origin: "Chicago, IL",    terminal: "BNSF Alliance",  dest: "Indianapolis, IN", container: "53' Std", miles: 184, weight: "41K", rate: 1750, avail: "Jun 17",   status: "available", type: "urgent",   pickupTime: "05:00 AM", dropoffTime: "01:00 PM", fsc: "20.1%" },
  { id: "DG-4828", mode: "Drayage",    origin: "Norfolk, VA",    terminal: "NIT Terminal",   dest: "Richmond, VA",     container: "40' Std", miles: 95,  weight: "30K", rate: 1200, avail: "Today",    status: "hot",       type: "hot_load", pickupTime: "06:00 AM", dropoffTime: "09:30 AM", fsc: "23.7%" },
  { id: "DG-4829", mode: "Drayage",    origin: "Baltimore, MD",  terminal: "Seagirt Marine", dest: "Frederick, MD",    container: "20' Std", miles: 62,  weight: "22K", rate: 890,  avail: "Tomorrow", status: "available", type: "reefer",   pickupTime: "08:30 AM", dropoffTime: "11:00 AM", fsc: "18.0%" },
  { id: "DG-4830", mode: "Port→Port",  origin: "LA/LB — TTI",   terminal: "TTI Terminal",   dest: "LA/LB — Trapac",   container: "40' HC",  miles: 8,   weight: "36K", rate: 420,  avail: "Today",    status: "available", type: "flat",     pickupTime: "11:00 AM", dropoffTime: "12:00 PM", fsc: "15.9%" },
  { id: "DG-4831", mode: "Intermodal", origin: "Dallas, TX",     terminal: "BNSF Alliance",  dest: "Memphis, TN",      container: "40' Std", miles: 468, weight: "32K", rate: 3100, avail: "Jun 17",   status: "available", type: "urgent",   pickupTime: "04:00 AM", dropoffTime: "03:00 PM", fsc: "21.8%" },
  { id: "DG-4832", mode: "Drayage",    origin: "Charleston, SC", terminal: "Wando Welch",    dest: "Greenville, SC",   container: "45' HC",  miles: 218, weight: "43K", rate: 2400, avail: "Tomorrow", status: "hot",       type: "hot_load", pickupTime: "07:00 AM", dropoffTime: "01:30 PM", fsc: "24.5%" },
];

const LIVE_POOL = [
  { id: "DG-4833", mode: "Drayage",    origin: "Boston, MA",     terminal: "Conley Term.",   dest: "Worcester, MA",    container: "40' HC",  miles: 45,  weight: "34K", rate: 1300, avail: "Today",    status: "hot",       type: "dry",      pickupTime: "08:00 AM", dropoffTime: "10:30 AM", fsc: "20.4%" },
  { id: "DG-4834", mode: "Intermodal", origin: "Portland, OR",   terminal: "Terminal 6",     dest: "Eugene, OR",       container: "40' Std", miles: 113, weight: "29K", rate: 1650, avail: "Tomorrow", status: "available", type: "reefer",   pickupTime: "06:00 AM", dropoffTime: "10:00 AM", fsc: "17.8%" },
  { id: "DG-4835", mode: "Drayage",    origin: "Tampa, FL",      terminal: "Port Tampa",     dest: "Orlando, FL",      container: "20' Std", miles: 78,  weight: "25K", rate: 960,  avail: "Today",    status: "available", type: "hazmat",   pickupTime: "09:30 AM", dropoffTime: "12:00 PM", fsc: "19.1%" },
  { id: "DG-4836", mode: "Port→Port",  origin: "Tacoma, WA",     terminal: "T-4 Terminal",   dest: "Seattle, WA",      container: "45' HC",  miles: 31,  weight: "40K", rate: 780,  avail: "Today",    status: "hot",       type: "flat",     pickupTime: "07:00 AM", dropoffTime: "09:00 AM", fsc: "22.0%" },
  { id: "DG-4837", mode: "Drayage",    origin: "Oakland, CA",    terminal: "Outer Harbor",   dest: "Stockton, CA",     container: "40' HC",  miles: 82,  weight: "37K", rate: 1450, avail: "Tomorrow", status: "available", type: "reefer",   pickupTime: "10:00 AM", dropoffTime: "01:30 PM", fsc: "18.5%" },
  { id: "DG-4838", mode: "Intermodal", origin: "Detroit, MI",    terminal: "Conrail Yard",   dest: "Columbus, OH",     container: "53' Std", miles: 165, weight: "44K", rate: 2100, avail: "Jun 27",   status: "available", type: "urgent",   pickupTime: "05:30 AM", dropoffTime: "11:00 AM", fsc: "21.3%" },
  { id: "DG-4839", mode: "Drayage",    origin: "San Diego, CA",  terminal: "National City",  dest: "Los Angeles, CA",  container: "20' Rfr", miles: 118, weight: "18K", rate: 1580, avail: "Today",    status: "hot",       type: "hot_load", pickupTime: "06:30 AM", dropoffTime: "10:30 AM", fsc: "24.2%" },
  { id: "DG-4840", mode: "Drayage",    origin: "Wilmington, DE", terminal: "Port of Wilm.",  dest: "Philadelphia, PA", container: "40' Std", miles: 28,  weight: "31K", rate: 740,  avail: "Tomorrow", status: "available", type: "dry",      pickupTime: "08:00 AM", dropoffTime: "09:30 AM", fsc: "16.7%" },
  { id: "DG-4841", mode: "Drayage",    origin: "Philadelphia, PA",terminal: "PhilaPORT",     dest: "Allentown, PA",    container: "40' HC",  miles: 59,  weight: "39K", rate: 1090, avail: "Today",    status: "available", type: "dry",      pickupTime: "09:00 AM", dropoffTime: "11:30 AM", fsc: "18.9%" },
  { id: "DG-4842", mode: "Intermodal", origin: "Kansas City, MO",terminal: "BNSF Intermodal",dest: "Wichita, KS",      container: "53' Std", miles: 202, weight: "38K", rate: 2350, avail: "Jun 27",   status: "available", type: "urgent",   pickupTime: "04:30 AM", dropoffTime: "12:00 PM", fsc: "20.6%" },
  { id: "DG-4843", mode: "Drayage",    origin: "New Orleans, LA",terminal: "ICTSI Louisiana",dest: "Baton Rouge, LA",  container: "40' HC",  miles: 81,  weight: "42K", rate: 1480, avail: "Today",    status: "hot",       type: "dry",      pickupTime: "07:30 AM", dropoffTime: "10:30 AM", fsc: "23.1%" },
  { id: "DG-4844", mode: "Port→Port",  origin: "Long Beach, CA", terminal: "Pier J",         dest: "LA/LB — Yusen",   container: "40' Std", miles: 5,   weight: "33K", rate: 310,  avail: "Today",    status: "available", type: "flat",     pickupTime: "01:00 PM", dropoffTime: "02:00 PM", fsc: "15.5%" },
];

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



const WEATHER_POOL = [
  { temp: 72, label: "Sunny",   icon: "☀️" },
  { temp: 68, label: "Cloudy",  icon: "☁️" },
  { temp: 88, label: "Hot",     icon: "🌡️" },
  { temp: 64, label: "Partly",  icon: "⛅" },
  { temp: 91, label: "Humid",   icon: "🌤️" },
  { temp: 75, label: "Breezy",  icon: "🌬️" },
];

function fmtAvail(avail: string): string {
  const today = new Date();
  const fmt = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  if (avail === "Today") return fmt(today);
  if (avail === "Tomorrow") { const t = new Date(today); t.setDate(t.getDate() + 1); return fmt(t); }
  return avail;
}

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

function BookingDialog({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(4,7,14,0.78)", backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
      onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl overflow-hidden shadow-2xl"
        style={{ background: C.card, border: `1px solid ${C.border}` }}
        onClick={e => e.stopPropagation()}>
        <div className="px-6 pt-6 pb-5 flex items-start justify-between" style={{ borderBottom: `1px solid ${C.border}` }}>
          <div>
            <h2 className="text-white text-[22px] font-bold leading-tight">Booking Info</h2>
            <div className="flex items-center gap-1.5 mt-1.5">
              <span className="w-2 h-2 rounded-full animate-pulse inline-block" style={{ background: C.green }} />
              <span className="text-[12px]" style={{ color: C.dim }}>247 loads available now</span>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-lg flex items-center justify-center transition hover:bg-white/10" style={{ border: `1px solid ${C.border}` }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <div className="px-6 py-7 text-center">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5" style={{ background: "rgba(52,211,58,0.12)", border: "1px solid rgba(52,211,58,0.35)" }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={C.green} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
              <polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
            </svg>
          </div>
          <p className="text-white font-semibold text-[16px]">Want to book this load?</p>
          <p className="text-[13px] mt-2 leading-relaxed" style={{ color: C.dim }}>Sign in or create a free account to claim loads, view full details, and get paid in 48h.</p>
        </div>
        <div className="px-6 pb-6 flex gap-3">
          <Link href="/login" className="flex-1 flex items-center justify-center py-3 rounded-lg text-[14px] font-bold text-white transition hover:bg-white/5" style={{ background: C.inset, border: `1px solid ${C.border}` }}>Sign In</Link>
          <Link href="/register" className="flex-1 flex items-center justify-center py-3 rounded-lg text-[14px] font-bold transition hover:opacity-90" style={{ background: C.green, color: "#06200a" }}>Sign Up Free</Link>
        </div>
      </div>
    </div>
  );
}

function LoadCard({ load, idx, onClick, refreshing = false, isNew = false }: { load: typeof LOADS[0]; idx: number; onClick: () => void; refreshing?: boolean; isNew?: boolean }) {
  const [hovered, setHovered] = useState(false);
  const cardStyle: React.CSSProperties = { background: C.card, border: `1px solid ${C.border}`, borderRadius: 16 };

  if (refreshing) {
    return (
      <div className="relative overflow-hidden flex flex-col" style={{ ...cardStyle, minHeight: 360 }}>
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none", background: "linear-gradient(90deg, transparent 20%, rgba(255,255,255,0.05) 50%, transparent 80%)", backgroundSize: "200% 100%", animation: "shimmerSweep 1.1s ease-in-out infinite" }} />
        <div className="p-5 flex items-start gap-4">
          <div style={{ width: 60, height: 66, borderRadius: 12, background: "rgba(255,255,255,0.06)" }} />
          <div style={{ flex: 1, paddingTop: 4 }}>
            <div style={{ height: 14, width: "50%", borderRadius: 4, background: "rgba(255,255,255,0.07)", marginBottom: 10 }} />
            <div style={{ height: 10, width: "70%", borderRadius: 4, background: "rgba(255,255,255,0.05)" }} />
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <div style={{ width: 26, height: 26, borderRadius: "50%", border: "2.5px solid rgba(255,255,255,0.10)", borderTopColor: C.green, animation: "spin 0.75s linear infinite" }} />
          <span style={{ color: C.faint, fontSize: 11, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", fontFamily: MONO }}>New job loading</span>
        </div>
        <div className="p-5"><div style={{ height: 60, borderRadius: 10, background: C.inset }} /></div>
      </div>
    );
  }

  const isHot   = load.status === "hot";
  const num     = String(idx + 1).padStart(2, "0");
  const chip    = TYPE_CHIP_LB[load.type];
  const icon    = isHot ? <HotIcon size={22} /> : (TYPE_ICON[load.type] ?? TYPE_ICON.import);
  const weather = WEATHER_POOL[idx % WEATHER_POOL.length];
  const state   = load.dest.split(",")[1]?.trim() ?? "";
  const date    = fmtAvail(load.avail);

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
        <div className="flex items-center justify-center rounded-xl" style={{ width: 52, height: 52, background: "rgba(52,211,58,0.14)", border: "1px solid rgba(52,211,58,0.40)" }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={C.green} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
        </div>
        <div className="text-center">
          <p className="text-[17px] font-bold text-white">Sign in to see details</p>
          <p className="text-[13px] mt-1" style={{ color: C.dim }}>Claim loads, view full route &amp; get paid in 48h</p>
        </div>
        <div className="flex gap-3 w-full mt-2" style={{ maxWidth: 340 }}>
          <Link href="/login" tabIndex={hovered ? 0 : -1} className="flex-1 flex items-center justify-center py-3 rounded-lg text-[14px] font-bold text-white transition hover:bg-white/5" style={{ border: "1px solid rgba(255,255,255,0.22)" }}>Sign In</Link>
          <Link href="/register" tabIndex={hovered ? 0 : -1} className="flex-1 flex items-center justify-center py-3 rounded-lg text-[14px] font-bold transition hover:brightness-110" style={{ background: C.green, color: "#06200a" }}>Sign Up</Link>
        </div>
      </div>

      {/* Card content, faded out while the sign-in panel is showing */}
      <div className="flex flex-col flex-1" style={{ opacity: hovered ? 0 : 1, transition: "opacity 0.2s ease" }}>

      {/* Header: badge · id · price */}
      <div className="p-5 pb-4 flex items-start gap-4">
        <div className="shrink-0 flex flex-col items-center justify-center gap-1"
          style={{ width: 60, height: 66, borderRadius: 12, background: isHot ? "rgba(239,68,68,0.16)" : "rgba(52,211,58,0.10)" }}>
          {icon}
          <span className="text-[20px] font-extrabold leading-none" style={{ color: isHot ? C.red : C.text }}>{num}</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[18px] font-bold text-white truncate">{load.id}</span>
            {isNew && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ background: "rgba(52,211,58,0.16)", color: C.green, letterSpacing: "0.08em", fontFamily: MONO }}>NEW</span>}
          </div>
          <div className="text-[13px] mt-1 truncate" style={{ color: C.dim }}>{load.mode} · {load.container}</div>
          <div className="text-[11px] mt-1.5" style={{ color: C.faint, fontFamily: MONO, letterSpacing: "0.16em" }}>
            POST · <span style={{ color: C.dim }}>{load.avail.toUpperCase()}</span>
          </div>
        </div>
        <div className="shrink-0 flex flex-col items-end gap-2.5">
          <span className="text-[22px] font-extrabold text-white leading-none">${load.rate.toLocaleString()}</span>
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
            <div className="text-[14px] font-bold text-white truncate">{load.terminal}, {load.origin}</div>
            <div className="text-[12px] mt-0.5" style={{ color: C.dim }}>Pickup · {date} · {load.pickupTime}</div>
            <div className="text-[12px] mt-4" style={{ color: C.dim }}>Dropoff · {date} · {load.dropoffTime}</div>
            <div className="text-[14px] font-bold text-white mt-0.5 truncate">{load.dest}</div>
          </div>
        </div>
      </div>

      {/* Stats panel */}
      <div className="px-5 pb-4">
        <div className="grid grid-cols-3 rounded-lg py-3" style={{ background: C.inset }}>
          {[
            { label: "DISTANCE", value: `${load.miles}Mi`, color: C.blue },
            { label: "WEIGHT",   value: load.weight.toLowerCase(), color: C.orange },
            { label: "TYPE",     value: load.container.replace(/['\s]/g, "").toUpperCase(), color: C.lime },
          ].map((d, i) => (
            <div key={d.label} className="text-center px-1" style={{ borderLeft: i ? "1.5px solid rgba(255,255,255,0.22)" : "none" }}>
              <div className="text-[10px]" style={{ color: C.faint, fontFamily: MONO, letterSpacing: "0.18em" }}>{d.label}</div>
              <div className="text-[17px] font-bold mt-1" style={{ color: d.color, fontFamily: MONO }}>{d.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer: weather · actions */}
      <div className="px-5 pb-5 mt-auto flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[22px] font-extrabold text-white leading-none">{weather.temp}</span>
            <span className="text-[10px]" style={{ color: C.faint, fontFamily: MONO, letterSpacing: "0.1em" }}>°F/C</span>
            <span style={{ fontSize: 13 }}>{weather.icon}</span>
          </div>
          <div className="text-[11px] mt-1 truncate" style={{ color: C.faint }}>
            {weather.temp - 13}°/{weather.temp + 3}° Feels like {weather.temp}°{state && ` · ${state}`}
          </div>
        </div>
        <button onClick={onClick} className="shrink-0 text-[13px] font-bold text-white rounded-lg transition hover:bg-white/5"
          style={{ background: C.inset, padding: "11px 18px", letterSpacing: "0.12em" }}>
          Details
        </button>
        <button onClick={onClick} className="shrink-0 text-[13px] font-bold rounded-lg transition hover:brightness-110"
          style={{ background: C.green, color: "#06200a", padding: "11px 22px", letterSpacing: "0.16em" }}>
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
      className="inline-flex items-center gap-2 shrink-0 text-[14px] font-semibold rounded-xl transition-all"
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
  const [activeMode, setActiveMode] = useState("all");
  const [activeType, setActiveType] = useState("all");
  const [viewMode, setViewMode]     = useState<"list" | "map">("list");
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [liveLoads, setLiveLoads]   = useState<typeof LOADS>(() => LOADS.slice(0, 9));
  const [newIds, setNewIds]         = useState<Set<string>>(new Set(LOADS.slice(0, 3).map(l => l.id)));
  const [showSkeleton, setShowSkeleton] = useState(false);
  const poolIdxRef = useRef(0);

  const dates = useMemo(() => {
    const today = new Date();
    const todayKey = today.toISOString().slice(0, 10);
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() + i - 1);
      const key = d.toISOString().slice(0, 10);
      return { key, day: d.toLocaleDateString("en-US", { weekday: "short" }), date: d.getDate(), past: key < todayKey };
    });
  }, []);

  // New loads arrive every 10s.
  useEffect(() => {
    const timer = setInterval(() => {
      const next = LIVE_POOL[poolIdxRef.current % LIVE_POOL.length];
      poolIdxRef.current += 1;
      setShowSkeleton(true);
      setTimeout(() => {
        setShowSkeleton(false);
        setLiveLoads(prev => [next, ...prev.filter(l => l.id !== next.id)].slice(0, 9));
        setNewIds(prev => new Set([...prev, next.id]));
        setTimeout(() => {
          setNewIds(prev => { const s = new Set(prev); s.delete(next.id); return s; });
        }, 4000);
      }, 500);
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const filtered = liveLoads.filter(l => {
    const modeOk = activeMode === "all"
      || (activeMode === "drayage"   && l.mode === "Drayage")
      || (activeMode === "pp"        && l.mode === "Port→Port")
      || (activeMode === "intermodal"&& l.mode === "Intermodal");
    const typeOk = activeType === "all" || l.type === activeType;
    return modeOk && typeOk;
  });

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
      {showDialog && <BookingDialog onClose={() => setShowDialog(false)} />}

      <section className="py-10">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6">

          {/* Title + view toggle */}
          <div className="flex items-end justify-between gap-4 flex-wrap mb-6">
            <div>
              <h1 className="text-[32px] font-bold text-white leading-tight">Load Board</h1>
              <p className="text-[16px] mt-1" style={{ color: C.dim }}>{filtered.length} loads available near you</p>
            </div>
            <div className="flex rounded-xl overflow-hidden" style={{ border: `1px solid ${C.border}`, background: C.card }}>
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
          <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-1 mb-5">
            {dates.map(d => {
              const active = selectedDate === d.key;
              return (
                <button key={d.key} onClick={() => setSelectedDate(d.key)}
                  className="shrink-0 flex flex-col items-center justify-center rounded-2xl transition-all"
                  style={{ width: 76, height: 92, background: active ? C.green : C.card, border: `1px solid ${active ? C.green : C.border}` }}>
                  <span className="text-[14px]" style={{ color: active ? "#0b3d10" : C.dim }}>{d.day}</span>
                  <span className="text-[20px] font-bold leading-tight" style={{ color: active ? "#06200a" : C.text }}>{d.date}</span>
                  <span className="mt-1.5 rounded-full" style={{ width: 7, height: 7, background: active ? "#06200a" : d.past ? C.red : C.green }} />
                </button>
              );
            })}
          </div>

          {/* Filters */}
          <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-1 mb-3">
            {[
              { key: "all",      label: "All Types",   icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/></svg> },
              { key: "dry",      label: "Dry",         icon: <DryIcon size={16} /> },
              { key: "reefer",   label: "Reefer",      icon: <ReeferIcon size={16} /> },
              { key: "flat",     label: "Flatbed",     icon: <FlatRackIcon size={16} /> },
              { key: "hot_load", label: "Hot Load",    icon: <HotIcon size={16} /> },
              { key: "urgent",   label: "Urgent",      icon: <UrgentIcon size={16} /> },
              { key: "hazmat",   label: "Hazmat",      icon: <HazmatIcon size={16} /> },
              { key: "tank",     label: "Tank",        icon: <TankIcon size={16} /> },
            ].map(t => (
              <Pill key={t.key} active={activeType === t.key} onClick={() => setActiveType(t.key)}>{t.icon}{t.label}</Pill>
            ))}
          </div>
          <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-1 mb-6">
            {[
              { key: "all",        label: "All Modes" },
              { key: "drayage",    label: "Drayage" },
              { key: "intermodal", label: "Intermodal" },
              { key: "pp",         label: "Port→Port" },
            ].map(t => (
              <button key={t.key} onClick={() => setActiveMode(t.key)}
                className="shrink-0 text-[12px] font-semibold rounded-lg transition"
                style={{
                  padding: "6px 14px",
                  background: activeMode === t.key ? "rgba(52,211,58,0.14)" : "transparent",
                  color: activeMode === t.key ? C.green : C.faint,
                  border: `1px solid ${activeMode === t.key ? "rgba(52,211,58,0.45)" : C.border}`,
                }}>
                {t.label}
              </button>
            ))}
          </div>

          {/* Map or cards */}
          {viewMode === "map" ? (
            <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${C.border}`, background: C.card }}>
              <LoadMapView loads={filtered} onMarkerClick={() => setShowDialog(true)} />
            </div>
          ) : filtered.length === 0 && !showSkeleton ? (
            <div className="rounded-2xl py-16 text-center" style={{ background: C.card, border: `1px solid ${C.border}`, color: C.dim }}>
              No loads match these filters right now.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {showSkeleton && <LoadCard key="__skeleton__" load={LOADS[0]} idx={0} onClick={() => {}} refreshing />}
              {filtered.slice(0, showSkeleton ? 8 : 9).map((load, idx) => (
                <LoadCard key={load.id} load={load} idx={showSkeleton ? idx + 1 : idx} onClick={() => setShowDialog(true)} isNew={newIds.has(load.id)} />
              ))}
            </div>
          )}

          <div className="flex items-center justify-between mt-6 text-[13px]">
            <span style={{ color: C.faint }}>{filtered.length} loads · live feed</span>
            <button onClick={() => setShowDialog(true)} className="font-bold transition hover:opacity-80" style={{ color: C.green }}>+ Post a Load</button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
