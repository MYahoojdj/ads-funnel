"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/admin";
import { formError, id, referenceFields, type ActionResult } from "@/lib/admin/validation";

function failure(error: string): ActionResult & { ok: false } { return { ok: false, error }; }
function dbFailure(error: { code: string }) {
  if (error.code === "23505") return failure("That slug is already in use. Choose another.");
  if (error.code === "42501") return failure("You no longer have permission to make this change.");
  return failure("The change could not be saved. Try again.");
}

function destination(kind: string, value: string) {
  if (kind === "number") return value.replace(/\D/g, "");
  return value;
}

export async function saveReference(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = referenceFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return formError(parsed.error);
  const value = parsed.data;
  const number = (input: string) => input.replace(/\D/g, "");
  const isLink = ["whatsapp", "messenger", "custom"].includes(value.platform);
  const ctaDestination = value.ctaPlatform === "whatsapp" ? number(value.ctaDestination) : value.ctaDestination;
  const payload = {
    name: value.name, slug: value.slug, platform: value.platform,
    destination_kind: value.destinationKind,
    destination: isLink ? destination(value.destinationKind, value.destination) : null,
    description: value.description || null,
    privacy_url: value.privacyUrl || null,
    cta_platform: value.platform === "business_info" ? value.ctaPlatform : null,
    cta_destination: value.platform === "business_info" ? ctaDestination : null,
    cta_label: value.platform === "business_info" ? value.ctaLabel || "Message us" : null,
    icon_count: value.iconCount,
  };
  const query = value.id
    ? await supabase.from("reference_links").update(payload).eq("id", value.id).select("id, slug").maybeSingle()
    : await supabase.from("reference_links").insert(payload).select("id, slug").single();
  if (query.error) return dbFailure(query.error);
  if (!query.data) return failure("Reference not found.");
  revalidatePath("/admin/references");
  revalidatePath("/r/" + encodeURIComponent(query.data.slug));
  return { ok: true, redirectTo: "/admin/references" };
}

export async function setReferenceStatus(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = z.object({ id, status: z.enum(["live", "paused"]) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return formError(parsed.error);
  const { error } = await supabase.from("reference_links").update({ status: parsed.data.status }).eq("id", parsed.data.id);
  if (error) return dbFailure(error);
  revalidatePath("/admin/references");
  return { ok: true };
}

export async function deleteReference(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = id.safeParse(form.get("id"));
  if (!parsed.success) return failure("Choose a valid reference.");
  const { error } = await supabase.from("reference_links").delete().eq("id", parsed.data);
  if (error) return dbFailure(error);
  revalidatePath("/admin/references");
  return { ok: true };
}
