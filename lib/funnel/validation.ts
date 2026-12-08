import { z } from "zod";
import { maxReferrerLength, maxSessionIdLength, maxUtmLength, minSessionIdLength } from "./attribution";

export const funnelSlug = z.string().min(1);
export const sessionId = z.string().min(minSessionIdLength).max(maxSessionIdLength);
export const referrer = z.string().max(maxReferrerLength).optional();
const utmValue = z.string().max(maxUtmLength).optional();

export const trackingEvent = z.strictObject({
  funnel_slug: funnelSlug,
  step_position: z.int().min(-2147483648).max(2147483647).nullable(),
  session_id: sessionId,
  type: z.enum(["view", "click", "whatsapp_click"]),
  utm_source: utmValue,
  utm_medium: utmValue,
  utm_campaign: utmValue,
  utm_content: utmValue,
  utm_term: utmValue,
  referrer,
});

export const stepPosition = z.string().regex(/^\d+$/).transform(Number).pipe(z.int().positive());

const httpUrl = z.url({ protocol: /^https?$/ });
const templateCoverUrl = z.string().regex(/^\/funnel-templates\/(?:(?:nex11|pulse999|pulsenow|supp12|x111)\/cover|supp12\/aviator|(?:nex11|pulse999|pulsenow)\/aviator-signal)\.webp$/);
const templateLogoUrl = z.string().regex(/^\/funnel-templates\/(?:nex11\/logo\.png|pulse999\/logo\.png|pulsenow\/logo\.png|supp12\/logo\.svg|x111\/logo\.webp)$/);
export const funnelLogoUrl = z.union([httpUrl, templateLogoUrl]);
export const stepImageUrl = z.union([z.url({ protocol: /^https$/ }), templateCoverUrl]);

export function isBundledFunnelMedia(value: string) {
  return value.startsWith("/funnel-templates/");
}

export function safeFunnelImageUrl(value: string | null) {
  return z.union([httpUrl, templateCoverUrl, templateLogoUrl]).nullish().catch(undefined).parse(value) ?? undefined;
}

const optionalHttpUrl = httpUrl.nullish().catch(undefined);

export function safeMediaUrl(value: string | null) {
  return optionalHttpUrl.parse(value) ?? undefined;
}

export const funnelTheme = z.object({
  primaryColor: z.string().regex(/^#(?:[\da-f]{3}|[\da-f]{6})$/i).catch("#2563eb"),
  logoUrl: funnelLogoUrl.nullish().catch(undefined),
  posterUrl: optionalHttpUrl,
}).catch({ primaryColor: "#2563eb" });
