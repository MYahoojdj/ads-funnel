"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/admin";
import { funnelTemplates, signalTemplates } from "./funnel-templates";
import { id, type ActionResult } from "./validation";

export async function createTemplateFunnel(form: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin();
  const templateId = form.get("template");
  const template = [...funnelTemplates, ...signalTemplates].find((entry) => entry.id === templateId);
  const language = form.get("language");
  if (!template || (language !== "en" && language !== "ur")) {
    return { ok: false, error: "Choose a funnel template and language." };
  }
  const { data, error } = await supabase.rpc("create_funnel_from_template", {
    p_name: template.brand + " · " + template.game,
    p_slug: template.id,
    p_language: language,
    p_theme: { primaryColor: template.color, logoUrl: template.logo },
    p_cover: template.cover,
    p_steps: template.steps[language],
  });
  const created = id.safeParse(data);
  if (error || !created.success) {
    const missing = error?.code === "PGRST202" || error?.code === "42883";
    return { ok: false, error: missing ? "Apply the funnel templates migration, then try again." : "Could not create the draft. Try again." };
  }
  revalidatePath("/admin");
  return { ok: true, redirectTo: "/admin/funnels/" + created.data };
}
