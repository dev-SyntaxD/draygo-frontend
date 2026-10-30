import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/dispatch", "Drayage Dispatch Software for Dispatchers", "See every port job, assign drivers, follow trucks live with automatic stop events, and keep PODs on the job from one dispatch board.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
