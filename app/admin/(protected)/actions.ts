"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/admin";
import { extensionFor, maxMediaBytes, mediaBucket } from "@/lib/admin/media";
import { bucketPath, createMediaPath } from "@/lib/admin/media-server";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";
import {
  contactFields, deleteFields, formError, funnelFields, id, mediaChange, mediaFields,
  moveFields, slug, statusFields, stepFields, toggleFields, type ActionResult,
} from "@/lib/admin/validation";

type AdminClient = Awaited<ReturnType<typeof requireAdmin>>["supabase"];
const success = { ok: true } as const;

function failure(error: string): ActionResult & { ok: false } {
  return { ok: false, error };
}

function databaseFailure(error: { code: string; message: string }) {
  if (["PT404", "PT409", "PT422"].includes(error.code)) return failure(error.message);
  if (error.code === "42501") return failure("You no longer have permission to make this change.");
  return failure("The change could not be saved. Try again.");
}

function refreshRoutes(funnelId: string | null, ...slugs: string[]) {
  revalidatePath("/admin");
  if (funnelId) revalidatePath("/admin/funnels/" + funnelId, "layout");
  for (const slug of new Set(slugs)) revalidatePath("/f/" + encodeURIComponent(slug), "layout");
}

async function cleanMedia(supabase: AdminClient, urls: string[], paths: string[] = []) {
  const objects = [...new Set([...paths, ...urls.map(bucketPath).filter((path) => path !== null)])];
  if (!objects.length) return true;

  try {
    const { error } = await supabase.storage.from(mediaBucket).remove(objects);
    if (!error) return true;
    console.error("Funnel media cleanup failed", { objects, error: error.message });
  } catch (error) {
    console.error("Funnel media cleanup failed", { objects, error });
  }
  return false;
}

export async function saveFunnel(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = funnelFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return formError(parsed.error);
  const input = parsed.data;

  const { data, error } = await supabase.rpc("save_funnel_details", {
    p_id: input.id, p_name: input.name, p_slug: input.slug, p_platform: input.platform,
    p_language: input.language, p_status: input.status,
    p_theme: { primaryColor: input.primaryColor, logoUrl: input.logoUrl },
    p_confirm_slug: input.confirmSlug,
  });
  if (error?.code === "23505") return failure("This slug is already in use. Choose another.");
  if (error) return databaseFailure(error);
  refreshRoutes(input.id, ...data as string[]);
  if (!input.id) {
    const { data: created } = await supabase.from("funnels").select("id").eq("slug", input.slug).maybeSingle();
    if (created) return { ...success, redirectTo: "/admin/funnels/" + created.id };
  }
  return success;
}

export async function setStatus(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = statusFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return formError(parsed.error);

  const { id, status } = parsed.data;
  const { data, error } = await supabase.rpc("set_funnel_status", { p_id: id, p_status: status });
  if (error) return databaseFailure(error);
  refreshRoutes(id, data);
  return success;
}

export async function duplicateFunnel(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = id.safeParse(form.get("id"));
  if (!parsed.success) return failure("Choose a valid funnel.");

  const { data, error } = await supabase.rpc("duplicate_funnel", { p_id: parsed.data });
  if (error) return databaseFailure(error);
  refreshRoutes(null, data);
  return success;
}

export async function saveStep(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = stepFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return formError(parsed.error);
  const input = parsed.data;

  const { data, error } = await supabase.rpc("save_funnel_step", {
    p_funnel: input.funnelId, p_step: input.stepId, p_title: input.title, p_body: input.body,
    p_link_url: input.linkUrl, p_link_label: input.linkLabel, p_button_label: input.buttonLabel ?? "",
    p_is_last: input.isLast,
  });
  if (error) return databaseFailure(error);
  refreshRoutes(input.funnelId, data);
  return success;
}

export async function moveStep(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = moveFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return formError(parsed.error);

  const { funnelId, stepId, direction } = parsed.data;
  const { data, error } = await supabase.rpc("move_funnel_step", {
    p_funnel: funnelId, p_step: stepId, p_direction: direction,
  });
  if (error) return databaseFailure(error);
  refreshRoutes(funnelId, data);
  return success;
}

export async function deleteEntry(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = deleteFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return formError(parsed.error);

  const input = parsed.data;
  const args = { p_funnel: input.funnelId, p_step: input.target === "step" ? input.stepId : null };
  const { data, error } = await supabase.rpc("prepare_funnel_deletion", args);
  if (error) return databaseFailure(error);
  if (!data) return success;

  const { slug, urls, paths } = data as { slug: string; urls: string[]; paths: string[] };
  const cleaned = await cleanMedia(supabase, urls, paths);
  const { error: finishError } = await supabase.rpc("finish_funnel_deletion", args);
  if (finishError) return databaseFailure(finishError);

  refreshRoutes(input.funnelId, slug);
  const resource = input.target === "funnel" ? "Funnel" : "Step";
  return cleaned ? success : failure(resource + " deleted, but some media could not be removed from Storage.");
}

