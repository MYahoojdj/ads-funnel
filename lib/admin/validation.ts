import { z } from "zod";
import { funnelLogoUrl } from "@/lib/funnel/validation";

export type ActionResult = { ok: true; redirectTo?: string } | { ok: false; error: string };
export type AdminAction = (data: FormData) => Promise<ActionResult>;

export const id = z.uuid();
const optionalId = z.union([id, z.literal("").transform(() => null)]).default(null);
const checkbox = z.enum(["on", "true"]).optional().transform(Boolean);
const requiredText = (label: string, max: number) => z.string().trim().min(1, label + " is required.").max(max);
const optionalText = (max: number) => z.string().trim().max(max).transform((value) => value || null);
const optionalHttp = z.union([z.literal(""), z.url({ protocol: /^https?$/ })])
  .transform((value) => value || null);
export const httpsUrl = z.url({ protocol: /^https$/ });
export const slug = z.string().regex(/^[a-z0-9-]{3,40}$/, "Use 3–40 lowercase letters, digits, or hyphens.");
export const funnelFields = z.object({
  id: optionalId,
  name: requiredText("Name", 160),
  slug,
  platform: z.enum(["facebook", "tiktok", "other"]),
  language: z.enum(["en", "ur"]),
  status: z.enum(["draft", "live", "paused"]),
  primaryColor: z.string().regex(/^#(?:[\da-f]{3}|[\da-f]{6})$/i, "Enter a hex color such as #2563eb."),
  logoUrl: z.union([z.literal(""), funnelLogoUrl]).transform((value) => value || null),
  confirmSlug: checkbox,
});
export const statusFields = z.object({ id, status: z.enum(["live", "paused"]) });
export const stepFields = z.object({
  funnelId: id, stepId: optionalId,
  title: requiredText("Title", 200),
  body: z.string().max(20_000),
  linkUrl: optionalHttp,
  linkLabel: optionalText(100),
  buttonLabel: optionalText(100),
  isLast: checkbox,
});
export const moveFields = z.object({
  funnelId: id, stepId: id,
  direction: z.enum(["-1", "1"]).transform(Number),
});
export const deleteFields = z.discriminatedUnion("target", [
  z.object({ target: z.literal("funnel"), funnelId: id }),
  z.object({ target: z.literal("step"), funnelId: id, stepId: id }),
]);
export const contactFields = z.object({
  funnelId: id, contactId: optionalId,
  label: requiredText("Label", 100),
  number: z.string().transform((value) => value.replace(/[\s+-]/g, ""))
    .pipe(z.string().regex(/^[1-9]\d{7,14}$/, "Enter 8–15 digits including the country code.")),
  active: checkbox,
  weight: z.coerce.number().int().min(1).max(2147483647),
});
export const toggleFields = z.object({
  funnelId: id, contactId: id, active: z.enum(["true", "false"]).transform((value) => value === "true"),
});
const referenceBase = z.object({
  id: optionalId,
  name: requiredText("Name", 160),
  slug,
  platform: z.enum(["whatsapp", "messenger", "custom", "lead_form", "business_info"]),
  destinationKind: z.enum(["number", "group", "channel", "profile", "custom", "lead_form", "business_info"]),
  destination: z.string().trim().max(2048).optional().transform((value) => value || ""),
  description: z.string().trim().max(3000).optional().transform((value) => value || ""),
  privacyUrl: z.string().trim().optional().transform((value) => value || ""),
  ctaPlatform: z.union([z.enum(["whatsapp", "messenger"]), z.literal("")]).optional().transform((value) => value || null),
  ctaDestination: z.string().trim().max(2048).optional().transform((value) => value || ""),
  ctaLabel: z.string().trim().max(80).optional().transform((value) => value || ""),
  iconCount: z.coerce.number().int().min(1).max(100),
});
export const referenceFields = referenceBase.superRefine((value, ctx) => {
  const expected: string[] = value.platform === "whatsapp" ? ["number", "group", "channel"]
    : value.platform === "messenger" ? ["profile"]
    : value.platform === "custom" ? ["custom"]
    : value.platform === "lead_form" ? ["lead_form"] : ["business_info"];
  if (!expected.includes(value.destinationKind)) {
    ctx.addIssue({ code: "custom", path: ["destinationKind"], message: "Choose a destination type for this platform." });
    return;
  }
  const checkNumber = (number: string, path: "destination" | "ctaDestination") => {
    if (!/^[+\d\s().-]+$/.test(number) || number.replace(/\D/g, "").length < 8 || number.replace(/\D/g, "").length > 15) {
      ctx.addIssue({ code: "custom", path: [path], message: "Enter 8–15 digits including the country code." });
    }
  };
  const checkHttps = (url: string, path: "destination" | "ctaDestination" | "privacyUrl") => {
    if (!z.url({ protocol: /^https$/ }).safeParse(url).success) {
      ctx.addIssue({ code: "custom", path: [path], message: "Enter a valid HTTPS URL." });
    }
  };
  if (value.platform === "lead_form") {
    if (value.description.length < 40) ctx.addIssue({ code: "custom", path: ["description"], message: "Add at least 40 characters explaining the offer and why the details are requested." });
    checkHttps(value.privacyUrl, "privacyUrl");
  } else if (value.platform === "business_info") {
    if (value.description.length < 40) ctx.addIssue({ code: "custom", path: ["description"], message: "Add at least 40 characters about your business or offer." });
    if (!value.ctaPlatform) ctx.addIssue({ code: "custom", path: ["ctaPlatform"], message: "Choose a WhatsApp or Messenger call to action." });
    else if (value.ctaPlatform === "whatsapp") checkNumber(value.ctaDestination, "ctaDestination");
    else checkHttps(value.ctaDestination, "ctaDestination");
  } else if (value.destinationKind === "number") {
    checkNumber(value.destination, "destination");
  } else {
    checkHttps(value.destination, "destination");
  }
});
export const mediaFields = z.object({ funnelId: id, stepId: id, kind: z.enum(["audio", "video"]) });
export const mediaChange = z.discriminatedUnion("intent", [
  mediaFields.extend({ intent: z.literal("external"), url: httpsUrl }),
  mediaFields.extend({ intent: z.literal("remove") }),
]);

export function formError(error: z.ZodError): ActionResult & { ok: false } {
  const first = error.issues[0];
  return { ok: false, error: first ? (first.path.length ? first.path.join(".") + ": " : "") + first.message : "Check the form and try again." };
}
