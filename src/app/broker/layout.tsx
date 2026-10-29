import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/broker", "Drayage for Freight Brokers", "Quote customers in seconds with branded PDFs, post loads to verified carriers, check MC/DOT against FMCSA and share live tracking.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
