import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/carriers", "Drayage Loads & Fleet Management for Carriers", "Bid on live container loads, manage drivers, trucks and sub-carriers, and keep IFTA and 1099 records, all in one place.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
