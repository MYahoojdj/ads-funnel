import Image from "next/image";
import type { ReactNode } from "react";
import { funnelMessages } from "@/lib/i18n";
import { isBundledFunnelMedia, safeFunnelImageUrl, safeMediaUrl } from "@/lib/funnel/validation";
import type { FunnelLanguage, FunnelStep } from "@/lib/types";
import { Icon, type IconName } from "../Icon";

type StepContent = Pick<FunnelStep, "title" | "body" | "image_url" | "image_alt" | "video_url" | "audio_url" | "link_url" | "link_label">;

const action = "inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl px-3 py-2 text-center font-bold leading-snug [overflow-wrap:anywhere] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900";
export const funnelNextButton = action + " min-h-12 flex-1 bg-[var(--funnel-primary)] text-[color:var(--funnel-on-primary)] shadow-sm disabled:opacity-60";
export const funnelBackButton = action + " border border-slate-200 bg-white text-sm text-slate-700 hover:bg-slate-50";

export function StepActionLabel({ icon, children }: {
  icon: Extract<IconName, "next" | "back" | "whatsapp" | "plus" | "link">;
  children: ReactNode;
}) {
  return <>
    {icon !== "next" && <Icon name={icon} className={icon === "back" ? "size-5 rtl:rotate-180" : "size-5"} />}
    <span className="min-w-0">{children}</span>
    {icon === "next" && <Icon name={icon} className="size-5 rtl:rotate-180" />}
  </>;
}

export function FunnelStepCard({ id, name, logoUrl, posterUrl, language, position, total, step, actions, preview = false, titleLevel = "h1" }: {
  id?: string;
  name: string;
  logoUrl?: string;
  posterUrl?: string;
  language: FunnelLanguage;
  position: number;
  total: number;
  step: StepContent;
  actions: ReactNode;
  preview?: boolean;
  titleLevel?: "h1" | "h3";
}) {
  const messages = funnelMessages[language];
  const image = safeFunnelImageUrl(step.image_url);
  const audio = safeMediaUrl(step.audio_url);
  const video = safeMediaUrl(step.video_url);
  const link = safeMediaUrl(step.link_url);
  const bundledCover = image && isBundledFunnelMedia(image);
  const Heading = titleLevel;
  const linkClass = action + " w-full border border-slate-200 text-sm text-slate-700";
  const linkLabel = <StepActionLabel icon="link">{step.link_label?.trim() || messages.openLink}</StepActionLabel>;

  return <article id={id} className="funnel-step-card grid min-h-0 min-w-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <header className="space-y-1.5 border-b border-slate-100 px-3 py-2 sm:px-5">
      <div className="flex min-w-0 items-center justify-between gap-2">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- Funnel logos can come from customer-managed hosts.
          <img src={logoUrl} alt={name} decoding="async" width={120} height={36}
            className={"h-8 w-28 min-w-0 object-contain " + (isBundledFunnelMedia(logoUrl) ? "rounded-md bg-slate-950 px-2" : "object-left rtl:object-right")} />
        ) : <p className="min-w-0 truncate text-sm font-bold text-slate-800" title={name}>{name}</p>}
        <p className="shrink-0 text-xs font-semibold text-slate-600">{messages.step(position, total)}</p>
      </div>
      <progress className="funnel-progress block h-1 w-full overflow-hidden rounded-full" value={position} max={total} aria-hidden="true" />
    </header>

    <div key={position} data-step-content data-mixed-media={image && video ? "" : undefined}
      className="funnel-step-scroll overflow-y-auto overscroll-y-contain focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-slate-700"
      tabIndex={0} role="region" aria-label={messages.stepContent}>
      <div className="funnel-step-content grid gap-2.5 p-3 sm:gap-3 sm:px-5">
        <div className="grid gap-1.5">
          <Heading className="text-[clamp(1.25rem,4.8vw,1.75rem)] font-bold leading-tight [overflow-wrap:anywhere] ltr:tracking-tight rtl:leading-relaxed">{step.title}</Heading>
          {step.body && <p className="whitespace-pre-wrap text-base leading-relaxed text-slate-700 [overflow-wrap:anywhere] rtl:leading-loose">{step.body}</p>}
        </div>
        {bundledCover ? <div className="funnel-step-image relative aspect-[2.2] overflow-hidden rounded-xl bg-slate-950">
          <Image src={image} alt={step.image_alt ?? ""} fill sizes="(max-width: 520px) 92vw, 480px" className="object-cover" />
        </div> : image && (
          // eslint-disable-next-line @next/next/no-img-element -- Step images can come from customer-managed hosts.
          <img src={image} alt={step.image_alt ?? ""} decoding="async" className="funnel-step-image block w-full rounded-xl object-contain" />
        )}
        {video && <div className="grid min-w-0 gap-1">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"><Icon name="video" className="size-4" />{messages.video}</p>
          <video controls playsInline preload="none" aria-label={messages.video} src={video} poster={posterUrl}
            className="funnel-step-video block aspect-video w-full rounded-xl bg-slate-950 object-contain" />
        </div>}
        {audio && <div className="grid min-w-0 gap-1">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"><Icon name="audio" className="size-4" />{messages.audio}</p>
          <audio controls preload="none" aria-label={messages.audio} src={audio} className="block h-[54px] w-full" />
        </div>}
        {link && (preview
          ? <p className={linkClass}>{linkLabel}</p>
          : <a href={link} target="_blank" rel="noopener noreferrer" data-funnel-click className={linkClass + " hover:bg-slate-50"}>{linkLabel}</a>)}
      </div>
    </div>

    <footer aria-label={messages.stepNavigation} className="funnel-action-bar flex items-center gap-2 border-t border-slate-200 bg-white px-3 pt-2 sm:px-5">
      {actions}
    </footer>
  </article>;
}

export function funnelButtonTextColor(hex: string) {
  const rgb = hex.slice(1);
  const fullRgb = rgb.length === 3 ? Array.from(rgb, (digit) => digit.repeat(2)).join("") : rgb;
  const [red, green, blue] = [0, 2, 4].map((offset) => {
    const channel = parseInt(fullRgb.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 0.179 ? "#000" : "#fff";
}
