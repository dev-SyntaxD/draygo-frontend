import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/load-board", "Live Drayage Load Board", "Browse open drayage loads posted on DrayGo by shippers and brokers.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
