"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/admin";
import { stepImageUrl } from "@/lib/funnel/validation";
import { id, slug } from "./validation";
import { campaignFields, campaignUrl, campaignValues, type Campaign } from "./share";

export type LinkPreset = { id: string; name: string; base_url: string; campaign: Campaign };

export async function linkPresets(funnelId: string) {
  const { supabase } = await requireAdmin();
  if (!id.safeParse(funnelId).success) return { ok: false as const, error: "Invalid funnel." };
  const { data, error } = await supabase.from("funnel_link_presets")
    .select("id,name,base_url,campaign").eq("funnel_id", funnelId).order("name").returns<LinkPreset[]>();
  return error ? { ok: false as const, error: "Could not load link presets." } : { ok: true as const, presets: data };
}

export async function saveLinkPreset(funnelId: string, name: string, base: string, fields: Campaign) {
  const { supabase } = await requireAdmin();
  const payload = z.object({
    funnelId: id, name: z.string().trim().min(1).max(80),
    base: z.string().trim().max(2048), fields: z.partialRecord(z.enum(campaignFields), z.string().max(200)),
  }).safeParse({ funnelId, name, base, fields });
  if (!payload.success || !campaignUrl(payload.data.base, {})) return { ok: false as const, error: "Enter a preset name and a valid URL." };
  const input = payload.data;
  const { error } = await supabase.from("funnel_link_presets")
    .upsert({ funnel_id: input.funnelId, name: input.name, base_url: input.base, campaign: campaignValues(input.fields) }, { onConflict: "funnel_id,name" });
  return error ? { ok: false as const, error: "Could not save the preset." } : { ok: true as const };
}

export async function removeLinkPreset(funnelId: string, presetId: string) {
  const { supabase } = await requireAdmin();
  if (![funnelId, presetId].every((value) => id.safeParse(value).success)) return { ok: false as const, error: "Invalid preset." };
  const { error } = await supabase.from("funnel_link_presets").delete().eq("funnel_id", funnelId).eq("id", presetId);
  return error ? { ok: false as const, error: "Could not remove the preset." } : { ok: true as const };
}

export async function checkFunnelSlug(funnelId: string, value: string) {
  const { supabase } = await requireAdmin();
  if (!slug.safeParse(value).success) return { ok: false as const, error: "Use 3–40 lowercase letters, digits, or hyphens." };
  const { data, error } = await supabase.from("funnels").select("id").eq("slug", value).maybeSingle();
  if (error) return { ok: false as const, error: "Could not check the slug." };
  return !data || data.id === funnelId ? { ok: true as const } : { ok: false as const, error: "This slug is already in use." };
}

export async function saveStepOrder(funnelId: string, previous: string[], order: string[]) {
  const { supabase } = await requireAdmin();
  const args = z.object({ p_funnel: id, p_previous: z.array(id), p_order: z.array(id) })
    .safeParse({ p_funnel: funnelId, p_previous: previous, p_order: order });
  if (!args.success) return { ok: false as const, error: "Invalid step order." };
  const { data, error } = await supabase.rpc("reorder_funnel_steps", args.data);
  if (error) return { ok: false as const, error: error.code.startsWith("PT") ? error.message : "Could not reorder steps." };
  refresh(funnelId, data);
  return { ok: true as const };
}

export async function duplicateStep(form: FormData) {
  const { supabase } = await requireAdmin();
  const args = z.object({ p_funnel: id, p_step: id })
    .safeParse({ p_funnel: form.get("funnelId"), p_step: form.get("stepId") });
  if (!args.success) return { ok: false as const, error: "Invalid step." };
  const { data, error } = await supabase.rpc("duplicate_funnel_step", args.data);
  if (error) return { ok: false as const, error: error.code.startsWith("PT") ? error.message : "Could not duplicate the step." };
  refresh(args.data.p_funnel, data);
  return { ok: true as const };
}

function refresh(id: string, slug: string) {
  revalidatePath("/admin/funnels/" + id, "layout");
  revalidatePath("/f/" + encodeURIComponent(slug), "layout");
}

export async function saveStepImage(form: FormData) {
  const { supabase } = await requireAdmin();
  const args = z.object({ p_funnel: id, p_step: id,
    p_url: z.union([z.literal(""), stepImageUrl.pipe(z.string().max(2048))]),
    p_alt: z.string().trim().max(250),
  }).safeParse({
    p_funnel: form.get("funnelId"), p_step: form.get("stepId"),
    p_url: form.get("imageUrl"), p_alt: form.get("imageAlt"),
  });
  if (!args.success) return { ok: false as const, error: "Enter an HTTPS image URL or retain the bundled cover. Alternative text can be up to 250 characters." };
  const { data, error } = await supabase.rpc("save_funnel_step_image", args.data);
  if (error) return { ok: false as const, error: error.code.startsWith("PT") ? error.message : "Could not save the image." };
  refresh(args.data.p_funnel, data);
  return { ok: true as const };
}

export async function uploadFunnelImage(form: FormData) {
  const { supabase } = await requireAdmin();
  const file = form.get("image");
  if (!(file instanceof File) || !file.size || file.size > 700 * 1024) return { ok: false as const, error: "Choose an image up to 700 KB." };
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const signature = (offset: number, ...values: number[]) => values.every((value, index) => bytes[offset + index] === value);
  const type = file.type === "image/png" && signature(0, 137, 80, 78, 71, 13, 10, 26, 10) ? "png"
    : file.type === "image/jpeg" && signature(0, 255, 216, 255) ? "jpg"
      : file.type === "image/webp" && signature(0, 82, 73, 70, 70) && signature(8, 87, 69, 66, 80) ? "webp" : null;
  if (!type) return { ok: false as const, error: "Choose a PNG, JPEG, or WebP image." };
  const bucket = supabase.storage.from("funnel-images");
  const path = crypto.randomUUID() + "." + type;
  const { error } = await bucket.upload(path, file, { contentType: file.type, cacheControl: "86400" });
  if (error) return { ok: false as const, error: "Could not upload the image." };
  return { ok: true as const, url: bucket.getPublicUrl(path).data.publicUrl };
}
