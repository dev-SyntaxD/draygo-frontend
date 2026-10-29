import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta("/marketplace", "Marketplace", "Connected DrayGo services: DrayRate, DrayRoute, DrayToll, DrayGPS, DrayChain, DrayOverweight, DrayPay, DrayBlockchain and DrayAI.");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
