import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/drivers", "Driver App for Drayage Drivers", "Job details, automatic arrival and departure events, location sharing and POD uploads in the Draygo driver app.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
