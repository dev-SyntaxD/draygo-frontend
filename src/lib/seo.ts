import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

// Per-route metadata. Pages are client components, so each route's layout.tsx exports this.
export function pageMeta(path: string, title: string, description: string): Metadata {
  const url = `${SITE_URL}${path === "/" ? "/" : `${path}/`}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: `${title} · Draygo`, description, url, siteName: "Draygo", type: "website", images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630, alt: "Draygo" }] },
    twitter: { card: "summary_large_image", title: `${title} · Draygo`, description, images: [`${SITE_URL}/og-image.png`] },
  };
}

// Public marketing routes, for the sitemap.
export const SITEMAP_ROUTES = [
  "/", "/shipper", "/broker", "/carriers", "/dispatch", "/drivers", "/ai", "/features", "/pricing",
  "/demo", "/about", "/security", "/faq", "/support", "/contact", "/load-board", "/jobs-map", "/instant-quote", "/track/container", "/track/vessel", "/track/terminal", "/rate-map", "/privacy", "/terms",
];
