import { createClient } from "@supabase/supabase-js";
import { getPublicSupabaseConfig } from "./env";

export function createPublicSupabaseClient(config = getPublicSupabaseConfig()) {
  if (!config) {
    throw new Error("Set the Supabase URL and a publishable or anon key in .env.local.");
  }

  return createClient(config.url, config.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
