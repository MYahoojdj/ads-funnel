import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getPublicSupabaseConfig } from "./env";
import { adminCookieOptions, uncachedFetch } from "./admin-session";

export async function createAnonServerClient() {
  const config = getPublicSupabaseConfig();
  if (!config) return null;

  return createServerClient(config.url, config.key, {
    global: { fetch: uncachedFetch },
    // Public queries always use the anon role, even when a session cookie is supplied.
    cookies: { getAll: () => [], setAll() {} },
  });
}

export async function createAuthServerClient() {
  const config = getPublicSupabaseConfig();
  if (!config) return null;

  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, {
    global: { fetch: uncachedFetch },
    cookieOptions: adminCookieOptions,
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components can read cookies; only Route Handlers and Actions can write them.
        }
      },
    },
  });
}
