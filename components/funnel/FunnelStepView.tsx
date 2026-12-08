import type { CSSProperties } from "react";
import Link from "next/link";
import { withUtmParams } from "@/lib/funnel/attribution";
import type { FunnelPageProps, PublicFunnel } from "@/lib/funnel/public";
import { funnelTheme } from "@/lib/funnel/validation";
import { funnelMessages } from "@/lib/i18n";
import { FunnelFrame } from "./FunnelFrame";
import { FunnelStepCard, StepActionLabel, funnelBackButton, funnelButtonTextColor, funnelNextButton } from "./FunnelStepCard";
import { StepGestures } from "./StepGestures";
import { Tracker } from "./Tracker";

export async function FunnelStepView({ funnel, index, searchParams, previewPath }: {
  funnel: PublicFunnel;
  index: number;
  searchParams?: FunnelPageProps["searchParams"];
  previewPath?: string;
}) {
  const query = await searchParams ?? {};
  const { slug, language, funnel_steps: steps } = funnel;
  const step = steps[index];
  const next = step.is_last ? undefined : steps[index + 1];
  const previous = steps[index - 1];
  const messages = funnelMessages[language];
  const { primaryColor, logoUrl, posterUrl } = funnelTheme.parse(funnel.theme);
  const firstPath = previewPath ?? `/f/${encodeURIComponent(slug)}`;
  const previousPath = previous && (index === 1 && !previewPath ? firstPath : firstPath + "/" + previous.position);
  const style = {
    "--funnel-primary": primaryColor,
    "--funnel-on-primary": funnelButtonTextColor(primaryColor),
  } as CSSProperties;
  const actionLabel = next
    ? <StepActionLabel icon="next">{step.button_label?.trim() || messages.next}</StepActionLabel>
    : <StepActionLabel icon="whatsapp">{step.button_label?.trim() || messages.contact}</StepActionLabel>;

  return <FunnelFrame language={language} style={style} embedded={!!previewPath} fit>
    <FunnelStepCard id="funnel-step" name={funnel.name} logoUrl={logoUrl ?? undefined} posterUrl={posterUrl ?? undefined}
      language={language} position={index + 1} total={steps.length} step={step} actions={<>
        {previousPath && <Link className={funnelBackButton} href={withUtmParams(previousPath, query)} prefetch={false} data-funnel-click data-step-back>
          <StepActionLabel icon="back">{messages.back}</StepActionLabel>
        </Link>}
        {next ? <Link href={withUtmParams(`${firstPath}/${next.position}`, query)} prefetch={false} data-funnel-click data-step-next className={funnelNextButton}>
          {actionLabel}
        </Link> : previewPath ? <button type="button" disabled className={funnelNextButton}>{actionLabel}</button> :
          <a href={withUtmParams(`/api/go/${encodeURIComponent(slug)}`, query)} data-funnel-click data-funnel-contact className={funnelNextButton}>
            {actionLabel}
          </a>}
      </>} />
    <StepGestures index={index} rtl={language === "ur"} />
    {!previewPath && <Tracker key={`${slug}/${step.position}`} slug={slug} position={step.position} />}
  </FunnelFrame>;
}
