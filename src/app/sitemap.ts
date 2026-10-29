import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { SITEMAP_ROUTES } from "@/lib/seo";
import { FEATURES } from "@/content/features";
import { SERVICES } from "@/content/marketplace";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [...SITEMAP_ROUTES, ...FEATURES.map((f) => `/features/${f.slug}`), "/marketplace", ...SERVICES.map((s) => `/marketplace/${s.slug}`)].map((path) => ({
    url: `${SITE_URL}${path === "/" ? "/" : `${path}/`}`,
    changeFrequency: path === "/" || path === "/load-board" ? "daily" : "weekly",
    priority: path === "/" ? 1 : ["/shipper", "/broker", "/carriers", "/pricing"].includes(path) ? 0.9 : 0.6,
  }));
}
