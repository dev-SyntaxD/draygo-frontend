import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/support", "Support", "Get help with DrayGo. Open a ticket in the Support Center, send us a support request, or find answers about accounts, quotes, loads, tracking and credits.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
