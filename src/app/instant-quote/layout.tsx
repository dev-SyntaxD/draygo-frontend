import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "/instant-quote",
  "Instant Drayage Quote",
  "Get an instant, itemised drayage quote: line haul, fuel surcharge, tolls, terminal rate, port fees and chassis for your container move.",
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
