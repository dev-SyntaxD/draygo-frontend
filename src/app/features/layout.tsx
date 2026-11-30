import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/features", "All Features", "Every Draygo feature explained: the problem it solves, how it works, and the advantages for shippers, brokers, carriers and drivers.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
