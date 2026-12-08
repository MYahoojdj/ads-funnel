import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const { response, user, configured } = await updateSession(request);
  const isLogin = pathname === "/admin/login";
  const isSetup = pathname === "/admin/not-configured";
  let destination: URL | undefined;

  if (!configured && !isSetup) {
    destination = new URL("/admin/not-configured", request.url);
  } else if (configured && (isSetup || (user && isLogin))) {
    destination = new URL("/admin", request.url);
  } else if (configured && !user && !isLogin) {
    destination = new URL("/admin/login", request.url);
    destination.searchParams.set("next", pathname + search);
  }

  let result = response;
  if (destination) {
    const status = request.method === "GET" || request.method === "HEAD" ? 307 : 303;
    result = NextResponse.redirect(destination, status);
    for (const cookie of response.cookies.getAll()) result.cookies.set(cookie);
  }

  result.headers.set("Cache-Control", "private, no-store");
  result.headers.set("X-Robots-Tag", "noindex, nofollow");
  return result;
}

export const config = { matcher: ["/admin/:path*"] };
