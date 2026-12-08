import "server-only";

export const adminCookieOptions = {
  path: "/admin",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
} as const;

export const uncachedFetch: typeof fetch = (input, init) => fetch(input, { ...init, cache: "no-store" });
