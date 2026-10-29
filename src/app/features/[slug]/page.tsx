import { notFound } from "next/navigation";
import { pageMeta } from "@/lib/seo";
import { FEATURES, FEATURE_BY_SLUG } from "@/content/features";
import FeatureDetailView from "@/components/marketing/FeatureDetail";

export const dynamicParams = false;

export function generateStaticParams() {
  return FEATURES.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const f = FEATURE_BY_SLUG[(await params).slug];
  if (!f) return {};
  return pageMeta(`/features/${f.slug}`, f.title, `${f.tagline} ${f.summary}`);
}

export default async function FeaturePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!FEATURE_BY_SLUG[slug]) notFound();
  return <FeatureDetailView slug={slug} />;
}
