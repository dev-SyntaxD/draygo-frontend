import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "/ai",
  "Draygo AI",
  "AI for drayage: smart matching, empty return suggestions, proactive detention alerts and in-platform support — so your team spends less time on busywork.",
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
