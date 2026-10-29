import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/terms", "Terms & Conditions", "The terms that govern your use of DrayGo.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
