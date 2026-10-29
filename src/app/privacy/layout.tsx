import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/privacy", "Privacy Policy", "How DrayGo collects, uses and protects your information.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
