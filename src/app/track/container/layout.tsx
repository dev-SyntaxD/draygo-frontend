import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "/track/container",
  "Track a Container",
  "Track a shipping container by its number: where it is, the truck and driver moving it, ETA to the door and container details.",
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
