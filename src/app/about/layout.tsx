import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/about", "About Us", "DrayGo puts shippers, brokers, carriers and drivers on one platform so every container move is priced, tracked and documented.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
