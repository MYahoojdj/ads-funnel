import "server-only";
import { forbidden, redirect } from "next/navigation";
import { cache } from "react";
import { createAuthServerClient } from "@/lib/supabase/server";

export const requireAdmin = cache(async () => {
  const supabase = await createAuthServerClient();
  if (!supabase) redirect("/admin/not-configured");

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/admin/login");

  const { data: profile, error: profileError } = await supabase.from("profiles")
    .select("role").eq("id", user.id).maybeSingle();
  if (profileError || profile?.role !== "admin") forbidden();

  return { user, supabase };
});
