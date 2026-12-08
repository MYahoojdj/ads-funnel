"use server";

import { redirect } from "next/navigation";
import { createAuthServerClient } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createAuthServerClient();
  if (!supabase) redirect("/admin/not-configured");

  // Signing out also lets a signed-in non-admin switch accounts from the 403 page.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/admin/login");
}
