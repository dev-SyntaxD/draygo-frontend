import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/pricing", "Pricing", "Free to join. Paid actions cost 3 credits at $1 per credit, or choose a plan that covers them. See plans for every role.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
