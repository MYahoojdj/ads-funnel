"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { id, type ActionResult } from "@/lib/admin/validation";
import { requireAdmin } from "@/lib/auth/admin";

const resetFields = z.object({
  funnelId: id,
  mode: z.enum(["soft", "hard"]),
  note: z.string().trim().max(400),
  confirmation: z.string().optional(),
});

function refreshStats(funnelId: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/funnels/" + funnelId);
  revalidatePath("/admin/funnels/" + funnelId + "/stats");
}

function resetError(error: { code: string; message: string }): ActionResult {
  const message = ["PT404", "PT409", "PT422"].includes(error.code) ? error.message : "Analytics could not be updated. Try again.";
  return { ok: false, error: message };
}

export async function resetStats(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const parsed = resetFields.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "Choose a reset mode and keep your note within 400 characters." };

  const { funnelId, mode, confirmation, note } = parsed.data;
  if (mode === "hard") {
    const { data, error } = await supabase.from("funnels").select("slug").eq("id", funnelId).maybeSingle();
    if (error) return resetError(error);
    if (!data) return { ok: false, error: "Funnel not found." };
    if (confirmation !== data.slug) return { ok: false, error: "Type the exact funnel slug to permanently delete events." };
  }

  const { error } = await supabase.rpc("reset_funnel_stats", { p_funnel_id: funnelId, p_mode: mode, p_note: note });
  if (error) return resetError(error);
  refreshStats(funnelId);
  return { ok: true };
}

export async function undoReset(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const funnelId = id.safeParse(form.get("funnelId"));
  if (!funnelId.success) return { ok: false, error: "Choose a valid funnel." };

  const { error } = await supabase.rpc("undo_funnel_reset", { p_funnel_id: funnelId.data });
  if (error) return resetError(error);
  refreshStats(funnelId.data);
  return { ok: true };
}
