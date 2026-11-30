import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/contact", "Contact Us", "Talk to the Draygo team about quotes, onboarding or your drayage operation.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
