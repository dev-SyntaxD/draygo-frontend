import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/privacy", "Privacy Policy", "What Draygo collects, how driver location is used, who we share data with, how long we keep it and your privacy rights. We do not sell personal information.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
