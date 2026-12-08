import "server-only";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { adminCookieOptions, uncachedFetch } from "./admin-session";
import { getPublicSupabaseConfig } from "./env";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = getPublicSupabaseConfig();
  if (!config) return { response, user: null, configured: false };

  const supabase = createServerClient(config.url, config.key, {
    global: { fetch: uncachedFetch },
    cookieOptions: adminCookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);

        const updatedResponse = NextResponse.next({ request });
        for (const cookie of response.cookies.getAll()) updatedResponse.cookies.set(cookie);
        for (const { name, value, options } of cookiesToSet) {
          updatedResponse.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers)) updatedResponse.headers.set(name, value);
        response = updatedResponse;
      },
    },
  });

  const { data: { user }, error } = await supabase.auth.getUser();
  return { response, user: error ? null : user, configured: true };
}
