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
export const mediaFields = z.object({ funnelId: id, stepId: id, kind: z.enum(["audio", "video"]) });
export const mediaChange = z.discriminatedUnion("intent", [
  mediaFields.extend({ intent: z.literal("external"), url: httpsUrl }),
  mediaFields.extend({ intent: z.literal("remove") }),
]);

export function formError(error: z.ZodError): ActionResult & { ok: false } {
  const first = error.issues[0];
  return { ok: false, error: first ? (first.path.length ? first.path.join(".") + ": " : "") + first.message : "Check the form and try again." };
}
