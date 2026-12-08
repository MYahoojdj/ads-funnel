"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { safeAdminPath } from "@/lib/auth/redirect";
import { createAuthServerClient } from "@/lib/supabase/server";

const credentials = z.object({
  email: z.string().trim().pipe(z.email().max(254)),
  password: z.string().min(1).max(1024),
});

export async function signIn(formData: FormData) {
  const next = safeAdminPath(formData.get("next"));
  const parsed = credentials.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  const failure = `/admin/login?${new URLSearchParams({ error: "1", next })}`;
  if (!parsed.success) redirect(failure);

  const supabase = await createAuthServerClient();
  if (!supabase) redirect("/admin/not-configured");

  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) redirect(failure);
  redirect(next);
}
