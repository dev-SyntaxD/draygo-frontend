import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "/track/terminal",
  "Track a Terminal",
  "A live 3D view of the container terminal yard: gate moves, truck turn times, yard utilisation and the status of every container.",
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
