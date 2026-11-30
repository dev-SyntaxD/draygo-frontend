import { pageMeta } from "@/lib/seo";

export const metadata = {
  ...pageMeta(
    "/load-board/job",
    "Load Board Job",
    "One job from the Draygo load board: pickup and drop-off, the route on the map, the job timeline and live status.",
  ),
  // One page per job id (?id=): not a page to index.
  robots: { index: false, follow: true },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
