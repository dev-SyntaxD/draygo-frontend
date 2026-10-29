import type { Metadata } from "next";

// Demo page with sample data; kept out of search results and the sitemap.
export const metadata: Metadata = { title: "Estimates (demo)", robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
