import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/rate-map", "Drayage Rate Map", "U.S. drayage service regions and port-to-inland routes.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
