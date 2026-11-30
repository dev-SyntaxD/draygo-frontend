import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/demo", "Book a Demo", "Book a free 30-minute Draygo demo. See instant quotes, the load board, live tracking and fleet tools for your role, with a drayage specialist.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
