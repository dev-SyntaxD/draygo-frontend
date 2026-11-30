import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "/track/vessel",
  "Track a Vessel",
  "Track a container ship by name or IMO number: live position, speed and course, ETA to the next port and the containers on board.",
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
