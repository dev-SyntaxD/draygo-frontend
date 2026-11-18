import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/terms", "Terms of Service", "The terms for using DrayGo: what the platform does and doesn't do, credits and payment, acceptable use, liability and account deletion.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
