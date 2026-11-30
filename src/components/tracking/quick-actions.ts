// The four quick actions of the Draygo app, shown on the home page (QuickActions) and in the nav.
import type { IconName } from "@/components/marketing/Icon";

export const QUICK_ACTIONS: { key: string; label: string; href: string; icon: IconName; color: string; blurb: string }[] = [
  { key: "quote", label: "Instant Quote", href: "/instant-quote", icon: "bolt", color: "#fc0b05", blurb: "Itemised drayage price in seconds" },
  { key: "container", label: "Track Container", href: "/track/container", icon: "search", color: "#f5b800", blurb: "Where your box is, door to door" },
  { key: "vessel", label: "Track Vessel", href: "/track/vessel", icon: "ship", color: "#2563eb", blurb: "Ship position, ETA and cargo" },
  { key: "terminal", label: "Track Terminal", href: "/track/terminal", icon: "building", color: "#22a447", blurb: "Live 3D view of the terminal yard" },
];
