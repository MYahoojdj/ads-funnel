const base = new URL("https://admin.invalid");

export function safeAdminPath(value: unknown): string {
  if (typeof value !== "string" || !/^\/admin(?:[/?]|$)/.test(value)) return "/admin";

  try {
    const url = new URL(value, base);
    const path = decodeURIComponent(url.pathname);
    if (url.origin !== base.origin || path !== url.pathname || url.hash) return "/admin";
    if (path !== "/admin" && !path.startsWith("/admin/")) return "/admin";
    if (/^\/admin\/(login|not-configured)(?:\/|$)/.test(path)) return "/admin";

    return path + url.search;
  } catch {
    return "/admin";
  }
}
