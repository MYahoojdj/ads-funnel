import { redirect } from "next/navigation";
import { Suspense } from "react";
import { FunnelLoading, FunnelServiceMessage } from "@/components/funnel/FunnelFrame";
import { FunnelStepView } from "@/components/funnel/FunnelStepView";
import { withUtmParams } from "@/lib/funnel/attribution";
import { findStepIndex, funnelMetadata, requirePublicFunnel, type FunnelPageProps } from "@/lib/funnel/public";

export const generateMetadata = funnelMetadata;

export default async function PositionedStepPage({ params, searchParams }: FunnelPageProps) {
  const { slug, step } = await params;
  const result = await requirePublicFunnel(slug);
  if (result.status !== "ready") return <FunnelServiceMessage status={result.status} />;

  const { funnel } = result;
  const index = findStepIndex(funnel, step);
  if (index < 0) redirect(withUtmParams(`/f/${encodeURIComponent(slug)}`, await searchParams));

  return (
    <Suspense fallback={<FunnelLoading language={funnel.language} />}>
      <FunnelStepView funnel={funnel} index={index} searchParams={searchParams} />
    </Suspense>
  );
}
