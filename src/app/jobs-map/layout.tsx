import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/jobs-map", "Jobs Map", "Open container jobs on DrayGo, on the map.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