type SaveContact = {
  funnelId: string; contactId: string | null; label?: string; number?: string; active: boolean; weight?: number;
};

async function writeContact(supabase: AdminClient, input: SaveContact) {
  const { data, error } = await supabase.rpc("save_funnel_contact", {
    p_funnel: input.funnelId, p_contact: input.contactId, p_label: input.label ?? null,
    p_number: input.number ?? null, p_active: input.active, p_weight: input.weight ?? null,
  });
  if (error) return databaseFailure(error);
  refreshRoutes(input.funnelId, data);
  return success;
}

export async function saveContact(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = contactFields.safeParse(Object.fromEntries(form));
  return parsed.success ? writeContact(supabase, parsed.data) : formError(parsed.error);
}

export async function toggleContact(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = toggleFields.safeParse(Object.fromEntries(form));
  return parsed.success ? writeContact(supabase, parsed.data) : formError(parsed.error);
}

const uploadFields = mediaFields.extend({
  name: z.string().min(1).max(255),
  mime: z.string(),
  size: z.coerce.number().int().positive().max(maxMediaBytes, "Files must be 20 MB or smaller."),
});
const uploadedFields = mediaFields.extend({
  path: z.string().regex(/^[a-z0-9-]{3,40}\/[1-9]\d*\/[a-z0-9-]+-[0-9a-f]{8}\.[a-z0-9]+$/),
  size: z.coerce.number().int().positive().max(maxMediaBytes),
  mime: z.string(),
});

export async function signMediaUpload(form: FormData): Promise<
  { ok: true; path: string; token: string; config: { url: string; key: string } } | { ok: false; error: string }
> {
  const { supabase } = await requireAdmin();
  const config = getPublicSupabaseConfig();
  if (!config) return failure("Storage is not configured.");
  const parsed = uploadFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return formError(parsed.error);

  const { funnelId, stepId, kind, name, mime } = parsed.data;
  const extension = extensionFor(name, mime, kind);
  if (!extension) return failure("Choose a supported " + kind + " file whose extension matches its MIME type.");

  const step = await supabase.from("funnel_steps")
    .select("position, funnels!inner(slug)").eq("id", stepId).eq("funnel_id", funnelId)
    .maybeSingle<{ position: number; funnels: { slug: string } }>();
  if (step.error) return databaseFailure(step.error);
  if (!step.data) return failure("Step not found.");
  if (!slug.safeParse(step.data.funnels.slug).success) return failure("Save a valid funnel slug before uploading.");

  const path = createMediaPath(step.data.funnels.slug, step.data.position, name, extension);
  const reservation = await supabase.rpc("reserve_funnel_upload", {
    p_funnel: funnelId, p_step: stepId, p_kind: kind, p_path: path,
  });
  if (reservation.error) return databaseFailure(reservation.error);

  const { data, error } = await supabase.storage.from(mediaBucket).createSignedUploadUrl(path, { upsert: false });
  if (error) return failure("Storage could not start the upload. Try again.");
  return { ok: true, path, token: data.token, config };
}

type MediaTarget = z.infer<typeof mediaFields>;

async function writeMedia(supabase: AdminClient, input: MediaTarget, url: string | null, upload: string | null) {
  const { data, error } = await supabase.rpc("save_funnel_media", {
    p_funnel: input.funnelId, p_step: input.stepId, p_kind: input.kind, p_url: url, p_upload: upload,
  });
  if (error) return databaseFailure(error);

  const { slug, previous } = data as { slug: string; previous: string | null };
  const cleaned = await cleanMedia(supabase, previous ? [previous] : []);
  refreshRoutes(input.funnelId, slug);
  return cleaned ? success : failure("The media change was saved, but the previous file could not be removed from Storage.");
}

export async function setMedia(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = mediaChange.safeParse(Object.fromEntries(form));
  if (!parsed.success) return formError(parsed.error);

  const url = parsed.data.intent === "external" ? parsed.data.url : null;
  if (url && bucketPath(url)) return failure("Upload files for this bucket using the upload field.");
  return writeMedia(supabase, parsed.data, url, null);
}

export async function finishMediaUpload(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = uploadedFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return formError(parsed.error);
  const { path, size, mime, kind } = parsed.data;

  const bucket = supabase.storage.from(mediaBucket);
  const { data, error } = await bucket.info(path);
  if (error) return failure("The uploaded file could not be verified. Try uploading again.");
  const storedSize = data.size ?? data.metadata?.size;
  const storedType = data.contentType ?? data.metadata?.mimetype;
  if (storedSize !== size || storedType !== mime || !extensionFor(path, mime, kind)) {
    return failure("The stored file does not match the selected type, extension, or size.");
  }

  const { data: { publicUrl } } = bucket.getPublicUrl(path);
  return writeMedia(supabase, parsed.data, publicUrl, path);
}
