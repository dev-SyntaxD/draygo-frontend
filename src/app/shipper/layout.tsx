import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/shipper", "Drayage for Shippers & BCOs", "Get instant itemised drayage quotes, post container jobs, book verified carriers and track every container live from terminal to door.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
