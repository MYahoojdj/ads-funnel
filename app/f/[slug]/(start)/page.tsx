import { FunnelMessage, FunnelServiceMessage } from "@/components/funnel/FunnelFrame";
import { FunnelStepView } from "@/components/funnel/FunnelStepView";
import { funnelMetadata, requirePublicFunnel, type FunnelPageProps } from "@/lib/funnel/public";
import { funnelMessages } from "@/lib/i18n";

export const generateMetadata = funnelMetadata;

export default async function FirstStepPage({ params, searchParams }: FunnelPageProps) {
  const { slug } = await params;
  const result = await requirePublicFunnel(slug);
  if (result.status !== "ready") return <FunnelServiceMessage status={result.status} />;

  const { funnel } = result;
  if (!funnel.funnel_steps.length) {
    const messages = funnelMessages[funnel.language];
    return <FunnelMessage language={funnel.language} title={messages.unavailable} detail={messages.noSteps} />;
  }

  return <FunnelStepView funnel={funnel} index={0} searchParams={searchParams} />;
}
