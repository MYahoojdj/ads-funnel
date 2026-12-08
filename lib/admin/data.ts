import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/admin";
import type { Contact, Funnel, FunnelStep, ReferenceLead, ReferenceLink } from "@/lib/types";
import { id } from "./validation";
import { overviewRows } from "./stats";

export const readAdminFunnel = cache(async (funnelId: string) => {
  const { supabase } = await requireAdmin();
  if (!id.safeParse(funnelId).success) notFound();

  const { data, error } = await supabase.from("funnels").select("*, funnel_steps(*)").eq("id", funnelId)
    .order("position", { referencedTable: "funnel_steps" }).maybeSingle<Funnel & { funnel_steps: FunnelStep[] }>();
  if (error) throw new Error("Could not load the funnel.");
  if (!data) notFound();
  return data;
});

export async function readContacts(funnelId: string) {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("contacts").select("*").eq("funnel_id", funnelId)
    .order("created_at").returns<Contact[]>();
  if (error) throw new Error("Could not load contacts.");
  return data;
}

export type FunnelListEntry = Pick<Funnel, "id" | "name" | "slug" | "platform" | "status"> & {
  views: number;
  whatsappClicks: number;
  hasActiveReset: boolean;
};

export async function readFunnelList(): Promise<FunnelListEntry[]> {
  const { supabase } = await requireAdmin();
  const now = new Date();
  const cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const { data, error } = await supabase.rpc("funnels_overview", {
    p_from: cutoff.toISOString(), p_to: now.toISOString(),
  });
  if (error) throw new Error("Could not load funnels.");
  return overviewRows.parse(data).map(({ whatsapp_clicks, has_active_reset, ...funnel }) => ({
    ...funnel, whatsappClicks: whatsapp_clicks, hasActiveReset: has_active_reset,
  }));
}

export type ReferenceListEntry = ReferenceLink & { views: number; clicks: number; leads: number };

export async function readReferences(): Promise<ReferenceListEntry[]> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("reference_links").select("*").order("created_at", { ascending: false }).returns<ReferenceLink[]>();
  if (error) throw new Error("Could not load references.");
  const from = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  return Promise.all(data.map(async (reference) => {
    const [{ data: events, error: eventError }, { count: leads, error: leadError }] = await Promise.all([
      supabase.from("reference_events").select("type").eq("reference_id", reference.id).gte("created_at", from).returns<{ type: "view" | "click" }[]>(),
      reference.platform === "lead_form"
        ? supabase.from("reference_leads").select("id", { count: "exact", head: true }).eq("reference_id", reference.id).gte("created_at", from)
        : Promise.resolve({ count: 0, error: null }),
    ]);
    if (eventError) throw new Error("Could not load reference activity.");
    if (leadError) throw new Error("Could not load lead activity.");
    return {
      ...reference,
      views: events.filter((event) => event.type === "view").length,
      clicks: events.filter((event) => event.type === "click").length,
      leads: leads ?? 0,
    };
  }));
}

export async function readReferenceLeads(referenceId: string): Promise<ReferenceLead[]> {
  const { supabase } = await requireAdmin();
  if (!id.safeParse(referenceId).success) notFound();
  const { data, error } = await supabase.from("reference_leads").select("*").eq("reference_id", referenceId)
    .order("created_at", { ascending: false }).returns<ReferenceLead[]>();
  if (error) throw new Error("Could not load leads.");
  return data;
}
