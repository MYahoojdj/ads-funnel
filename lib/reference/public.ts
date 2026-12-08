import "server-only";
import { cache } from "react";
import { createAnonServerClient } from "@/lib/supabase/server";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import type { ReferenceLink } from "@/lib/types";

export const readPublicReference = cache(async (slug: string) => {
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return null;
  const supabase = await createAnonServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from("reference_links").select("*").eq("slug", slug)
    .eq("status", "live").maybeSingle<ReferenceLink>();
  if (error || !data) return null;
  return data;
});

export async function recordReferenceEvent(referenceId: string, type: "view" | "click") {
  const supabase = createServiceRoleClient();
  if (!supabase) return;
  try {
    await supabase.from("reference_events").insert({ reference_id: referenceId, type }).abortSignal(AbortSignal.timeout(1000));
  } catch {
    // Activity logging is best effort and must not block the public destination.
  }
}
