import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/faq", "FAQ", "Answers about Draygo pricing, credits, quotes, tracking, carrier verification and accounts.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
