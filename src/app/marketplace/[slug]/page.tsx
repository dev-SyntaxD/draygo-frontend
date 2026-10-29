import { notFound } from "next/navigation";
import { pageMeta } from "@/lib/seo";
import { SERVICES, SERVICE_BY_SLUG } from "@/content/marketplace";
import ServiceDetailView from "@/components/marketing/ServiceDetail";

export const dynamicParams = false;

export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const s = SERVICE_BY_SLUG[(await params).slug];
  if (!s) return {};
  return pageMeta(`/marketplace/${s.slug}`, `${s.name}: ${s.label}`, `${s.tagline} ${s.summary}`);
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!SERVICE_BY_SLUG[slug]) notFound();
  return <ServiceDetailView slug={slug} />;
}
